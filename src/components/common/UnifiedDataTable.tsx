import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export interface UnifiedColumn<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  className?: string
  headerClassName?: string
}

export interface UnifiedDataTableProps<T extends { id: number }> {
  columns: UnifiedColumn<T>[]
  data: T[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
  selectedIds: number[]
  onSelectChange: (ids: number[]) => void
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  canBatchDelete?: boolean
  batchDeleteDisabledReason?: string
  onBatchDelete?: () => void
  batchDeleteLabel?: string
  isRowSelectable?: (row: T) => boolean
  emptyTitle?: string
  emptyDescription?: string
  selectionBarExtra?: ReactNode
  getRowId?: (row: T) => number
}

function buildPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) {
    pages.push('ellipsis')
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }
  if (end < totalPages - 1) {
    pages.push('ellipsis')
  }
  pages.push(totalPages)

  return pages
}

export function UnifiedDataTable<T extends { id: number }>({
  columns,
  data,
  total,
  page,
  pageSize,
  loading = false,
  selectedIds,
  onSelectChange,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  canBatchDelete = true,
  batchDeleteDisabledReason,
  onBatchDelete,
  batchDeleteLabel = '批量删除',
  isRowSelectable,
  emptyTitle = '暂无数据',
  emptyDescription = '当前筛选条件下暂无符合要求的记录。',
  selectionBarExtra,
  getRowId,
}: UnifiedDataTableProps<T>) {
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
  const pageNumbers = buildPageNumbers(page, totalPages)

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

  const handlePageSizeChange = (nextSize: number) => {
    if (nextSize === pageSize) return
    if (selectedIds.length > 0) {
      onSelectChange([])
    }
    onPageSizeChange?.(nextSize)
  }

  const isBatchDisabled = !canBatchDelete || selectedIds.length === 0 || loading
  const resolvedDisabledReason = !canBatchDelete
    ? batchDeleteDisabledReason || '当前账号无批量删除权限'
    : selectedIds.length === 0
      ? batchDeleteDisabledReason || '请先在左侧勾选至少一条记录'
      : ''

  const batchDeleteButton = (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={isBatchDisabled}
      onClick={onBatchDelete}
    >
      <Trash2 className="size-3.5" />
      <span>{batchDeleteLabel}</span>
    </Button>
  )

  return (
    <div className="space-y-3">
      {/* 顶部选择与批量操作栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            已选{' '}
            <span className="font-semibold text-foreground">
              {selectedIds.length}
            </span>{' '}
            项
          </span>
          {selectedIds.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onSelectChange([])}
            >
              清空选择
            </Button>
          ) : null}
          {selectableIds.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={loading}
              onClick={() => handleToggleAll(!allPageSelected)}
            >
              {allPageSelected ? '取消全选本页' : '全选本页'}
            </Button>
          ) : null}
          {selectionBarExtra}
        </div>

        <div className="flex items-center gap-2.5">
          {onBatchDelete ? (
            isBatchDisabled && resolvedDisabledReason ? (
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  {batchDeleteButton}
                </TooltipTrigger>
                <TooltipContent>{resolvedDisabledReason}</TooltipContent>
              </Tooltip>
            ) : (
              batchDeleteButton
            )
          ) : null}
          {onBatchDelete && !canBatchDelete && resolvedDisabledReason ? (
            <span className="hidden text-xs text-muted-foreground lg:inline">
              {resolvedDisabledReason}
            </span>
          ) : null}
        </div>
      </div>

      {/* 桌面端统一表格 */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {loading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : data.length === 0 ? (
          <div className="p-6">
            <EmptyState title={emptyTitle} description={emptyDescription} />
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-11 pl-4">
                  <Checkbox
                    aria-label={allPageSelected ? '取消全选本页' : '全选本页'}
                    checked={allPageSelected}
                    indeterminate={somePageSelected}
                    disabled={selectableIds.length === 0}
                    onCheckedChange={(checked) =>
                      handleToggleAll(Boolean(checked))
                    }
                  />
                </TableHead>
                {columns.map((col) => (
                  <TableHead key={col.key} className={col.headerClassName}>
                    {col.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => {
                const rowId = resolveId(row)
                const selectable = isRowSelectable
                  ? isRowSelectable(row)
                  : true
                const checked = selectedSet.has(rowId)

                return (
                  <TableRow
                    key={rowId}
                    data-state={checked ? 'selected' : undefined}
                  >
                    <TableCell className="w-11 pl-4">
                      <Checkbox
                        aria-label={`选择记录 ${rowId}`}
                        checked={checked}
                        disabled={!selectable}
                        onCheckedChange={(next) =>
                          handleToggleRow(rowId, Boolean(next))
                        }
                      />
                    </TableCell>
                    {columns.map((col) => (
                      <TableCell key={col.key} className={cn(col.className)}>
                        {col.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* 服务端分页栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-sm">
        <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
          <span>
            共 <strong className="font-medium text-foreground">{total}</strong>{' '}
            条记录
          </span>
          {onPageSizeChange ? (
            <div className="flex items-center gap-1.5">
              <span>每页</span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  if (value) handlePageSizeChange(Number(value))
                }}
              >
                <SelectTrigger size="sm" className="w-[74px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size} 条
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => handlePageChange(page - 1)}
          >
            <ChevronLeft className="size-4" />
            <span>上一页</span>
          </Button>

          {pageNumbers.map((item, idx) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-xs text-muted-foreground"
              >
                ...
              </span>
            ) : (
              <Button
                key={item}
                type="button"
                variant={item === page ? 'default' : 'outline'}
                size="sm"
                className="min-w-8 px-2"
                disabled={loading}
                onClick={() => handlePageChange(item)}
              >
                {item}
              </Button>
            ),
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages || loading}
            onClick={() => handlePageChange(page + 1)}
          >
            <span>下一页</span>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
