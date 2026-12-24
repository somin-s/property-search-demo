'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useJourney } from '@/contexts/JourneyContext'
import type { CoPilotCardProps, CoPilotProfile } from '@/lib/utils/types'

type BuyerType = NonNullable<CoPilotProfile['buyerType']>

const OPTIONS: { label: string; value: BuyerType }[] = [
  { label: 'Owner-occupier', value: 'owner-occupier' },
  { label: 'Investor', value: 'investor' },
  { label: 'First-home buyer', value: 'first-home' },
  { label: 'Upgrader', value: 'upgrader' },
]

export default function BuyerTypeCard({}: CoPilotCardProps) {
  const { updateProfile } = useJourney()
  const [selected, setSelected] = useState<BuyerType | null>(null)

  const handleSelect = (option: { label: string; value: BuyerType }) => {
    if (selected) return
    setSelected(option.value)
    updateProfile({ buyerType: option.value })
  }

  const confirmationLabel =
    selected && OPTIONS.find((o) => o.value === selected)?.label.toLowerCase()

  return (
    <Card size="sm" className="max-w-sm">
      <CardHeader>
        <CardTitle>Which buyer are you?</CardTitle>
      </CardHeader>
      <CardContent>
        {selected ? (
          <p
            className="text-sm text-muted-foreground"
            aria-live="polite"
          >
            got it — {confirmationLabel}.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {OPTIONS.map((option) => (
              <Button
                key={option.value}
                variant="outline"
                size="sm"
                className="h-auto whitespace-normal py-2 text-center leading-tight"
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
