// External-service partner directory — M15 Recommendation Rail
// Real AU brands, real URLs. Brand use without partnership agreements;
// see docs/M15_RECOMMENDATIONS.md §9 for the disclaimer/risk posture.

import type { ExternalService } from '@/lib/utils/types'

const EXTERNAL_SERVICES: ExternalService[] = [
  {
    slug: 'mortgage-broker',
    name: 'Lendi',
    tagline: 'Compare lenders in minutes',
    url: 'https://www.lendi.com.au/',
    logoPath: '/placeholder.svg',
    iconFallback: 'Banknote',
    categories: ['finance'],
  },
  {
    slug: 'building-inspector',
    name: "Jim's Building Inspections",
    tagline: 'Pre-purchase building reports',
    url: 'https://www.jimsbuildinginspections.com.au/',
    logoPath: '/placeholder.svg',
    iconFallback: 'ShieldCheck',
    categories: ['inspection'],
  },
  {
    slug: 'conveyancer-direct',
    name: 'Settle Easy',
    tagline: 'Fixed-fee online conveyancing',
    url: 'https://www.settleeasy.com.au/',
    logoPath: '/placeholder.svg',
    iconFallback: 'FileSignature',
    categories: ['legal'],
  },
  {
    slug: 'home-insurance-compare',
    name: 'Compare the Market',
    tagline: 'Compare home insurance',
    url: 'https://www.comparethemarket.com.au/home-insurance/',
    logoPath: '/placeholder.svg',
    iconFallback: 'Umbrella',
    categories: ['insurance'],
  },
]

const BY_SLUG = new Map<string, ExternalService>(
  EXTERNAL_SERVICES.map((s) => [s.slug, s])
)

export function getServiceBySlug(slug: string): ExternalService | null {
  return BY_SLUG.get(slug) ?? null
}

/**
 * Resolve a list of slugs to services. Unknown slugs are dropped silently.
 * Order is preserved from the input.
 */
export function getServicesBySlug(slugs: string[]): ExternalService[] {
  return slugs
    .map((slug) => BY_SLUG.get(slug))
    .filter((s): s is ExternalService => Boolean(s))
}

export function getAllServices(): ExternalService[] {
  return EXTERNAL_SERVICES
}

export const VALID_SERVICE_SLUGS = EXTERNAL_SERVICES.map((s) => s.slug)
