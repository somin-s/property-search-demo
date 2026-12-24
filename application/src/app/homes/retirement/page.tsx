import { Home, MessageCircle } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import ListingGrid from '@/components/listings/ListingGrid'
import { getListings } from '@/lib/data/listings'
import { HOUSING_CATEGORY_LABELS } from '@/lib/utils/constants'

const CATEGORY = 'retirement' as const

const CONSIDERATIONS = [
  'Pension implications — Centrelink asset test sensitivity if you trade up in cash.',
  'Downsizer stamp-duty concession — eligibility rules and the one-off contribution to super.',
  'Body corporate fees — current strata levies, sinking fund and any planned special levies.',
  'Accessibility — single-storey, lift access, step-free entries, grab rails in wet areas.',
  'Healthcare proximity — distance to GP, hospital, pharmacy and bulk-billing availability.',
]

const SUGGESTED_PROMPT =
  "I'm downsizing in Chatswood — what's on the body corporate?"

export default async function RetirementPage() {
  const all = await getListings()
  const listings = all.filter((l) => l.categories?.includes(CATEGORY))
  const label = HOUSING_CATEGORY_LABELS[CATEGORY]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6">
      <header className="mb-8 max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-primary">
          <Home className="h-4 w-4" aria-hidden="true" />
          {label}
        </div>
        <h1 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">
          Homes for downsizers
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          For 55+ buyers leaving the family home — single-storey, low maintenance, close to services.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              {listings.length} {listings.length === 1 ? 'property' : 'properties'}
            </h2>
          </div>
          <ListingGrid
            listings={listings}
            emptyMessage="No retirement listings tagged yet. Check back as more single-storey and lift-access homes come on market."
          />
        </section>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Things to consider</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {CONSIDERATIONS.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="inline-flex items-center gap-2 text-sm">
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                Ask the co-pilot
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm italic text-foreground">
                &ldquo;{SUGGESTED_PROMPT}&rdquo;
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                Open the co-pilot and paste the prompt to see category-specific guidance.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
