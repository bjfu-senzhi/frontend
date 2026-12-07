import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Info,
  RotateCcw,
  Search,
  ShieldCheck,
  Slash,
  Trash2,
  UserCog,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  batchDeleteAdminUsers,
  listAdminUsers,
  updateAdminUserStatus,
} from '@/api/auth'
import { ApiError } from '@/api/request'
import {
  BatchDeleteDialog,
  MobileCardList,
  UnifiedDataTable,
  type UnifiedColumn,
} from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useTableSelection } from '@/hooks/useTableSelection'
import { cn } from '@/lib/utils'
import { RoleDictionaryDialog } from '@/pages/auth/components/RoleDictionaryDialog'
import { UserDetailDialog } from '@/pages/auth/components/UserDetailDialog'
import { UserRolesDialog } from '@/pages/auth/components/UserRolesDialog'
import { useAuth } from '@/stores/authStore'
import type { AdminUserQuery, AdminUserVO, RoleVO } from '@/types/auth'
import { ROLE_LABELS, type BatchDeleteResult, type RoleCode } from '@/types/common'
import { formatDateTime, formatTime } from '@/utils/format'

interface AdminFilterState {
  username: string
  realName: string
  status: 'all' | '0' | '1'
  roleCode: 'all' | RoleCode
}

const DEFAULT_FILTERS: AdminFilterState = {
  username: '',
  realName: '',
  status: 'all',
  roleCode: 'all',
}

const ALL_ROLE_CODES: RoleCode[] = [
  'SUPER_ADMIN',
  'SYS_ADMIN',
  'ORG_ADMIN',
  'FIELD_WORKER',
  'EXPERT',
  'USER',
]

const STATUS_LABEL_MAP: Record<AdminFilterState['status'], string> = {
  all: '全部',
  '1': '正常',
  '0': '已禁用',
}

interface MobileChipItem {
  key: string
  label: string
  status: AdminFilterState['status']
  roleCode: AdminFilterState['roleCode']
}

const MOBILE_CHIPS: MobileChipItem[] = [
  { key: 'all', label: '全部', status: 'all', roleCode: 'all' },
  { key: 'active', label: '正常', status: '1', roleCode: 'all' },
  { key: 'disabled', label: '已禁用', status: '0', roleCode: 'all' },
  { key: 'superadmin', label: '超管', status: 'all', roleCode: 'SUPER_ADMIN' },
  { key: 'expert', label: '专家', status: 'all', roleCode: 'EXPERT' },
  { key: 'worker', label: '作业人员', status: 'all', roleCode: 'FIELD_WORKER' },
]

function getRoleBadgeClassName(roleCode: string): string {
  switch (roleCode) {
    case 'SUPER_ADMIN':
      return 'bg-primary text-primary-foreground border-transparent'
    case 'SYS_ADMIN':
      return 'bg-secondary text-secondary-foreground border-transparent'
    case 'ORG_ADMIN':
      return 'bg-muted text-foreground border-border'
    case 'EXPERT':
      return 'bg-[#C87A28]/15 text-[#8C4F0E] border-[#C87A28]/30'
    case 'FIELD_WORKER':
      return 'bg-muted/70 text-muted-foreground border-border'
    default:
      return 'bg-background text-muted-foreground border-border'
  }
}

function getRoleDisplayName(role: RoleVO): string {
  const code = role.roleCode as RoleCode
  return role.roleName || ROLE_LABELS[code] || String(role.roleCode)
}

function resolveApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 409 || error.code === 409) {
      return error.message || '操作冲突：不能停用或删除当前登录账号或最后一名有效超级管理员'
    }
    if (error.status === 403 || error.code === 403) {
      return error.message || '无权限执行该账号管理操作'
    }
    if (error.status === 400 || error.code === 400) {
      return error.message || '请求参数有误，请检查后重试'
    }
    return error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

