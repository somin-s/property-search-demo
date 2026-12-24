'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useJourney } from '@/contexts/JourneyContext'
import type { CoPilotCardProps, CoPilotProfile } from '@/lib/utils/types'

type Household = NonNullable<CoPilotProfile['household']>

interface Option {
  label: string
  value: Household
}

const OPTIONS: Option[] = [
  { label: 'Just me', value: 'solo' },
  { label: 'Couple', value: 'couple' },
  { label: 'Family with kids', value: 'family' },
  { label: 'Multi-gen', value: 'multigen' },
]

export default function HouseholdQuizCard({}: CoPilotCardProps) {
  const { updateProfile } = useJourney()
  const [selected, setSelected] = useState<Household | null>(null)

  function handleSelect(option: Option) {
    if (selected) return
    setSelected(option.value)
    updateProfile({ household: option.value })
  }

  const confirmation =
    selected !== null
      ? `got it — ${OPTIONS.find((o) => o.value === selected)?.label.toLowerCase() ?? selected}.`
      : null

  return (
    <Card size="sm" className="w-72">
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm font-medium text-foreground">
          Who&apos;s the home for?
        </p>

        {confirmation ? (
          <p
            role="status"
            aria-live="polite"
            className="text-sm text-muted-foreground"
          >
            {confirmation}
          </p>
        ) : (
          <div
            role="group"
            aria-label="Household type"
            className="grid grid-cols-2 gap-2"
          >
            {OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant="outline"
                size="sm"
                className="h-auto whitespace-normal py-2 text-xs"
                onClick={() => handleSelect(option)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
