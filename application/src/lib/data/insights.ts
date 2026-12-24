// Mock + derived data for the M16 Insights Dashboard.
// See docs/M16_INSIGHTS.md §5 for the live-vs-mock breakdown.
//
// All numbers are illustrative and plausible for a small AU property demo.
// Real data flows in via the JSON seed files (listings, suburbs).

import listingsData from '@/data/listings.json'
import { SUBURB_NAMES, SUBURBS, type SuburbSlug } from '@/lib/utils/constants'
import type { Listing } from '@/lib/utils/types'

const ALL_LISTINGS = listingsData as unknown as Listing[]

// ──────────────────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────────────────

export interface SearchVolumePoint {
  date: string // YYYY-MM-DD
  suburb: SuburbSlug
  searches: number
}

export type BuyerCohort = 'investor' | 'first-home' | 'upgrader' | 'owner-occupier'

export interface BuyerCohortCard {
  cohort: BuyerCohort
  label: string
  count: number
  weekOverWeekPct: number // e.g. 14 = +14%
}

export interface CohortWeekPoint {
  week: string // 'Wk -3' .. 'Wk 0' (this week)
  investor: number
  'first-home': number
  upgrader: number
  'owner-occupier': number
}

export type FunnelStage =
  | 'browsing'
  | 'shortlisting'
  | 'getting-serious'
  | 'ready-to-buy'
  | 'settlement'

export interface FunnelStagePoint {
  stage: FunnelStage
  label: string
  count: number
}

export interface ConversationTopic {
  label: string
  count: number
}

export interface SuburbSentiment {
  slug: SuburbSlug
  positive: number // percentage 0-100
  neutral: number
  negative: number
}

export interface TrendingPhrase {
  phrase: string
  weekOverWeekPct: number
}

export interface SuburbDemand {
  slug: SuburbSlug
  searches: number
  listings: number
  ratio: number // searches per listing
}

export interface ODFlow {
  from: SuburbSlug
  to: SuburbSlug
  sessions: number
}

// ──────────────────────────────────────────────────────────────────────────
// Demand lens
// ──────────────────────────────────────────────────────────────────────────

export const SESSIONS_THIS_WEEK = 1247
export const TOP_SEARCHED_SUBURB: SuburbSlug = 'marrickville'
export const TOP_PRICE_BAND = '$1.2M – $1.6M'
export const ZERO_MATCH_PCT = 23 // % of searches that returned 0 results

// Per-suburb 30-day search volume (deterministic synthesis).
// Generated as a smooth sinusoidal series with a suburb-specific baseline
// so the chart looks alive but stays the same across renders.
const TODAY = new Date('2026-05-07')
const DAYS = 30