export function AdminUsersPage({ mobile = false }: { mobile?: boolean }) {
  const { user: currentUser, isAdmin, refreshMe } = useAuth()
  const {
    selectedIds,
    setSelectedIds,
    clearSelection,
    resolvePageAfterDelete,
  } = useTableSelection()

  const [draftFilters, setDraftFilters] =
    useState<AdminFilterState>(DEFAULT_FILTERS)
  const [appliedFilters, setAppliedFilters] =
    useState<AdminFilterState>(DEFAULT_FILTERS)
  const [mobileSearchField, setMobileSearchField] = useState<
    'username' | 'realName'
  >('username')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [records, setRecords] = useState<AdminUserVO[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null)

  const [roleDictOpen, setRoleDictOpen] = useState(false)
  const [detailUserId, setDetailUserId] = useState<number | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [rolesTargetUser, setRolesTargetUser] = useState<AdminUserVO | null>(null)
  const [rolesDialogOpen, setRolesDialogOpen] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteTargetIds, setDeleteTargetIds] = useState<number[]>([])
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteResult, setDeleteResult] = useState<BatchDeleteResult | null>(null)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const query: AdminUserQuery = {
        page,
        pageSize,
        username: appliedFilters.username.trim() || undefined,
        realName: appliedFilters.realName.trim() || undefined,
        roleCode:
          appliedFilters.roleCode === 'all' ? undefined : appliedFilters.roleCode,
        status:
          appliedFilters.status === 'all'
            ? undefined
            : (Number(appliedFilters.status) as 0 | 1),
      }
      const data = await listAdminUsers(query)
      setRecords(data.records ?? [])
      setTotal(data.total ?? 0)
    } catch (err) {
      toast.error(resolveApiErrorMessage(err, '账号列表加载失败'))
    } finally {
      setLoading(false)
    }
  }, [appliedFilters, page, pageSize])

  useEffect(() => {
    queueMicrotask(() => {
      void loadUsers()
    })
  }, [loadUsers])

  const activeSuperAdminCount = useMemo(
    () =>
      records.filter(
        (item) =>
          item.status === 1 &&
          item.roles.some((r) => r.roleCode === 'SUPER_ADMIN'),
      ).length,
    [records],
  )

  const getProtectionReason = useCallback(
    (row: AdminUserVO): string | null => {
      if (currentUser && row.id === currentUser.id) {
        return '无法删除当前登录账号'
      }
      const isActiveSuperAdmin =
        row.status === 1 &&
        row.roles.some((r) => r.roleCode === 'SUPER_ADMIN')
      if (isActiveSuperAdmin && activeSuperAdminCount <= 1) {
        return '系统至少保留一名有效超级管理员'
      }
      return null
    },
    [activeSuperAdminCount, currentUser],
  )

  const applyFilterPatch = useCallback(
    (patch: Partial<AdminFilterState>) => {
      clearSelection()
      setPage(1)
      setDraftFilters((prev) => {
        const next = { ...prev, ...patch }
        setAppliedFilters(next)
        return next
      })
    },
    [clearSelection],
  )

  const handleSearchSubmit = (event?: FormEvent) => {
    event?.preventDefault()
    clearSelection()
    setPage(1)
    setAppliedFilters({ ...draftFilters })
  }

  const handleResetFilters = () => {
    clearSelection()
    setPage(1)
    setDraftFilters(DEFAULT_FILTERS)
    setAppliedFilters(DEFAULT_FILTERS)
  }

  const handlePageChange = (nextPage: number) => {
    clearSelection()
    setPage(nextPage)
  }

  const handlePageSizeChange = (nextSize: number) => {
    clearSelection()
    setPage(1)
    setPageSize(nextSize)
  }

  const handleToggleStatus = useCallback(
    async (row: AdminUserVO) => {
      const nextStatus: 0 | 1 = row.status === 1 ? 0 : 1
      setStatusUpdatingId(row.id)
      try {
        const updated = await updateAdminUserStatus(row.id, nextStatus)
        setRecords((prev) =>
          prev.map((item) => (item.id === row.id ? updated : item)),
        )
        toast.success(
          nextStatus === 1
            ? `已启用账号 ${row.username}`
            : `已禁用账号 ${row.username}`,
        )
        if (currentUser && row.id === currentUser.id) {
          await refreshMe()
        }
      } catch (err) {
        toast.error(resolveApiErrorMessage(err, '账号状态切换失败'))
      } finally {
        setStatusUpdatingId(null)
      }
    },
    [currentUser, refreshMe],
  )

  const openDetail = useCallback((userId: number) => {
    setDetailUserId(userId)
    setDetailOpen(true)
  }, [])

  const openRolesDialog = useCallback((row: AdminUserVO) => {
    setRolesTargetUser(row)
    setRolesDialogOpen(true)
  }, [])

  const openDeleteDialog = useCallback((ids: number[]) => {
    setDeleteTargetIds(ids)
    setDeleteResult(null)
    setDeleteDialogOpen(true)
  }, [])

  const handleConfirmDelete = async (reason?: string) => {
    if (deleteTargetIds.length === 0) return
    setDeleteLoading(true)
    try {
      const result = await batchDeleteAdminUsers(deleteTargetIds, reason)
      setDeleteResult(result)
      if (result.failCount === 0) {
        toast.success(`成功删除 ${result.successCount} 个账号`)
      } else if (result.successCount > 0) {
        toast.warning(
          `批量删除完成：成功 ${result.successCount} 条，失败 ${result.failCount} 条`,
        )
      } else {
        toast.error(`删除失败 ${result.failCount} 条，请查看失败明细`)
      }
    } catch (err) {
      toast.error(resolveApiErrorMessage(err, '删除账号失败'))
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleCloseDeleteResult = () => {
    const result = deleteResult
    setDeleteResult(null)
    setDeleteTargetIds([])
    if (result && result.successCount > 0) {
      const nextPage = resolvePageAfterDelete(
        page,
        result.successCount,
        records.length,
      )
      clearSelection()
      if (nextPage !== page) {
        setPage(nextPage)
      } else {
        void loadUsers()
      }
    }
  }

  const desktopColumns = useMemo<UnifiedColumn<AdminUserVO>[]>(
    () => [
      {
        key: 'username',
        header: '登录账号',
        headerClassName: 'whitespace-nowrap',
        className: 'whitespace-nowrap font-medium text-foreground',
        cell: (row) => {
          const protectionReason = getProtectionReason(row)
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold">
                {row.username}
              </span>
              {currentUser && row.id === currentUser.id ? (
                <Badge variant="outline" className="text-[10px]">
                  当前账号
                </Badge>
              ) : protectionReason ? (
                <Badge
                  variant="outline"
                  className="border-[#C87A28]/40 bg-[#C87A28]/10 text-[10px] text-[#8C4F0E]"
                >
                  受保护
                </Badge>
              ) : null}
            </div>
          )
        },
      },
      {
        key: 'realName',
        header: '姓名',
        headerClassName: 'whitespace-nowrap',
        className: 'whitespace-nowrap font-medium text-foreground',
        cell: (row) => (
          <span className="whitespace-nowrap">{row.realName || '-'}</span>
        ),
      },
      {
        key: 'contact',
        header: '邮箱与电话',
        headerClassName: 'whitespace-nowrap',
        className: 'whitespace-nowrap',
        cell: (row) => (
          <div className="text-xs leading-snug">
            <div className="text-foreground">{row.email || '-'}</div>
            <div className="text-muted-foreground">{row.phone || '-'}</div>
          </div>
        ),
      },
      {
        key: 'roles',
        header: '已授角色',
        headerClassName: 'whitespace-nowrap',
        className: 'whitespace-normal min-w-[160px]',
        cell: (row) => (
          <div className="flex flex-wrap gap-1">
            {row.roles.length === 0 ? (
              <span className="text-xs text-muted-foreground">未分配</span>
            ) : (
              row.roles.map((role) => (
                <Badge
                  key={role.id}
                  variant="outline"
                  className={cn(
                    'text-[11px]',
                    getRoleBadgeClassName(String(role.roleCode)),
                  )}
                >
                  {getRoleDisplayName(role)}
                </Badge>
              ))
            )}
          </div>
        ),
      },
      {
        key: 'status',
        header: '状态',
        headerClassName: 'whitespace-nowrap',
        className: 'whitespace-nowrap',
        cell: (row) => {
          const isActive = row.status === 1
          const isUpdating = statusUpdatingId === row.id
          return (
            <div className="flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                aria-label={`切换账号 ${row.username} 状态`}
                disabled={isUpdating}
                onClick={() => void handleToggleStatus(row)}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60',
                  isActive ? 'bg-primary' : 'bg-muted-foreground/35',
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block size-4 rounded-full bg-background shadow-xs transition-transform duration-200',
                    isActive ? 'translate-x-4' : 'translate-x-0',
                  )}
                />
              </button>
              <Badge variant={isActive ? 'secondary' : 'destructive'}>
                {isActive ? '正常' : '已禁用'}
              </Badge>
            </div>
          )
        },
      },
      {
        key: 'lastLoginAt',
        header: '最近登录时间',
        headerClassName: 'whitespace-nowrap',
        className: 'whitespace-nowrap tabular-nums text-xs text-muted-foreground',
        cell: (row) => formatDateTime(row.lastLoginAt),
      },
      {
        key: 'actions',
        header: '操作',
        headerClassName: 'whitespace-nowrap text-right',
        className: 'whitespace-nowrap text-right',
        cell: (row) => {
          const protectionReason = getProtectionReason(row)
          return (
            <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => openDetail(row.id)}
              >
                详情
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-primary hover:text-primary"
                onClick={() => openRolesDialog(row)}
              >
                角色授权
              </Button>
              {protectionReason ? (
                <Tooltip>
                  <TooltipTrigger render={<span className="inline-flex" />}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled
                      className="text-muted-foreground"
                    >
                      删除
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{protectionReason}</TooltipContent>
                </Tooltip>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => openDeleteDialog([row.id])}
                >
                  删除
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [
      currentUser,
      getProtectionReason,
      handleToggleStatus,
      openDeleteDialog,
      openDetail,
      openRolesDialog,
      statusUpdatingId,
    ],
  )

  const canDeleteBatch = !currentUser || isAdmin
  const batchDeleteDisabledReason = !canDeleteBatch
    ? '仅超级管理员或系统管理员可执行批量删除'
    : selectedIds.length === 0
      ? '请先在左侧勾选至少一条账号'
      : undefined

  return (
    <div
      className={cn(
        'w-full min-w-0',
        mobile ? 'space-y-3 overflow-x-hidden pb-4' : 'space-y-5',
      )}
    >
      {mobile ? (
        <>
          {/* 移动端顶部工具栏与搜索筛选（360px / 390px 安全） */}
          <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-foreground">
                  账号与权限管理
                </h1>
                <p className="truncate text-[11px] text-muted-foreground">
                  保护当前登录账号及最后一名有效超级管理员
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() => setRoleDictOpen(true)}
              >
                <BookOpen className="size-3.5" />
                <span>角色字典</span>
              </Button>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-1.5"
            >
              <Select
                value={mobileSearchField}
                onValueChange={(val) => {
                  if (val !== 'username' && val !== 'realName') return
                  clearSelection()
                  const currentValue = draftFilters[mobileSearchField]
                  setMobileSearchField(val)
                  setDraftFilters((prev) => ({
                    ...prev,
                    username: val === 'username' ? currentValue : '',
                    realName: val === 'realName' ? currentValue : '',
                  }))
                }}
              >
                <SelectTrigger className="h-8 w-[68px] shrink-0 px-2 text-xs">
                  <SelectValue>
                    {(val: 'username' | 'realName' | null) =>
                      val === 'realName' ? '姓名' : '账号'
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="username">账号</SelectItem>
                  <SelectItem value="realName">姓名</SelectItem>
                </SelectContent>
              </Select>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={draftFilters[mobileSearchField]}
                  onChange={(event) => {
                    clearSelection()
                    const nextValue = event.target.value
                    setDraftFilters((prev) => ({
                      ...prev,
                      username: mobileSearchField === 'username' ? nextValue : '',
                      realName: mobileSearchField === 'realName' ? nextValue : '',
                    }))
                  }}
                  placeholder={
                    mobileSearchField === 'username'
                      ? '输入登录账号...'
                      : '输入用户姓名...'
                  }
                  className="h-8 pl-8 text-xs"
                />
              </div>
              <Button type="submit" size="sm" className="shrink-0">
                查询
              </Button>
              {draftFilters.username ||
              draftFilters.realName ||
              appliedFilters.username ||
              appliedFilters.realName ||
              appliedFilters.status !== 'all' ||
              appliedFilters.roleCode !== 'all' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="重置筛选"
                  className="shrink-0"
                  onClick={handleResetFilters}
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              ) : null}
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {MOBILE_CHIPS.map((chip) => {
                const active =
                  appliedFilters.status === chip.status &&
                  appliedFilters.roleCode === chip.roleCode
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() =>
                      applyFilterPatch({
                        status: chip.status,
                        roleCode: chip.roleCode,
                      })
                    }
                    className={cn(
                      'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80',
                    )}
                  >
                    {chip.label}
                  </button>
                )
              })}
            </div>
          </div>

          <MobileCardList<AdminUserVO>
            data={records}
            total={total}
            page={page}
            pageSize={pageSize}
            loading={loading}
            selectedIds={selectedIds}
            onSelectChange={setSelectedIds}
            onPageChange={handlePageChange}
            canBatchDelete={canDeleteBatch}
            batchDeleteDisabledReason={batchDeleteDisabledReason}
            batchDeleteLabel={
              selectedIds.length > 0
                ? `批量删除 (${selectedIds.length})`
                : '批量删除'
            }
            onBatchDelete={() => openDeleteDialog(selectedIds)}
            emptyTitle="暂无匹配的账号记录"
            emptyDescription="请尝试调整搜索关键词或状态/角色筛选条件。"
            renderCard={(row) => {
              const isActive = row.status === 1
              const isUpdating = statusUpdatingId === row.id
              const protectionReason = getProtectionReason(row)
              const avatarChar = (row.realName || row.username)
                .slice(0, 1)
                .toUpperCase()

              return (
                <div className="min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {avatarChar}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {row.realName || '-'}
                          </span>
                          <span className="truncate font-mono text-xs text-muted-foreground">
                            {row.username}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1">
                          <Badge
                            variant={isActive ? 'secondary' : 'destructive'}
                            className="h-4 px-1.5 text-[10px]"
                          >
                            {isActive ? '正常' : '已禁用'}
                          </Badge>
                          {row.roles.map((role) => (
                            <Badge
                              key={role.id}
                              variant="outline"
                              className={cn(
                                'h-4 px-1.5 text-[10px]',
                                getRoleBadgeClassName(String(role.roleCode)),
                              )}
                            >
                              {getRoleDisplayName(role)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="shrink-0 px-1.5 text-muted-foreground"
                      onClick={() => openDetail(row.id)}
                    >
                      <Eye className="size-3" />
                      <span>详情</span>
                    </Button>
                  </div>

                  <div className="truncate border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
                    {row.email || row.phone || '-'} · 最近登录{' '}
                    {formatTime(row.lastLoginAt)}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 border-t border-border/60 pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 w-full px-1 text-xs"
                      onClick={() => openRolesDialog(row)}
                    >
                      <ShieldCheck className="size-3.5 shrink-0" />
                      <span className="truncate">角色授权</span>
                    </Button>

                    <Button
                      type="button"
                      variant={isActive ? 'outline' : 'secondary'}
                      size="sm"
                      disabled={isUpdating}
                      className="h-8 w-full px-1 text-xs"
                      onClick={() => void handleToggleStatus(row)}
                    >
                      {isActive ? (
                        <>
                          <Slash className="size-3.5 shrink-0" />
                          <span>禁用</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3.5 shrink-0" />
                          <span>启用</span>
                        </>
                      )}
                    </Button>

                    {protectionReason ? (
                      <Tooltip>
                        <TooltipTrigger render={<span className="inline-flex w-full" />}>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled
                            title={protectionReason}
                            className="h-8 w-full px-1 text-xs text-muted-foreground"
                          >
                            <Trash2 className="size-3.5 shrink-0" />
                            <span>删除</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{protectionReason}</TooltipContent>
                      </Tooltip>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-8 w-full px-1 text-xs"
                        onClick={() => openDeleteDialog([row.id])}
                      >
                        <Trash2 className="size-3.5 shrink-0" />
                        <span>删除</span>
                      </Button>
                    )}
                  </div>
                </div>
              )
            }}
          />
        </>
      ) : (
        <>
          {/* 桌面端页面头部 */}
          <section className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                账号与角色权限管理
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                统一维护平台 6 类角色账号状态与授权，保护当前登录账号及最后一名有效超级管理员
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleDictOpen(true)}
              >
                <BookOpen className="size-4" />
                <span>查看角色字典</span>
              </Button>
              <Link
                to="/profile"
                className={cn(buttonVariants({ variant: 'default' }))}
              >
                <UserCog className="size-4" />
                <span>个人中心</span>
              </Link>
            </div>
          </section>

          {/* 桌面端筛选栏卡片 */}
          <section className="rounded-xl border border-border bg-card p-4">
            <form
              onSubmit={handleSearchSubmit}
              className="grid grid-cols-1 items-end gap-3 md:grid-cols-2 lg:grid-cols-12"
            >
              <div className="space-y-1.5 lg:col-span-3">
                <Label htmlFor="admin-filter-username" className="text-xs">
                  登录账号 (username)
                </Label>
                <Input
                  id="admin-filter-username"
                  value={draftFilters.username}
                  onChange={(event) => {
                    clearSelection()
                    setDraftFilters((prev) => ({
                      ...prev,
                      username: event.target.value,
                    }))
                  }}
                  placeholder="请输入登录账号"
                />
              </div>

              <div className="space-y-1.5 lg:col-span-2">
                <Label htmlFor="admin-filter-realname" className="text-xs">
                  姓名 (realName)
                </Label>
                <Input
                  id="admin-filter-realname"
                  value={draftFilters.realName}
                  onChange={(event) => {
                    clearSelection()
                    setDraftFilters((prev) => ({
                      ...prev,
                      realName: event.target.value,
                    }))
                  }}
                  placeholder="请输入姓名"
                />
              </div>

              <div className="space-y-1.5 lg:col-span-2">
                <Label className="text-xs">账号状态</Label>
                <Select
                  value={draftFilters.status}
                  onValueChange={(value) => {
                    if (value === 'all' || value === '0' || value === '1') {
                      applyFilterPatch({ status: value })
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(val: AdminFilterState['status'] | null) =>
                        val ? STATUS_LABEL_MAP[val] : '全部'
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部</SelectItem>
                    <SelectItem value="1">正常</SelectItem>
                    <SelectItem value="0">已禁用</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 lg:col-span-3">
                <Label className="text-xs">角色筛选</Label>
                <Select
                  value={draftFilters.roleCode}
                  onValueChange={(value) => {
                    if (
                      value === 'all' ||
                      ALL_ROLE_CODES.includes(value as RoleCode)
                    ) {
                      applyFilterPatch({
                        roleCode: value as AdminFilterState['roleCode'],
                      })
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(val: AdminFilterState['roleCode'] | null) => {
                        if (!val || val === 'all') return '全部角色'
                        return `${ROLE_LABELS[val]} (${val})`
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部角色</SelectItem>
                    {ALL_ROLE_CODES.map((code) => (
                      <SelectItem key={code} value={code}>
                        {ROLE_LABELS[code]} ({code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2 lg:col-span-2">
                <Button type="submit" className="flex-1">
                  <Search className="size-3.5" />
                  <span>查询</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                >
                  重置
                </Button>
              </div>
            </form>
          </section>

          {/* 桌面端统一列表组件 */}
          <UnifiedDataTable<AdminUserVO>
            columns={desktopColumns}
            data={records}
            total={total}
            page={page}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            loading={loading}
            selectedIds={selectedIds}
            onSelectChange={setSelectedIds}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            canBatchDelete={canDeleteBatch}
            batchDeleteDisabledReason={batchDeleteDisabledReason}
            batchDeleteLabel={
              selectedIds.length > 0
                ? `批量逻辑删除 (${selectedIds.length})`
                : '批量逻辑删除'
            }
            onBatchDelete={() => openDeleteDialog(selectedIds)}
            emptyTitle="暂无匹配的账号记录"
            emptyDescription="请尝试调整账号、姓名、状态或角色筛选条件。"
            selectionBarExtra={
              <span className="inline-flex items-center gap-1 rounded-md border border-[#C87A28]/30 bg-[#C87A28]/10 px-2 py-0.5 text-xs text-[#8C4F0E]">
                <Info className="size-3.5 shrink-0 text-[#C87A28]" />
                <span>
                  不可删除当前登录账号或最后一名有效超级管理员
                </span>
              </span>
            }
          />
        </>
      )}

      {/* 弹窗组（桌面与移动端共享） */}
      <RoleDictionaryDialog
        open={roleDictOpen}
        onOpenChange={setRoleDictOpen}
      />

      <UserDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        userId={detailUserId}
      />

      <UserRolesDialog
        open={rolesDialogOpen}
        onOpenChange={setRolesDialogOpen}
        user={rolesTargetUser}
        onSuccess={() => {
          void loadUsers()
        }}
      />

      <BatchDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        entityLabel="系统账号"
        selectedCount={deleteTargetIds.length}
        reasonPlaceholder="请输入逻辑删除原因（可选，用于操作留痕）"
        protectionNotice="系统受保护规则：无法删除当前登录账号或最后一名有效超级管理员；批量操作若包含受保护账号，将在回执中展示逐条失败原因。"
        loading={deleteLoading}
        result={deleteResult}
        onConfirm={handleConfirmDelete}
        onCloseResult={handleCloseDeleteResult}
      />
    </div>
  )
}
