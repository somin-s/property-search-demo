'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { CoPilotCardProps } from '@/lib/utils/types'

interface Slot {
  date: Date
  label: string
}

function formatTimeLabel(hour: number, minute: number): string {
  const isPm = hour >= 12
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  const suffix = isPm ? 'pm' : 'am'
  if (minute === 0) return `${h12}${suffix}`
  return `${h12}:${minute.toString().padStart(2, '0')}${suffix}`
}

function formatDayLabel(date: Date): string {
  return date.getDay() === 6 ? 'Sat' : 'Sun'
}

function nextWeekendSlots(now: Date): Slot[] {
  const saturday = new Date(now)
  saturday.setHours(0, 0, 0, 0)
  const dayOfWeek = saturday.getDay()
  const daysUntilSat = (6 - dayOfWeek + 7) % 7
  saturday.setDate(saturday.getDate() + daysUntilSat)

  const sunday = new Date(saturday)
  sunday.setDate(saturday.getDate() + 1)

  const make = (base: Date, hour: number, minute: number): Slot => {
    const d = new Date(base)
    d.setHours(hour, minute, 0, 0)
    return {
      date: d,
      label: `${formatDayLabel(d)} ${formatTimeLabel(hour, minute)}`,
    }
  }

  return [
    make(saturday, 11, 0),
    make(saturday, 14, 0),
    make(sunday, 10, 0),
    make(sunday, 11, 30),
  ]
}

export default function InspectionSlotsCard({ props }: CoPilotCardProps) {
  const listingId = props?.[0]
  const [slots] = useState<Slot[]>(() => nextWeekendSlots(new Date()))
  const [pickedLabel, setPickedLabel] = useState<string | null>(null)

  const confirmation = pickedLabel
    ? `got it — inspection requested for ${pickedLabel.toLowerCase()}${
        listingId ? ` at ${listingId}` : ''
      }.`
    : null

  return (
    <Card size="sm" className="max-w-sm">
      <CardContent>
        {confirmation ? (
          <p className="text-sm text-muted-foreground">{confirmation}</p>
        ) : (
          <>
            <p className="mb-2 text-xs text-muted-foreground">When suits you?</p>
            <div className="flex flex-wrap gap-1.5">
              {slots.map((slot) => (
                <Button
                  key={slot.label}
                  variant="outline"
                  size="sm"
                  onClick={() => setPickedLabel(slot.label)}
                >
                  {slot.label}
                </Button>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
