import Link from 'next/link'
import { ChevronRight, Home, Building2, Trees } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  HOUSING_CATEGORIES,
  HOUSING_CATEGORY_LABELS,
  HOUSING_CATEGORY_ROUTES,
  type HousingCategorySlug,
} from '@/lib/utils/constants'

const CATEGORY_ICONS: Record<HousingCategorySlug, typeof Home> = {
  retirement: Home,
  'new-build': Building2,
  rural: Trees,
}

const CATEGORY_DESCRIPTIONS: Record<HousingCategorySlug, string> = {
  retirement:
    'For 55+ downsizers leaving the family home — single-storey, low maintenance, close to services.',
  'new-build':
    'For first-home buyers, investors and upgraders looking at off-the-plan or recently completed stock.',
  rural:
    'For tree-changers and lifestyle buyers chasing acreage, hobby farms and coastal hinterland.',
}

export default function HomesIndexPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6">
      <header className="mb-10 max-w-2xl">
        <h1 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">
          Find your kind of home
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Three segments the standard search misses. Pick one to dig in.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        {HOUSING_CATEGORIES.map((slug) => {
          const Icon = CATEGORY_ICONS[slug]
          const label = HOUSING_CATEGORY_LABELS[slug]
          const description = CATEGORY_DESCRIPTIONS[slug]
          const href = HOUSING_CATEGORY_ROUTES[slug]

          return (
            <Link
              key={slug}
              href={href}
              className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/40">
                <CardHeader>
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-lg">{label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{description}</CardDescription>
                </CardContent>
                <CardFooter className="text-sm font-medium text-primary">
                  <span className="inline-flex items-center gap-1">
                    Explore {label.toLowerCase()}
                    <ChevronRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </CardFooter>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
