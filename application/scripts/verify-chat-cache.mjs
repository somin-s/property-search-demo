// Fact-check the cached co-pilot answers against the seed data.
//
// The local model is not reliable enough to trust answer-by-answer, so this
// checks the verifiable claims in src/data/chat-cache.json:
//   • prices and bed counts stated alongside a real address
//   • the suburb a listing is placed in
//   • medians, rents and gross yields attributed to a suburb
//   • "above budget" claims that contradict the question's own cap
//
// Claims are attributed within a single sentence (or list item). A list of
// several properties therefore does not leak one listing's bed count onto
// another, which a wider window would do.
//
// Usage:  node scripts/verify-chat-cache.mjs
// Exits 1 if any answer has a detected factual error, so it can gate a demo.

import { readFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const read = async (...p) => JSON.parse(await readFile(path.join(ROOT, ...p), 'utf8'))

const listings = await read('src', 'data', 'listings.json')
const suburbs = await read('src', 'data', 'suburbs.json')
const cache = await read('src', 'data', 'chat-cache.json')

const money = (n) => `$${n.toLocaleString()}`
const num = (s) => Number(String(s).replace(/,/g, ''))

/** Markers become their label text; the rest are dropped. */
function toProse(raw) {
  return raw
    .replace(/\[\[(?:navigate|tool):[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[[^\]]*\]\]/g, '')
}

/**
 * Split into claim-sized units: sentences, list items and lines. Attribution
 * never crosses one of these boundaries.
 */
function segments(text) {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z*•\-])/)
    .map((s) => s.replace(/^[\s*•\-]+/, '').trim())
    .filter(Boolean)
}

const WORD_NUMBERS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
}

function statedBeds(segment) {
  // A range ("3-4 bedroom homes", "two to three bed") describes a set of
  // properties, not this listing — there is no single claim to check.
  if (/\d\s*(?:-|–|to)\s*\d\s*[-\s]?bed/i.test(segment)) return null
  if (/\b(?:one|two|three|four|five)\s*(?:-|–|to)\s*(?:two|three|four|five|six)[-\s]?bed/i.test(segment)) {
    return null
  }

  const digit = segment.match(/(\d+)[-\s]?bed/i)
  if (digit) return num(digit[1])
  const word = segment.match(/\b(one|two|three|four|five|six)[-\s]?bed/i)
  return word ? WORD_NUMBERS[word[1].toLowerCase()] : null
}

function checkAnswer(question, raw) {
  const text = toProse(raw)
  const problems = []

  for (const segment of segments(text)) {
    // Only attribute when the segment names exactly one listing, otherwise a
    // claim cannot be tied to a specific property.
    const mentioned = listings.filter((l) => segment.includes(l.address.street))
    if (mentioned.length !== 1) continue
    const listing = mentioned[0]
    const street = listing.address.street

    const prices = [...segment.matchAll(/\$([\d,]{6,})/g)].map((m) => num(m[1]))
    if (prices.length > 0 && !prices.includes(listing.price)) {
      problems.push(
        `${street}: quoted ${prices.map(money).join(' / ')}, listed at ${money(listing.price)}`
      )
    }

    const beds = statedBeds(segment)
    if (beds !== null && beds !== listing.beds) {
      problems.push(`${street}: called ${beds}-bed, is ${listing.beds}-bed`)
    }

    const named = suburbs.map((s) => s.name).filter((n) => segment.includes(n))
    if (named.length === 1 && !listing.address.suburb.includes(named[0])) {
      problems.push(`${street}: placed in ${named[0]}, is in ${listing.address.suburb}`)
    }
  }

  // Suburb figures: attribute each number to the nearest suburb name before it.
  const nearestSuburbBefore = (index) => {
    let best = null
    for (const s of suburbs) {
      let at = -1
      for (;;) {
        const next = text.indexOf(s.name, at + 1)
        if (next === -1 || next > index) break
        at = next
      }
      if (at !== -1 && (best === null || at > best.at)) best = { at, suburb: s }
    }
    return best?.suburb ?? null
  }

  const checkStat = (regex, label, actualOf, format = (v) => v) => {
    for (const match of text.matchAll(regex)) {
      const claimed = num(match[1])
      const suburb = nearestSuburbBefore(match.index)
      if (!suburb) continue
      const actual = actualOf(suburb)
      if (claimed !== actual) {
        problems.push(
          `${suburb.name}: ${label} quoted ${format(claimed)}, actual ${format(actual)}`
        )
      }
    }
  }

  checkStat(/median[^$\n]{0,40}\$([\d,]{6,})/gi, 'median', (s) => s.stats.medianPrice, money)
  checkStat(/(?:gross )?yield[^\d\n]{0,25}([\d.]+)\s?%/gi, 'yield', (s) => s.stats.grossYield, (v) => `${v}%`)
  checkStat(/rent[^$\n]{0,30}\$([\d,]{3,5})/gi, 'rent', (s) => s.stats.medianRent, (v) => `$${v}`)

  // "Above budget" claims that contradict the question's own cap.
  const cap = question.match(/under \$?([\d.]+)\s?(?:m\b|million)/i)
  if (cap) {
    const limit = Number(cap[1]) * 1_000_000
    for (const m of text.matchAll(
      /\$([\d,]{6,})[^.\n]{0,90}?(?:above|over|exceeds|outside)[^.\n]{0,25}budget/gi
    )) {
      const claimed = num(m[1])
      if (claimed <= limit) {
        problems.push(
          `${money(claimed)} called above budget, but the question asked under ${money(limit)}`
        )
      }
    }
  }

  return [...new Set(problems)]
}

const tally = { main: { clean: 0, flagged: 0 }, followUp: { clean: 0, flagged: 0 } }
const flagged = []

for (const [key, entry] of Object.entries(cache)) {
  const question = key.split('::')[0]
  const context = key.includes('::after:') ? key.split('::after:')[1] : null
  const bucket = context ? tally.followUp : tally.main

  const problems = checkAnswer(question, entry.raw)
  if (problems.length === 0) bucket.clean++
  else {
    bucket.flagged++
    flagged.push({ question, context, problems })
  }
}

console.log(`Checked ${Object.keys(cache).length} cached answers.`)
console.log(
  `  demo questions : ${tally.main.clean} clean, ${tally.main.flagged} flagged`
)
console.log(
  `  "Tell me more" : ${tally.followUp.clean} clean, ${tally.followUp.flagged} flagged\n`
)

for (const { question, context, problems } of flagged) {
  console.log(`FLAGGED: "${question}"${context ? ` (after: ${context})` : ''}`)
  for (const p of problems) console.log(`   - ${p}`)
  console.log()
}

if (flagged.length > 0) {
  console.log('Re-warm a flagged answer with:')
  console.log('  node scripts/warm-chat-cache.mjs --match "<part of the question>"')
  process.exit(1)
}
