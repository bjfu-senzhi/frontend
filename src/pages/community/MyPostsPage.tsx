import { useCallback, useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  batchDeletePosts,
  createPost,
  deletePost,
  listMyPosts,
  submitPost,
  updatePost,
} from '@/api/communityNotify'
import { ApiError } from '@/api/request'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import type {
  CommunityPost,
  PageResult,
  PostPayload,
  PostStatus,
} from '@/types/communityNotify'
import { EmptyState } from './components/EmptyState'
import { PostFormDialog } from './components/PostFormDialog'
import { formatTime } from './components/format'
import { StatusBadge } from './components/StatusBadge'

const filters: Array<{ value?: PostStatus; label: string }> = [
  { label: '全部' },
  { value: 'DRAFT', label: '草稿' },
  { value: 'PENDING', label: '待审核' },
  { value: 'PUBLISHED', label: '已发布' },
  { value: 'RETURNED', label: '退回修改' },
  { value: 'TAKEN_DOWN', label: '已下架' },
]

function messageOf(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 401) {
    return '请先登录后查看个人分享'
  }
  return error instanceof Error ? error.message : fallback
}

export function MyPostsPage({ mobile = false }: { mobile?: boolean }) {
  const [result, setResult] = useState<PageResult<CommunityPost> | null>(null)
  const [status, setStatus] = useState<PostStatus | undefined>()
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number[]>([])
  const [editing, setEditing] = useState<CommunityPost | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setResult(await listMyPosts({ page, pageSize: mobile ? 8 : 12, status }))
      setSelected([])
    } catch (error) {
      toast.error(messageOf(error, '个人分享加载失败'))
    } finally {
      setLoading(false)
    }
  }, [mobile, page, status])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const save = async (payload: PostPayload) => {
    setSaving(true)
    try {
      if (editing) {
        await updatePost(editing.id, payload)
        toast.success(
          editing.status === 'PUBLISHED'
            ? '修改已提交重新审核，线上版本保持不变'
            : '分享已更新',
        )
      } else {
        await createPost(payload)
        toast.success(payload.submit ? '分享已提交审核' : '草稿已保存')
      }
      setDialogOpen(false)
      await load()
    } catch (error) {
      toast.error(messageOf(error, '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  const submit = async (post: CommunityPost) => {
    try {
      await submitPost(post.id)
      toast.success('已提交审核')
      await load()
    } catch (error) {
      toast.error(messageOf(error, '提交审核失败'))
    }
  }

  const remove = async (post: CommunityPost) => {
    if (!window.confirm(`确定删除“${post.title}”吗？`)) return
    try {
      await deletePost(post.id)
      toast.success('分享已删除')
      await load()
    } catch (error) {
      toast.error(messageOf(error, '删除失败'))
    }
  }

  const removeSelected = async () => {
    if (selected.length === 0) return
    if (!window.confirm(`确定批量删除已选中的 ${selected.length} 条分享吗？`)) {
      return
    }
    try {
      const data = await batchDeletePosts(selected)
      if (data.failCount > 0) {
        toast.warning(`成功 ${data.successCount} 条，失败 ${data.failCount} 条`)
      } else {
        toast.success(`已删除 ${data.successCount} 条分享`)
      }
      await load()
    } catch (error) {
      toast.error(messageOf(error, '批量删除失败'))
    }
  }

  const toggleSelected = (id: number, checked: boolean) => {
    setSelected((ids) =>
      checked ? [...new Set([...ids, id])] : ids.filter((item) => item !== id),
    )
  }

  const posts = result?.records ?? []
  const allSelected =
    posts.length > 0 && posts.every((post) => selected.includes(post.id))

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">个人内容管理</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">我的分享</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            管理草稿、审核状态、退回原因与已公开内容。
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus data-icon="inline-start" />
          新建分享
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => (
          <Button
            key={item.label}
            size="sm"
            variant={status === item.value ? 'default' : 'outline'}
            onClick={() => {
              setStatus(item.value)
              setPage(1)
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <Card className="border-0 bg-white shadow-sm ring-1 ring-emerald-950/5">
        <CardContent>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(checked) =>
                  setSelected(
                    checked ? posts.map((post) => post.id) : [],
                  )
                }
              />
              全选本页
              {selected.length > 0 && (
                <span className="text-muted-foreground">
                  已选 {selected.length} 条
                </span>
              )}
            </label>
            <Button
              variant="destructive"
              size="sm"
              disabled={selected.length === 0}
              onClick={() => void removeSelected()}
            >
              <Trash2 data-icon="inline-start" />
              批量删除
            </Button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-28 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <EmptyState
              title="还没有符合条件的分享"
              description="新建一篇自然观察或科普分享，提交审核后会出现在社区广场。"
            />
          ) : (
            <div className="space-y-3">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-xl border bg-[#fbfcf8] p-4 transition-colors hover:bg-[#f7f9f2]"
                >
                  <div className="flex gap-3">
                    <Checkbox
                      className="mt-1"
                      checked={selected.includes(post.id)}
                      onCheckedChange={(checked) =>
                        toggleSelected(post.id, checked)
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={post.status} />
                          <span className="text-xs text-muted-foreground">
                            {post.categoryName}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          更新于 {formatTime(post.updatedAt)}
                        </span>
                      </div>
                      <a
                        href={`#${mobile ? '/m' : ''}/community/${post.id}`}
                        className="mt-2 block truncate font-medium hover:text-emerald-800"
                      >
                        {post.title}
                      </a>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {post.content}
                      </p>
                      {post.reviewNote && (
                        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          审核意见：{post.reviewNote}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(post.status === 'DRAFT' ||
                          post.status === 'RETURNED' ||
                          post.status === 'PUBLISHED') && (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setEditing(post)
                              setDialogOpen(true)
                            }}
                          >
                            <Pencil data-icon="inline-start" />
                            修改
                          </Button>
                        )}
                        {(post.status === 'DRAFT' ||
                          post.status === 'RETURNED') && (
                          <Button
                            size="xs"
                            onClick={() => void submit(post)}
                          >
                            <Send data-icon="inline-start" />
                            提交审核
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="destructive"
                          onClick={() => void remove(post)}
                        >
                          <Trash2 data-icon="inline-start" />
                          删除
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {result && result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="icon"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="text-sm text-muted-foreground">
            {result.page} / {result.totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={page >= result.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}

      <PostFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        pending={saving}
        onSubmit={save}
      />
    </div>
  )
}
