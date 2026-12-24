'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useJourney } from '@/contexts/JourneyContext'
import type { CoPilotCardProps, CoPilotProfile } from '@/lib/utils/types'

type Count = 1 | 2 | 3 | 4
type Stage = 'preschool' | 'primary' | 'secondary'

type Kid = NonNullable<CoPilotProfile['kids']>[number]

const COUNT_OPTIONS: { value: Count; label: string }[] = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4+' },
]

const STAGE_OPTIONS: { value: Stage; label: string; age: number }[] = [
  { value: 'preschool', label: 'Preschool', age: 4 },
  { value: 'primary', label: 'Primary', age: 8 },
  { value: 'secondary', label: 'Secondary', age: 14 },
]

function buildKids(count: Count, stage: Stage): Kid[] {
  const match = STAGE_OPTIONS.find((opt) => opt.value === stage)
  const age = match ? match.age : 8
  return Array.from({ length: count }, () => ({ age, schoolStage: stage }))
}

export default function KidsDetailCard({}: CoPilotCardProps) {
  const { updateProfile } = useJourney()
  const [count, setCount] = useState<Count | null>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [confirmation, setConfirmation] = useState('')

  function handleCount(next: Count) {
    if (submitted) return
    setCount(next)
  }

  function handleStage(next: Stage) {
    if (submitted) return
    setStage(next)
  }

  function handleConfirm() {
    if (submitted || count === null || stage === null) return
    const kids = buildKids(count, stage)
    updateProfile({ kids })
    const stageLabel = STAGE_OPTIONS.find((opt) => opt.value === stage)?.label.toLowerCase() ?? stage
    const noun = count === 1 ? 'kid' : 'kids'
    setConfirmation(`got it — ${count}${count === 4 ? '+' : ''} ${noun} in ${stageLabel}.`)
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <Card size="sm" className="max-w-sm">
        <CardContent>
          <p className="text-sm text-muted-foreground">{confirmation}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card size="sm" className="max-w-sm">
      <CardHeader>
        <CardTitle>Tell me about the kids</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-muted-foreground">How many?</p>
          <div className="flex flex-wrap gap-1.5">
            {COUNT_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={count === opt.value ? 'default' : 'outline'}
                onClick={() => handleCount(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        {count !== null ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs text-muted-foreground">Eldest age range</p>
            <div className="flex flex-wrap gap-1.5">
              {STAGE_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  size="sm"
                  variant={stage === opt.value ? 'default' : 'outline'}
                  onClick={() => handleStage(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        {count !== null && stage !== null ? (
          <Button size="sm" onClick={handleConfirm} className="self-start">
            Confirm
          </Button>
        ) : null}
      </CardContent>
    </Card>
  )
}
