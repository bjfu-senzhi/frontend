import { Link } from 'react-router-dom'
import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

/** M8 现场执行三个功能页之间的切换导航 */
export function FieldExecNav({ mobile = false }: { mobile?: boolean }) {
  const location = useLocation()
  const base = mobile ? '/m/field' : '/field'
  const items = [
    { label: 'GPS 核验', to: `${base}/gps-check` },
    { label: '现场采集', to: `${base}/observations` },
    { label: '无人机架次', to: `${base}/drone` },
  ]
  return (
    <nav className="flex flex-wrap gap-2" aria-label="现场执行功能切换">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className={cn(
            'rounded-lg border px-3 py-1.5 text-sm transition-colors',
            location.pathname === item.to
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
