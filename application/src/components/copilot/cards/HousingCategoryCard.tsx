'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useJourney } from '@/contexts/JourneyContext'
import type { CoPilotCardProps, CoPilotProfile } from '@/lib/utils/types'

type HousingCategoryValue = NonNullable<CoPilotProfile['housingCategory']>
type OptionValue = HousingCategoryValue | 'standard'

type Option = {
  label: string
  value: OptionValue
  confirmation: string
}

const OPTIONS: Option[] = [
  {
    label: 'Standard search',
    value: 'standard',
    confirmation: 'got it — standard search.',
  },
  {
    label: 'Retirement / downsizing',
    value: 'retirement',
    confirmation: 'got it — retirement.',
  },
  {
    label: 'Brand new / off-the-plan',
    value: 'new-build',
    confirmation: 'got it — brand new homes.',
  },
  {
    label: 'Rural / lifestyle',
    value: 'rural',
    confirmation: 'got it — rural & lifestyle.',
  },
]

export default function HousingCategoryCard({}: CoPilotCardProps) {
  const { updateProfile } = useJourney()
  const [selected, setSelected] = useState<Option | null>(null)

  const handleSelect = (option: Option) => {
    if (selected) return
    setSelected(option)
    if (option.value === 'standard') {
      updateProfile({ housingCategory: undefined })
    } else {
      updateProfile({ housingCategory: option.value })
    }
  }

  return (
    <Card size="sm" className="max-w-sm">
      <CardHeader>
        <CardTitle>What kind of home are you looking for?</CardTitle>
      </CardHeader>
      <CardContent>
        {selected ? (
          <p
            className="text-sm text-muted-foreground"
            aria-live="polite"
          >
            {selected.confirmation}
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
