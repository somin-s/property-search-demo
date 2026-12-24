import { Building2, MessageCircle } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import ListingGrid from '@/components/listings/ListingGrid'
import { getListings } from '@/lib/data/listings'
import { HOUSING_CATEGORY_LABELS } from '@/lib/utils/constants'

const CATEGORY = 'new-build' as const

const CONSIDERATIONS = [
  'Stamp duty savings — concessions and exemptions available on new builds, especially for first-home buyers.',
  'Depreciation schedule — capital works and plant deductions if you hold the property as an investment.',
  'Foreign buyer rules — FIRB approval and additional duty for non-resident purchasers.',
  'Deposit timing — when the 10 per cent is payable and how it is held until settlement.',
  'Builder warranty — statutory warranty period plus the developer track record on past projects.',
]

const SUGGESTED_PROMPT =
  'How does the depreciation schedule work on an off-the-plan in Parramatta?'

export default async function NewBuildsPage() {
  const all = await getListings()
  const listings = all.filter((l) => l.categories?.includes(CATEGORY))
  const label = HOUSING_CATEGORY_LABELS[CATEGORY]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6">
      <header className="mb-8 max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-primary">
          <Building2 className="h-4 w-4" aria-hidden="true" />
          {label}
        </div>
        <h1 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">
          Brand new and off-the-plan
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          For first-home buyers, investors and upgraders looking at off-the-plan or recently completed stock.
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
            emptyMessage="No new-build listings tagged yet. Check back as off-the-plan and recently completed stock comes on market."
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
