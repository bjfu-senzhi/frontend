import { useCallback, useEffect, useState } from 'react'
import {
  AudioLines,
  Clock3,
  Database,
  Eye,
  Images,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  batchDeleteSamples,
  deleteSample,
  getSampleStats,
  listSamples,
} from '@/api/sample'
import { BatchDeleteDialog, MobileCardList, UnifiedDataTable } from '@/components/common'
import type { UnifiedColumn } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { BatchDeleteResult, PageResult } from '@/types/common'
import type { SampleSource, SampleStatsVO, SampleType, SampleVO } from '@/types/sample'
import { SAMPLE_SOURCE_LABELS, SAMPLE_TYPE_LABELS } from '@/types/sample'
import { formatDateTime } from '@/utils/format'
import { SampleDetailDialog } from './components/SampleDetailDialog'

interface SampleCenterPageProps {
  mobile?: boolean
}

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: number
  hint?: string
}) {
  return (
    <Card size="sm" className="gap-0">
      <CardContent className="flex items-center gap-3 py-3">
        <span className="grid size-9 place-items-center rounded-xl bg-secondary text-primary">
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-lg font-semibold tabular-nums">
            {value}
            {hint ? <span className="ml-1 text-xs font-normal text-muted-foreground">{hint}</span> : null}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function SampleCenterPage({ mobile = false }: SampleCenterPageProps) {
  const [stats, setStats] = useState<SampleStatsVO | null>(null)
  const [result, setResult] = useState<PageResult<SampleVO> | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sampleType, setSampleType] = useState<SampleType | 'ALL'>('ALL')
  const [sourceType, setSourceType] = useState<SampleSource | 'ALL'>('ALL')
  const [pendingOnly, setPendingOnly] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteResult, setDeleteResult] = useState<BatchDeleteResult | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  const reload = useCallback(() => setRefreshToken((value) => value + 1), [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        const [statsData, pageData] = await Promise.all([
          getSampleStats(),
          listSamples({
            page,
            pageSize,
            sampleType: sampleType === 'ALL' ? undefined : sampleType,
            sourceType: sourceType === 'ALL' ? undefined : sourceType,
            pendingOnly: pendingOnly || undefined,
            keyword: appliedKeyword.trim() || undefined,
          }),
        ])
        if (cancelled) return
        setStats(statsData)
        setResult(pageData)
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '样本列表加载失败')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [appliedKeyword, page, pageSize, pendingOnly, sampleType, sourceType, refreshToken])

  const openDetail = (id: number) => {
    setDetailId(id)
    setDetailOpen(true)
  }

  const confirmBatchDelete = async (reason?: string) => {
    setDeleting(true)
    try {
      const ids = selectedIds
      const res = await batchDeleteSamples(ids, reason)
      setDeleteResult(res)
      setSelectedIds([])
      if (res.failCount > 0) {
        toast.warning(`删除完成：成功 ${res.successCount} 条，失败 ${res.failCount} 条`)
      } else {
        toast.success(`已删除 ${res.successCount} 条样本`)
      }
      const remaining = (result?.records.length ?? 0) - ids.length
      if (remaining <= 0 && page > 1) {
        setPage((value) => Math.max(1, value - 1))
      } else {
        reload()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '批量删除失败')
    } finally {
      setDeleting(false)
    }
  }

  const removeOne = async (sample: SampleVO) => {
    try {
      await deleteSample(sample.id)
      toast.success(`已删除样本 #${sample.id}`)
      const remaining = (result?.records.length ?? 0) - 1
      if (remaining <= 0 && page > 1) {
        setPage((value) => Math.max(1, value - 1))
      } else {
        reload()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const columns: UnifiedColumn<SampleVO>[] = [
    {
      key: 'id',
      header: '编号',
      cell: (row) => <span className="font-medium">#{row.id}</span>,
    },
    {
      key: 'species',
      header: '物种',
      cell: (row) =>
        row.speciesName ? (
          <span className="text-sm">{row.speciesName}</span>
        ) : (
          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
            待鉴定
          </Badge>
        ),
    },
    {
      key: 'type',
      header: '介质',
      cell: (row) => (
        <Badge variant="outline" className="gap-1 whitespace-nowrap">
          {row.sampleType === 'IMAGE' ? <Images className="size-3" /> : <AudioLines className="size-3" />}
          {row.sampleTypeName}
        </Badge>
      ),
    },
    {
      key: 'source',
      header: '来源',
      cell: (row) => <span className="text-sm">{row.sourceTypeName}</span>,
    },
    {
      key: 'collectedAt',
      header: '采集时间',
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {row.collectedAt ? formatDateTime(row.collectedAt) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '操作',
      cell: (row) => (
        <div className="flex justify-end gap-1.5">
          <Button type="button" size="xs" variant="outline" onClick={() => openDetail(row.id)}>
            <Eye className="size-3" />
            详情
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="text-destructive"
            onClick={() => void removeOne(row)}
          >
            <Trash2 className="size-3" />
            删除
          </Button>
        </div>
      ),
    },
  ]

  const filterBar = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={sampleType}
        onValueChange={(value) => {
          setSampleType((value as SampleType | 'ALL') ?? 'ALL')
          setPage(1)
          setSelectedIds([])
        }}
      >
        <SelectTrigger size="sm" className="w-[108px]">
          <SelectValue>
            {sampleType === 'ALL' ? '全部介质' : SAMPLE_TYPE_LABELS[sampleType]}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部介质</SelectItem>
          {(Object.keys(SAMPLE_TYPE_LABELS) as SampleType[]).map((item) => (
            <SelectItem key={item} value={item}>
              {SAMPLE_TYPE_LABELS[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={sourceType}
        onValueChange={(value) => {
          setSourceType((value as SampleSource | 'ALL') ?? 'ALL')
          setPage(1)
          setSelectedIds([])
        }}
      >
        <SelectTrigger size="sm" className="w-[116px]">
          <SelectValue>
            {sourceType === 'ALL' ? '全部来源' : SAMPLE_SOURCE_LABELS[sourceType]}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部来源</SelectItem>
          {(Object.keys(SAMPLE_SOURCE_LABELS) as SampleSource[]).map((item) => (
            <SelectItem key={item} value={item}>
              {SAMPLE_SOURCE_LABELS[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Checkbox
          checked={pendingOnly}
          onCheckedChange={(checked) => {
            setPendingOnly(Boolean(checked))
            setPage(1)
            setSelectedIds([])
          }}
        />
        仅看待鉴定
      </label>

      <div className="flex items-center gap-1.5">
        <Input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              setAppliedKeyword(keyword)
              setPage(1)
            }
          }}
          placeholder="备注 / 物种名关键词"
          className="h-8 w-[168px] text-sm"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setAppliedKeyword(keyword)
            setPage(1)
          }}
        >
          查询
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={loading} onClick={reload}>
          <RefreshCw className="size-3.5" />
        </Button>
      </div>
    </div>
  )

  const statsRow = (
    <div className={mobile ? 'grid grid-cols-2 gap-2' : 'grid gap-3 sm:grid-cols-2 xl:grid-cols-4'}>
      <StatCard icon={<Database className="size-4" />} label="样本总数" value={stats?.totalCount ?? 0} />
      <StatCard icon={<Images className="size-4" />} label="图像样本" value={stats?.imageCount ?? 0} />
      <StatCard icon={<AudioLines className="size-4" />} label="音频样本" value={stats?.audioCount ?? 0} />
      <StatCard icon={<Clock3 className="size-4" />} label="待鉴定" value={stats?.pendingCount ?? 0} />
    </div>
  )

  const deleteDialog = (
    <BatchDeleteDialog
      open={deleteOpen}
      onOpenChange={(open) => {
        setDeleteOpen(open)
        if (!open) setDeleteResult(null)
      }}
      entityLabel="样本"
      selectedCount={selectedIds.length}
      result={deleteResult}
      loading={deleting}
      onConfirm={confirmBatchDelete}
      onCloseResult={() => {
        setDeleteResult(null)
        setSelectedIds([])
      }}
    />
  )

  const detailDialog = (
    <SampleDetailDialog open={detailOpen} onOpenChange={setDetailOpen} sampleId={detailId} />
  )

  if (mobile) {
    return (
      <div className="space-y-3 pb-4">
        {statsRow}
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          {filterBar}
        </div>
        <MobileCardList<SampleVO>
          data={result?.records ?? []}
          total={result?.total ?? 0}
          page={page}
          pageSize={pageSize}
          loading={loading}
          selectedIds={selectedIds}
          onSelectChange={setSelectedIds}
          onPageChange={setPage}
          onBatchDelete={() => setDeleteOpen(true)}
          canBatchDelete
          emptyTitle="还没有样本"
          emptyDescription="识别结果保存或现场观察上报后，会在这里形成可统计的样本。"
          renderCard={(row) => (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {row.speciesName || '待鉴定样本'}
                </span>
                <Badge variant="outline">{row.sampleTypeName}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                #{row.id} · {row.sourceTypeName}
                {row.collectedAt ? ` · ${formatDateTime(row.collectedAt)}` : ''}
              </p>
              <div className="flex gap-2 pt-0.5">
                <Button type="button" size="xs" variant="outline" onClick={() => openDetail(row.id)}>
                  <Eye className="size-3" />
                  详情
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => void removeOne(row)}
                >
                  <Trash2 className="size-3" />
                  删除
                </Button>
              </div>
            </div>
          )}
        />
        {deleteDialog}
        {detailDialog}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">样本中心</h1>
          <p className="text-sm text-muted-foreground">
            图像与音频样本的统一台账：一份媒体只对应一条样本，待鉴定样本可后续补种物种。
          </p>
        </div>
      </header>

      {statsRow}

      <div className="space-y-2 rounded-xl border border-border bg-card px-3 py-2.5">
        {filterBar}
      </div>

      <UnifiedDataTable<SampleVO>
        columns={columns}
        data={result?.records ?? []}
        total={result?.total ?? 0}
        page={page}
        pageSize={pageSize}
        loading={loading}
        selectedIds={selectedIds}
        onSelectChange={setSelectedIds}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
        onBatchDelete={() => setDeleteOpen(true)}
        canBatchDelete
        batchDeleteLabel="批量删除样本"
        emptyTitle="还没有样本"
        emptyDescription="识别结果保存或现场观察上报后，会在这里形成可统计的样本。"
      />

      {deleteDialog}
      {detailDialog}
    </div>
  )
}
