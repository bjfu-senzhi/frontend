import { useState } from 'react'
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { BatchDeleteResult } from '@/types/common'

export interface BatchDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entityLabel: string
  selectedCount: number
  showReasonInput?: boolean
  requireReason?: boolean
  reasonPlaceholder?: string
  protectionNotice?: string
  loading?: boolean
  result?: BatchDeleteResult | null
  onConfirm: (reason?: string) => Promise<void> | void
  onCloseResult?: () => void
}

export function BatchDeleteDialog({
  open,
  onOpenChange,
  entityLabel,
  selectedCount,
  showReasonInput = true,
  requireReason = false,
  reasonPlaceholder = '可填写删除原因或操作备注',
  protectionNotice,
  loading = false,
  result,
  onConfirm,
  onCloseResult,
}: BatchDeleteDialogProps) {
  const [reason, setReason] = useState('')

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setReason('')
      if (result) {
        onCloseResult?.()
      }
    }
    onOpenChange(nextOpen)
  }

  const handleConfirm = async () => {
    const trimmed = reason.trim()
    await onConfirm(trimmed ? trimmed : undefined)
    setReason('')
  }

  const handleCloseResult = () => {
    setReason('')
    onCloseResult?.()
    onOpenChange(false)
  }

  const isConfirmDisabled =
    loading || selectedCount === 0 || (requireReason && !reason.trim())

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        {result ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>批量删除结果</AlertDialogTitle>
              <AlertDialogDescription>
                本次{entityLabel}批量删除操作已执行完成，处理明细如下：
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  <div className="text-xs">
                    <div className="text-muted-foreground">删除成功</div>
                    <div className="text-base font-semibold text-foreground">
                      {result.successCount} 条
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-destructive/5 px-3 py-2">
                  <XCircle className="size-4 shrink-0 text-destructive" />
                  <div className="text-xs">
                    <div className="text-muted-foreground">删除失败</div>
                    <div className="text-base font-semibold text-destructive">
                      {result.failCount} 条
                    </div>
                  </div>
                </div>
              </div>

              {result.failures.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-muted-foreground">
                    失败明细与原因
                  </div>
                  <div className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-border bg-muted/40 p-2.5">
                    {result.failures.map((failure) => (
                      <div
                        key={failure.id}
                        className="rounded-md border border-border/80 bg-card px-2.5 py-2 text-xs"
                      >
                        <div className="font-medium text-foreground">
                          {failure.name
                            ? `${failure.name}（ID: ${failure.id}）`
                            : `记录 #${failure.id}`}
                        </div>
                        <div className="mt-0.5 text-destructive">
                          {failure.reason}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <AlertDialogFooter>
              <Button type="button" onClick={handleCloseResult}>
                我知道了
              </Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>确认批量删除{entityLabel}</AlertDialogTitle>
              <AlertDialogDescription>
                即将删除已勾选的{' '}
                <span className="font-semibold text-foreground">
                  {selectedCount}
                </span>{' '}
                条{entityLabel}记录，请确认是否继续。
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-3">
              {protectionNotice ? (
                <div className="flex items-start gap-2 rounded-lg border border-[#C87A28]/35 bg-[#C87A28]/10 px-3 py-2.5 text-xs text-[#8C4F0E]">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#C87A28]" />
                  <span>{protectionNotice}</span>
                </div>
              ) : null}

              {showReasonInput ? (
                <div className="space-y-1.5">
                  <Label htmlFor="batch-delete-reason" className="text-xs">
                    删除原因{requireReason ? '（必填）' : '（可选）'}
                  </Label>
                  <Textarea
                    id="batch-delete-reason"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder={reasonPlaceholder}
                    rows={3}
                    disabled={loading}
                  />
                </div>
              ) : null}
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={loading}>取消</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isConfirmDisabled}
                onClick={() => void handleConfirm()}
              >
                {loading ? '删除中...' : `确认删除 (${selectedCount})`}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
