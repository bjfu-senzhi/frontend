import { useState, type ReactNode } from 'react'
import { Search as SearchIcon } from 'lucide-react'
import { MobileCardList } from '@/components/common/MobileCardList'
import { UnifiedDataTable, type UnifiedColumn } from '@/components/common/UnifiedDataTable'
import { BatchDeleteDialog } from '@/components/common/BatchDeleteDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useTableSelection } from '@/hooks/useTableSelection'
import { useViewport } from '@/hooks/useViewport'
import type { BatchDeleteRequest, BatchDeleteResult, PageResult } from '@/types/common'
import type { ArchiveItem, ArchiveResult, Search } from '@/types/expert'
import { expertApi } from '@/api/expert'
import { useCommand, useLoad } from '../hooks'
import { labels } from '../labels'
import { ErrorBox } from './ExpertUi'

type Slot<T> = { id: number; record: T }
export function PagedList<T>({
  mobile, load, render, statusOptions = [], initialStatus = '', archive, revision = 0, filterLabel = '状态', verificationStates = false, allowAll = true,
}: {
  mobile: boolean; load: (query: Search, status: string) => Promise<PageResult<T>>
  render: (row: T) => ReactNode; statusOptions?: readonly string[]; initialStatus?: string
  archive?: (row: T) => ArchiveItem | undefined; revision?: number; filterLabel?: string
  verificationStates?: boolean; allowAll?: boolean
}) {
  const [filters, setFilters] = useState({ page: 1, pageSize: 10, keyword: '', status: initialStatus })
  const [search, setSearch] = useState('')
  const [batch, setBatch] = useState<ArchiveItem[] | null>(null)
  const [result, setResult] = useState<BatchDeleteResult | null>(null)
  const selection = useTableSelection()
  const { isMobile } = useViewport()
  const { status, ...query } = filters
  const listing = useLoad(JSON.stringify(filters) + ':' + revision, () => load(query, status))
  const command = useCommand(listing.refresh)
  const currentPage = listing.data?.page ?? filters.page
  const slots = (listing.data?.records ?? []).map((record, index) => ({ id: index + 1, record }))
  const selectionIds = listing.loading ? [] : selection.selectedIds.filter((id) => slots.some((slot) => slot.id === id))
  function update(patch: Partial<typeof filters>) {
    selection.clearSelection()
    setFilters((value) => ({ ...value, ...patch }))
  }
  function queue(request: BatchDeleteRequest) {
    const wanted = new Set(request.ids)
    setBatch(slots.filter((slot) => wanted.has(slot.id)).flatMap((slot) => {
      const item = archive?.(slot.record)
      return item ? [item] : []
    }))
    setResult(null)
  }
  function done(server: ArchiveResult, items: ArchiveItem[]) {
    setResult({
      ...server,
      failures: server.failures.map((entry, index) => ({ id: index + 1,
        name: entry.name ?? '记录 ' + String(entry.id), reason: entry.reason })),
    })
    selection.clearSelection()
    if (server.successCount && server.successCount >= slots.length) {
      update({ page: selection.resolvePageAfterDelete(currentPage, server.successCount, slots.length) })
    }
    setBatch(items)
    listing.refresh()
  }
  const enabled = archive !== undefined
  const statusLabel = (value: string) => verificationStates && value === 'PENDING_REVIEW' ? '待复核' : labels[value] ?? value
  const reason = enabled ? '仅已关闭的问题可以归档' : '此列表保留历史，暂不支持删除或归档'
  const columns: UnifiedColumn<Slot<T>>[] = [{ key: 'record', header: '记录', className: 'whitespace-normal',
    cell: ({ record, id }) => <div className="flex min-w-0 items-center justify-between gap-3">
      <div className="min-w-0 flex-1">{render(record)}</div>
      {enabled ? <Button size="sm" variant="ghost" disabled={!archive(record)} title={reason}
        onClick={() => queue({ ids: [id] })}>归档</Button> : null}
    </div> }]
  const props = {
    data: slots, total: listing.data?.total ?? 0, page: currentPage, pageSize: filters.pageSize,
    loading: listing.loading, selectedIds: selectionIds, onSelectChange: selection.setSelectedIds,
    onPageChange: (page: number) => update({ page }), canBatchDelete: enabled,
    batchDeleteDisabledReason: reason, batchDeleteLabel: '批量归档',
    onBatchDelete: () => queue({ ids: selectionIds }),
    isRowSelectable: (row: Slot<T>) => !enabled || archive(row.record) !== undefined,
  }
  return <div className="flex min-w-0 flex-col gap-3">
    <form className="flex min-w-0 flex-wrap gap-2" onSubmit={(event) => {
      event.preventDefault()
      update({ keyword: search.trim(), page: 1 })
    }}>
      <Input aria-label="搜索关键词" placeholder="搜索关键词" value={search} onChange={(e) => setSearch(e.target.value)}
        className="min-w-28 flex-1" maxLength={120} />
      {statusOptions.length ? <Select value={status || 'all'} onValueChange={(value) => { if (value) update({ status: value === 'all' ? '' : value, page: 1 }) }}>
        <SelectTrigger aria-label={filterLabel}><SelectValue>{status ? statusLabel(status) : '全部状态'}</SelectValue></SelectTrigger>
        <SelectContent><SelectGroup>{allowAll ? <SelectItem value="all">全部状态</SelectItem> : null}
          {statusOptions.map((option) => <SelectItem key={option} value={option}>{statusLabel(option)}</SelectItem>)}
        </SelectGroup></SelectContent>
      </Select> : null}
      <Button type="submit" variant="outline"><SearchIcon data-icon="inline-start" />搜索</Button>
      <Button type="button" variant="ghost" onClick={() => { setSearch(''); update({ keyword: '', page: 1, status: initialStatus }) }}>重置</Button>
    </form>
    <ErrorBox message={listing.error ?? command.error} retry={listing.error ? listing.refresh : undefined} />
    {listing.error ? null : mobile || isMobile ? <MobileCardList {...props} renderCard={({ record, id }) => <div className="flex min-w-0 flex-col gap-2">
      {render(record)}
      {enabled ? <Button className="self-start" size="sm" variant="outline" disabled={!archive(record)}
        title={reason} onClick={() => queue({ ids: [id] })}>归档</Button> : null}
    </div>} /> : <UnifiedDataTable {...props} columns={columns} onPageSizeChange={(pageSize) => update({ page: 1, pageSize })} />}
    {batch ? <BatchDeleteDialog open onOpenChange={(open) => { if (!open) { setBatch(null); setResult(null) } }}
      entityLabel="问题归档" selectedCount={batch.length} showReasonInput={false}
      protectionNotice="只归档符合条件的已关闭问题，历史答复不会删除。" loading={command.busy} result={result}
      onConfirm={() => command.run(async () => {
        if (batch.length !== 1) return expertApi.archiveBatch(batch)
        const [item] = batch
        await expertApi.questionAction(item.id, 'archive', { version: item.version })
        return { successCount: 1, failCount: 0, failures: [] }
      }, (response) => done(response, batch))} /> : null}
  </div>
}

