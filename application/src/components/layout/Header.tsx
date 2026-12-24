'use client'

import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'
import { Sparkles, MessageCircle, ChevronDown } from 'lucide-react'
import {
  APP_NAME,
  HOUSING_CATEGORIES,
  HOUSING_CATEGORY_LABELS,
  HOUSING_CATEGORY_ROUTES,
} from '@/lib/utils/constants'
import { useJourney } from '@/contexts/JourneyContext'

export default function Header() {
  const { openCopilot } = useJourney()

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
        {/* Logo / brand */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
            <Sparkles className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-semibold tracking-tight text-foreground">{APP_NAME}</span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/search" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Search</Link>
          <Link href="/suburb/surry-hills" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Suburbs</Link>
          <Link href="/tools/loan-calculator" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Tools</Link>

          {/* Homes — link + hover/focus dropdown */}
          <div className="group relative">
            <Link
              href="/homes"
              className={`${buttonVariants({ variant: 'ghost', size: 'sm' })} inline-flex items-center gap-1`}
            >
              Homes
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform group-hover:rotate-180"
                aria-hidden="true"
              />
            </Link>
            <div
              role="menu"
              aria-label="Homes categories"
              className="invisible absolute left-0 top-full z-50 mt-1 min-w-[200px] rounded-md border border-border bg-popover py-1 opacity-0 shadow-md transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
            >
              {HOUSING_CATEGORIES.map((slug) => (
                <Link
                  key={slug}
                  href={HOUSING_CATEGORY_ROUTES[slug]}
                  role="menuitem"
                  className="block px-3 py-2 text-sm text-popover-foreground transition-colors hover:bg-muted focus:bg-muted focus:outline-none"
                >
                  {HOUSING_CATEGORY_LABELS[slug]}
                </Link>
              ))}
            </div>
          </div>

          <Link href="/insights" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Insights</Link>
        </nav>

        {/* Right-side actions */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={openCopilot}>
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Ask Whitetail</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
