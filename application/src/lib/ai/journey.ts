// Journey stage logic — wired up in M7

import type { CoPilotProfile, JourneyStage, ToolSuggestion } from '@/lib/utils/types'

/**
 * Buyer-type-specific overrides. When a buyer type is known, the surfaced
 * tool (and copy) shifts to match that audience — even at the same journey
 * stage. Owner-occupier intentionally falls through to the per-stage default
 * since lifestyle dominates and the stage signal is already a good fit.
 */
const BUYER_TYPE_SUGGESTIONS: Partial<
  Record<NonNullable<CoPilotProfile['buyerType']>, ToolSuggestion>
> = {
  investor: {
    tool: 'comparison',
    reason:
      'Compare these side by side — gross yield, growth trajectory, and price per bed make the spread clear.',
  },
  'first-home': {
    tool: 'loan-calculator',
    reason:
      'Quick affordability check — factor in first-home concessions and how stamp duty changes the deposit.',
  },
  upgrader: {
    tool: 'loan-calculator',
    reason:
      'Map out sell-then-buy timing — see how bridging finance fits between settlement of your current home and the next.',
  },
}

/**
 * Returns the tool suggestion for a given journey stage. When a buyer type
 * is supplied, buyer-specific tools take precedence (except for
 * owner-occupier, which keeps the per-stage logic since lifestyle dominates).
 */
export function getToolSuggestion(
  stage: JourneyStage,
  buyerType?: CoPilotProfile['buyerType']
): ToolSuggestion | null {
  if (buyerType && BUYER_TYPE_SUGGESTIONS[buyerType]) {
    return BUYER_TYPE_SUGGESTIONS[buyerType] ?? null
  }

  const suggestions: Partial<Record<JourneyStage, ToolSuggestion>> = {
    shortlisting: {
      tool: 'comparison',
      reason: "You've been viewing a few properties — want to compare them side by side?",
    },
    'getting-serious': {
      tool: 'loan-calculator',
      reason: 'Based on your search, a quick affordability check might help narrow things down.',
    },
    'ready-to-buy': {
      tool: 'conveyancer',
      reason: "When you're ready to make an offer, having a conveyancer lined up saves time.",
    },
    settlement: {
      tool: 'inspection-calendar',
      reason: "A building inspection before settlement is strongly recommended.",
    },
  }

  return suggestions[stage] ?? null
}

/**
 * Infer a new journey stage from a user action or message.
 * Returns the same stage if no advancement is warranted.
 */
export function inferStageFromAction(
  currentStage: JourneyStage,
  action: 'viewed-listing' | 'saved-listing' | 'asked-loan' | 'asked-conveyancer' | 'asked-settlement'
): JourneyStage {
  const transitions: Record<string, JourneyStage> = {
    'browsing:saved-listing': 'shortlisting',
    'browsing:viewed-listing': 'browsing',
    'shortlisting:asked-loan': 'getting-serious',
    'getting-serious:asked-conveyancer': 'ready-to-buy',
    'ready-to-buy:asked-settlement': 'settlement',
  }

  return transitions[`${currentStage}:${action}`] ?? currentStage
}
