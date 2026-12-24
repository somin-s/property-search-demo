'use client'

import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TabOption<T extends string> {
  value: T
  label: string
}

interface TabsProps<T extends string> {
  value: T
  onChange: (next: T) => void
  options: TabOption<T>[]
  children?: ReactNode
  className?: string
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  children,
  className,
}: TabsProps<T>) {
  return (
    <div className={cn('flex flex-col gap-6', className)}>
      <div
        role="tablist"
        aria-orientation="horizontal"
        className="flex gap-1 border-b border-border"
      >
        {options.map((opt) => {
          const active = opt.value === value
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                active
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
      <div role="tabpanel">{children}</div>
    </div>
  )
}
