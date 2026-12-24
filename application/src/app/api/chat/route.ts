import { NextRequest } from 'next/server'
import OpenAI from 'openai'
import { buildSystemPrompt, formatMessages } from '@/lib/ai/chat'
import { lookupCached, replayAsStream } from '@/lib/ai/chat-cache'
import { getListings } from '@/lib/data/listings'
import { getAllSuburbs } from '@/lib/data/suburbs'
import type { ChatMessage, CoPilotProfile, JourneyStage } from '@/lib/utils/types'

const STREAM_HEADERS = {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
} as const

// Compact one-line-per-listing inventory injected into the system prompt so the
// model only ever references real properties. ~27 lines — cheap on context.
// address is a structured object ({ street, suburb, state, postcode }), so the
// street and suburb are read off it explicitly rather than stringified.
async function buildInventory(): Promise<string> {
  const listings = await getListings()
  return listings
    .map((l) => {
      // Features carry the segment signals ("off-the-plan", "over-55",
      // "acreage", "single-storey"), so they must be present or the model
      // invents properties to fit a category question.
      const features = l.features?.length ? ` [${l.features.join(', ')}]` : ''
      const price = l.priceDisplay ?? `$${l.price.toLocaleString()}`
      return `${l.address.street}, ${l.address.suburb} — ${l.beds} bed ${l.propertyType}, ${l.baths} bath, ${price}${features}`
    })
    .join('\n')
}

// Suburb facts — medians, yields, liveability and school ratings. Without these
// the model invents figures and school names, so they are grounded the same way
// the listing inventory is.
async function buildSuburbFacts(): Promise<string> {
  const suburbs = await getAllSuburbs()

  // Small models struggle to rank across rows of a table and end up attributing
  // one suburb's school to another. Pre-computing the comparisons they are most
  // often asked for keeps the answers accurate. All derived from the same data.
  const avg = (s: Awaited<ReturnType<typeof getAllSuburbs>>[number]) =>
    s.schools.reduce((sum, sc) => sum + sc.rating, 0) / s.schools.length
  const rank = <T,>(items: T[], score: (t: T) => number, label: (t: T) => string) =>
    [...items]
      .sort((a, b) => score(b) - score(a))
      .map(label)
      .join(' > ')

  const rankings = [
    `Best schools (avg school rating): ${rank(suburbs, avg, (s) => `${s.name} ${avg(s).toFixed(1)}`)}`,
    `Highest gross yield: ${rank(suburbs, (s) => s.stats.grossYield, (s) => `${s.name} ${s.stats.grossYield}%`)}`,
    `Cheapest median: ${rank(suburbs, (s) => -s.stats.medianPrice, (s) => `${s.name} $${s.stats.medianPrice.toLocaleString()}`)}`,
  ].join('\n')

  const rows = suburbs
    .map((s) => {
      const schools = s.schools
        .map((sc) => `${sc.name} (${sc.type} ${sc.rating}/10)`)
        .join(', ')
      const first = s.stats.growthTrajectory[0]
      const last = s.stats.growthTrajectory[s.stats.growthTrajectory.length - 1]
      const growth =
        first && last
          ? ` | growth ${first.year}–${last.year}: +${Math.round(((last.medianPrice - first.medianPrice) / first.medianPrice) * 100)}%`
          : ''
      return [
        `${s.name} (${s.region}, ${s.postcode}):`,
        `median $${s.stats.medianPrice.toLocaleString()}`,
        `rent $${s.stats.medianRent}/wk`,
        `gross yield ${s.stats.grossYield}%`,
        `liveability ${s.stats.liveabilityScore}/100`,
        `flood risk ${s.floodRisk.level}`,
        `transport ${s.liveability.transport}, dining ${s.liveability.dining}, parks ${s.liveability.parks}, safety ${s.liveability.safety}`,
      ].join(' | ') + `${growth} | schools: ${schools}`
    })
    .join('\n')

  return `${rows}\n\nSuburb rankings:\n${rankings}`
}

// Housing-category detection.
//
// The category marker drives profile state, but an 8B model emits it only
// sometimes — the M17 demo beat cannot depend on that. Keyword matching on the
// user's own words is deterministic and cheap, so the marker is appended when
// the model omits one. The model's own marker always wins if present.
const CATEGORY_KEYWORDS: Array<[RegExp, 'rural' | 'new-build' | 'retirement']> = [
  [/\b(tree change|sea change|acreage|acres|hobby farm|off-grid|rural|paddock|large land)\b/i, 'rural'],
  [/\b(off[- ]the[- ]plan|new build|brand new|under construction|completion date|builder warranty|display home)\b/i, 'new-build'],
  [/\b(retir\w*|downsiz\w*|low[- ]maintenance|single[- ]storey|lock[- ]up[- ]and[- ]leave|over[- ]55|body corporate)\b/i, 'retirement'],
]

