import { useEffect, useState } from 'react'
import { FileAudio, Image as ImageIcon, Loader2 } from 'lucide-react'
import { getFilePreviewUrl } from '@/api/file'
import { getSample } from '@/api/sample'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import type { SampleVO } from '@/types/sample'
import { formatDateTime } from '@/utils/format'

interface SampleDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sampleId: number | null
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-medium">{value}</dd>
    </div>
  )
}

export function SampleDetailDialog({
  open,
  onOpenChange,
  sampleId,
}: SampleDetailDialogProps) {
  const [sample, setSample] = useState<SampleVO | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || !sampleId) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        const data = await getSample(sampleId)
        if (!cancelled) setSample(data)
      } catch {
        if (!cancelled) setSample(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, sampleId])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            样本详情
            {sample ? <span className="ml-2 text-sm font-normal text-muted-foreground">#{sample.id}</span> : null}
          </DialogTitle>
          <DialogDescription>
            样本是平台里“可统计、可复核、可追溯”的最小媒体单位，一份文件只对应一条样本。
          </DialogDescription>
        </DialogHeader>

        {loading || !sample ? (
          <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            正在读取样本…
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start gap-4">
              {sample.sampleType === 'IMAGE' ? (
                <img
                  src={getFilePreviewUrl(sample.fileId)}
                  alt={`样本 ${sample.id}`}
                  className="h-40 w-40 shrink-0 rounded-xl border border-border object-cover"
                />
              ) : (
                <span className="grid h-40 w-40 shrink-0 place-items-center rounded-xl border border-border bg-secondary text-primary">
                  <FileAudio className="size-10" />
                </span>
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold">
                    {sample.speciesName || '待鉴定样本'}
                  </span>
                  {sample.pending ? (
                    <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                      待鉴定
                    </Badge>
                  ) : null}
                  <Badge variant="outline">
                    {sample.sampleType === 'IMAGE' ? (
                      <ImageIcon className="size-3" />
                    ) : (
                      <FileAudio className="size-3" />
                    )}
                    {sample.sampleTypeName}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  来源：{sample.sourceTypeName}
                  {sample.identifyTaskId ? ` · 识别任务 #${sample.identifyTaskId}` : ''}
                  {sample.observationId ? ` · 观察记录 #${sample.observationId}` : ''}
                </p>
                {sample.sampleType === 'AUDIO' ? (
                  <audio controls className="w-full" src={getFilePreviewUrl(sample.fileId)}>
                    当前浏览器不支持音频播放
                  </audio>
                ) : null}
              </div>
            </div>

            <Separator />

            <dl className="grid gap-2 sm:grid-cols-2">
              <Field label="文件 ID" value={String(sample.fileId)} />
              <Field label="物种 ID" value={sample.speciesId ? String(sample.speciesId) : '未确定'} />
              <Field
                label="采集时间"
                value={sample.collectedAt ? formatDateTime(sample.collectedAt) : '未填写'}
              />
              <Field label="入库时间" value={sample.createdAt ? formatDateTime(sample.createdAt) : '—'} />
              <Field label="观察人 ID" value={sample.observerId ? String(sample.observerId) : '—'} />
              <Field label="创建人 ID" value={sample.createdBy ? String(sample.createdBy) : '—'} />
            </dl>

            <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">备注</div>
              <p className="mt-0.5 text-sm">{sample.remark || '（无）'}</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
