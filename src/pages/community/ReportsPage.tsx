import { useCallback, useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { handleReport, listReports } from '@/api/communityNotify'
import { ApiError } from '@/api/request'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type {
  CommunityReport,
  PageResult,
} from '@/types/communityNotify'
import { EmptyState } from './components/EmptyState'
import { formatTime } from './components/format'

type HandleMode = 'REPORT_ACCEPT' | 'REPORT_REJECT'

function messageOf(error: unknown) {
  if (error instanceof ApiError && error.status === 403) {
    return '当前账号没有举报处理权限'
  }
  return error instanceof Error ? error.message : '举报处理失败'
}

export function ReportsPage() {
  const [result, setResult] = useState<PageResult<CommunityReport> | null>(null)
  const [status, setStatus] = useState<'PENDING' | 'ACCEPTED' | 'REJECTED' | undefined>(
    'PENDING',
  )
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<CommunityReport | null>(null)
  const [mode, setMode] = useState<HandleMode>('REPORT_ACCEPT')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setResult(await listReports({ page: 1, pageSize: 50, status }))
    } catch (error) {
      toast.error(messageOf(error))
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const open = (report: CommunityReport, nextMode: HandleMode) => {
    setSelected(report)
    setMode(nextMode)
    setNote(
      nextMode === 'REPORT_ACCEPT'
        ? '举报成立，相关内容已按平台规范处理。'
        : '经核查，暂未发现违反平台规范的内容。',
    )
  }

  const submit = async () => {
    if (!selected || !note.trim()) return
    setSubmitting(true)
    try {
      await handleReport(selected.id, mode, note.trim())
      toast.success(
        mode === 'REPORT_ACCEPT'
          ? '举报已受理，相关内容已处理'
          : '举报已驳回',
      )
      setSelected(null)
      await load()
    } catch (error) {
      toast.error(messageOf(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-700">管理员工作台</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          举报处理
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          核查社区帖子与评论举报，保留处理意见并通知举报人。
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { value: 'PENDING' as const, label: '待处理' },
          { value: 'ACCEPTED' as const, label: '已受理' },
          { value: 'REJECTED' as const, label: '已驳回' },
          { value: undefined, label: '全部' },
        ].map((item) => (
          <Button
            key={item.label}
            size="sm"
            variant={status === item.value ? 'default' : 'outline'}
            onClick={() => setStatus(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <Card className="border-0 bg-white shadow-sm ring-1 ring-emerald-950/5">
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-32 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : result && result.records.length > 0 ? (
            <div className="space-y-3">
              {result.records.map((report) => (
                <article key={report.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        className={
                          report.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-800'
                            : report.status === 'ACCEPTED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                        }
                      >
                        {report.statusName}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {report.targetType === 'POST' ? '帖子' : '评论'} #
                        {report.targetId}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {report.reporterName} · {formatTime(report.createdAt)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-medium">
                    {report.targetTitle ?? '目标内容已删除'}
                  </p>
                  <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900">
                    举报原因：{report.reason}
                  </p>
                  {report.handleNote && (
                    <p className="mt-3 text-sm text-muted-foreground">
                      处理意见：{report.handleNote}
                      {report.handlerName && ` · ${report.handlerName}`}
                    </p>
                  )}
                  {report.status === 'PENDING' && (
                    <div className="mt-4 flex gap-2 border-t pt-4">
                      <Button size="sm" onClick={() => open(report, 'REPORT_ACCEPT')}>
                        <Check data-icon="inline-start" />
                        举报成立
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => open(report, 'REPORT_REJECT')}
                      >
                        <X data-icon="inline-start" />
                        驳回举报
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="暂无相关举报"
              description="用户提交的社区内容举报会进入这里，处理完成后自动归档。"
            />
          )}
        </CardContent>
      </Card>

      <Dialog
        open={selected !== null}
        onOpenChange={(openState) => {
          if (!openState) setSelected(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode === 'REPORT_ACCEPT' ? '确认举报成立' : '驳回举报'}
            </DialogTitle>
            <DialogDescription>
              {mode === 'REPORT_ACCEPT'
                ? '举报成立后，相关帖子会被下架或评论会被隐藏。'
                : '驳回不会改变被举报内容的状态。'}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            className="min-h-28"
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>
              取消
            </Button>
            <Button
              variant={mode === 'REPORT_ACCEPT' ? 'destructive' : 'default'}
              disabled={submitting || !note.trim()}
              onClick={() => void submit()}
            >
              {submitting ? '处理中…' : '确认处理'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
