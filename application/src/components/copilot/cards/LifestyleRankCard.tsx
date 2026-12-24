'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useJourney } from '@/contexts/JourneyContext'
import { cn } from '@/lib/utils'
import type { CoPilotCardProps, CoPilotProfile } from '@/lib/utils/types'

type LifestyleToken = NonNullable<CoPilotProfile['lifestyleRank']>[number]

const ITEMS: { token: LifestyleToken; label: string }[] = [
  { token: 'cafes', label: 'Cafés' },
  { token: 'schools', label: 'Schools' },
  { token: 'commute', label: 'Commute' },
  { token: 'parks', label: 'Parks' },
  { token: 'beach', label: 'Beach' },
  { token: 'quiet', label: 'Quiet' },
]

const LABEL_BY_TOKEN: Record<LifestyleToken, string> = {
  cafes: 'cafés',
  schools: 'schools',
  commute: 'commute',
  parks: 'parks',
  beach: 'beach',
  quiet: 'quiet',
}

export default function LifestyleRankCard({}: CoPilotCardProps) {
  const { updateProfile } = useJourney()
  const [order, setOrder] = useState<LifestyleToken[]>([])
  const [submitted, setSubmitted] = useState<LifestyleToken[] | null>(null)

  const rankByToken = useMemo(() => {
    const map = new Map<LifestyleToken, number>()
    order.forEach((t, i) => map.set(t, i + 1))
    return map
  }, [order])

  const pick = (token: LifestyleToken) => {
    if (submitted) return
    if (rankByToken.has(token)) return
    setOrder((prev) => (prev.length >= ITEMS.length ? prev : [...prev, token]))
  }

  const reset = () => {
    if (submitted) return
    setOrder([])
  }

  const done = () => {
    if (submitted) return
    updateProfile({ lifestyleRank: order })
    setSubmitted(order)
  }

  if (submitted) {
    const top = submitted.slice(0, 3).map((t) => LABEL_BY_TOKEN[t])
    const message =
      top.length === 0
        ? 'got it — skipped lifestyle ranking.'
        : `got it — ${top.join(', ')} lead the list.`
    return (
      <Card size="sm" className="max-w-sm">
        <CardContent>
          <p className="text-sm text-muted-foreground">{message}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card size="sm" className="max-w-sm">
      <CardHeader>
        <CardTitle>Drag-rank these in priority order</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="text-xs text-muted-foreground">
          Tap items in your preferred priority order. First tap is your top pick.
        </p>
        <ul className="flex flex-col gap-1.5">
          {ITEMS.map(({ token, label }) => {
            const rank = rankByToken.get(token)
            const isRanked = rank !== undefined
            return (
              <li key={token}>
                <button
                  type="button"
                  onClick={() => pick(token)}
                  disabled={isRanked}
                  aria-label={isRanked ? `${label} ranked ${rank}` : `Rank ${label}`}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors',
                    isRanked
                      ? 'border-primary/30 bg-primary/5 text-foreground'
                      : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted'
                  )}
                >
                  <span>{label}</span>
                  {isRanked ? (
                    <Badge variant="default" className="h-5 min-w-5 px-1.5">
                      {rank}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">tap to rank</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="mt-2 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={order.length === 0}
          >
            Reset
          </Button>
          <Button type="button" size="sm" onClick={done}>
            Done with my ranking
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
