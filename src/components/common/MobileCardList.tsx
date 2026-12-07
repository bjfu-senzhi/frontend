import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface MobileCardListProps<T extends { id: number }> {
  data: T[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
  selectedIds: number[]
  onSelectChange: (ids: number[]) => void
  onPageChange: (page: number) => void
  canBatchDelete?: boolean
  batchDeleteDisabledReason?: string
  onBatchDelete?: () => void
  batchDeleteLabel?: string
  isRowSelectable?: (row: T) => boolean
  renderCard: (row: T) => ReactNode
  emptyTitle?: string
  emptyDescription?: string
  selectionBarExtra?: ReactNode
  getRowId?: (row: T) => number
  className?: string
}

export function MobileCardList<T extends { id: number }>({
  data,
  total,
  page,
  pageSize,
  loading = false,
  selectedIds,
  onSelectChange,
  onPageChange,
  canBatchDelete = true,
  batchDeleteDisabledReason,
  onBatchDelete,
  batchDeleteLabel = '批量删除',
  isRowSelectable,
  renderCard,
  emptyTitle = '暂无数据',
  emptyDescription = '当前筛选条件下暂无符合要求的记录。',
  selectionBarExtra,
  getRowId,
  className,
}: MobileCardListProps<T>) {
  const resolveId = (row: T) => (getRowId ? getRowId(row) : row.id)

  const selectableIds = data
    .filter((row) => (isRowSelectable ? isRowSelectable(row) : true))
    .map(resolveId)

  const selectedSet = new Set(selectedIds)
  const allPageSelected =
    selectableIds.length > 0 && selectableIds.every((id) => selectedSet.has(id))
  const somePageSelected =
    selectableIds.some((id) => selectedSet.has(id)) && !allPageSelected

  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))

  const handleToggleAll = (checked: boolean) => {
    if (checked) {
      const merged = new Set(selectedIds)
      selectableIds.forEach((id) => merged.add(id))
      onSelectChange(Array.from(merged))
    } else {
      const pageIdSet = new Set(selectableIds)
      onSelectChange(selectedIds.filter((id) => !pageIdSet.has(id)))
    }
  }

  const handleToggleRow = (id: number, checked: boolean) => {
    if (checked) {
      if (!selectedSet.has(id)) {
        onSelectChange([...selectedIds, id])
      }
    } else {
      onSelectChange(selectedIds.filter((item) => item !== id))
    }
  }

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return
    if (selectedIds.length > 0) {
      onSelectChange([])
    }
    onPageChange(nextPage)
  }

  const isBatchDisabled = !canBatchDelete || selectedIds.length === 0 || loading
  const disabledHint = !canBatchDelete
    ? batchDeleteDisabledReason || '当前账号无批量删除权限'
    : selectedIds.length === 0
      ? batchDeleteDisabledReason || '请先勾选记录后再批量删除'
      : ''

  return (
    <div className={cn('w-full min-w-0 space-y-3', className)}>
      {/* 移动端吸顶全选与批删工具栏（360px/390px 安全） */}
      <div className="sticky top-0 z-10 rounded-xl border border-border bg-card/95 p-3 backdrop-blur-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Checkbox
              aria-label={allPageSelected ? '取消全选本页' : '全选本页'}
              checked={allPageSelected}
              indeterminate={somePageSelected}
              disabled={selectableIds.length === 0 || loading}
              onCheckedChange={(checked) => handleToggleAll(Boolean(checked))}
            />
            <button
              type="button"
              disabled={selectableIds.length === 0 || loading}
              onClick={() => handleToggleAll(!allPageSelected)}
              className="text-xs font-medium text-foreground disabled:opacity-50"
            >
              {allPageSelected ? '取消全选' : '全选本页'}
            </button>
            <span className="text-xs text-muted-foreground">
              已选{' '}
              <strong className="font-semibold text-foreground">
                {selectedIds.length}
              </strong>
            </span>
            {selectedIds.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onSelectChange([])}
              >
                清空
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {selectionBarExtra}
            {onBatchDelete ? (
              <Button
                type="button"
                variant="destructive"
                size="xs"
                disabled={isBatchDisabled}
                onClick={onBatchDelete}
              >
                <Trash2 className="size-3" />
                <span>{batchDeleteLabel}</span>
              </Button>
            ) : null}
          </div>
        </div>

        {onBatchDelete && isBatchDisabled && disabledHint ? (
          <p className="mt-1.5 text-[11px] leading-tight text-muted-foreground">
            {disabledHint}
          </p>
        ) : null}
      </div>

      {/* 卡片列表区域 */}
      {loading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="space-y-2.5">
          {data.map((row) => {
            const rowId = resolveId(row)
            const selectable = isRowSelectable ? isRowSelectable(row) : true
            const checked = selectedSet.has(rowId)

            return (
              <Card
                key={rowId}
                size="sm"
                className={cn(
                  'w-full min-w-0 p-3 transition-colors',
                  checked && 'ring-primary/50 bg-secondary/20',
                )}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="pt-0.5 shrink-0">
                    <Checkbox
                      aria-label={`选择记录 ${rowId}`}
                      checked={checked}
                      disabled={!selectable}
                      onCheckedChange={(next) =>
                        handleToggleRow(rowId, Boolean(next))
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    {renderCard(row)}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* 移动端紧凑分页栏 */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs">
        <span className="shrink-0 text-muted-foreground">
          共 <strong className="font-medium text-foreground">{total}</strong> 条
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={page <= 1 || loading}
            onClick={() => handlePageChange(page - 1)}
          >
            <ChevronLeft className="size-3.5" />
            <span>上一页</span>
          </Button>
          <span className="min-w-12 text-center font-medium text-foreground">
            {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={page >= totalPages || loading}
            onClick={() => handlePageChange(page + 1)}
          >
            <span>下一页</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
