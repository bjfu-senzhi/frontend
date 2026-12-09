import { useEffect, useState } from 'react'
import type { CommunityPost, PostCategory, PostPayload } from '@/types/communityNotify'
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

interface PostFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: CommunityPost | null
  pending?: boolean
  onSubmit: (payload: PostPayload) => Promise<void>
}

export function PostFormDialog({
  open,
  onOpenChange,
  initial,
  pending,
  onSubmit,
}: PostFormDialogProps) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<PostCategory>('OBSERVATION')
  const [content, setContent] = useState('')
  const [submit, setSubmit] = useState(true)

  useEffect(() => {
    if (!open) return
    queueMicrotask(() => {
      setTitle(initial?.title ?? '')
      setCategory(initial?.category ?? 'OBSERVATION')
      setContent(initial?.content ?? '')
      setSubmit(!initial)
    })
  }, [open, initial])

  const submitForm = async () => {
    await onSubmit({ title, category, content, submit })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? '修改分享' : '记录一次自然发现'}</DialogTitle>
          <DialogDescription>
            {initial && initial.status === 'PUBLISHED'
              ? '已公开内容修改后会进入重新审核，审核通过前线上版本保持不变。'
              : '草稿只对你自己可见，提交后由管理员审核。'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="post-title">标题</Label>
            <Input
              id="post-title"
              value={title}
              maxLength={200}
              placeholder="例如：校园银杏观察记录"
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="post-category">分类</Label>
            <select
              id="post-category"
              className="h-9 rounded-lg border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as PostCategory)
              }
            >
              <option value="OBSERVATION">观察笔记</option>
              <option value="SCIENCE">科普分享</option>
              <option value="IDENTIFY">求鉴定</option>
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="post-content">正文</Label>
            <Textarea
              id="post-content"
              className="min-h-52 resize-y"
              value={content}
              maxLength={20000}
              placeholder="记录时间、地点、天气、物种特征或需要大家帮助判断的细节……"
              onChange={(event) => setContent(event.target.value)}
            />
            <p className="text-right text-xs text-muted-foreground">
              {content.length} / 20000
            </p>
          </div>
          {!initial && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={submit}
                onChange={(event) => setSubmit(event.target.checked)}
              />
              保存后立即提交审核
            </label>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            disabled={pending || !title.trim() || !content.trim()}
            onClick={() => void submitForm()}
          >
            {pending ? '正在保存…' : initial ? '保存修改' : '保存分享'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
