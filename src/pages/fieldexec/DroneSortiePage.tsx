import { useEffect, useState } from 'react'
import { Loader2, Plane, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { listDroneSorties, saveDroneSortie } from '@/api/fieldExec'
import { MediaUploader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { FileMetadataVO } from '@/types/common'
import type { DroneSortieRequest, DroneSortieVO, SortieStatus } from '@/types/fieldExec'
import { SORTIE_STATUS_LABELS } from '@/types/fieldExec'
import { toIsoLike, toLocalInput } from './datetime'
import { FieldExecNav } from './FieldExecNav'

interface DroneSortiePageProps {
  mobile?: boolean
}

const EMPTY_FORM = {
  taskId: '',
  zoneId: '',
  planVersion: '',
  sortieNo: '',
  startAt: '',
  endAt: '',
  unitId: '',
  anomalyDesc: '',
  summary: '',
}

function statusVariant(status: SortieStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'APPROVED') return 'default'
  if (status === 'NEED_FIX') return 'destructive'
  if (status === 'SUBMITTED') return 'secondary'
  return 'outline'
}

export function DroneSortiePage({ mobile = false }: DroneSortiePageProps) {
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [images, setImages] = useState<FileMetadataVO[]>([])
  const [startAt, setStartAt] = useState(toLocalInput(new Date()))
  const [endAt, setEndAt] = useState(toLocalInput(new Date()))
  const [saving, setSaving] = useState(false)
  const [sorties, setSorties] = useState<DroneSortieVO[]>([])
  const [listTaskId, setListTaskId] = useState('')

  const load = async () => {
    if (!listTaskId.trim()) {
      setSorties([])
      return
    }
    try {
      setSorties(await listDroneSorties(Number(listTaskId)))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '架次列表加载失败')
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listTaskId])

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const submit = async () => {
    if (!form.taskId.trim()) {
      toast.error('请填写任务 ID')
      return
    }
    if (!form.sortieNo.trim()) {
      toast.error('请填写架次编号')
      return
    }
    const payload: DroneSortieRequest = {
      taskId: Number(form.taskId),
      zoneId: form.zoneId ? Number(form.zoneId) : null,
      planVersion: form.planVersion || null,
      unitId: form.unitId ? Number(form.unitId) : null,
      sortieNo: form.sortieNo,
      startAt: toIsoLike(startAt),
      endAt: toIsoLike(endAt),
      anomalyDesc: form.anomalyDesc || null,
      summary: form.summary || null,
      imageFileIds: images.map((file) => file.id),
      status: 'SUBMITTED',
    }
    setSaving(true)
    try {
      await saveDroneSortie(payload)
      toast.success('无人机架次已记录')
      setForm({ ...EMPTY_FORM })
      setImages([])
      setListTaskId(form.taskId)
      void load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const formCard = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <Plane className="size-4" />
          新增无人机架次
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="ds-task">任务 ID</Label>
            <Input
              id="ds-task"
              inputMode="numeric"
              value={form.taskId}
              onChange={(e) => setField('taskId', e.target.value)}
              placeholder="例如 1"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-no">架次编号</Label>
            <Input
              id="ds-no"
              value={form.sortieNo}
              onChange={(e) => setField('sortieNo', e.target.value)}
              placeholder="例如 SORTIE-2026-001"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-zone">分区 ID（可选）</Label>
            <Input
              id="ds-zone"
              inputMode="numeric"
              value={form.zoneId}
              onChange={(e) => setField('zoneId', e.target.value)}
              placeholder="例如 2"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-plan">计划版本（可选）</Label>
            <Input
              id="ds-plan"
              value={form.planVersion}
              onChange={(e) => setField('planVersion', e.target.value)}
              placeholder="例如 v1.0"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-start">起飞时间</Label>
            <Input
              id="ds-start"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ds-end">降落时间</Label>
            <Input
              id="ds-end"
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="ds-unit">单位 ID（可选）</Label>
            <Input
              id="ds-unit"
              inputMode="numeric"
              value={form.unitId}
              onChange={(e) => setField('unitId', e.target.value)}
              placeholder="例如 1"
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="ds-anomaly">异常说明</Label>
          <Textarea
            id="ds-anomaly"
            value={form.anomalyDesc}
            onChange={(e) => setField('anomalyDesc', e.target.value)}
            placeholder="例如：无异常 / 遇强风提前返航"
            rows={2}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ds-summary">架次小结</Label>
          <Textarea
            id="ds-summary"
            value={form.summary}
            onChange={(e) => setField('summary', e.target.value)}
            placeholder="例如：完成 3 条样线拍摄，原始数据已归档"
            rows={2}
          />
        </div>

        <MediaUploader
          accept="image/*"
          label="上传原始影像（不以结果图覆盖原图）"
          hint="支持 jpg / png / webp，保留原始影像文件"
          onUploaded={(file) => setImages((prev) => [...prev, file])}
        />
        {images.length > 0 ? (
          <p className="text-xs text-muted-foreground">已选 {images.length} 个影像文件</p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={saving} onClick={() => void submit()}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            {saving ? '保存中…' : '记录架次'}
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
            <Plane className="size-4" />
            架次列表
          </span>
          <div className="flex items-center gap-2">
            <Input
              value={listTaskId}
              inputMode="numeric"
              onChange={(e) => setListTaskId(e.target.value)}
              placeholder="输入任务 ID"
              className="h-7 w-[120px] text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
            >
              <RefreshCw className="size-3.5" />
              查询
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {sorties.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            输入任务 ID 查询架次记录
          </p>
        ) : (
          <div className="space-y-2">
            {sorties.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(row.status)}>
                    {SORTIE_STATUS_LABELS[row.status] ?? row.status}
                  </Badge>
                  <span className="font-medium">{row.sortieNo}</span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span>任务 {row.taskId}</span>
                  {row.planVersion ? <span>计划 {row.planVersion}</span> : null}
                  {row.startAt ? <span>起飞 {row.startAt.replace('T', ' ')}</span> : null}
                  {row.endAt ? <span>降落 {row.endAt.replace('T', ' ')}</span> : null}
                </div>
                {row.anomalyDesc ? (
                  <p className="w-full text-xs text-muted-foreground">异常：{row.anomalyDesc}</p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (mobile) {
    return (
      <div className="space-y-4 pb-4">
        <h1 className="text-base font-semibold">无人机架次</h1>
        {formCard}
        {listCard}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Plane className="size-5" />
          无人机巡查架次记录
        </h1>
        <p className="text-sm text-muted-foreground">
          按架次记录编号、执行时间、异常说明并上传原始影像，关联任务与计划版本。
        </p>
        <FieldExecNav mobile={mobile} />
      </header>
      {formCard}
      {listCard}
    </div>
  )
}
