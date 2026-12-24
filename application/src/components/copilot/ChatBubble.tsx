'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Shortcut } from '@/lib/ai/chat'
import { CoPilotCard } from './cards'
import RecommendationRail from './RecommendationRail'

interface ChatBubbleProps {
  role: 'user' | 'assistant'
  content: string
  shortcuts?: Shortcut[]
  onShortcut?: (shortcut: Shortcut) => void
  onQuickReply?: (label: string) => void
  streaming?: boolean
}

const TOOL_ROUTES: Record<string, string> = {
  'loan-calculator': '/tools/loan-calculator',
  compare: '/tools/compare',
  'inspection-calendar': '/tools/inspection-calendar',
  conveyancer: '/tools/conveyancer',
}

export default function ChatBubble({
  role,
  content,
  shortcuts = [],
  onShortcut,
  onQuickReply,
  streaming = false,
}: ChatBubbleProps) {
  const isUser = role === 'user'

  const quickReplies = shortcuts.filter(
    (s): s is Extract<Shortcut, { kind: 'options' }> => s.kind === 'options'
  )
  const cards = shortcuts.filter(
    (s): s is Extract<Shortcut, { kind: 'card' }> => s.kind === 'card'
  )
  const matches = shortcuts.filter(
    (s): s is Extract<Shortcut, { kind: 'match' }> => s.kind === 'match'
  )
  const actionShortcuts = shortcuts.filter(
    (s) => s.kind === 'navigate' || s.kind === 'tool'
  )
  const recommendations = shortcuts.filter(
    (s): s is Extract<Shortcut, { kind: 'recommend' }> => s.kind === 'recommend'
  )

  return (
    <div
      className={`flex w-full gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`flex max-w-[85%] flex-col gap-2 px-3.5 py-2.5 text-sm ${
          isUser
            ? 'bg-foreground text-background'
            : 'bg-secondary text-foreground'
        }`}
      >
        <div className="whitespace-pre-wrap leading-relaxed">
          {content || (streaming ? '…' : '')}
          {streaming && content && (
            <span className="ml-0.5 inline-block h-3 w-1 animate-pulse bg-current align-middle" />
          )}
        </div>

        {cards.length > 0 && (
          <div className="flex flex-col gap-2 pt-1">
            {cards.map((s, i) => (
              <CoPilotCard
                key={`card-${s.name}-${i}`}
                name={s.name}
                props={s.props}
              />
            ))}
          </div>
        )}

        {matches.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {matches.map((s, i) => (
              <span
                key={`match-${i}`}
                className="inline-flex items-center rounded-full border border-primary/40 px-2 py-0.5 text-xs font-medium text-primary"
              >
                {Math.round(s.score * 100)}% match
              </span>
            ))}
          </div>
        )}

        {quickReplies.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {quickReplies.flatMap((s, gi) =>
              s.labels.map((label, li) => (
                <button
                  key={`opt-${gi}-${li}`}
                  type="button"
                  onClick={() => onQuickReply?.(label)}
                  className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground/50"
                >
                  {label}
                </button>
              ))
            )}
          </div>
        )}

        {actionShortcuts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {actionShortcuts.map((s, i) => {
              if (s.kind !== 'navigate' && s.kind !== 'tool') return null

              const href =
                s.kind === 'tool'
                  ? TOOL_ROUTES[s.target] ?? s.target
                  : s.target

              return (
                <Link
                  key={`${s.kind}-${s.target}-${i}`}
                  href={href}
                  onClick={() => onShortcut?.(s)}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground/50"
                >
                  {s.label}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              )
            })}
          </div>
        )}

        {recommendations.length > 0 && (
          <div className="mt-2 border-t border-border/50 pt-2">
            {recommendations.map((s, i) => (
              <RecommendationRail key={`rec-${i}`} slugs={s.slugs} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
