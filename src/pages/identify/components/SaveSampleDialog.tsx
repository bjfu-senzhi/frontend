import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createSample } from '@/api/sample'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { IdentifyTaskVO } from '@/types/identify'
import type { SampleType } from '@/types/sample'

interface SaveSampleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: IdentifyTaskVO | null
  onSaved: (sampleId: number) => void
}

export function SaveSampleDialog({
  open,
  onOpenChange,
  task,
  onSaved,
}: SaveSampleDialogProps) {
  const [speciesId, setSpeciesId] = useState('')
  const [remark, setRemark] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      const first = task?.results[0]
      setSpeciesId(first?.speciesId ? String(first.speciesId) : '')
      setRemark(
        first?.speciesName ? `识别结果：${first.speciesName}` : '识别结果转存',
      )
    })
  }, [open, task])

  const sampleType: SampleType = task?.identifyType === 'AUDIO' ? 'AUDIO' : 'IMAGE'

  const submit = async () => {
    if (!task) return
    setSaving(true)
    try {
      const parsedSpeciesId = speciesId.trim() ? Number(speciesId.trim()) : undefined
      if (parsedSpeciesId !== undefined && (!Number.isInteger(parsedSpeciesId) || parsedSpeciesId <= 0)) {
        toast.error('物种 ID 必须是正整数，留空则保存为待鉴定样本')
        return
      }
      const sampleId = await createSample({
        fileId: task.fileId,
        speciesId: parsedSpeciesId,
        sampleType,
        sourceType: 'IDENTIFY',
        identifyTaskId: task.id,
        remark: remark.trim() || undefined,
        collectedAt: undefined,
      })
      toast.success(`已保存为样本 #${sampleId}`)
      onSaved(sampleId)
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存样本失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>保存为物种样本</DialogTitle>
          <DialogDescription>
            同一文件只对应一条样本。留空物种则进入“待鉴定”，后续可补充；已确定物种且与既有样本不一致时会被拒绝。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>来源任务</Label>
            <p className="text-sm text-muted-foreground">
              #{task?.id} · {task?.identifyTypeName} ·{' '}
              {task?.results[0]?.speciesName || '无候选'}
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="sample-species">物种 ID（可留空）</Label>
            <Input
              id="sample-species"
              inputMode="numeric"
              placeholder="例如 29，留空即为待鉴定"
              value={speciesId}
              onChange={(event) => setSpeciesId(event.target.value)}
            />
            {task?.results[0]?.speciesId ? null : (
              <p className="text-xs text-muted-foreground">
                当前识别结果的 speciesId 仍为空（M2 物种表回填前），直接保存会进入待鉴定队列。
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="sample-remark">备注</Label>
            <Textarea
              id="sample-remark"
              className="min-h-20 resize-y"
              maxLength={500}
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button disabled={saving || !task} onClick={() => void submit()}>
            {saving ? '保存中…' : '确认保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