const BASE_BY_SUBURB: Record<SuburbSlug, number> = {
  'surry-hills': 38,
  marrickville: 62, // hottest
  bondi: 47,
  parramatta: 28,
  chatswood: 41,
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function buildSearchVolume(): SearchVolumePoint[] {
  const out: SearchVolumePoint[] = []
  for (let i = DAYS - 1; i >= 0; i--) {
    const date = new Date(TODAY)
    date.setDate(date.getDate() - i)
    const dayString = fmtDate(date)
    for (const suburb of SUBURBS) {
      const base = BASE_BY_SUBURB[suburb]
      // Smooth wave + suburb-specific phase, deterministic from index
      const wave = Math.sin((i / DAYS) * Math.PI * 2 + suburb.length) * 0.3 + 1
      const weekend = [0, 6].includes(date.getDay()) ? 1.25 : 1
      const searches = Math.round(base * wave * weekend)
      out.push({ date: dayString, suburb, searches })
    }
  }
  return out
}

export const SEARCH_VOLUME: SearchVolumePoint[] = buildSearchVolume()

export function getSuburbDemand(): SuburbDemand[] {
  // SEARCH_VOLUME is ordered (oldest → newest), with SUBURBS.length entries per day.
  // Last 7 days = last (7 × SUBURBS.length) entries.
  const last7 = SEARCH_VOLUME.slice(-7 * SUBURBS.length)
  const totals: Record<SuburbSlug, number> = {
    'surry-hills': 0,
    marrickville: 0,
    bondi: 0,
    parramatta: 0,
    chatswood: 0,
  }
  for (const point of last7) {
    totals[point.suburb] += point.searches
  }
  return SUBURBS.map((slug) => {
    const listings = ALL_LISTINGS.filter((l) => l.suburb === slug).length
    const searches = totals[slug]
    return {
      slug,
      searches,
      listings,
      ratio: listings === 0 ? 0 : Math.round((searches / listings) * 10) / 10,
    }
  }).sort((a, b) => b.ratio - a.ratio)
}

// ──────────────────────────────────────────────────────────────────────────
// Buyers lens
// ──────────────────────────────────────────────────────────────────────────

export const BUYER_COHORTS: BuyerCohortCard[] = [
  { cohort: 'first-home', label: 'First-home buyer', count: 487, weekOverWeekPct: 18 },
  { cohort: 'investor', label: 'Investor', count: 312, weekOverWeekPct: 14 },
  { cohort: 'upgrader', label: 'Upgrader', count: 224, weekOverWeekPct: -5 },
  { cohort: 'owner-occupier', label: 'Owner-occupier', count: 224, weekOverWeekPct: 3 },
]

export const COHORT_BY_WEEK: CohortWeekPoint[] = [
  { week: 'Wk -3', investor: 268, 'first-home': 391, upgrader: 241, 'owner-occupier': 209 },
  { week: 'Wk -2', investor: 281, 'first-home': 412, upgrader: 235, 'owner-occupier': 215 },
  { week: 'Wk -1', investor: 297, 'first-home': 438, upgrader: 229, 'owner-occupier': 218 },
  { week: 'Wk 0', investor: 312, 'first-home': 487, upgrader: 224, 'owner-occupier': 224 },
]

export const FUNNEL_STAGES: FunnelStagePoint[] = [
  { stage: 'browsing', label: 'Browsing', count: 871 },
  { stage: 'shortlisting', label: 'Shortlisting', count: 234 },
  { stage: 'getting-serious', label: 'Getting serious', count: 91 },
  { stage: 'ready-to-buy', label: 'Ready to buy', count: 38 },
  { stage: 'settlement', label: 'Settlement', count: 13 },
]

// ──────────────────────────────────────────────────────────────────────────
// Conversations lens
// ──────────────────────────────────────────────────────────────────────────

export const TOP_TOPICS: ConversationTopic[] = [
  { label: 'schools', count: 234 },
  { label: 'price guide', count: 198 },
  { label: 'parking', count: 167 },
  { label: 'flood risk', count: 143 },
  { label: 'strata', count: 121 },
  { label: 'transport', count: 109 },
  { label: 'school catchment', count: 89 },
  { label: 'renovation potential', count: 76 },
  { label: 'off-the-plan', count: 54 },
  { label: 'subdivision', count: 43 },
  { label: 'stamp duty', count: 38 },
  { label: 'auction', count: 32 },
  { label: 'settlement timing', count: 27 },
  { label: 'first-home grant', count: 24 },
  { label: 'rental yield', count: 21 },
]

export const SUBURB_SENTIMENT: SuburbSentiment[] = [
  { slug: 'chatswood', positive: 71, neutral: 24, negative: 5 },
  { slug: 'marrickville', positive: 64, neutral: 28, negative: 8 },
  { slug: 'surry-hills', positive: 58, neutral: 32, negative: 10 },
  { slug: 'bondi', positive: 52, neutral: 30, negative: 18 },
  { slug: 'parramatta', positive: 49, neutral: 38, negative: 13 },
]

export const GAP_QUESTIONS: string[] = [
  'Is this property in the school catchment for Marrickville Public?',
  "What's the body corporate fee history for the last three years?",
  'Has the listing price moved since the campaign launched?',
  'How often does this property come up at auction?',
  "What's the actual flood-zone classification, not just 'low risk'?",
  'When does the off-the-plan deposit go on risk?',
  'Which inspector last reported on this address?',
]

export const TRENDING_PHRASES: TrendingPhrase[] = [
  { phrase: 'walk score', weekOverWeekPct: 47 },
  { phrase: 'subdivision potential', weekOverWeekPct: 34 },
  { phrase: 'off-the-plan deposit', weekOverWeekPct: 22 },
  { phrase: 'depreciation schedule', weekOverWeekPct: 18 },
  { phrase: 'side-by-side comparison', weekOverWeekPct: 12 },
]

// ──────────────────────────────────────────────────────────────────────────
// Geographic lens
// ──────────────────────────────────────────────────────────────────────────

export const OD_FLOWS: ODFlow[] = [
  { from: 'surry-hills', to: 'marrickville', sessions: 87 },
  { from: 'bondi', to: 'chatswood', sessions: 62 },
  { from: 'parramatta', to: 'chatswood', sessions: 54 },
  { from: 'surry-hills', to: 'bondi', sessions: 41 },
  { from: 'marrickville', to: 'parramatta', sessions: 28 },
]

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

export function suburbName(slug: SuburbSlug): string {
  return SUBURB_NAMES[slug] ?? slug
}
