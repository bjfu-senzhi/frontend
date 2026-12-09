import { useEffect, useState } from 'react'
import { Binoculars, Loader2, Save, Send } from 'lucide-react'
import { toast } from 'sonner'
import {
  batchDeleteObservations,
  deleteObservation,
  listObservations,
  saveObservation,
} from '@/api/fieldExec'
import {
  BatchDeleteDialog,
  MediaUploader,
  UnifiedDataTable,
  type UnifiedColumn,
} from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type {
  BatchDeleteResult,
  FileMetadataVO,
  PageResult,
} from '@/types/common'
import type {
  LocationSource,
  MediaFileCommand,
  ObservationQuery,
  ObservationStatus,
  ObservationVO,
} from '@/types/fieldExec'
import {
  LOCATION_SOURCE_LABELS,
  OBSERVATION_STATUS_LABELS,
} from '@/types/fieldExec'
import { toIsoLike, toLocalInput } from './datetime'
import { FieldExecNav } from './FieldExecNav'

interface ObservationPageProps {
  mobile?: boolean
}

const EMPTY_FORM = {
  taskId: '',
  zoneId: '',
  siteId: '',
  gpsCheckId: '',
  unitId: '',
  habitat: '',
  quantity: '',
  behaviorDesc: '',
  tentativeSpecies: '',
  lng: '',
  lat: '',
  source: 'GPS_SYSTEM' as LocationSource,
  remark: '',
}

function statusVariant(status: ObservationStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'APPROVED') return 'default'
  if (status === 'NEED_FIX') return 'destructive'
  if (status === 'SUBMITTED') return 'secondary'
  return 'outline'
}

