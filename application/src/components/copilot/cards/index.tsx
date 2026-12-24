'use client'

import type { ComponentType } from 'react'
import type { CoPilotCardProps } from '@/lib/utils/types'

import HouseholdQuizCard from './HouseholdQuizCard'
import KidsDetailCard from './KidsDetailCard'
import LifestyleRankCard from './LifestyleRankCard'
import BudgetCard from './BudgetCard'
import BuyerTypeCard from './BuyerTypeCard'
import HousingCategoryCard from './HousingCategoryCard'
import PropertyCarouselCard from './PropertyCarouselCard'
import MiniMapCard from './MiniMapCard'
import InspectionSlotsCard from './InspectionSlotsCard'

const REGISTRY: Record<string, ComponentType<CoPilotCardProps>> = {
  'household-quiz': HouseholdQuizCard,
  'kids-detail': KidsDetailCard,
  'lifestyle-rank': LifestyleRankCard,
  'budget-card': BudgetCard,
  'buyer-type': BuyerTypeCard,
  'housing-category': HousingCategoryCard,
  'property-carousel': PropertyCarouselCard,
  'mini-map': MiniMapCard,
  'inspection-slots': InspectionSlotsCard,
}

export function CoPilotCard({
  name,
  props,
}: { name: string } & CoPilotCardProps) {
  const Component = REGISTRY[name]
  if (!Component) return null
  return <Component props={props} />
}
