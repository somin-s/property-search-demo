'use client'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useJourney } from '@/contexts/JourneyContext'
import { HOUSING_CATEGORY_LABELS } from '@/lib/utils/constants'
import type { CoPilotProfile } from '@/lib/utils/types'

interface ProfileDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const BUYER_TYPE_LABEL: Record<NonNullable<CoPilotProfile['buyerType']>, string> = {
  'first-home': 'First-home buyer',
  'owner-occupier': 'Owner-occupier',
  investor: 'Investor',
  upgrader: 'Upgrader',
}

const HOUSEHOLD_LABEL: Record<NonNullable<CoPilotProfile['household']>, string> = {
  solo: 'Solo',
  couple: 'Couple',
  family: 'Family with kids',
  multigen: 'Multi-generational household',
}

const LIFESTYLE_LABEL: Record<
  NonNullable<CoPilotProfile['lifestyleRank']>[number],
  string
> = {
  cafes: 'cafés',
  schools: 'schools',
  commute: 'commute',
  parks: 'parks',
  beach: 'beach',
  quiet: 'quiet',
}

const SCHOOL_STAGE_LABEL: Record<
  NonNullable<CoPilotProfile['kids']>[number]['schoolStage'],
  string
> = {
  preschool: 'preschool',
  primary: 'primary',
  secondary: 'secondary',
}

function formatBudget(budget: NonNullable<CoPilotProfile['budget']>): string {
  const fmt = (value: number) => {
    if (value >= 1_000_000) {
      const millions = value / 1_000_000
      const trimmed = millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1)
      return `$${trimmed}M`
    }
    if (value >= 1000) {
      return `$${Math.round(value / 1000)}k`
    }
    return `$${value}`
  }
  const range = `${fmt(budget.min)} to ${fmt(budget.max)}`
  return budget.includesStampDuty ? `${range}, including stamp duty` : range
}

function formatKids(kids: NonNullable<CoPilotProfile['kids']>): string {
  if (kids.length === 0) return ''
  const counts: Record<string, number> = {}
  for (const kid of kids) {
    counts[kid.schoolStage] = (counts[kid.schoolStage] ?? 0) + 1
  }
  const parts = Object.entries(counts).map(([stage, count]) => {
    const noun = count === 1 ? 'kid' : 'kids'
    return `${count} ${noun} in ${SCHOOL_STAGE_LABEL[stage as keyof typeof SCHOOL_STAGE_LABEL]}`
  })
  return parts.join(', ')
}

function formatLifestyle(rank: NonNullable<CoPilotProfile['lifestyleRank']>): string {
  return rank
    .slice(0, 3)
    .map((key) => LIFESTYLE_LABEL[key])
    .join(', ')
}

interface Row {
  label: string
  value: string
}

function buildRows(profile: CoPilotProfile): Row[] {
  const rows: Row[] = []
  if (profile.buyerType) {
    rows.push({ label: 'Buyer type', value: BUYER_TYPE_LABEL[profile.buyerType] })
  }
  if (profile.housingCategory) {
    rows.push({
      label: 'Looking for',
      value: HOUSING_CATEGORY_LABELS[profile.housingCategory],
    })
  }
  if (profile.household) {
    rows.push({ label: 'Household', value: HOUSEHOLD_LABEL[profile.household] })
  }
  if (profile.kids && profile.kids.length > 0) {
    const kidsText = formatKids(profile.kids)
    if (kidsText) rows.push({ label: 'Kids', value: kidsText })
  }
  if (profile.budget) {
    rows.push({ label: 'Budget', value: formatBudget(profile.budget) })
  }
  if (profile.lifestyleRank && profile.lifestyleRank.length > 0) {
    rows.push({
      label: 'Lifestyle priorities',
      value: formatLifestyle(profile.lifestyleRank),
    })
  }
  return rows
}

export default function ProfileDrawer({ open, onOpenChange }: ProfileDrawerProps) {
  const { profile, resetProfile } = useJourney()
  const rows = buildRows(profile)

  const handleReset = () => {
    resetProfile()
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Here&apos;s what I know about you</SheetTitle>
          <SheetDescription>
            Captured locally on this browser. Cleared on refresh.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing yet — use the cards in chat to share your preferences.
            </p>
          ) : (
            <dl className="flex flex-col gap-3">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-0.5 border-b border-border pb-3 last:border-b-0 last:pb-0"
                >
                  <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {row.label}
                  </dt>
                  <dd className="text-sm text-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="mt-auto border-t border-border p-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={rows.length === 0}
            className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            Clear what you&apos;ve shared
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
