import { useCallback, useEffect, useState } from 'react'
import { Eye, RefreshCw, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { listIdentifyTasks } from '@/api/identify'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/common/EmptyState'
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
import type { PageResult } from '@/types/common'
import type {
  IdentifyStatus,
  IdentifyTaskVO,
  IdentifyType,
} from '@/types/identify'
import { IDENTIFY_STATUS_LABELS, IDENTIFY_TYPE_LABELS } from '@/types/identify'
import { formatDateTime } from '@/utils/format'

interface IdentifyHistoryPanelProps {
  mode: 'IMAGE' | 'AUDIO'
  refreshToken: number
  onView: (taskId: number) => void
  onRetry: (taskId: number) => void
  mobile?: boolean
}

const IMAGE_TYPES: IdentifyType[] = ['ANIMAL', 'PLANT', 'INDIVIDUAL', 'DRONE_COUNT']

function statusTone(status: IdentifyStatus): string {
  if (status === 'SUCCESS') return 'border-emerald-200 bg-emerald-50 text-emerald-800'
  if (status === 'FAILED') return 'border-destructive/30 bg-destructive/10 text-destructive'
  return 'border-amber-300 bg-amber-50 text-amber-800'
}

export function IdentifyHistoryPanel({
  mode,
  refreshToken,
  onView,
  onRetry,
  mobile = false,
}: IdentifyHistoryPanelProps) {
  const [result, setResult] = useState<PageResult<IdentifyTaskVO> | null>(null)
  const [status, setStatus] = useState<IdentifyStatus | 'ALL'>('ALL')
  const [identifyType, setIdentifyType] = useState<IdentifyType | 'ALL'>('ALL')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listIdentifyTasks({
        page,
        pageSize: mobile ? 6 : 10,
        status: status === 'ALL' ? undefined : status,
        identifyType: identifyType === 'ALL' ? undefined : identifyType,
        mineOnly: true,
      })
      setResult(data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '识别历史加载失败')
    } finally {
      setLoading(false)
    }
  }, [identifyType, mobile, page, status])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load, refreshToken])

  const records = result?.records ?? []
  const totalPages = result?.totalPages ?? 1
  const typeOptions: IdentifyType[] =
    mode === 'AUDIO' ? ['AUDIO'] : IMAGE_TYPES

  const filterBar = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={identifyType}
        onValueChange={(value) => {
          setIdentifyType((value as IdentifyType | 'ALL') ?? 'ALL')
          setPage(1)
        }}
      >
        <SelectTrigger size="sm" className="w-[132px]">
          <SelectValue>
            {identifyType === 'ALL' ? '全部类型' : IDENTIFY_TYPE_LABELS[identifyType]}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部类型</SelectItem>
          {typeOptions.map((item) => (
            <SelectItem key={item} value={item}>
              {IDENTIFY_TYPE_LABELS[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={status}
        onValueChange={(value) => {
          setStatus((value as IdentifyStatus | 'ALL') ?? 'ALL')
          setPage(1)
        }}
      >
        <SelectTrigger size="sm" className="w-[116px]">
          <SelectValue>
            {status === 'ALL' ? '全部状态' : IDENTIFY_STATUS_LABELS[status]}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部状态</SelectItem>
          {(Object.keys(IDENTIFY_STATUS_LABELS) as IdentifyStatus[]).map((item) => (
            <SelectItem key={item} value={item}>
              {IDENTIFY_STATUS_LABELS[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={loading}
        onClick={() => void load()}
      >
        <RefreshCw className="size-3.5" />
        刷新
      </Button>
      <span className="text-xs text-muted-foreground">
        共 {result?.total ?? 0} 条识别任务
      </span>
    </div>
  )

  if (mobile) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-4">
          {filterBar}
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          ) : records.length === 0 ? (
            <EmptyState
              title="还没有识别记录"
              description="完成一次识别后，这里会保留任务与候选结果，失败任务可一键重试。"
            />
          ) : (
            <div className="space-y-2">
              {records.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-border bg-card p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">#{task.id}</span>
                    <Badge variant="outline" className={statusTone(task.status)}>
                      {task.statusName}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {task.identifyTypeName} ·{formatDateTime(task.createdAt)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    候选 {task.results?.length ?? 0} 个
                    {task.mockFlag ? ' · 模拟结果' : ''}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => onView(task.id)}
                    >
                      <Eye className="size-3" />
                      查看
                    </Button>
                    {task.status === 'FAILED' ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => onRetry(task.id)}
                      >
                        <RotateCcw className="size-3" />
                        重试
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between text-xs">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              上一页
            </Button>
            <span className="text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              下一页
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        {filterBar}
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            title="还没有识别记录"
            description="完成一次识别后，这里会保留任务与候选结果，失败任务可一键重试。"
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>任务</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>候选</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell className="font-medium">
                      #{task.id}
                      {task.mockFlag ? (
                        <span className="ml-1.5 text-[11px] text-muted-foreground">
                          模拟
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{task.identifyTypeName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusTone(task.status)}>
                        {task.statusName}
                      </Badge>
                    </TableCell>
                    <TableCell>{task.results?.length ?? 0}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(task.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => onView(task.id)}
                        >
                          <Eye className="size-3" />
                          查看
                        </Button>
                        {task.status === 'FAILED' ? (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => onRetry(task.id)}
                          >
                            <RotateCcw className="size-3" />
                            重试
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 text-xs">
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={page <= 1 || loading}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            上一页
          </Button>
          <span className="text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            下一页
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
