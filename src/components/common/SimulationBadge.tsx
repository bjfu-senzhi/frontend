import { FlaskConical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface SimulationBadgeProps {
  label?: string
  detail?: string
  className?: string
}

export function SimulationBadge({
  label = '模拟模式 / 模拟结果',
  detail,
  className,
}: SimulationBadgeProps) {
  return (
    <Badge
      variant="outline"
      title={detail ?? label}
      className={cn(
        'border-[#C87A28]/40 bg-[#C87A28]/12 text-[#9A5B13] dark:text-[#F59F4B]',
        className,
      )}
    >
      <FlaskConical className="size-3" />
      <span>{label}</span>
    </Badge>
  )
}