export function ObservationPage({ mobile = false }: ObservationPageProps) {
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [observeAt, setObserveAt] = useState(toLocalInput(new Date()))
  const [mediaFiles, setMediaFiles] = useState<FileMetadataVO[]>([])
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState<ObservationQuery>({ page: 1, pageSize: 10 })
  const [pageData, setPageData] = useState<PageResult<ObservationVO>>({
    records: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 1,
  })
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteResult, setDeleteResult] = useState<BatchDeleteResult | null>(null)

  const load = async () => {
    try {
      setPageData(await listObservations(query))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '观察记录加载失败')
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.page, query.pageSize, query.status])

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const submit = async (asSubmitted: boolean) => {
    if (!form.taskId.trim()) {
      toast.error('请填写任务 ID')
      return
    }
    const mediaFilesPayload: MediaFileCommand[] = mediaFiles.map((file) => ({
      fileId: file.id,
      sampleType: file.mediaCategory === 'AUDIO' ? 'AUDIO' : 'IMAGE',
      remark: '现场采集上传',
    }))
    setSaving(true)
    try {
      await saveObservation({
        taskId: Number(form.taskId),
        zoneId: form.zoneId ? Number(form.zoneId) : null,
        siteId: form.siteId ? Number(form.siteId) : null,
        gpsCheckId: form.gpsCheckId ? Number(form.gpsCheckId) : null,
        unitId: form.unitId ? Number(form.unitId) : null,
        observeAt: toIsoLike(observeAt),
        habitat: form.habitat || null,
        quantity: form.quantity ? Number(form.quantity) : null,
        behaviorDesc: form.behaviorDesc || null,
        tentativeSpecies: form.tentativeSpecies || null,
        lng: form.lng || null,
        lat: form.lat || null,
        source: form.lng || form.lat ? form.source : null,
        mediaFiles: mediaFilesPayload,
        photoCount: mediaFiles.filter((f) => f.mediaCategory === 'IMAGE').length,
        audioCount: mediaFiles.filter((f) => f.mediaCategory === 'AUDIO').length,
        remark: form.remark || null,
        submit: asSubmitted,
      })
      toast.success(asSubmitted ? '观察记录已提交' : '草稿已保存')
      setForm({ ...EMPTY_FORM })
      setMediaFiles([])
      setObserveAt(toLocalInput(new Date()))
      void load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const confirmBatchDelete = async (reason?: string) => {
    setDeleting(true)
    try {
      const result = await batchDeleteObservations({ ids: selectedIds, reason })
      setDeleteResult(result)
      toast.success(`成功删除 ${result.successCount} 条`)
      setSelectedIds([])
      void load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '批量删除失败')
    } finally {
      setDeleting(false)
    }
  }

  const deleteOne = async (id: number) => {
    try {
      await deleteObservation(id)
      toast.success('已删除')
      void load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const columns: UnifiedColumn<ObservationVO>[] = [
    {
      key: 'id',
      header: 'ID',
      cell: (row) => <span className="font-mono text-xs">#{row.id}</span>,
    },
    {
      key: 'task',
      header: '任务 / 点位',
      cell: (row) => (
        <div className="text-xs">
          <div>任务 {row.taskId}</div>
          <div className="text-muted-foreground">点位 {row.siteId ?? '—'}</div>
        </div>
      ),
    },
    {
      key: 'habitat',
      header: '生境 / 物种',
      cell: (row) => (
        <div className="text-xs">
          <div>{row.habitat || '—'}</div>
          <div className="text-muted-foreground">{row.tentativeSpecies || '待鉴定'}</div>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: '数量',
      cell: (row) => <span className="text-xs">{row.quantity ?? '—'}</span>,
    },
    {
      key: 'media',
      header: '照片/音频',
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {row.photoCount ?? 0} / {row.audioCount ?? 0}
        </span>
      ),
    },
    {
      key: 'status',
      header: '状态',
      cell: (row) => (
        <Badge variant={statusVariant(row.status)}>{row.statusName}</Badge>
      ),
    },
    {
      key: 'action',
      header: '操作',
      cell: (row) => (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => void deleteOne(row.id)}
        >
          删除
        </Button>
      ),
    },
  ]

  const formCard = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <Binoculars className="size-4" />
          新增现场观察
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="obs-task">任务 ID</Label>
            <Input
              id="obs-task"
              inputMode="numeric"
              value={form.taskId}
              onChange={(e) => setField('taskId', e.target.value)}
              placeholder="例如 1"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-time">观察时间</Label>
            <Input
              id="obs-time"
              type="datetime-local"
              value={observeAt}
              onChange={(e) => setObserveAt(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-zone">分区 ID（可选）</Label>
            <Input
              id="obs-zone"
              inputMode="numeric"
              value={form.zoneId}
              onChange={(e) => setField('zoneId', e.target.value)}
              placeholder="例如 2"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-site">必到点 ID（可选）</Label>
            <Input
              id="obs-site"
              inputMode="numeric"
              value={form.siteId}
              onChange={(e) => setField('siteId', e.target.value)}
              placeholder="例如 3"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-gpscheck">关联 GPS 核验记录 ID（可选）</Label>
            <Input
              id="obs-gpscheck"
              inputMode="numeric"
              value={form.gpsCheckId}
              onChange={(e) => setField('gpsCheckId', e.target.value)}
              placeholder="例如 5"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-habitat">生境</Label>
            <Input
              id="obs-habitat"
              value={form.habitat}
              onChange={(e) => setField('habitat', e.target.value)}
              placeholder="例如 针阔混交林"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-quantity">数量</Label>
            <Input
              id="obs-quantity"
              inputMode="numeric"
              value={form.quantity}
              onChange={(e) => setField('quantity', e.target.value)}
              placeholder="例如 3"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-species">暂定物种（可填“待鉴定”）</Label>
            <Input
              id="obs-species"
              value={form.tentativeSpecies}
              onChange={(e) => setField('tentativeSpecies', e.target.value)}
              placeholder="例如 待鉴定"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-lng">经度（WGS84）</Label>
            <Input
              id="obs-lng"
              value={form.lng}
              onChange={(e) => setField('lng', e.target.value)}
              placeholder="例如 116.123456"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="obs-lat">纬度（WGS84）</Label>
            <Input
              id="obs-lat"
              value={form.lat}
              onChange={(e) => setField('lat', e.target.value)}
              placeholder="例如 40.123456"
            />
          </div>
          <div className="grid gap-1.5">
            <Label>位置来源</Label>
            <Select
              value={form.source}
              onValueChange={(value) => setField('source', value as LocationSource)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{LOCATION_SOURCE_LABELS[form.source]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LOCATION_SOURCE_LABELS) as LocationSource[]).map((item) => (
                  <SelectItem key={item} value={item}>
                    {LOCATION_SOURCE_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="obs-behavior">行为说明</Label>
          <Textarea
            id="obs-behavior"
            value={form.behaviorDesc}
            onChange={(e) => setField('behaviorDesc', e.target.value)}
            placeholder="例如：在林缘草地觅食，未见异常"
            rows={2}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="obs-remark">备注</Label>
          <Textarea
            id="obs-remark"
            value={form.remark}
            onChange={(e) => setField('remark', e.target.value)}
            rows={2}
          />
        </div>

        <MediaUploader
          accept="image/*,audio/*"
          label="上传照片/音频（关联样本中心）"
          hint="支持 jpg / png / webp / mp3 / wav，照片最多 20 张"
          onUploaded={(file) => setMediaFiles((prev) => [...prev, file])}
        />
        {mediaFiles.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            已选 {mediaFiles.length} 个文件：
            {mediaFiles.map((file) => (
              <Badge key={file.id} variant="outline" className="text-[10px]">
                {file.originalName}
              </Badge>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void submit(false)}
          >
            <Save className="size-4" />
            存草稿
          </Button>
          <Button type="button" disabled={saving} onClick={() => void submit(true)}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {saving ? '提交中…' : '提交观察'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )

  const listCard = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2">
            <Binoculars className="size-4" />
            观察记录列表
          </span>
          <Select
            value={query.status ?? 'ALL'}
            onValueChange={(value) =>
              setQuery((prev) => ({
                ...prev,
                page: 1,
                status: value === 'ALL' ? undefined : (value as ObservationStatus),
              }))
            }
          >
            <SelectTrigger size="sm" className="w-[130px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">全部状态</SelectItem>
              {(Object.keys(OBSERVATION_STATUS_LABELS) as ObservationStatus[]).map((item) => (
                <SelectItem key={item} value={item}>
                  {OBSERVATION_STATUS_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <UnifiedDataTable
          columns={columns}
          data={pageData.records}
          total={pageData.total}
          page={pageData.page}
          pageSize={pageData.pageSize}
          selectedIds={selectedIds}
          onSelectChange={setSelectedIds}
          onPageChange={(page) => setQuery((prev) => ({ ...prev, page }))}
          onPageSizeChange={(pageSize) =>
            setQuery((prev) => ({ ...prev, page: 1, pageSize }))
          }
          canBatchDelete
          onBatchDelete={() => {
            setDeleteResult(null)
            setDeleteOpen(true)
          }}
          batchDeleteLabel="批量删除"
          emptyTitle="暂无观察记录"
          emptyDescription="新增并提交一条现场观察后，记录会显示在这里。"
        />
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Binoculars className="size-5" />
          现场观察采集
        </h1>
        <p className="text-sm text-muted-foreground">
          到达必到点后记录生境、数量与行为，上传照片/音频；文件走 M4 样本中心入库，支持草稿与提交。
        </p>
        <FieldExecNav mobile={mobile} />
      </header>
      {formCard}
      {listCard}

      <BatchDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        entityLabel="现场观察记录"
        selectedCount={selectedIds.length}
        loading={deleting}
        result={deleteResult}
        onConfirm={confirmBatchDelete}
        onCloseResult={() => setDeleteResult(null)}
      />
    </div>
  )
}
