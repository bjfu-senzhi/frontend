import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ClipboardCheck,
  Eye,
  FolderTree,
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
  getTaxonTree,
  listSpecies,
  listTaxa,
} from '@/api/species'
import { BatchDeleteDialog, MobileCardList } from '@/components/common'
import { TaxonTreePanel } from '@/components/species/TaxonTreePanel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import type { BatchDeleteResult, PageResult } from '@/types/common'
import type { Species, Taxon } from '@/types/species'

const PAGE_SIZES = [10, 20, 50]

function flattenTree(nodes: Taxon[]): Taxon[] {
  const result: Taxon[] = []
  for (const node of nodes) {
    result.push(node)
    result.push(...flattenTree(node.children || []))
  }
  return result
}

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

export interface SpeciesListPageProps {
  mobile?: boolean
}

export function SpeciesListPage({ mobile = false }: SpeciesListPageProps) {
  const { user, isAdmin, hasRole } = useAuth()
  const canEdit = isAdmin || hasRole('EXPERT')
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlKeyword = searchParams.get('keyword') ?? ''
  const urlTaxonId = searchParams.get('taxonId')
  const urlStatus = searchParams.get('status') ?? ''
  const taxonId = urlTaxonId ? Number(urlTaxonId) : undefined
  const status = urlStatus === '' ? undefined : Number(urlStatus)

  const [trees, setTree] = useState<Taxon[]>([])
  const [flatTaxa, setFlatTaxa] = useState<Taxon[]>([])
  const [treeLoading, setTreeLoading] = useState(true)
  const [selectedNodeId, setSelectedNodeId] = useState<number | undefined>(taxonId)

  const [result, setResult] = useState<PageResult<Species> | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetching, setFetching] = useState(false)

  const [draftKeyword, setDraftKeyword] = useState(urlKeyword)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selected, setSelected] = useState<number[]>([])
  const [refreshKey, setRefreshKey] = useState(0)

  const [batchOpen, setBatchOpen] = useState(false)
  const [batchLoading, setBatchLoading] = useState(false)
  const [batchResult, setBatchResult] = useState<BatchDeleteResult | null>(null)

  const rows = result?.records ?? []
  const totalPages = result?.totalPages ?? 0
  const selectedSet = useMemo(() => new Set(selected), [selected])

  useEffect(() => {
    setDraftKeyword(urlKeyword)
  }, [urlKeyword])

  useEffect(() => {
    setSelectedNodeId(taxonId)
  }, [taxonId])

  useEffect(() => {
    let cancelled = false
    setTreeLoading(true)
    Promise.all([getTaxonTree(), listTaxa()])
      .then(([tree, flat]) => {
        if (cancelled) return
        setTree(tree)
        setFlatTaxa(flat)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '分类数据加载失败')
        }
      })
      .finally(() => {
        if (!cancelled) setTreeLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setFetching(true)
    listSpecies({
      keyword: urlKeyword || undefined,
      taxonId,
      status,
      page,
      pageSize,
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
  }, [urlKeyword, taxonId, status, page, pageSize, refreshKey])

  // 切页、改筛选、改每页条数：清空勾选并提示
  const filterKey = `${urlKeyword}|${taxonId ?? ''}|${status ?? ''}|${pageSize}`
  const prevFilterRef = useRef(filterKey)
  const pageRef = useRef(page)
  useEffect(() => {
    let changed = false
    if (prevFilterRef.current !== filterKey) {
      prevFilterRef.current = filterKey
      changed = true
    }
    if (pageRef.current !== page) {
      pageRef.current = page
      changed = true
    }
    if (changed && selected.length > 0) {
      setSelected([])
      toast.info('条件或页码已变更，已清空勾选')
    }
  }, [filterKey, page, selected.length])

  const refresh = () => setRefreshKey((key) => key + 1)

  const applyParams = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([key, value]) => {
      if (value === undefined || value === '') params.delete(key)
      else params.set(key, value)
    })
    setSearchParams(params, { replace: true })
    setPage(1)
  }

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    applyParams({ keyword: draftKeyword.trim() || undefined })
  }

  const handleReset = () => {
    setDraftKeyword('')
    setSearchParams({}, { replace: true })
    setPage(1)
  }

  const handleSelectTaxon = (node: Taxon) => {
    setSelectedNodeId(node.id)
    applyParams({ taxonId: String(node.id) })
  }

  const handlePageChange = (nextPage: number) => {
    if (nextPage === page) return
    setPage(nextPage)
  }

  const doBatchDelete = async (reason?: string) => {
    setBatchLoading(true)
    try {
      const response = await batchDeleteSpecies(selected, reason)
      setBatchResult(response)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '批量删除失败')
      setBatchOpen(false)
    } finally {
      setBatchLoading(false)
    }
  }

  const closeBatchResult = () => {
    setBatchResult(null)
    setBatchOpen(false)
    const removedAll = (batchResult?.successCount ?? 0) >= rows.length
    setSelected([])
    refresh()
    if (removedAll && page > 1) setPage(page - 1)
  }

  const handleSingleDelete = async (species: Species) => {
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

  const allChecked = rows.length > 0 && rows.every((row) => selectedSet.has(row.id))
  const someChecked = rows.some((row) => selectedSet.has(row.id)) && !allChecked
  const toggleAll = () =>
    setSelected(allChecked ? [] : rows.map((row) => row.id))
  const toggleOne = (id: number) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )

  const currentTaxonPath = useMemo(() => {
    if (!taxonId) return ''
    return (
      flatTaxa.find((item) => item.id === taxonId)?.path ??
      flattenTree(trees).find((node) => node.id === taxonId)?.path ??
      ''
    )
  }, [taxonId, flatTaxa, trees])

  const batchDisabledReason = !isAdmin
    ? '当前账号无删除权限，仅超级管理员/系统管理员可批量删除；仍可勾选查看'
    : selected.length === 0
      ? '请先勾选物种后再批量删除'
      : ''

  const headerActions = (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" render={<Link to={mobile ? '/m/tree' : '/tree'} />}>
        <TreePine /> 分类目录
      </Button>
      {!mobile && user && (
        <Button variant="outline" render={<Link to="/favorites" />}>
          <Star /> 我的收藏
        </Button>
      )}
      {!mobile && isAdmin && (
        <Button variant="outline" render={<Link to="/revisions" />}>
          <ClipboardCheck /> 修订审核
        </Button>
      )}
      {canEdit && (
        <Button onClick={() => navigate(mobile ? '/m/species/new' : '/species/new')}>
          <Plus /> 新增物种
        </Button>
      )}
    </div>
  )

  const filters = (
    <form className="flex flex-wrap items-center gap-2" onSubmit={handleSearch}>
      <div className="relative w-full sm:w-56">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder="搜索中文名 / 学名 / 别名"
          value={draftKeyword}
          onChange={(event) => setDraftKeyword(event.target.value)}
        />
      </div>
      {mobile && (
        <select
          className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-2 text-sm"
          value={urlTaxonId ?? ''}
          onChange={(event) =>
            applyParams({ taxonId: event.target.value || undefined })
          }
        >
          <option value="">全部分类</option>
          {flatTaxa.map((item) => (
            <option key={item.id} value={item.id}>
              {item.path ?? item.name}
            </option>
          ))}
        </select>
      )}
      <select
        className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
        value={urlStatus}
        onChange={(event) =>
          applyParams({ status: event.target.value || undefined })
        }
      >
        <option value="">全部状态</option>
        <option value="1">已发布</option>
        <option value="0">草稿</option>
      </select>
      <Button type="submit">查询</Button>
      <Button type="button" variant="outline" onClick={handleReset}>
        重置
      </Button>
      <select
        className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
        value={pageSize}
        onChange={(event) => {
          setPageSize(Number(event.target.value))
          setPage(1)
        }}
        title="每页条数"
      >
        {PAGE_SIZES.map((size) => (
          <option key={size} value={size}>
            每页 {size} 条
          </option>
        ))}
      </select>
      <div className="flex-1" />
      <span className="hidden text-sm text-muted-foreground sm:inline">
        已选 {selected.length} 条
      </span>
      <Button
        variant="destructive"
        type="button"
        disabled={!isAdmin || selected.length === 0}
        title={batchDisabledReason || undefined}
        onClick={() => setBatchOpen(true)}
      >
        <Trash2 /> 批量删除{selected.length ? `（${selected.length}）` : ''}
      </Button>
    </form>
  )

  const pagination = (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <div>
        共 {result?.total ?? 0} 条，每页 {pageSize} 条
        {fetching && ' · 刷新中…'}
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={(result?.page ?? 1) <= 1 || fetching}
          onClick={() => handlePageChange(Math.max(1, (result?.page ?? 1) - 1))}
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
          onClick={() => handlePageChange((result?.page ?? 1) + 1)}
        >
          下一页
        </Button>
      </div>
    </div>
  )

  const mobileCards = (
    <MobileCardList<Species>
      data={rows}
      total={result?.total ?? 0}
      page={result?.page ?? page}
      pageSize={pageSize}
      loading={loading}
      selectedIds={selected}
      onSelectChange={setSelected}
      onPageChange={handlePageChange}
      canBatchDelete={isAdmin}
      batchDeleteDisabledReason={batchDisabledReason}
      onBatchDelete={() => setBatchOpen(true)}
      emptyTitle="没有找到符合条件的物种"
      emptyDescription="换个关键词或分类试试"
      renderCard={(species) => (
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/species/${species.id}`}
              className="font-semibold text-emerald-800 dark:text-emerald-300"
            >
              {species.cnName}
            </Link>
            <StatusBadge status={species.status} />
          </div>
          <div className="text-xs italic text-muted-foreground">
            {species.scientificName}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{species.taxon?.name ?? '—'}</Badge>
            <ProtectedBadge level={species.protectedLevel} />
          </div>
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {species.habitat || '—'}
          </p>
          <div className="flex flex-wrap gap-1 pt-1">
            <Button size="xs" variant="outline" render={<Link to={`/species/${species.id}`} />}>
              <Eye /> 详情
            </Button>
            {canEdit && (
              <Button
                size="xs"
                variant="outline"
                render={<Link to={`/species/${species.id}/edit`} />}
              >
                <Pencil /> 编辑
              </Button>
            )}
            {isAdmin && (
              <Button
                size="xs"
                variant="destructive"
                onClick={() => handleSingleDelete(species)}
              >
                <Trash2 /> 删除
              </Button>
            )}
          </div>
        </div>
      )}
    />
  )

  const desktopTable = (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label={allChecked ? '取消全选本页' : '全选本页'}
              title={allChecked ? '取消全选本页' : '全选本页'}
              checked={allChecked}
              indeterminate={someChecked}
              disabled={rows.length === 0}
              onCheckedChange={toggleAll}
            />
          </TableHead>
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
            <TableCell>
              <Checkbox
                aria-label={`选择 ${species.cnName}`}
                checked={selectedSet.has(species.id)}
                onCheckedChange={() => toggleOne(species.id)}
              />
            </TableCell>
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
                    onClick={() => handleSingleDelete(species)}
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
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">物种图鉴</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            共 <b>{result?.total ?? 0}</b> 条物种档案，当前第 {result?.page ?? 1} /{' '}
            {totalPages || 1} 页
            {currentTaxonPath && (
              <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs">
                分类：{currentTaxonPath}
              </span>
            )}
          </p>
        </div>
        {headerActions}
      </div>

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {!mobile && (
          <Card className="hidden max-h-[calc(100vh-9rem)] gap-0 overflow-hidden py-0 lg:flex lg:flex-col lg:sticky lg:top-4">
            <div className="flex items-center gap-1.5 border-b px-2.5 py-2 text-xs font-medium text-muted-foreground">
              <FolderTree className="size-3.5" />
              生物分类目录
            </div>
            <TaxonTreePanel
              tree={trees}
              loading={treeLoading}
              selectedId={selectedNodeId}
              onSelectTaxon={handleSelectTaxon}
              className="min-h-0 flex-1"
            />
          </Card>
        )}

        <div className="min-w-0 space-y-4">
          <Card>
            <CardContent className="space-y-4">
              {filters}

              {mobile ? (
                mobileCards
              ) : (
                <>
                  {desktopTable}
                  {loading && (
                    <div className="py-12 text-center text-muted-foreground">
                      加载中…
                    </div>
                  )}
                  {!loading && rows.length === 0 && (
                    <div className="py-16 text-center text-muted-foreground">
                      <div className="mb-2 text-3xl">🌿</div>
                      没有找到符合条件的物种，换个关键词试试
                    </div>
                  )}
                </>
              )}

              {!mobile && pagination}
            </CardContent>
          </Card>
        </div>
      </div>

      <BatchDeleteDialog
        open={batchOpen}
        onOpenChange={setBatchOpen}
        entityLabel="物种档案"
        selectedCount={selected.length}
        protectionNotice="物种删除为逻辑删除，会保留收藏与修订历史；有关联样本时可能无法删除。"
        loading={batchLoading}
        result={batchResult}
        onConfirm={(reason) => doBatchDelete(reason)}
        onCloseResult={closeBatchResult}
      />
    </div>
  )
}
