import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  RotateCcw,
  ShieldX,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  batchDeletePosts,
  listAdminPosts,
  listReviews,
  reviewPost,
} from '@/api/communityNotify'
import { ApiError } from '@/api/request'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
  CommunityPost,
  ContentReview,
  PageResult,
  PostStatus,
} from '@/types/communityNotify'
import { EmptyState } from './components/EmptyState'
import { formatTime } from './components/format'
import { StatusBadge } from './components/StatusBadge'

type ReviewMode = 'APPROVE' | 'RETURN' | 'TAKE_DOWN'

const reviewLabels: Record<ReviewMode, string> = {
  APPROVE: '审核通过',
  RETURN: '退回修改',
  TAKE_DOWN: '下架内容',
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 403) {
    return '当前账号没有内容审核权限'
  }
  if (error instanceof ApiError && error.status === 401) {
    return '请先使用管理员账号登录'
  }
  return error instanceof Error ? error.message : fallback
}

export function ReviewPage({ mobile = false }: { mobile?: boolean }) {
  const [view, setView] = useState<'posts' | 'logs'>('posts')
  const [status, setStatus] = useState<PostStatus | undefined>('PENDING')
  const [posts, setPosts] = useState<PageResult<CommunityPost> | null>(null)
  const [logs, setLogs] = useState<PageResult<ContentReview> | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [selected, setSelected] = useState<CommunityPost | null>(null)
  const [mode, setMode] = useState<ReviewMode>('APPROVE')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (view === 'posts') {
        setPosts(
          await listAdminPosts({
            page: 1,
            pageSize: mobile ? 20 : 50,
            status,
          }),
        )
        setSelectedIds([])
      } else {
        setLogs(await listReviews({ page: 1, pageSize: 50 }))
      }
    } catch (error) {
      toast.error(errorMessage(error, '审核数据加载失败'))
    } finally {
      setLoading(false)
    }
  }, [mobile, status, view])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const openReview = (post: CommunityPost, nextMode: ReviewMode) => {
    setSelected(post)
    setMode(nextMode)
    setReason('')
  }

  const submitReview = async () => {
    if (!selected) return
    if (mode !== 'APPROVE' && !reason.trim()) {
      toast.error('退回或下架时必须填写原因')
      return
    }
    setSubmitting(true)
    try {
      await reviewPost(selected.id, mode, reason.trim() || undefined)
      toast.success(`${reviewLabels[mode]}已完成，作者将收到站内通知`)
      setSelected(null)
      await load()
    } catch (error) {
      toast.error(errorMessage(error, '审核操作失败'))
    } finally {
      setSubmitting(false)
    }
  }

  const removeSelected = async () => {
    if (selectedIds.length === 0) return
    if (!window.confirm(`确定批量删除 ${selectedIds.length} 条内容吗？`)) return
    try {
      const result = await batchDeletePosts(selectedIds)
      if (result.failCount > 0) {
        toast.warning(
          `成功 ${result.successCount} 条，失败 ${result.failCount} 条`,
        )
      } else {
        toast.success(`已删除 ${result.successCount} 条内容`)
      }
      await load()
    } catch (error) {
      toast.error(errorMessage(error, '批量删除失败'))
    }
  }

  const allSelected =
    Boolean(posts?.records.length) &&
    posts?.records.every((post) => selectedIds.includes(post.id))

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">管理员工作台</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            内容审核
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            审核通过、退回修改和下架操作都会记录操作人、时间、原因并发送站内通知。
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={view === 'posts' ? 'default' : 'outline'}
            onClick={() => setView('posts')}
          >
            <ClipboardList data-icon="inline-start" />
            待审内容
          </Button>
          <Button
            variant={view === 'logs' ? 'default' : 'outline'}
            onClick={() => setView('logs')}
          >
            审核记录
          </Button>
        </div>
      </div>

      {view === 'posts' && (
        <div className="flex flex-wrap gap-2">
          {[
            { value: 'PENDING' as const, label: '待审核' },
            { value: 'PUBLISHED' as const, label: '已发布' },
            { value: 'RETURNED' as const, label: '退回修改' },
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
      )}

      <Card className="border-0 bg-white shadow-sm ring-1 ring-emerald-950/5">
        <CardContent>
          {view === 'posts' && (
            <div className="mb-4 flex items-center justify-between gap-3 border-b pb-4">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(checked) =>
                    setSelectedIds(
                      checked ? posts?.records.map((post) => post.id) ?? [] : [],
                    )
                  }
                />
                全选本页
                {selectedIds.length > 0 && (
                  <span className="text-muted-foreground">
                    已选 {selectedIds.length} 条
                  </span>
                )}
              </label>
              <Button
                size="sm"
                variant="destructive"
                disabled={selectedIds.length === 0}
                onClick={() => void removeSelected()}
              >
                <Trash2 data-icon="inline-start" />
                批量删除
              </Button>
            </div>
          )}
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-32 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : view === 'posts' ? (
            posts && posts.records.length > 0 ? (
              <div className="space-y-4">
                {posts.records.map((post) => (
                  <article key={post.id} className="flex gap-3 rounded-xl border p-4">
                    <Checkbox
                      className="mt-1"
                      checked={selectedIds.includes(post.id)}
                      onCheckedChange={(checked) =>
                        setSelectedIds((ids) =>
                          checked
                            ? [...new Set([...ids, post.id])]
                            : ids.filter((id) => id !== post.id),
                        )
                      }
                    />
                    <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={post.status} />
                        <Badge variant="outline">{post.categoryName}</Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {post.authorName} · {formatTime(post.updatedAt)}
                      </span>
                    </div>
                    <h2 className="mt-3 font-medium">{post.title}</h2>
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                      {post.content}
                    </p>
                    {post.publishedAt && post.status === 'PENDING' && (
                      <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">
                        这是已发布内容的修改稿。审核通过前，社区仍展示原有公开版本。
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                      {post.status === 'PENDING' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => openReview(post, 'APPROVE')}
                          >
                            <CheckCircle2 data-icon="inline-start" />
                            通过
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openReview(post, 'RETURN')}
                          >
                            <RotateCcw data-icon="inline-start" />
                            退回
                          </Button>
                        </>
                      )}
                      {post.status !== 'TAKEN_DOWN' && post.status !== 'DRAFT' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => openReview(post, 'TAKE_DOWN')}
                        >
                          <ShieldX data-icon="inline-start" />
                          下架
                        </Button>
                      )}
                    </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                title="当前没有待处理内容"
                description="已提交审核的帖子会出现在这里，处理结果也会同步进入审核记录。"
              />
            )
          ) : logs && logs.records.length > 0 ? (
            <div className="space-y-3">
              {logs.records.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border bg-[#fbfcf8] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-slate-100 text-slate-700">
                        {log.actionName}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {log.targetType} #{log.targetId}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {log.operatorName} · {formatTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium">
                    {log.targetTitle ?? '目标内容已删除'}
                  </p>
                  {log.reason && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      意见：{log.reason}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    状态：{log.beforeStatus ?? '-'} → {log.afterStatus ?? '-'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="暂无审核记录"
              description="完成审核、退回或下架后，操作记录会保留在这里。"
            />
          )}
        </CardContent>
      </Card>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{reviewLabels[mode]}</DialogTitle>
            <DialogDescription>
              {selected?.title}
              {mode !== 'APPROVE' && '。处理原因将发送给作者。'}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            className="min-h-28"
            maxLength={500}
            placeholder={
              mode === 'APPROVE'
                ? '可选：填写审核备注'
                : '请填写具体原因和处理依据'
            }
            onChange={(event) => setReason(event.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>
              取消
            </Button>
            <Button
              variant={mode === 'TAKE_DOWN' ? 'destructive' : 'default'}
              disabled={submitting || (mode !== 'APPROVE' && !reason.trim())}
              onClick={() => void submitReview()}
            >
              {submitting ? '处理中…' : `确认${reviewLabels[mode]}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
