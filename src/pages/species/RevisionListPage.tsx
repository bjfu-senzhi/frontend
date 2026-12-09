import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { listRevisions, reviewRevision } from '@/api/species'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { PageResult } from '@/types/common'
import type { RevisionStatus, SpeciesRevision } from '@/types/species'
import { formatDateTime } from '@/utils/format'
import { formatChanges } from './formatChanges'

const TABS: { key: string; label: string }[] = [
  { key: '', label: '全部' },
  { key: 'PENDING', label: '待审核' },
  { key: 'APPROVED', label: '已通过' },
  { key: 'REJECTED', label: '已驳回' },
]

function StatusBadge({ status }: { status: RevisionStatus }) {
  if (status === 'APPROVED') {
    return (
      <Badge
        variant="secondary"
        className="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
      >
        已通过
      </Badge>
    )
  }
  if (status === 'REJECTED') {
    return <Badge variant="destructive">已驳回</Badge>
  }
  return (
    <Badge
      variant="secondary"
      className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
    >
      待审核
    </Badge>
  )
}

export function RevisionListPage() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<PageResult<SpeciesRevision> | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    listRevisions({ status: status || undefined, page, pageSize: 10 })
      .then((data) => {
        if (!cancelled) setResult(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '修订列表加载失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [status, page, refreshKey])

  const handleReview = async (id: number, approve: boolean) => {
    const tip = approve ? '审核意见（可留空）' : '驳回理由（建议填写）'
    const comment = prompt(tip, '')
    if (comment === null) return
    try {
      await reviewRevision(id, { approve, comment })
      toast.success(approve ? '审核通过' : '已驳回')
      setRefreshKey((key) => key + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '审核失败')
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">资料修订审核</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          提交的修订先进入待审核；通过后自动回写物种档案，驳回只保留记录
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map((tab) => (
              <Button
                key={tab.key}
                size="sm"
                variant={status === tab.key ? 'default' : 'outline'}
                onClick={() => {
                  setStatus(tab.key)
                  setPage(1)
                }}
              >
                {tab.label}
              </Button>
            ))}
            <div className="flex-1" />
            <span className="text-sm text-muted-foreground">
              共 {result?.total ?? 0} 条
            </span>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>物种</TableHead>
                <TableHead>提交人</TableHead>
                <TableHead>修订理由</TableHead>
                <TableHead>变更内容</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>提交时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(result?.records ?? []).map((revision) => (
                <TableRow key={revision.id}>
                  <TableCell>
                    <Link
                      className="text-emerald-800 hover:underline dark:text-emerald-300"
                      to={`/species/${revision.speciesId}`}
                    >
                      {revision.speciesName}
                    </Link>
                  </TableCell>
                  <TableCell>{revision.applicantName}</TableCell>
                  <TableCell>
                    <span
                      className="line-clamp-2 max-w-40 text-sm"
                      title={revision.reason}
                    >
                      {revision.reason}
                    </span>
                  </TableCell>
                  <TableCell>
                    <code
                      className="block max-w-44 truncate rounded bg-muted px-2 py-1 text-xs"
                      title={formatChanges(revision.changesJson)}
                    >
                      {formatChanges(revision.changesJson)}
                    </code>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={revision.status} />
                    {revision.reviewComment && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        {revision.reviewComment}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(revision.createdAt)}
                  </TableCell>
                  <TableCell>
                    {revision.status === 'PENDING' ? (
                      <div className="flex justify-end gap-1">
                        <Button size="sm" onClick={() => handleReview(revision.id, true)}>
                          通过
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReview(revision.id, false)}
                        >
                          驳回
                        </Button>
                      </div>
                    ) : (
                      <div className="text-right text-xs text-muted-foreground">已处理</div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {loading && <div className="py-12 text-center text-muted-foreground">加载中…</div>}
          {!loading && (result?.records?.length ?? 0) === 0 && (
            <div className="py-14 text-center text-muted-foreground">
              当前筛选条件下没有修订记录
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="tabular-nums">
              第 {result?.page ?? 1} / {result?.totalPages || 1} 页
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={(result?.page ?? 1) <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                上一页
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={(result?.page ?? 1) >= (result?.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                下一页
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
