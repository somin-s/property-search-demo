'use client'

import Image from 'next/image'
import { useState } from 'react'
import {
  ArrowUpRight,
  Banknote,
  FileSignature,
  ShieldCheck,
  Umbrella,
  type LucideIcon,
} from 'lucide-react'
import { getServicesBySlug } from '@/lib/data/external-services'
import type { ExternalService } from '@/lib/utils/types'

interface RecommendationRailProps {
  slugs: string[]
}

const FALLBACK_ICONS: Record<string, LucideIcon> = {
  Banknote,
  ShieldCheck,
  FileSignature,
  Umbrella,
}

const MAX_TILES = 3

function ServiceTile({ service }: { service: ExternalService }) {
  const [imageError, setImageError] = useState(false)
  const FallbackIcon = FALLBACK_ICONS[service.iconFallback] ?? Banknote
  const showFallback = imageError || !service.logoPath

  return (
    <a
      href={service.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex min-h-[88px] w-44 flex-col gap-1 rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:border-primary/40 hover:bg-muted hover:shadow-sm"
    >
      <div className="flex items-start gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center text-muted-foreground">
          {showFallback ? (
            <FallbackIcon className="h-5 w-5" />
          ) : (
            <Image
              src={service.logoPath}
              alt=""
              width={24}
              height={24}
              unoptimized
              onError={() => setImageError(true)}
              className="h-6 w-6 object-contain"
            />
          )}
        </span>
        <span className="line-clamp-2 text-sm font-semibold leading-tight text-foreground">
          {service.name}
        </span>
      </div>
      <p className="mt-auto line-clamp-1 pr-4 text-xs text-muted-foreground">
        {service.tagline}
      </p>
      <ArrowUpRight
        className="absolute right-2 bottom-2 h-3 w-3 text-muted-foreground"
        aria-hidden="true"
      />
    </a>
  )
}

export default function RecommendationRail({ slugs }: RecommendationRailProps) {
  if (!slugs || slugs.length === 0) {
    return null
  }

  const services = getServicesBySlug(slugs).slice(0, MAX_TILES)

  if (services.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">You might also need</p>
      <div className="flex flex-wrap gap-2">
        {services.map((service) => (
          <ServiceTile key={service.slug} service={service} />
        ))}
      </div>
    </div>
  )
}
