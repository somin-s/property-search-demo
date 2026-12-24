'use client'

import { TrendingDown, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  BUYER_COHORTS,
  COHORT_BY_WEEK,
  FUNNEL_STAGES,
  type BuyerCohort,
} from '@/lib/data/insights'

// Stable colour-per-cohort mapping. Uses chart tokens defined in globals.css.
const COHORT_COLOR: Record<BuyerCohort, string> = {
  'first-home': 'var(--chart-1)',
  investor: 'var(--chart-2)',
  upgrader: 'var(--chart-3)',
  'owner-occupier': 'var(--chart-4)',
}

// Render order for stacked bars + legend — keeps the visual narrative stable
// regardless of how the cohort cards are sorted by impact.
const COHORT_ORDER: BuyerCohort[] = [
  'first-home',
  'investor',
  'upgrader',
  'owner-occupier',
]

const COHORT_LABEL: Record<BuyerCohort, string> = {
  'first-home': 'First-home buyer',
  investor: 'Investor',
  upgrader: 'Upgrader',
  'owner-occupier': 'Owner-occupier',
}

function formatPct(pct: number): string {
  const sign = pct > 0 ? '+' : ''
  return `${sign}${pct}%`
}

export default function BuyersLens() {
  const funnelTop = FUNNEL_STAGES[0]?.count ?? 1

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Cohort cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {BUYER_COHORTS.map((cohort) => {
          const positive = cohort.weekOverWeekPct >= 0
          const Icon = positive ? TrendingUp : TrendingDown
          return (
            <Card key={cohort.cohort} size="sm">
              <CardContent className="flex flex-col gap-2">
                <div className="text-xs text-muted-foreground">
                  {cohort.label}
                </div>
                <div className="text-2xl font-semibold text-foreground">
                  {cohort.count.toLocaleString('en-AU')}
                </div>
                <Badge
                  variant={positive ? 'default' : 'destructive'}
                  className="self-start"
                >
                  <Icon aria-hidden />
                  {formatPct(cohort.weekOverWeekPct)} WoW
                </Badge>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 2. Cohort by week — stacked bar chart */}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-foreground">
          Buyer cohorts — last 4 weeks
        </h3>
        <div className="rounded-lg border border-border bg-card p-4">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={COHORT_BY_WEEK}
              margin={{ top: 8, right: 12, bottom: 4, left: -12 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="week"
                tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                contentStyle={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  fontSize: 12,
                  color: 'var(--foreground)',
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              />
              {COHORT_ORDER.map((cohort) => (
                <Bar
                  key={cohort}
                  dataKey={cohort}
                  name={COHORT_LABEL[cohort]}
                  stackId="cohorts"
                  fill={COHORT_COLOR[cohort]}
                  radius={[0, 0, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. Funnel — 5 stages with drop-off cliffs */}
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-foreground">Journey funnel</h3>
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
          {FUNNEL_STAGES.map((stage, index) => {
            const widthPct = Math.max(
              4,
              (stage.count / funnelTop) * 100,
            )
            const next = FUNNEL_STAGES[index + 1]
            const dropoff =
              next && stage.count > 0
                ? Math.round((1 - next.count / stage.count) * 100)
                : null
            return (
              <div key={stage.stage} className="flex flex-col gap-1">
                <div className="grid grid-cols-[10rem_1fr_5rem] items-center gap-3">
                  <div className="text-sm font-medium text-foreground">
                    {stage.label}
                  </div>
                  <div className="h-8 w-full rounded bg-muted/60">
                    <div
                      className="h-8 rounded bg-primary/20"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="text-right text-sm tabular-nums text-foreground">
                    {stage.count.toLocaleString('en-AU')}
                  </div>
                </div>
                {dropoff !== null && next ? (
                  <div className="pl-[10.75rem] text-xs text-muted-foreground">
                    -{dropoff}% drop to {next.label.toLowerCase()}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
