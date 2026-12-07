import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { listAdminRoles } from '@/api/auth'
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
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { RoleVO } from '@/types/auth'
import type { DataScope } from '@/types/common'

export interface RoleDictionaryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const DATA_SCOPE_LABELS: Record<DataScope, string> = {
  ALL: '全平台数据 (ALL)',
  PLATFORM: '平台级数据 (PLATFORM)',
  ORG: '所属单位数据 (ORG)',
  ASSIGNED: '指派任务数据 (ASSIGNED)',
  SELF: '仅个人数据 (SELF)',
}

export function RoleDictionaryDialog({
  open,
  onOpenChange,
}: RoleDictionaryDialogProps) {
  const [roles, setRoles] = useState<RoleVO[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listAdminRoles()
      setRoles(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '角色字典加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      void loadRoles()
    })
  }, [open, loadRoles])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <span>系统角色与权限字典</span>
          </DialogTitle>
          <DialogDescription>
            平台共定义 6 类系统角色及其对应的数据权限范围（DataScope）。
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-2.5 py-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center text-sm">
            <p className="text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => void loadRoles()}
            >
              重新加载
            </Button>
          </div>
        ) : roles.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            暂无角色字典数据
          </div>
        ) : (
          <>
            {/* 桌面端表格 */}
            <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>角色编码</TableHead>
                    <TableHead>角色名称</TableHead>
                    <TableHead>权限级别</TableHead>
                    <TableHead>数据范围</TableHead>
                    <TableHead>职责说明</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {role.roleCode}
                      </TableCell>
                      <TableCell className="font-medium">
                        {role.roleName}
                      </TableCell>
                      <TableCell>
                        {role.superAdmin ? (
                          <Badge variant="default">超级管理员</Badge>
                        ) : (
                          <Badge variant="secondary">普通角色</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {DATA_SCOPE_LABELS[role.dataScope] ?? role.dataScope}
                      </TableCell>
                      <TableCell className="max-w-xs whitespace-normal text-xs text-muted-foreground">
                        {role.description || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* 移动端卡片（360px/390px 安全） */}
            <div className="space-y-2.5 sm:hidden">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="rounded-lg border border-border bg-card p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {role.roleName}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {role.roleCode}
                      </span>
                    </div>
                    {role.superAdmin ? (
                      <Badge variant="default">超级管理员</Badge>
                    ) : (
                      <Badge variant="secondary">普通角色</Badge>
                    )}
                  </div>
                  <div className="mt-1.5 text-muted-foreground">
                    数据范围：{DATA_SCOPE_LABELS[role.dataScope] ?? role.dataScope}
                  </div>
                  {role.description ? (
                    <p className="mt-1 leading-relaxed text-muted-foreground">
                      {role.description}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        )}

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
