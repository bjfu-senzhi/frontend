import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

// 图谱页依赖 echarts（体积较大），按需加载避免进入首屏主 chunk
const KgGraphPage = lazy(() => import('@/pages/knowledge/KgGraphPage'))

export function KgGraphRoute({ mobile = false }: { mobile?: boolean }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <KgGraphPage mobile={mobile} />
    </Suspense>
  )
}
