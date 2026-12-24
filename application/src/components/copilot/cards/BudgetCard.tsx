'use client'

import { useState } from 'react'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useJourney } from '@/contexts/JourneyContext'
import type { CoPilotCardProps } from '@/lib/utils/types'

const MIN_BUDGET = 500_000
const MAX_BUDGET = 5_000_000
const STEP = 50_000

const DEFAULT_MIN = 800_000
const DEFAULT_MAX = 1_500_000

function formatPrice(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000
    const rounded = Math.round(m * 10) / 10
    return `$${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}M`
  }
  return `$${Math.round(n / 1_000)}k`
}

export default function BudgetCard({}: CoPilotCardProps) {
  const { updateProfile } = useJourney()
  const [range, setRange] = useState<[number, number]>([DEFAULT_MIN, DEFAULT_MAX])
  const [includesStampDuty, setIncludesStampDuty] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const [min, max] = range

  const handleConfirm = () => {
    setSubmitted(true)
    updateProfile({ budget: { min, max, includesStampDuty } })
  }

  if (submitted) {
    return (
      <Card className="max-w-sm" size="sm">
        <CardContent className="text-sm text-muted-foreground">
          got it — {formatPrice(min)} to {formatPrice(max)},{' '}
          {includesStampDuty ? 'including' : 'excluding'} stamp duty.
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="max-w-sm" size="sm">
      <CardHeader>
        <CardTitle>What&apos;s your budget?</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between text-sm font-medium text-foreground">
            <span>{formatPrice(min)}</span>
            <span>{formatPrice(max)}</span>
          </div>
          <Slider
            value={range}
            onValueChange={(value) => {
              if (Array.isArray(value) && value.length === 2) {
                setRange([value[0], value[1]])
              }
            }}
            min={MIN_BUDGET}
            max={MAX_BUDGET}
            step={STEP}
            minStepsBetweenValues={1}
            aria-label="Budget range"
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{formatPrice(MIN_BUDGET)}</span>
            <span>{formatPrice(MAX_BUDGET)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="budget-stamp-duty" className="text-sm text-foreground">
            Include stamp duty?
          </Label>
          <Button
            id="budget-stamp-duty"
            type="button"
            size="sm"
            variant={includesStampDuty ? 'default' : 'outline'}
            aria-pressed={includesStampDuty}
            onClick={() => setIncludesStampDuty((v) => !v)}
            className="rounded-full px-3"
          >
            {includesStampDuty ? 'Yes' : 'No'}
          </Button>
        </div>

        <Button type="button" onClick={handleConfirm} className="w-full">
          Confirm budget
        </Button>
      </CardContent>
    </Card>
  )
}
