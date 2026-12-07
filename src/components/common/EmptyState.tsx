import type { ReactNode } from 'react'
import { Sprout } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'grid place-items-center rounded-xl border border-dashed border-border bg-card/80 px-6 py-12 text-center',
        className,
      )}
    >
      <span className="mb-3 grid size-12 place-items-center rounded-full bg-secondary text-primary">
        {icon ?? <Sprout className="size-6" />}
      </span>
      <h3 className="text-base font-medium text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
