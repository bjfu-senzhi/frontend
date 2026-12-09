import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ScanSearch,
  Target,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SimulationBadge } from '@/components/common'
import { EmptyState } from '@/components/common/EmptyState'
import type { IdentifyTaskVO } from '@/types/identify'
import { formatDateTime } from '@/utils/format'

interface TaskResultPanelProps {
  task: IdentifyTaskVO | null
  loading?: boolean
  onRetry?: () => void
  onSave?: () => void
  savedSampleId?: number | null
}

function statusBadge(task: IdentifyTaskVO) {
  if (task.status === 'SUCCESS') {
    return (
      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800" variant="outline">
        <CheckCircle2 className="size-3" />
        {task.statusName}
      </Badge>
    )
  }
  if (task.status === 'FAILED') {
    return (
      <Badge variant="outline" className="border-destructive/30 bg-destructive/10 text-destructive">
        <AlertTriangle className="size-3" />
        {task.statusName}
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
      <Loader2 className="size-3 animate-spin" />
      {task.statusName}
    </Badge>
  )
}

export function TaskResultPanel({
  task,
  loading = false,
  onRetry,
  onSave,
  savedSampleId,
}: TaskResultPanelProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          正在读取识别任务…
        </CardContent>
      </Card>
    )
  }

  if (!task) {
    return (
      <EmptyState
        icon={<ScanSearch className="size-6" />}
        title="还没有识别任务"
        description="先在左侧上传图片或音频，选择识别类型后点击“开始识别”。上传只产生文件，识别只产生任务与候选，不会自动写入样本库。"
      />
    )
  }

  const isRunning = task.status === 'PENDING' || task.status === 'PROCESSING'

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border/60">
        <div className="space-y-1">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            任务 #{task.id}
            {statusBadge(task)}
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {task.identifyTypeName} · {task.engineName} · 创建于{' '}
            {formatDateTime(task.createdAt)}
            {task.retryOfTaskId ? ` · 重试自 #${task.retryOfTaskId}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {task.mockFlag ? <SimulationBadge label="模拟结果" /> : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {isRunning ? (
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
            <Loader2 className="size-4 animate-spin" />
            任务执行中，页面每秒自动刷新一次结果…
          </div>
        ) : null}

        {task.status === 'FAILED' ? (
          <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <div className="flex items-start gap-2 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>{task.errorMsg || '识别失败，未返回原因'}</span>
            </div>
            {onRetry ? (
              <Button type="button" size="sm" variant="outline" onClick={onRetry}>
                <RotateCcw className="size-3.5" />
                重试一次（新建任务，保留原结果）
              </Button>
            ) : null}
          </div>
        ) : null}

        {task.status === 'SUCCESS' ? (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                共 {task.results.length} 个候选
                {task.identifyType === 'DRONE_COUNT' && task.targetCount
                  ? ` · 目标数 ${task.targetCount}`
                  : ''}
              </span>
              <span>耗时 {formatDateTime(task.finishedAt || task.startedAt)}</span>
            </div>

            <div className="space-y-2">
              {task.results.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-secondary text-xs font-semibold text-primary">
                    {item.rankNo}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {item.speciesName || '未命名候选'}
                      </span>
                      {item.latinName ? (
                        <span className="truncate text-xs italic text-muted-foreground">
                          {item.latinName}
                        </span>
                      ) : null}
                      {item.individualCode ? (
                        <Badge variant="outline" className="text-[11px]">
                          个体 {item.individualCode}
                        </Badge>
                      ) : null}
                    </div>
                    {item.bboxJson ? (
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        目标框 {item.bboxJson}
                      </p>
                    ) : null}
                  </div>
                  <div className="w-24 shrink-0">
                    <div className="mb-1 text-right text-xs font-medium tabular-nums">
                      {item.score.toFixed(2)} 分
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
              <p className="text-xs text-muted-foreground">
                保存观察/转存样本后才会写入样本库；同一文件重复保存会返回同一条样本。
              </p>
              <div className="flex items-center gap-2">
                {savedSampleId ? (
                  <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">
                    <CheckCircle2 className="size-3" />
                    已保存为样本 #{savedSampleId}
                  </Badge>
                ) : null}
                {onSave ? (
                  <Button type="button" size="sm" onClick={onSave}>
                    <Target className="size-3.5" />
                    保存为样本
                  </Button>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
