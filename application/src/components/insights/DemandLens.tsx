'use client'

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Card, CardContent } from '@/components/ui/card'
import {
  SEARCH_VOLUME,
  SESSIONS_THIS_WEEK,
  TOP_PRICE_BAND,
  TOP_SEARCHED_SUBURB,
  ZERO_MATCH_PCT,
  getSuburbDemand,
  suburbName,
} from '@/lib/data/insights'
import { SUBURBS, SUBURB_NAMES, type SuburbSlug } from '@/lib/utils/constants'

interface KpiCardProps {
  label: string
  value: string
}

function KpiCard({ label, value }: KpiCardProps) {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-2xl font-semibold leading-tight">{value}</span>
      </CardContent>
    </Card>
  )
}

const SUBURB_STROKE: Record<SuburbSlug, string> = {
  'surry-hills': 'var(--chart-1)',
  marrickville: 'var(--chart-2)',
  bondi: 'var(--chart-3)',
  parramatta: 'var(--chart-4)',
  chatswood: 'var(--chart-5)',
}

interface ChartRow {
  date: string
  'surry-hills': number
  marrickville: number
  bondi: number
  parramatta: number
  chatswood: number
}

function buildChartData(): ChartRow[] {
  const byDate = new Map<string, ChartRow>()
  for (const point of SEARCH_VOLUME) {
    let row = byDate.get(point.date)
    if (!row) {
      row = {
        date: point.date,
        'surry-hills': 0,
        marrickville: 0,
        bondi: 0,
        parramatta: 0,
        chatswood: 0,
      }
      byDate.set(point.date, row)
    }
    row[point.suburb] = point.searches
  }
  return Array.from(byDate.values()).sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  )
}

function formatTickDate(value: string): string {
  const d = new Date(value)
  return d.toLocaleDateString('en-AU', { day: '2-digit', month: 'short' })
}

export default function DemandLens() {
  const chartData = buildChartData()
  const demandRows = getSuburbDemand()

  return (
    <div className="flex flex-col gap-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard
          label="Sessions this week"
          value={SESSIONS_THIS_WEEK.toLocaleString('en-AU')}
        />
        <KpiCard
          label="Top-searched suburb"
          value={suburbName(TOP_SEARCHED_SUBURB)}
        />
        <KpiCard label="Top price band" value={TOP_PRICE_BAND} />
        <KpiCard
          label="% zero-match searches"
          value={`${ZERO_MATCH_PCT}%`}
        />
      </div>

      {/* Time-series chart */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
        <h3 className="text-sm font-medium text-foreground">
          30-day search volume by suburb
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 16, bottom: 4, left: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="date"
              tickFormatter={formatTickDate}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              width={36}
            />
            <Tooltip
              labelFormatter={(label) =>
                typeof label === 'string' ? formatTickDate(label) : ''
              }
              contentStyle={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {SUBURBS.map((slug) => (
              <Line
                key={slug}
                type="monotone"
                dataKey={slug}
                name={SUBURB_NAMES[slug]}
                stroke={SUBURB_STROKE[slug]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Latent-demand table */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
        <h3 className="text-sm font-medium text-foreground">
          Latent demand — searches per listing
        </h3>
        <div className="overflow-hidden rounded-md border border-border">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-muted/40">
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Suburb
                </th>
                <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Searches (last 7 days)
                </th>
                <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Listings available
                </th>
                <th className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Demand ratio
                </th>
              </tr>
            </thead>
            <tbody>
              {demandRows.map((row, index) => (
                <tr
                  key={row.slug}
                  className={
                    index === 0
                      ? 'border-t border-border bg-primary/5'
                      : 'border-t border-border'
                  }
                >
                  <td className="px-4 py-2 text-sm font-medium text-foreground">
                    {suburbName(row.slug)}
                  </td>
                  <td className="px-4 py-2 text-right text-sm text-foreground">
                    {row.searches.toLocaleString('en-AU')}
                  </td>
                  <td className="px-4 py-2 text-right text-sm text-foreground">
                    {row.listings.toLocaleString('en-AU')}
                  </td>
                  <td className="px-4 py-2 text-right text-sm font-semibold text-foreground">
                    {row.ratio.toFixed(1)}×
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
