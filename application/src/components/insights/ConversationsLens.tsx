'use client'

import { HelpCircle, TrendingUp } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  GAP_QUESTIONS,
  SUBURB_SENTIMENT,
  TOP_TOPICS,
  TRENDING_PHRASES,
  suburbName,
  type ConversationTopic,
} from '@/lib/data/insights'

// Bin a topic count into one of five visual buckets.
// Larger buckets get bigger type and more padding so the most-discussed
// topics dominate the layout — sized-bubble cloud without a charting lib.
type ChipSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

function chipSize(count: number): ChipSize {
  if (count >= 200) return 'xl'
  if (count >= 150) return 'lg'
  if (count >= 100) return 'md'
  if (count >= 50) return 'sm'
  return 'xs'
}

const CHIP_CLASSES: Record<ChipSize, string> = {
  xl: 'text-2xl font-semibold px-4 py-2',
  lg: 'text-xl font-semibold px-4 py-2',
  md: 'text-base font-semibold px-3 py-1',
  sm: 'text-sm font-normal text-muted-foreground px-3 py-1',
  xs: 'text-xs font-normal text-muted-foreground px-3 py-1',
}

function TopicChip({ topic }: { topic: ConversationTopic }) {
  const size = chipSize(topic.count)
  return (
    <span
      className={`inline-flex items-center rounded-full border border-border bg-card ${CHIP_CLASSES[size]}`}
      title={`${topic.label} · ${topic.count} mentions`}
    >
      {topic.label}
    </span>
  )
}

function SentimentRow({
  slug,
  positive,
  neutral,
  negative,
}: {
  slug: (typeof SUBURB_SENTIMENT)[number]['slug']
  positive: number
  neutral: number
  negative: number
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 text-sm text-foreground">{suburbName(slug)}</span>
      <div className="flex h-3 flex-1 overflow-hidden rounded">
        <div
          className="h-full bg-primary/60"
          style={{ width: `${positive}%` }}
          aria-label={`Positive ${positive}%`}
        />
        <div
          className="h-full bg-muted"
          style={{ width: `${neutral}%` }}
          aria-label={`Neutral ${neutral}%`}
        />
        <div
          className="h-full bg-destructive/40"
          style={{ width: `${negative}%` }}
          aria-label={`Negative ${negative}%`}
        />
      </div>
      <span className="w-28 text-right text-xs text-muted-foreground tabular-nums">
        {positive}% / {neutral}% / {negative}%
      </span>
    </div>
  )
}

export default function ConversationsLens() {
  return (
    <div className="flex flex-col gap-6">
      {/* 1. Top topics — sized-bubble chips */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Top conversation topics this week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {TOP_TOPICS.map((topic) => (
              <TopicChip key={topic.label} topic={topic} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 2. Sentiment by suburb — stacked bars */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Sentiment by suburb
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            {SUBURB_SENTIMENT.map((row) => (
              <SentimentRow
                key={row.slug}
                slug={row.slug}
                positive={row.positive}
                neutral={row.neutral}
                negative={row.negative}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-primary/60" /> Positive
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-muted" /> Neutral
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-destructive/40" /> Negative
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 3. Gap questions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Questions agents struggle to answer
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Surfaced from chat transcripts where the co-pilot or agent left
            ambiguity.
          </p>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            {GAP_QUESTIONS.map((question) => (
              <li key={question} className="flex items-start gap-2">
                <HelpCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="text-sm text-foreground">{question}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* 4. Trending phrases */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Trending this week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            {TRENDING_PHRASES.map((entry) => {
              const emphasised = entry.weekOverWeekPct >= 30
              return (
                <li
                  key={entry.phrase}
                  className="flex items-center justify-between gap-3"
                >
                  <span
                    className={`text-sm ${
                      emphasised
                        ? 'font-semibold text-foreground'
                        : 'text-foreground'
                    }`}
                  >
                    {entry.phrase}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm text-emerald-600 tabular-nums">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    +{entry.weekOverWeekPct}%
                  </span>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
