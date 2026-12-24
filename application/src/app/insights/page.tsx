'use client'

import { useState } from 'react'
import { Tabs } from '@/components/ui/tabs'
import DemandLens from '@/components/insights/DemandLens'
import BuyersLens from '@/components/insights/BuyersLens'
import ConversationsLens from '@/components/insights/ConversationsLens'
import GeographicLens from '@/components/insights/GeographicLens'

type InsightsTab = 'demand' | 'buyers' | 'conversations' | 'geographic'

const TAB_OPTIONS: { value: InsightsTab; label: string }[] = [
  { value: 'demand', label: 'Demand' },
  { value: 'buyers', label: 'Buyers' },
  { value: 'conversations', label: 'Conversations' },
  { value: 'geographic', label: 'Geographic' },
]

export default function InsightsPage() {
  const [tab, setTab] = useState<InsightsTab>('demand')

  return (
    <main className="container mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Insights</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Marketing-strategy view of buyer behaviour and demand. Listing
          inventory and active-session cohorts are live; volumes, topics, and
          sentiment are illustrative.
        </p>
      </header>

      <Tabs value={tab} onChange={setTab} options={TAB_OPTIONS}>
        {tab === 'demand' && <DemandLens />}
        {tab === 'buyers' && <BuyersLens />}
        {tab === 'conversations' && <ConversationsLens />}
        {tab === 'geographic' && <GeographicLens />}
      </Tabs>
    </main>
  )
}
