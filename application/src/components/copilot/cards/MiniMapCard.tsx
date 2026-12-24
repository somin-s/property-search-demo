'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { getSuburb } from '@/lib/data/suburbs'
import type { CoPilotCardProps, Suburb } from '@/lib/utils/types'

const VALID_SLUGS = [
  'surry-hills',
  'marrickville',
  'bondi',
  'parramatta',
  'chatswood',
] as const

const DEFAULT_SLUG = 'marrickville'

function resolveSlug(raw?: string): string {
  if (!raw) return DEFAULT_SLUG
  const slug = raw.trim().toLowerCase()
  return (VALID_SLUGS as readonly string[]).includes(slug) ? slug : DEFAULT_SLUG
}

function resolveTheme(raw?: string): 'schools' | 'flood' {
  return raw?.trim().toLowerCase() === 'flood' ? 'flood' : 'schools'
}

export default function MiniMapCard({ props }: CoPilotCardProps) {
  const slug = resolveSlug(props?.[0])
  const theme = resolveTheme(props?.[1])

  const [suburb, setSuburb] = useState<Suburb | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN

  useEffect(() => {
    let cancelled = false
    getSuburb(slug)
      .then((s) => {
        if (!cancelled) setSuburb(s)
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  useEffect(() => {
    if (!token || !suburb || !containerRef.current || mapRef.current) return

    mapboxgl.accessToken = token

    let map: mapboxgl.Map
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center: suburb.coordinates,
        zoom: 13.5,
        interactive: false,
        attributionControl: false,
      })
    } catch {
      queueMicrotask(() => setUnavailable(true))
      return
    }

    mapRef.current = map
    map.on('error', () => setUnavailable(true))

    if (theme === 'schools') {
      suburb.schools.forEach((school) => {
        const el = document.createElement('div')
        el.style.width = '8px'
        el.style.height = '8px'
        el.style.borderRadius = '9999px'
        el.style.background = 'var(--primary)'
        el.style.border = '1.5px solid var(--background)'
        el.style.boxShadow = '0 0 0 0.5px var(--border)'
        new mapboxgl.Marker({ element: el })
          .setLngLat(school.coordinates)
          .addTo(map)
      })
    }

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [suburb, theme, token])

  if (!token || unavailable) {
    return <p className="text-xs text-muted-foreground">Map unavailable.</p>
  }

  const captionLabel = theme === 'flood' ? 'Flood zones in' : 'Schools in'
  const caption = suburb
    ? `${captionLabel} ${suburb.name}`
    : `${captionLabel} …`

  return (
    <figure className="flex flex-col gap-1">
      <div
        ref={containerRef}
        className="h-40 w-72 overflow-hidden rounded-md border border-border bg-muted"
      />
      <figcaption className="text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  )
}
