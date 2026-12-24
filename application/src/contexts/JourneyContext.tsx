'use client'

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import type { CoPilotProfile, JourneyStage, ToolSuggestion } from '@/lib/utils/types'
import { inferStageFromAction, getToolSuggestion } from '@/lib/ai/journey'

interface JourneyContextValue {
  stage: JourneyStage
  toolSuggestion: ToolSuggestion | null
  setStage: (stage: JourneyStage) => void
  trackAction: (action: Parameters<typeof inferStageFromAction>[1]) => void
  copilotOpen: boolean
  openCopilot: () => void
  closeCopilot: () => void
  profile: CoPilotProfile
  updateProfile: (patch: Partial<CoPilotProfile>) => void
  resetProfile: () => void
}

const JourneyContext = createContext<JourneyContextValue | null>(null)

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [stage, setStageState] = useState<JourneyStage>('browsing')
  const [toolSuggestion, setToolSuggestion] = useState<ToolSuggestion | null>(null)
  const [copilotOpen, setCopilotOpen] = useState(false)
  const [profile, setProfile] = useState<CoPilotProfile>({})

  const setStage = useCallback(
    (newStage: JourneyStage) => {
      setStageState(newStage)
      setToolSuggestion(getToolSuggestion(newStage, profile.buyerType))
    },
    [profile.buyerType]
  )

  const trackAction = useCallback(
    (action: Parameters<typeof inferStageFromAction>[1]) => {
      setStage(inferStageFromAction(stage, action))
    },
    [stage, setStage]
  )

  const openCopilot = useCallback(() => setCopilotOpen(true), [])
  const closeCopilot = useCallback(() => setCopilotOpen(false), [])

  const updateProfile = useCallback(
    (patch: Partial<CoPilotProfile>) => {
      setProfile((prev) => {
        const next = { ...prev, ...patch }
        if (patch.buyerType !== undefined && patch.buyerType !== prev.buyerType) {
          setToolSuggestion(getToolSuggestion(stage, next.buyerType))
        }
        return next
      })
    },
    [stage]
  )

  const resetProfile = useCallback(() => {
    setProfile({})
    setToolSuggestion(getToolSuggestion(stage))
  }, [stage])

  return (
    <JourneyContext.Provider value={{ stage, toolSuggestion, setStage, trackAction, copilotOpen, openCopilot, closeCopilot, profile, updateProfile, resetProfile }}>
      {children}
    </JourneyContext.Provider>
  )
}

export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext)
  if (!ctx) throw new Error('useJourney must be used within a JourneyProvider')
  return ctx
}
