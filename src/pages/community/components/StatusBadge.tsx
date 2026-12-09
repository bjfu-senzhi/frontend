import { Badge } from '@/components/ui/badge'
import type { PostStatus } from '@/types/communityNotify'

const variants: Record<
  PostStatus,
  { label: string; className: string }
> = {
  DRAFT: { label: '草稿', className: 'bg-slate-100 text-slate-700' },
  PENDING: { label: '待审核', className: 'bg-amber-100 text-amber-800' },
  PUBLISHED: { label: '已发布', className: 'bg-emerald-100 text-emerald-800' },
  RETURNED: { label: '退回修改', className: 'bg-orange-100 text-orange-800' },
  TAKEN_DOWN: { label: '已下架', className: 'bg-rose-100 text-rose-800' },
}

export function StatusBadge({ status }: { status: PostStatus }) {
  const item = variants[status]
  return <Badge className={item.className}>{item.label}</Badge>
}
