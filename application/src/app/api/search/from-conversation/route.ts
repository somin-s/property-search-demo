import { NextRequest, NextResponse } from 'next/server'
import { getListings } from '@/lib/data/listings'
import { SUBURBS, SUBURB_NAMES } from '@/lib/utils/constants'
import type { ChatMessage } from '@/lib/utils/types'

// Resolve a co-pilot conversation into a search URL.
//
// POST { messages: ChatMessage[] } → { url, reason }
//
// Used by the "Show me houses now" chip. Resolution runs in priority order so
// the results match what was actually discussed:
//
//   1. Properties the co-pilot named by address → ?ids=… (exact, deterministic)
//   2. A suburb discussed in the conversation → ?suburb=…
//   3. The user's own last property question → ?q=… (parsed by the search page)
//   4. Bare /search
//
// Address matching happens server-side so the client never has to load the
// listing data just to resolve a chip click.

const DEFAULT_CHIP_LABELS = new Set([
  'tell me more',
  'show me houses now',
  'skip ahead',
])

export async function POST(req: NextRequest) {
  let body: { messages?: ChatMessage[] } = {}
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const messages = body.messages ?? []
  if (messages.length === 0) {
    return NextResponse.json({ url: '/search', reason: 'no conversation' })
  }

  const listings = await getListings()

  // Walk backwards so the most recently discussed properties win.
  const assistantTurns = messages.filter((m) => m.role === 'assistant').reverse()

  for (const turn of assistantTurns) {
    const named = listings.filter((l) => turn.content.includes(l.address.street))
    if (named.length > 0) {
      const ids = named.map((l) => l.id)
      return NextResponse.json({
        url: `/search?ids=${ids.join(',')}`,
        reason: `${ids.length} propert${ids.length === 1 ? 'y' : 'ies'} named by the co-pilot`,
      })
    }
  }

  // No specific addresses — fall back to a suburb either side mentioned.
  for (const turn of [...messages].reverse()) {
    const slug = SUBURBS.find(
      (s) =>
        turn.content.includes(SUBURB_NAMES[s]) ||
        turn.content.toLowerCase().includes(s)
    )
    if (slug) {
      return NextResponse.json({
        url: `/search?suburb=${slug}`,
        reason: `${SUBURB_NAMES[slug]} discussed`,
      })
    }
  }

  // Otherwise hand the user's own question to the search page's NL parser.
  const lastRealQuestion = [...messages]
    .reverse()
    .find(
      (m) =>
        m.role === 'user' && !DEFAULT_CHIP_LABELS.has(m.content.toLowerCase().trim())
    )

  if (lastRealQuestion) {
    return NextResponse.json({
      url: `/search?q=${encodeURIComponent(lastRealQuestion.content.trim())}`,
      reason: 'parsed from your question',
    })
  }

  return NextResponse.json({ url: '/search', reason: 'showing all listings' })
}
