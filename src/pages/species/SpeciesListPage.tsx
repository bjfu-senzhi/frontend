import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ClipboardCheck,
  Eye,
  Pencil,
  Plus,
  Search,
  Star,
  TreePine,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  batchDeleteSpecies,
  deleteSpecies,
  listSpecies,
  listTaxa,
} from '@/api/species'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/stores/authStore'
import type { PageResult } from '@/types/common'
import type { Species, Taxon } from '@/types/species'

interface AppliedFilter {
  keyword: string
  taxonId?: number
  status?: number
}

const PAGE_SIZE = 10

function ProtectedBadge({ level }: { level?: string | null }) {
  if (!level || level === '无') {
    return <span className="text-muted-foreground">—</span>
  }
  return (
    <Badge
      variant="secondary"
      className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
    >
      {level}
    </Badge>
  )
}

function StatusBadge({ status }: { status: number }) {
  return status === 1 ? (
    <Badge
      variant="secondary"
      className="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
    >
      已发布
    </Badge>
  ) : (
    <Badge variant="outline" className="text-muted-foreground">
      草稿
    </Badge>
  )
}

export function SpeciesListPage() {
  const { user, isAdmin, hasRole } = useAuth()
  const canEdit = isAdmin || hasRole('EXPERT')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const urlKeyword = searchParams.get('keyword') ?? ''

  const [taxa, setTaxa] = useState<Taxon[]>([])
  const [result, setResult] = useState<PageResult<Species> | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetching, setFetching] = useState(false)

  const [draftKeyword, setDraftKeyword] = useState('')
  const [draftTaxon, setDraftTaxon] = useState('')
  const [draftStatus, setDraftStatus] = useState('')
  const [applied, setApplied] = useState<AppliedFilter>({ keyword: '' })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number[]>([])
  const [refreshKey, setRefreshKey] = useState(0)

  const rows = result?.records ?? []
  const totalPages = result?.totalPages ?? 0
  const selectedSet = useMemo(() => new Set(selected), [selected])

  useEffect(() => {
    let cancelled = false
    listTaxa()
      .then((list) => {
        if (!cancelled) setTaxa(list)
      })
      .catch(() => {
        if (!cancelled) toast.error('分类节点加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setDraftKeyword(urlKeyword)
    setPage(1)
    setApplied({ keyword: urlKeyword })
  }, [urlKeyword])

  useEffect(() => {
    let cancelled = false
    setFetching(true)
    listSpecies({
      keyword: applied.keyword || undefined,
      taxonId: applied.taxonId,
      status: applied.status,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((data) => {
        if (!cancelled) setResult(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '物种列表加载失败')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
          setFetching(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [applied, page, refreshKey])

  useEffect(() => {
    setSelected([])
  }, [result])

  const refresh = () => setRefreshKey((key) => key + 1)

  const allChecked = rows.length > 0 && selected.length === rows.length

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setApplied({
      keyword: draftKeyword.trim(),
      taxonId: draftTaxon ? Number(draftTaxon) : undefined,
      status: draftStatus === '' ? undefined : Number(draftStatus),
    })
  }

  const handleReset = () => {
    setDraftKeyword('')
    setDraftTaxon('')
    setDraftStatus('')
    setPage(1)
    setApplied({ keyword: '' })
  }

  const handleBatchDelete = async () => {
    if (!confirm(`确定删除选中的 ${selected.length} 条记录吗？`)) return
    try {
      const r = await batchDeleteSpecies(selected)
      let message = `删除成功 ${r.successCount} 条`
      if (r.failCount > 0) {
        message += `，失败 ${r.failCount} 条：${r.failures
          .map((f) => `${f.name ?? f.id}（${f.reason}）`)
          .join('；')}`
      }
      toast.success(message)
      const removedAll = r.successCount >= rows.length
      setSelected([])
      refresh()
      if (removedAll && page > 1) setPage(page - 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '批量删除失败')
    }
  }

  const handleDelete = async (species: Species) => {
    if (!confirm(`确定删除「${species.cnName}」吗？`)) return
    try {
      await deleteSpecies(species.id)
      toast.success('删除成功')
      refresh()
      if (rows.length === 1 && page > 1) setPage(page - 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">物种图鉴</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            共 <b>{result?.total ?? 0}</b> 条物种档案，当前第 {result?.page ?? 1} /{' '}
            {totalPages || 1} 页
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" render={<Link to="/tree" />}>
            <TreePine /> 分类树
          </Button>
          {user && (
            <Button variant="outline" render={<Link to="/favorites" />}>
              <Star /> 我的收藏
            </Button>
          )}
          {isAdmin && (
            <Button variant="outline" render={<Link to="/revisions" />}>
              <ClipboardCheck /> 修订审核
            </Button>
          )}
          {canEdit && (
            <Button onClick={() => navigate('/species/new')}>
              <Plus /> 新增物种
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <form className="flex flex-wrap items-center gap-2" onSubmit={handleSearch}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="w-56 pl-8"
                placeholder="搜索中文名 / 学名 / 别名"
                value={draftKeyword}
                onChange={(event) => setDraftKeyword(event.target.value)}
              />
            </div>
            <select
              className="h-8 max-w-80 rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={draftTaxon}
              onChange={(event) => setDraftTaxon(event.target.value)}
            >
              <option value="">全部分类</option>
              {taxa.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.path ?? t.name}
                </option>
              ))}
            </select>
            <select
              className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={draftStatus}
              onChange={(event) => setDraftStatus(event.target.value)}
            >
              <option value="">全部状态</option>
              <option value="1">已发布</option>
              <option value="0">草稿</option>
            </select>
            <Button type="submit">查询</Button>
            <Button type="button" variant="outline" onClick={handleReset}>
              重置
            </Button>

            <div className="flex-1" />

            {isAdmin && (
              <Button
                variant="destructive"
                disabled={selected.length === 0}
                onClick={handleBatchDelete}
              >
                <Trash2 /> 批量删除
                {selected.length ? `（${selected.length}）` : ''}
              </Button>
            )}
          </form>

          <Table>
            <TableHeader>
              <TableRow>
                {isAdmin && (
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      className="size-4 accent-emerald-700"
                      checked={allChecked}
                      onChange={() =>
                        setSelected(allChecked ? [] : rows.map((r) => r.id))
                      }
                    />
                  </TableHead>
                )}
                <TableHead>中文名</TableHead>
                <TableHead>学名</TableHead>
                <TableHead>所属属</TableHead>
                <TableHead>保护级别</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>浏览</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((species) => (
                <TableRow key={species.id}>
                  {isAdmin && (
                    <TableCell>
                      <input
                        type="checkbox"
                        className="size-4 accent-emerald-700"
                        checked={selectedSet.has(species.id)}
                        onChange={() =>
                          setSelected((prev) =>
                            prev.includes(species.id)
                              ? prev.filter((id) => id !== species.id)
                              : [...prev, species.id],
                          )
                        }
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <Link
                      className="font-medium text-emerald-800 hover:underline dark:text-emerald-300"
                      to={`/species/${species.id}`}
                    >
                      {species.cnName}
                    </Link>
                  </TableCell>
                  <TableCell className="italic text-muted-foreground">
                    {species.scientificName}
                  </TableCell>
                  <TableCell>{species.taxon?.name ?? '—'}</TableCell>
                  <TableCell>
                    <ProtectedBadge level={species.protectedLevel} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={species.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {species.viewCount}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/species/${species.id}`)}
                      >
                        <Eye /> 详情
                      </Button>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/species/${species.id}/edit`)}
                        >
                          <Pencil /> 编辑
                        </Button>
                      )}
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(species)}
                        >
                          <Trash2 /> 删除
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {loading && (
            <div className="py-12 text-center text-muted-foreground">加载中…</div>
          )}
          {!loading && rows.length === 0 && (
            <div className="py-16 text-center text-muted-foreground">
              <div className="mb-2 text-3xl">🌿</div>
              没有找到符合条件的物种，换个关键词试试
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <div>
              共 {result?.total ?? 0} 条，每页 {PAGE_SIZE} 条
              {fetching && ' · 刷新中…'}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={(result?.page ?? 1) <= 1 || fetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                上一页
              </Button>
              <span className="px-2 tabular-nums">
                {result?.page ?? 1} / {totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={(result?.page ?? 1) >= (result?.totalPages ?? 1) || fetching}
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
