import { NextRequest, NextResponse } from 'next/server'
import { getListingById } from '@/lib/data/listings'
import { seedOffersForListing, getOffersForListing, createOffer, isListingLocked } from '@/lib/data/offers'
import { computeCredibilityScore } from '@/lib/utils/credibility'
import type { Offer } from '@/lib/utils/types'

// GET /api/offers?listing=[id]
// Seeds 3 demo offers on first access, then returns all offers for the listing.
export async function GET(req: NextRequest) {
  const listingId = req.nextUrl.searchParams.get('listing')
  if (!listingId) return NextResponse.json({ error: 'listing param required' }, { status: 400 })

  const listing = await getListingById(listingId)
  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 })

  seedOffersForListing(listingId, listing.price)
  return NextResponse.json(getOffersForListing(listingId))
}

// POST /api/offers
// Body: { listingId, price, depositPct, settlementDays, conditions, badges }
export async function POST(req: NextRequest) {
  let body: Partial<Offer> & { listingId?: string } = {}
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!body.listingId || !body.price) {
    return NextResponse.json({ error: 'listingId and price are required' }, { status: 400 })
  }

  if (isListingLocked(body.listingId)) {
    return NextResponse.json(
      { error: 'This listing already has an accepted offer and is no longer accepting new offers.' },
      { status: 409 },
    )
  }

  const badges = body.badges ?? []
  const conditions = body.conditions ?? []
  const score = computeCredibilityScore(badges, conditions)

  const offer: Offer = {
    id: `offer-${body.listingId}-${Date.now()}`,
    listingId: body.listingId,
    buyerId: 'demo-buyer',
    buyerAlias: 'You',
    price: body.price,
    depositPct: body.depositPct ?? 10,
    settlementDays: body.settlementDays ?? 42,
    conditions,
    status: 'active',
    credibilityScore: score,
    badges,
    createdAt: new Date().toISOString(),
    history: [{ type: 'submitted', at: new Date().toISOString(), by: 'buyer' }],
  }

  return NextResponse.json(createOffer(offer))
}
