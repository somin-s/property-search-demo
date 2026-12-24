'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Bed, Bath, Car } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { SUBURB_NAMES, type SuburbSlug } from '@/lib/utils/constants'
import listingsData from '@/data/listings.json'
import type { CoPilotCardProps, Listing } from '@/lib/utils/types'

const ALL_LISTINGS = listingsData as unknown as Listing[]
const MAX_TILES = 4

function resolveListings(ids?: string[]): Listing[] {
  if (ids && ids.length > 0) {
    const matched = ids
      .map((id) => ALL_LISTINGS.find((l) => l.id === id))
      .filter((l): l is Listing => Boolean(l))
    if (matched.length > 0) {
      return matched.slice(0, MAX_TILES)
    }
  }
  return ALL_LISTINGS.slice(0, 3)
}

export default function PropertyCarouselCard({ props }: CoPilotCardProps) {
  const listings = resolveListings(props)

  if (listings.length === 0) {
    return (
      <Card className="max-w-sm" size="sm">
        <CardContent>
          <p className="text-xs text-muted-foreground">No matches yet.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="max-w-sm" size="sm">
      <CardContent>
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
          {listings.map((listing) => {
            const heroImage = listing.images[0]
            const suburbName =
              SUBURB_NAMES[listing.suburb as SuburbSlug] ?? listing.address.suburb
            return (
              <Link
                key={listing.id}
                href={`/listing/${listing.slug}`}
                className="group flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-lg ring-1 ring-foreground/10 transition-colors hover:ring-primary/40"
              >
                <div className="relative h-28 w-full overflow-hidden bg-muted">
                  <Image
                    src={heroImage}
                    alt={listing.address.street}
                    width={176}
                    height={112}
                    sizes="176px"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    unoptimized
                  />
                </div>
                <div className="flex flex-col gap-1 p-2">
                  <span className="text-sm font-semibold text-foreground">
                    {listing.priceDisplay}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Bed className="h-3 w-3" />
                      {listing.beds}
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-3 w-3" />
                      {listing.baths}
                    </span>
                    <span className="flex items-center gap-1">
                      <Car className="h-3 w-3" />
                      {listing.parking}
                    </span>
                  </div>
                  <span className="truncate text-xs text-muted-foreground">{suburbName}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
