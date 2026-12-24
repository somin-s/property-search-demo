// Pre-generate co-pilot answers for the demo question set.
//
// Runs each question through the live /api/chat endpoint — same system prompt,
// same model, same inventory grounding — and stores the genuine output in
// src/data/chat-cache.json. The app serves those on a repeat ask instead of
// regenerating, which removes the CPU inference wait during a demo.
//
// Nothing is hand-authored: if the model gives a bad answer here, that is the
// answer the demo shows. Re-run after changing the system prompt or seed data.
//
// Usage (dev server must be running):
//   node scripts/warm-chat-cache.mjs
//   node scripts/warm-chat-cache.mjs --base http://localhost:3000
//   node scripts/warm-chat-cache.mjs --match "tree change"   # re-warm one answer
//   node scripts/warm-chat-cache.mjs --follow-ups-only       # only "Tell me more"

import { writeFile, readFile } from 'node:fs/promises'
import path from 'node:path'

const args = process.argv.slice(2)
const baseIdx = args.indexOf('--base')
const BASE = baseIdx !== -1 ? args[baseIdx + 1] : 'http://localhost:3000'
// --match <substring> re-warms only the questions containing it, so a single
// misbehaving answer can be regenerated without redoing the whole set.
const matchIdx = args.indexOf('--match')
const MATCH = matchIdx !== -1 ? args[matchIdx + 1].toLowerCase() : null
// --follow-ups-only warms just the "Tell me more" turn, reusing the answer
// already in the cache. Existing fact-checked answers are left untouched.
const FOLLOW_UPS_ONLY = args.includes('--follow-ups-only')
const CACHE_PATH = path.join(process.cwd(), 'src', 'data', 'chat-cache.json')

// The demo question set — see docs/demo-scripts/CHATBOT_QA.md.
// Each is warmed as the opening turn of a fresh conversation (stage: browsing,
// no buyer type), which is how a presenter asks them.
const QUESTIONS = [
  // Basic property search
  'Show me 3-bedroom houses in Parramatta under $2M',
  "What's the median price in Marrickville?",
  'Which suburb has the best schools?',
  // Buyer type branching
  "I'm a first home buyer, where should I start?",
  "I'm an investor looking for high yield",
  "We're a family looking to upsize from our current place",
  // Journey stage progression
  'Can you compare Surry Hills and Chatswood for me?',
  'What can I borrow on a $180k salary?',
  "I'm ready to make an offer, what do I do next?",
  // Housing categories
  "I'm thinking of a tree change, maybe some acreage",
  'Looking for something off-the-plan, new build',
  'Retiring soon, want something low maintenance',
  // Quick reply chips
  'Tell me about Parramatta',
  'I need help choosing between two properties',
  // Edge cases
  "What's the best suburb?",
  'Can you book me an inspection?',
  'Is now a good time to buy?',
]

const STAGE = 'browsing'
const BUYER_TYPE = undefined

function normaliseQuestion(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildCacheKey(question, stage, buyerType, contextQuestion) {
  const base = `${normaliseQuestion(question)}::${stage}::${buyerType ?? 'none'}`
  return contextQuestion
    ? `${base}::after:${normaliseQuestion(contextQuestion).slice(0, 60)}`
    : base
}

// "Tell me more" is the chip people click most, and it is unusable live —
// several minutes on CPU, because the model re-reads the whole grounded prompt.
// Warming it per question makes the follow-up instant too.
const FOLLOW_UP = 'Tell me more'

async function askOnce(question, priorTurns = []) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        ...priorTurns,
        { role: 'user', content: question, timestamp: new Date().toISOString() },
      ],
      stage: STAGE,
      // Bypass the cache while warming, otherwise we would re-store our own output.
      __bypassCache: true,
    }),
  })

  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let raw = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    raw += decoder.decode(value, { stream: true })
  }
  return raw.trim()
}

async function main() {
  // Preserve any entries not in this run's question set.
  let cache = {}
  try {
    cache = JSON.parse(await readFile(CACHE_PATH, 'utf8'))
  } catch {
    // no existing cache
  }

  const selected = MATCH
    ? QUESTIONS.filter((q) => q.toLowerCase().includes(MATCH))
    : QUESTIONS

  if (selected.length === 0) {
    console.log(`No questions match "${MATCH}".`)
    return
  }

  console.log(`Warming ${selected.length} questions against ${BASE}`)
  console.log('Each one runs live through Ollama — expect this to take a while.\n')

  let ok = 0
  let failed = 0

  for (const [i, question] of selected.entries()) {
    const label = `[${i + 1}/${selected.length}] ${question}`
    const started = Date.now()
    try {
      let raw
      if (FOLLOW_UPS_ONLY) {
        const existing = cache[buildCacheKey(question, STAGE, BUYER_TYPE)]
        if (!existing) {
          console.log(`  SKIP ${label} — no cached answer to follow up on`)
          failed++
          continue
        }
        raw = existing.raw
        console.log(`  KEEP ${label} — reusing cached answer`)
      } else {
        raw = await askOnce(question)
        const secs = ((Date.now() - started) / 1000).toFixed(1)

        if (!raw || raw.length < 20) {
          console.log(`  SKIP ${label} — empty/short response (${secs}s)`)
          failed++
          continue
        }

        cache[buildCacheKey(question, STAGE, BUYER_TYPE)] = {
          raw,
          generatedAt: new Date().toISOString(),
          model: process.env.OLLAMA_MODEL ?? 'llama3.1:8b',
        }
        console.log(`  OK   ${label} — ${raw.length} chars in ${secs}s`)
        await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n', 'utf8')
      }
      ok++

      // Then the "Tell me more" follow-up in the context of this question.
      const followStarted = Date.now()
      try {
        const followRaw = await askOnce(FOLLOW_UP, [
          { role: 'user', content: question, timestamp: new Date().toISOString() },
          { role: 'assistant', content: raw, timestamp: new Date().toISOString() },
        ])
        const followSecs = ((Date.now() - followStarted) / 1000).toFixed(1)
        if (followRaw && followRaw.length >= 20) {
          cache[buildCacheKey(FOLLOW_UP, STAGE, BUYER_TYPE, question)] = {
            raw: followRaw,
            generatedAt: new Date().toISOString(),
            model: process.env.OLLAMA_MODEL ?? 'llama3.1:8b',
          }
          console.log(`       └ "${FOLLOW_UP}" — ${followRaw.length} chars in ${followSecs}s`)
          await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n', 'utf8')
        } else {
          console.log(`       └ "${FOLLOW_UP}" — skipped (empty)`)
        }
      } catch (err) {
        console.log(`       └ "${FOLLOW_UP}" — failed: ${err.message}`)
      }
    } catch (err) {
      console.log(`  FAIL ${label} — ${err.message}`)
      failed++
    }
  }

  console.log(`\nDone. ${ok} cached, ${failed} failed.`)
  console.log(`Cache: ${CACHE_PATH}`)
  if (failed > 0) {
    console.log('Failed questions will generate live at demo time.')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
