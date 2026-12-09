import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  getAdminUser,
  listAdminRoles,
  updateAdminUserRoles,
} from '@/api/auth'
import { ApiError } from '@/api/request'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/stores/authStore'
import type { AdminUserVO, RoleVO } from '@/types/auth'
import type { DataScope } from '@/types/common'

export interface UserRolesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserVO | null
  onSuccess?: () => void
}

const DATA_SCOPE_LABELS: Record<DataScope, string> = {
  ALL: '全平台 (ALL)',
  PLATFORM: '平台级 (PLATFORM)',
  ORG: '本单位 (ORG)',
  ASSIGNED: '已指派 (ASSIGNED)',
  SELF: '仅个人 (SELF)',
}

function resolveRoleErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403 || error.code === 403) {
      return error.message || '无权限授予或修改该角色'
    }
    if (error.status === 409 || error.code === 409) {
      return (
        error.message || '操作冲突：系统至少需要保留一名有效超级管理员'
      )
    }
    if (error.status === 400 || error.code === 400) {
      return error.message || '角色参数校验失败，请检查选择的角色'
    }
    return error.message || '角色授权更新失败'
  }
  return error instanceof Error ? error.message : '角色授权更新失败'
}

export function UserRolesDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: UserRolesDialogProps) {
  const { user: currentUser, isSuperAdmin, refreshMe } = useAuth()
  const [roles, setRoles] = useState<RoleVO[]>([])
  const [targetUser, setTargetUser] = useState<AdminUserVO | null>(null)
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canAssignSuperAdmin = Boolean(currentUser?.superAdmin || isSuperAdmin)

  const loadRoleOptions = useCallback(async (initialUser: AdminUserVO) => {
    setLoading(true)
    setError(null)
    try {
      const [allRoles, latestUser] = await Promise.all([
        listAdminRoles(),
        getAdminUser(initialUser.id),
      ])
      setRoles(allRoles)
      setTargetUser(latestUser)
      setSelectedRoleIds(latestUser.roles.map((r) => r.id))
    } catch (err) {
      setTargetUser(initialUser)
      setSelectedRoleIds(initialUser.roles.map((r) => r.id))
      setError(err instanceof Error ? err.message : '角色配置加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open || !user) return
    queueMicrotask(() => {
      void loadRoleOptions(user)
    })
  }, [open, user, loadRoleOptions])

  const toggleRoleId = (roleId: number, checked: boolean) => {
    setSelectedRoleIds((prev) => {
      if (checked) {
        return prev.includes(roleId) ? prev : [...prev, roleId]
      }
      return prev.filter((item) => item !== roleId)
    })
  }

  const handleSubmit = async () => {
    if (!user) return
    if (selectedRoleIds.length === 0) {
      toast.error('请至少为该账号选择一个系统角色')
      return
    }
    setSubmitting(true)
    try {
      await updateAdminUserRoles(user.id, selectedRoleIds)
      toast.success('角色授权已更新')
      if (currentUser && user.id === currentUser.id) {
        await refreshMe()
      }
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      toast.error(resolveRoleErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const displayUser = targetUser ?? user

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <span>角色授权配置</span>
          </DialogTitle>
          <DialogDescription>
            {displayUser
              ? `为账号 ${displayUser.realName}（${displayUser.username}）分配系统角色。`
              : '配置用户可访问的系统角色与数据范围。'}
          </DialogDescription>
        </DialogHeader>

        {!canAssignSuperAdmin ? (
          <div className="flex items-start gap-2 rounded-lg border border-[#C87A28]/35 bg-[#C87A28]/10 px-3 py-2.5 text-xs text-[#8C4F0E]">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#C87A28]" />
            <span>仅超级管理员可授予或回收超级管理员角色</span>
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-2.5 py-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center text-sm">
            <p className="text-destructive">{error}</p>
            {user ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void loadRoleOptions(user)}
              >
                重新加载
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2">
            {roles.map((role) => {
              const roleCode = String(role.roleCode)
              const checked = selectedRoleIds.includes(role.id)
              const isSuperRole = roleCode === 'SUPER_ADMIN' || role.superAdmin
              const disabled = isSuperRole && !canAssignSuperAdmin

              return (
                <label
                  key={role.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                    disabled
                      ? 'cursor-not-allowed border-border/60 bg-muted/40 opacity-75'
                      : checked
                        ? 'cursor-pointer border-primary/50 bg-secondary/40'
                        : 'cursor-pointer border-border bg-card hover:bg-muted/30'
                  }`}
                >
                  <Checkbox
                    className="mt-0.5"
                    checked={checked}
                    disabled={disabled || submitting}
                    onCheckedChange={(next) =>
                      toggleRoleId(role.id, Boolean(next))
                    }
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {role.roleName}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {roleCode}
                        </span>
                      </div>
                      <Badge variant="outline">
                        {DATA_SCOPE_LABELS[role.dataScope] ?? role.dataScope}
                      </Badge>
                    </div>
                    {role.description ? (
                      <p className="leading-relaxed text-muted-foreground">
                        {role.description}
                      </p>
                    ) : null}
                    {disabled ? (
                      <p className="text-[11px] font-medium text-[#8C4F0E]">
                        仅超级管理员可授予或回收超级管理员角色
                      </p>
                    ) : null}
                  </div>
                </label>
              )
            })}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            type="button"
            disabled={loading || Boolean(error) || submitting || !user}
            onClick={() => void handleSubmit()}
          >
            {submitting ? '保存中...' : '保存授权'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
