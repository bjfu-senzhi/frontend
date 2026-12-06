import { useCallback, useEffect, useState } from 'react'
import {
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Plus,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { createPost, listPosts } from '@/api/communityNotify'
import { ApiError } from '@/api/request'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type {
  CommunityPost,
  PageResult,
  PostCategory,
  PostPayload,
} from '@/types/communityNotify'
import { EmptyState } from './components/EmptyState'
import { PostFormDialog } from './components/PostFormDialog'
import { formatTime } from './components/format'

const categories: Array<{
  value?: PostCategory
  label: string
  icon: typeof Camera
}> = [
  { label: '全部动态', icon: BookOpen },
  { value: 'OBSERVATION', label: '观察笔记', icon: Camera },
  { value: 'SCIENCE', label: '科普分享', icon: BookOpen },
  { value: 'IDENTIFY', label: '求鉴定', icon: Search },
]

export function CommunityPage({ mobile = false }: { mobile?: boolean }) {
  const [result, setResult] = useState<PageResult<CommunityPost> | null>(null)
  const [category, setCategory] = useState<PostCategory | undefined>()
  const [keyword, setKeyword] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [composerOpen, setComposerOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setResult(await listPosts({ page, pageSize: mobile ? 6 : 9, category, keyword }))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '社区内容加载失败')
    } finally {
      setLoading(false)
    }
  }, [category, keyword, mobile, page])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const create = async (payload: PostPayload) => {
    setSaving(true)
    try {
      await createPost(payload)
      toast.success(payload.submit ? '分享已提交审核' : '草稿已保存')
      setComposerOpen(false)
      await load()
    } catch (error) {
      const message =
        error instanceof ApiError && error.status === 401
          ? '请先登录后再发布分享'
          : error instanceof Error
            ? error.message
            : '保存失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const prefix = mobile ? '/m/community' : '/community'
  const posts = result?.records ?? []

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_85%_20%,rgba(251,191,36,.35),transparent_28%),linear-gradient(120deg,#14532d,#166534_55%,#3f6212)] px-6 py-8 text-white shadow-sm md:px-10 md:py-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <Badge className="mb-4 bg-white/15 text-white">M5 社区交流</Badge>
            <h1 className="text-2xl font-semibold tracking-tight md:text-4xl">
              让每一次自然发现
              <br className="hidden md:block" />
              都留下可追溯的记录
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-50/85">
              分享观察笔记、科普知识与待鉴定物种。所有公开内容均经过审核，
              游客也可以浏览经审核发布的社区动态。
            </p>
          </div>
          <Button
            size="lg"
            className="w-full bg-amber-400 text-emerald-950 hover:bg-amber-300 md:w-auto"
            onClick={() => setComposerOpen(true)}
          >
            <Plus data-icon="inline-start" />
            发布分享
          </Button>
        </div>
      </section>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((item) => (
            <Button
              key={item.label}
              variant={category === item.value ? 'default' : 'outline'}
              className="shrink-0"
              onClick={() => {
                setCategory(item.value)
                setPage(1)
              }}
            >
              <item.icon data-icon="inline-start" />
              {item.label}
            </Button>
          ))}
        </div>
        <form
          className="flex w-full max-w-md items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setKeyword(search.trim())
            setPage(1)
          }}
        >
          <Input
            value={search}
            placeholder="搜索标题或正文"
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit" variant="outline" size="icon">
            <Search />
          </Button>
        </form>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: mobile ? 3 : 6 }).map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          title="这里还没有匹配的分享"
          description="换一个关键词或分类看看，也可以发布你的第一条自然观察。"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <a key={post.id} href={`#${prefix}/${post.id}`} className="group">
              <Card className="h-full border-0 bg-white shadow-sm ring-1 ring-emerald-950/5 transition-transform duration-200 group-hover:-translate-y-1 group-hover:shadow-md">
                <CardContent className="flex h-full flex-col">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-800"
                    >
                      {post.categoryName}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatTime(post.publishedAt ?? post.createdAt)}
                    </span>
                  </div>
                  <h2 className="line-clamp-2 text-lg font-semibold leading-7 tracking-tight">
                    {post.title}
                  </h2>
                  <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-muted-foreground">
                    {post.content}
                  </p>
                  <div className="mt-6 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                    <span>{post.authorName}</span>
                    <span className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Heart className="size-3.5" />
                        {post.likeCount ?? 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="size-3.5" />
                        {post.commentCount ?? 0}
                      </span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            </a>
          ))}
        </div>
      )}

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
        open={composerOpen}
        onOpenChange={setComposerOpen}
        pending={saving}
        onSubmit={create}
      />
    </div>
  )
}
