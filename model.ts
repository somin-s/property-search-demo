interface PropertyFilters {
  suburb?: string
  propertyType?: string
  bedsMin?: number
  bathsMin?: number
  priceMin?: number
  priceMax?: number
  query?: string
  ids?: string[]
}

const PRICE_RANGES = [
  { min: 0, max: 500000 },
  { min: 500000, max: 750000 },
  { min: 750000, max: undefined },
]

export function paramsToFilters(params: URLSearchParams | Record<string, string | undefined>): PropertyFilters {
  const get = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) return params.get(key) ?? undefined
    return params[key]
  }

  const filters: PropertyFilters = {}

  const suburb = get('suburb')
  if (suburb) filters.suburb = suburb

  const propertyType = get('propertyType')
  if (propertyType) filters.propertyType = propertyType

  const bedsMin = get('bedsMin')
  if (bedsMin) filters.bedsMin = Number(bedsMin)

  const bathsMin = get('bathsMin')
  if (bathsMin) filters.bathsMin = Number(bathsMin)

  const priceRangeIdx = get('priceRangeIdx')
  if (priceRangeIdx) {
    const range = PRICE_RANGES[Number(priceRangeIdx)]
    if (range) {
      if (range.min !== undefined) filters.priceMin = range.min
      if (range.max !== undefined) filters.priceMax = range.max
    }
  }

  const q = get('q')
  if (q) filters.query = q

  const ids = get('ids')
  if (ids) {
    const parsed = ids
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (parsed.length > 0) filters.ids = parsed
  }

  return filters
}

type Home = { id: string; suburb: string; beds: number; price: number }

// The demo exposes suburb, bedroom count and budget.
export function findHomes(homes: Home[], params: URLSearchParams) {
  const filters = paramsToFilters(params)
  return homes.filter(home =>
    (!filters.suburb || home.suburb === filters.suburb) &&
    home.beds >= (filters.bedsMin ?? 0) &&
    home.price >= (filters.priceMin ?? 0) &&
    home.price < (filters.priceMax ?? Infinity)
  )
}
