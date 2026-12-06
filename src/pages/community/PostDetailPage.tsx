import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Flag,
  Heart,
  MessageCircle,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  createComment,
  createReport,
  getPost,
  listComments,
  toggleLike,
} from '@/api/communityNotify'
import { ApiError } from '@/api/request'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type { CommunityComment, CommunityPost } from '@/types/communityNotify'
import { formatTime } from './components/format'

function readableError(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 401) {
    return '请先登录后再进行此操作'
  }
  return error instanceof Error ? error.message : fallback
}

export function PostDetailPage({
  postId,
  mobile = false,
}: {
  postId: number
  mobile?: boolean
}) {
  const navigate = useNavigate()
  const [post, setPost] = useState<CommunityPost | null>(null)
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [postData, commentData] = await Promise.all([
        getPost(postId),
        listComments(postId),
      ])
      setPost(postData)
      setComments(commentData)
    } catch (error) {
      toast.error(readableError(error, '帖子加载失败'))
    } finally {
      setLoading(false)
    }
  }, [postId])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const like = async () => {
    if (!post) return
    try {
      const result = await toggleLike(post.id)
      setPost({ ...post, liked: result.liked, likeCount: result.likeCount })
    } catch (error) {
      toast.error(readableError(error, '点赞失败'))
    }
  }

  const addComment = async () => {
    if (!comment.trim()) return
    setSending(true)
    try {
      const created = await createComment(postId, comment.trim())
      setComments((items) => [...items, created])
      setComment('')
      toast.success('评论已发布')
    } catch (error) {
      toast.error(readableError(error, '评论发布失败'))
    } finally {
      setSending(false)
    }
  }

  const submitReport = async () => {
    if (!reportReason.trim()) return
    try {
      await createReport('POST', postId, reportReason.trim())
      setReportOpen(false)
      setReportReason('')
      toast.success('举报已提交，管理员会尽快处理')
    } catch (error) {
      toast.error(readableError(error, '举报提交失败'))
    }
  }

  const backPath = mobile ? '/m/community' : '/community'

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="h-72 animate-pulse rounded-3xl bg-white" />
        <div className="h-56 animate-pulse rounded-2xl bg-white" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center">
        <p>帖子不存在或尚未公开。</p>
        <Button className="mt-4" onClick={() => navigate(backPath)}>
          返回社区
        </Button>
      </div>
    )
  }

  return (
    <div className={mobile ? 'space-y-5' : 'mx-auto max-w-4xl space-y-6'}>
      <button
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        onClick={() => navigate(backPath)}
      >
        <ArrowLeft className="size-4" />
        返回社区
      </button>

      <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <div className="h-2 bg-gradient-to-r from-emerald-800 via-lime-600 to-amber-400" />
        <div className="p-6 md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-800">
                {post.categoryName}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {post.authorName} · {formatTime(post.publishedAt ?? post.createdAt)}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReportOpen(true)}
            >
              <Flag data-icon="inline-start" />
              举报
            </Button>
          </div>
          <h1 className="mt-5 text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
            {post.title}
          </h1>
          <div className="mt-6 whitespace-pre-wrap text-[15px] leading-8 text-foreground/85">
            {post.content}
          </div>
          {post.reviewNote && (
            <div className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              审核意见：{post.reviewNote}
            </div>
          )}
          <div className="mt-8 flex items-center gap-3 border-t pt-5">
            <Button
              variant={post.liked ? 'default' : 'outline'}
              onClick={() => void like()}
            >
              <Heart className={post.liked ? 'fill-current' : ''} data-icon="inline-start" />
              {post.liked ? '已点赞' : '点赞'} {post.likeCount ?? 0}
            </Button>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <MessageCircle className="size-4" />
              {post.commentCount ?? comments.length} 条评论
            </span>
          </div>
        </div>
      </article>

      <Card className="border-0 bg-white shadow-sm ring-1 ring-emerald-950/5">
        <CardHeader>
          <CardTitle>交流讨论</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Textarea
              value={comment}
              className="min-h-24"
              maxLength={1000}
              placeholder="分享你的观察或补充判断依据……"
              onChange={(event) => setComment(event.target.value)}
            />
            <div className="flex justify-end">
              <Button
                disabled={sending || !comment.trim()}
                onClick={() => void addComment()}
              >
                <Send data-icon="inline-start" />
                {sending ? '发送中…' : '发表评论'}
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                还没有评论，来分享你的发现吧。
              </p>
            ) : (
              comments.map((item) => (
                <div key={item.id} className="rounded-xl bg-[#f7f8f4] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">{item.userName}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                    {item.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>举报这篇分享</DialogTitle>
            <DialogDescription>
              请说明具体问题，管理员将结合审核记录处理。
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reportReason}
            className="min-h-28"
            maxLength={500}
            placeholder="例如：包含未经证实的信息、广告、侵权内容……"
            onChange={(event) => setReportReason(event.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              取消
            </Button>
            <Button
              variant="destructive"
              disabled={!reportReason.trim()}
              onClick={() => void submitReport()}
            >
              提交举报
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
