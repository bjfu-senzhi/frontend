import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { toast } from 'sonner'
import { listMyFavorites } from '@/api/species'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/stores/authStore'
import type { Species } from '@/types/species'

export function FavoritesPage() {
  const { user } = useAuth()
  const [list, setList] = useState<Species[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    listMyFavorites()
      .then((data) => {
        if (!cancelled) setList(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '收藏列表加载失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">我的收藏</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user?.realName ?? ''} 共收藏 {list.length} 个物种
          </p>
        </div>
        <Button variant="outline" render={<Link to="/species" />}>
          去图鉴看看
        </Button>
      </div>

      {loading && <div className="py-12 text-center text-muted-foreground">加载中…</div>}

      {!loading && list.length === 0 && (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <Star className="mx-auto mb-3 size-9 opacity-40" />
            还没有收藏任何物种
            <div className="mt-2 text-sm">
              <Link
                className="text-emerald-700 hover:underline dark:text-emerald-300"
                to="/species"
              >
                去物种图鉴挑几个
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((species) => (
          <Link key={species.id} to={`/species/${species.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardContent>
                <h3 className="text-lg font-semibold text-emerald-900 dark:text-emerald-200">
                  {species.cnName}
                </h3>
                <div className="mt-0.5 text-xs italic text-muted-foreground">
                  {species.scientificName}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{species.taxon?.name ?? '—'}</Badge>
                  {species.protectedLevel && species.protectedLevel !== '无' && (
                    <Badge
                      variant="secondary"
                      className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    >
                      {species.protectedLevel}
                    </Badge>
                  )}
                </div>
                <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                  {species.habitat || '—'}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
