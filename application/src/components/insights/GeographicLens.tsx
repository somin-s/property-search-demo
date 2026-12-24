'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { Card } from '@/components/ui/card'
import { getSuburb } from '@/lib/data/suburbs'
import {
  OD_FLOWS,
  getSuburbDemand,
  suburbName,
  type SuburbDemand,
} from '@/lib/data/insights'
import type { SuburbSlug } from '@/lib/utils/constants'

type CoordMap = Partial<Record<SuburbSlug, [number, number]>>

const SYDNEY_CENTER: [number, number] = [151.21, -33.87]
const SYDNEY_ZOOM = 10.5

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function markerRadius(searches: number): number {
  // Heuristic chosen so the 5 demo suburbs span a visible range without
  // overlapping each other on the map.
  return clamp(Math.sqrt(searches) * 0.6, 14, 36)
}

function lineWidth(sessions: number): number {
  return clamp(Math.sqrt(sessions) * 0.4, 1.5, 5)
}

function buildFlowsGeoJson(
  coords: CoordMap
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = []
  for (const flow of OD_FLOWS) {
    const fromCoord = coords[flow.from]
    const toCoord = coords[flow.to]
    if (!fromCoord || !toCoord) continue
    features.push({
      type: 'Feature',
      properties: {
        id: `${flow.from}-${flow.to}`,
        sessions: flow.sessions,
        width: lineWidth(flow.sessions),
      },
      geometry: {
        type: 'LineString',
        coordinates: [fromCoord, toCoord],
      },
    })
  }
  return { type: 'FeatureCollection', features }
}

export default function GeographicLens() {
  const demand = getSuburbDemand()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN

  const [coords, setCoords] = useState<CoordMap>({})
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all(demand.map((d) => getSuburb(d.slug)))
      .then((results) => {
        if (cancelled) return
        const map: CoordMap = {}
        results.forEach((s, i) => {
          if (s) map[demand[i].slug] = s.coordinates
        })
        setCoords(map)
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true)
      })
    return () => {
      cancelled = true
    }
    // demand is recomputed each render but content is stable; suppress dep churn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!token || unavailable) return
    if (!containerRef.current || mapRef.current) return
    if (Object.keys(coords).length === 0) return

    mapboxgl.accessToken = token

    let map: mapboxgl.Map
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center: SYDNEY_CENTER,
        zoom: SYDNEY_ZOOM,
        interactive: true,
      })
    } catch {
      queueMicrotask(() => setUnavailable(true))
      return
    }

    mapRef.current = map
    // Note: not registering map.on('error', …) globally — Mapbox emits
    // recoverable errors (failed tiles, paint-spec quirks) that should not
    // tear down the whole map. Real init failure is caught by the try/catch
    // around `new mapboxgl.Map(…)` above.
    map.addControl(new mapboxgl.NavigationControl(), 'top-right')

    // Demand-density markers per suburb.
    for (const entry of demand) {
      const coord = coords[entry.slug]
      if (!coord) continue
      const radius = markerRadius(entry.searches)
      const el = document.createElement('div')
      el.style.width = `${radius * 2}px`
      el.style.height = `${radius * 2}px`
      el.style.borderRadius = '9999px'
      el.style.background = 'var(--primary)'
      el.style.opacity = '0.5'
      el.style.border = '2px solid var(--background)'
      el.style.boxSizing = 'border-box'
      el.style.cursor = 'default'
      el.title = `${suburbName(entry.slug)} — ${entry.searches.toLocaleString()} searches (7d)`
      new mapboxgl.Marker({ element: el }).setLngLat(coord).addTo(map)
    }

    // Origin → destination flow lines.
    // Pre-resolve `--accent` from CSS — Mapbox paint specs don't accept
    // raw `var(--…)`, so we read the computed value once and pass the hex.
    const accentColor =
      getComputedStyle(document.documentElement)
        .getPropertyValue('--accent')
        .trim() || 'rgba(220, 140, 60, 0.65)'

    map.on('load', () => {
      const data = buildFlowsGeoJson(coords)
      if (data.features.length === 0) return
      try {
        map.addSource('od-flows', { type: 'geojson', data })
        map.addLayer({
          id: 'od-flows-line',
          type: 'line',
          source: 'od-flows',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': accentColor,
            'line-width': ['get', 'width'],
            'line-opacity': 0.65,
          },
        })
      } catch {
        // Last-ditch: leave map without flow lines rather than tearing down.
      }
    })

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [coords, demand, token, unavailable])

  const showMap = Boolean(token) && !unavailable

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-sm font-medium text-foreground">
          Sydney demand map
        </h2>
        <p className="text-xs text-muted-foreground">
          Circle radius = chat mentions + searches. Lines = top buyer-flow
          patterns.
        </p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row">
        {showMap ? (
          <div
            ref={containerRef}
            className="h-[480px] w-full overflow-hidden rounded-lg border border-border bg-muted md:w-[640px] md:shrink-0"
          />
        ) : (
          <div className="flex h-[480px] w-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 px-6 text-center md:w-[640px] md:shrink-0">
            <p className="text-sm font-medium text-foreground">Map unavailable</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Add NEXT_PUBLIC_MAPBOX_TOKEN to .env.local to render the demand
              map. Per-suburb summary remains usable.
            </p>
          </div>
        )}

        <ul className="flex flex-1 flex-col gap-2">
          {demand.map((d, i) => (
            <DemandRow key={d.slug} demand={d} highlight={i === 0} />
          ))}
        </ul>
      </div>
    </section>
  )
}

function DemandRow({
  demand,
  highlight,
}: {
  demand: SuburbDemand
  highlight: boolean
}) {
  return (
    <Card
      size="sm"
      className={
        highlight
          ? 'border border-primary/40 bg-primary/5'
          : 'border border-border'
      }
    >
      <div className="flex items-center justify-between gap-3 px-3">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground">
            {suburbName(demand.slug)}
          </span>
          <span className="text-xs text-muted-foreground">
            {demand.searches.toLocaleString()} searches · {demand.listings}{' '}
            listings
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-sm font-semibold text-foreground">
            {demand.ratio}×
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            demand
          </span>
        </div>
      </div>
    </Card>
  )
}
