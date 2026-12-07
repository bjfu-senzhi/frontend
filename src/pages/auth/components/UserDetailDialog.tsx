import { useCallback, useEffect, useState } from 'react'
import { Shield, User } from 'lucide-react'
import { getAdminUser } from '@/api/auth'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import type { AdminUserVO } from '@/types/auth'
import type { DataScope } from '@/types/common'
import { formatDateTime } from '@/utils/format'

export interface UserDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: number | null
}

const DATA_SCOPE_LABELS: Record<DataScope, string> = {
  ALL: '全平台 (ALL)',
  PLATFORM: '平台级 (PLATFORM)',
  ORG: '本单位 (ORG)',
  ASSIGNED: '已指派 (ASSIGNED)',
  SELF: '仅个人 (SELF)',
}

export function UserDetailDialog({
  open,
  onOpenChange,
  userId,
}: UserDetailDialogProps) {
  const [user, setUser] = useState<AdminUserVO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadDetail = useCallback(async (id: number) => {
    setLoading(true)
    setError(null)
    try {
      const detail = await getAdminUser(id)
      setUser(detail)
    } catch (err) {
      setError(err instanceof Error ? err.message : '账号详情加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open || userId === null) return
    queueMicrotask(() => {
      void loadDetail(userId)
    })
  }, [open, userId, loadDetail])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="size-5 text-primary" />
            <span>账号详情</span>
          </DialogTitle>
          <DialogDescription>
            查看账号基本信息、登录记录及已授予的系统角色权限。
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-3">
              <Skeleton className="size-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center text-sm">
            <p className="text-destructive">{error}</p>
            {userId !== null ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void loadDetail(userId)}
              >
                重试
              </Button>
            ) : null}
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {(user.realName || user.username).slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">
                    {user.realName || '-'}
                  </div>
                  <div className="truncate font-mono text-xs text-muted-foreground">
                    @{user.username}
                  </div>
                </div>
              </div>
              <Badge
                variant={user.status === 1 ? 'secondary' : 'destructive'}
              >
                {user.status === 1 ? '正常' : '已禁用'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-border/70 px-3 py-2">
                <div className="text-xs text-muted-foreground">登录账号</div>
                <div className="mt-0.5 font-mono text-xs font-medium text-foreground break-all">
                  {user.username}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 px-3 py-2">
                <div className="text-xs text-muted-foreground">姓名</div>
                <div className="mt-0.5 text-xs font-medium text-foreground">
                  {user.realName || '-'}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 px-3 py-2">
                <div className="text-xs text-muted-foreground">邮箱</div>
                <div className="mt-0.5 text-xs text-foreground break-all">
                  {user.email || '-'}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 px-3 py-2">
                <div className="text-xs text-muted-foreground">联系电话</div>
                <div className="mt-0.5 text-xs text-foreground">
                  {user.phone || '-'}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 px-3 py-2">
                <div className="text-xs text-muted-foreground">创建时间</div>
                <div className="mt-0.5 text-xs text-foreground tabular-nums">
                  {formatDateTime(user.createdAt)}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 px-3 py-2">
                <div className="text-xs text-muted-foreground">最近登录时间</div>
                <div className="mt-0.5 text-xs text-foreground tabular-nums">
                  {formatDateTime(user.lastLoginAt)}
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Shield className="size-4 text-primary" />
                <span>已授角色 ({user.roles.length})</span>
              </div>

              {user.roles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                  暂未授予任何系统角色
                </div>
              ) : (
                <div className="space-y-2">
                  {user.roles.map((role) => (
                    <div
                      key={role.id}
                      className="rounded-lg border border-border bg-card p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {role.roleName}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {role.roleCode}
                          </span>
                        </div>
                        <Badge variant="outline">
                          {DATA_SCOPE_LABELS[role.dataScope] ?? role.dataScope}
                        </Badge>
                      </div>
                      {role.description ? (
                        <p className="mt-1.5 leading-relaxed text-muted-foreground">
                          {role.description}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