function detectCategory(text: string): 'rural' | 'new-build' | 'retirement' | null {
  for (const [pattern, category] of CATEGORY_KEYWORDS) {
    if (pattern.test(text)) return category
  }
  return null
}

/** The suffix to append when the model failed to emit a category the user's words imply. */
function missingCategorySuffix(question: string, produced: string): string {
  if (/\[\[category:/.test(produced)) return ''
  const category = detectCategory(question)
  return category ? `\n[[category:${category}]]` : ''
}

// Co-pilot chat endpoint — streams plain-text tokens back to the client.
//
// POST { messages: ChatMessage[], stage?: JourneyStage, currentPage?: string,
//        buyerType?: CoPilotProfile['buyerType'], profile?: CoPilotProfile }
//  → text/plain stream of assistant tokens
//
// Client reads the stream (ReadableStream) and appends tokens to the
// in-flight assistant message. Tool use / shortcuts are handled in a later
// pass via inline markers in the assistant text — see CoPilotPanel.
export async function POST(req: NextRequest) {
  let body: {
    messages?: ChatMessage[]
    stage?: JourneyStage
    currentPage?: string
    buyerType?: CoPilotProfile['buyerType']
    profile?: CoPilotProfile
    /** Set by scripts/warm-chat-cache.mjs so warming never re-reads its own output. */
    __bypassCache?: boolean
  } = {}
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON body', { status: 400 })
  }

  const history = body.messages ?? []
  const stage: JourneyStage = body.stage ?? 'browsing'
  const currentPage = body.currentPage
  const buyerType = body.buyerType ?? body.profile?.buyerType
  const profile = body.profile

  if (history.length === 0) {
    return new Response('messages is required', { status: 400 })
  }

  // Cache lookup — pre-generated genuine model output for known questions.
  // Keyed on question + stage + buyer type, not on full history, so a match
  // mid-conversation replays the standalone answer to that question rather than
  // a context-aware one. That is the right trade for repeated demo questions;
  // anything unrecognised falls through to live generation below.
  const userTurns = history.filter((m) => m.role === 'user')
  const lastUser = userTurns[userTurns.length - 1]
  const previousUser = userTurns[userTurns.length - 2]
  if (!body.__bypassCache && lastUser?.content) {
    const hit = await lookupCached(
      lastUser.content,
      stage,
      buyerType,
      previousUser?.content
    )
    if (hit) {
      console.log(`[api/chat] cache hit (generated ${hit.generatedAt} by ${hit.model})`)
      const encoder = new TextEncoder()
      const cached = replayAsStream(
        hit.raw + missingCategorySuffix(lastUser.content, hit.raw)
      )
      return new Response(cached.pipeThrough(new TransformStream<string, Uint8Array>({
        transform(chunk, controller) {
          controller.enqueue(encoder.encode(chunk))
        },
      })), { status: 200, headers: STREAM_HEADERS })
    }
  }

  let inventory: string | undefined
  let suburbFacts: string | undefined
  try {
    ;[inventory, suburbFacts] = await Promise.all([buildInventory(), buildSuburbFacts()])
  } catch (err) {
    console.error('[api/chat] grounding data load failed:', err)
  }

  const systemPrompt = buildSystemPrompt(
    stage,
    currentPage,
    buyerType,
    profile,
    inventory,
    suburbFacts
  )
  const formatted = formatMessages(history, systemPrompt)

  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey) {
    return new Response('Co-pilot needs an OpenAI API key. Set OPENAI_API_KEY in .env.local and restart the server.', { status: 503 })
  }

  try {
    const client = new OpenAI({ apiKey, baseURL: 'https://api.openai.com/v1' })
    const events = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-5.4-mini',
      input: formatted,
      store: false,
      stream: true,
    }, { signal: req.signal })

    const stream = new ReadableStream<string>({
      async start(controller) {
        try {
          let produced = ''
          for await (const event of events) {
            if (event.type === 'response.output_text.delta' || event.type === 'response.refusal.delta') {
              produced += event.delta
              controller.enqueue(event.delta)
            }
            if (event.type === 'response.completed') {
              const suffix = missingCategorySuffix(lastUser?.content ?? '', produced)
              if (suffix) controller.enqueue(suffix)
              return
            }
            if (event.type === 'response.failed' || event.type === 'response.incomplete') break
          }
          if (!req.signal.aborted) controller.enqueue('\n\n[stream interrupted]')
        } catch {
          if (!req.signal.aborted && controller.desiredSize !== null) controller.enqueue('\n\n[stream interrupted]')
        } finally {
          if (controller.desiredSize !== null) controller.close()
        }
      },
      cancel() {
        events.controller.abort()
      },
    })

    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: STREAM_HEADERS,
    })
  } catch (error) {
    console.error('[api/chat] OpenAI request failed', error instanceof OpenAI.APIError ? error.status : 'connection error')
    return new Response('Co-pilot is temporarily unavailable. Check the OpenAI API key, model and billing settings.', { status: 502 })
  }
}
