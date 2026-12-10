import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Search, TreePine } from 'lucide-react'
import { toast } from 'sonner'
import { getTaxonTree } from '@/api/species'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { Taxon } from '@/types/species'

function nameHit(node: Taxon, keyword: string) {
  const k = keyword.toLowerCase()
  return (
    node.name.toLowerCase().includes(k) ||
    (node.latinName || '').toLowerCase().includes(k)
  )
}

function filterTree(nodes: Taxon[], keyword: string): Taxon[] {
  if (!keyword) return nodes
  const k = keyword.toLowerCase()
  const result: Taxon[] = []
  for (const node of nodes) {
    if (nameHit(node, keyword)) {
      result.push(node)
      continue
    }
    const children = filterTree(node.children || [], keyword)
    const speciesList = (node.speciesList || []).filter(
      (s) =>
        s.cnName.toLowerCase().includes(k) ||
        (s.scientificName || '').toLowerCase().includes(k),
    )
    if (children.length > 0 || speciesList.length > 0) {
      result.push({ ...node, children, speciesList })
    }
  }
  return result
}

function collectIds(nodes: Taxon[], acc: number[] = []) {
  for (const node of nodes) {
    acc.push(node.id)
    collectIds(node.children || [], acc)
  }
  return acc
}

function countSpecies(nodes: Taxon[]): number {
  return nodes.reduce(
    (sum, node) =>
      sum + (node.speciesList?.length || 0) + countSpecies(node.children || []),
    0,
  )
}

function countNodes(nodes: Taxon[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countNodes(node.children || []), 0)
}

interface TreeRowProps {
  node: Taxon
  expanded: Set<number>
  toggle: (id: number) => void
  selectedId?: number
  onSelect: (node: Taxon) => void
  keyword: string
}

function TreeRow({
  node,
  expanded,
  toggle,
  selectedId,
  onSelect,
  keyword,
}: TreeRowProps) {
  const open = expanded.has(node.id)
  const children = node.children || []
  const speciesList = node.speciesList || []
  const hasChildren = children.length > 0 || speciesList.length > 0
  const kw = keyword.toLowerCase()
  const hit =
    kw &&
    (node.name.toLowerCase().includes(kw) ||
      (node.latinName || '').toLowerCase().includes(kw))

  return (
    <li>
      <div
        className={cn(
          'group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-500/10',
          selectedId === node.id && 'bg-emerald-100 dark:bg-emerald-500/20',
          hit && 'bg-amber-100 hover:bg-amber-100 dark:bg-amber-500/20',
        )}
        onClick={() => onSelect(node)}
      >
        <button
          type="button"
          className={cn(
            'flex size-5 items-center justify-center text-muted-foreground',
            !hasChildren && 'invisible',
          )}
          onClick={(event) => {
            event.stopPropagation()
            if (hasChildren) toggle(node.id)
          }}
        >
          <ChevronRight
            className={cn('size-3.5 transition-transform', open && 'rotate-90')}
          />
        </button>
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-indigo-50 px-1 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
          {node.rankLabel || '·'}
        </span>
        <span className="text-sm font-medium">{node.name}</span>
        {node.latinName && (
          <span className="text-xs italic text-muted-foreground">{node.latinName}</span>
        )}
        <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
          {node.speciesCount} 种
        </span>
      </div>

      {open && hasChildren && (
        <ul className="ml-4 border-l border-dashed pl-2">
          {children.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              expanded={expanded}
              toggle={toggle}
              selectedId={selectedId}
              onSelect={onSelect}
              keyword={keyword}
            />
          ))}
          {speciesList.map((s) => (
            <li key={`sp-${s.id}`}>
              <Link
                to={`/species/${s.id}`}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-500/10',
                  kw &&
                    (s.cnName.toLowerCase().includes(kw) ||
                      (s.scientificName || '').toLowerCase().includes(kw)) &&
                    'bg-amber-100 dark:bg-amber-500/20',
                )}
              >
                <span className="ml-1 text-[10px] text-emerald-600">●</span>
                <span className="text-sm">{s.cnName}</span>
                <span className="text-xs italic text-muted-foreground">
                  {s.scientificName}
                </span>
                {s.protectedLevel && s.protectedLevel !== '无' && (
                  <Badge
                    variant="secondary"
                    className="ml-auto bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    {s.protectedLevel}
                  </Badge>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function TaxonTreePage() {
  const [tree, setTree] = useState<Taxon[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const [selected, setSelected] = useState<Taxon | null>(null)
  const [autoExpanded, setAutoExpanded] = useState(false)

  useEffect(() => {
    let cancelled = false
    getTaxonTree()
      .then((data) => {
        if (!cancelled) setTree(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '分类树加载失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!autoExpanded && tree.length > 0) {
      const ids: number[] = []
      tree.forEach((root) => {
        ids.push(root.id)
        ;(root.children || []).forEach((child) => ids.push(child.id))
      })
      setExpanded(new Set(ids))
      setAutoExpanded(true)
    }
  }, [tree, autoExpanded])

  const filtered = useMemo(() => filterTree(tree, keyword), [tree, keyword])
  const totalSpecies = useMemo(() => countSpecies(tree), [tree])
  const totalNodes = useMemo(() => countNodes(tree), [tree])

  const toggle = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSearch = (value: string) => {
    setKeyword(value)
    if (value.trim()) setExpanded(new Set(collectIds(tree)))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">生物分类树</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            界 → 门 → 纲 → 目 → 科 → 属 → 种，共 7 级；支持展开/折叠、搜索高亮、完整路径与下级物种数
          </p>
        </div>
        <div className="text-sm text-muted-foreground">
          分类节点 {totalNodes} 个 · 物种 {totalSpecies} 种
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <Card className="gap-0 overflow-hidden py-0">
          <div className="flex flex-wrap items-center gap-2 border-b bg-emerald-50/60 px-4 py-3 dark:bg-emerald-500/10">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="w-60 pl-8"
                placeholder="搜索分类或物种名称…"
                value={keyword}
                onChange={(event) => handleSearch(event.target.value)}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExpanded(new Set(collectIds(tree)))}
            >
              展开全部
            </Button>
            <Button variant="outline" size="sm" onClick={() => setExpanded(new Set())}>
              折叠全部
            </Button>
          </div>

          <div className="max-h-[640px] overflow-auto p-2">
            {loading && (
              <div className="p-10 text-center text-muted-foreground">加载中…</div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="p-10 text-center text-muted-foreground">
                没有匹配的分类或物种
              </div>
            )}
            <ul>
              {filtered.map((node) => (
                <TreeRow
                  key={node.id}
                  node={node}
                  expanded={expanded}
                  toggle={toggle}
                  selectedId={selected?.id}
                  onSelect={setSelected}
                  keyword={keyword}
                />
              ))}
            </ul>
          </div>
        </Card>

        <Card className="lg:sticky lg:top-20">
          {!selected ? (
            <CardContent className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <TreePine className="size-10 opacity-40" />
              <div>点击左侧分类节点查看详情</div>
              <div className="text-xs">点击「种」进入物种详情页</div>
            </CardContent>
          ) : (
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">
                  {selected.rankLabel || selected.taxonRank}
                </Badge>
                <Badge variant="outline">{selected.speciesCount} 种</Badge>
                <Badge variant="outline">第 {selected.treeLevel ?? '—'} 级</Badge>
              </div>
              <div>
                <h2 className="text-2xl font-semibold">{selected.name}</h2>
                {selected.latinName && (
                  <div className="mt-1 text-sm italic text-muted-foreground">
                    {selected.latinName}
                  </div>
                )}
              </div>
              <div className="rounded-md border border-dashed bg-emerald-50/60 px-3 py-2 text-xs text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                {selected.path || selected.name}
              </div>
              {selected.description && (
                <p className="text-sm text-muted-foreground">{selected.description}</p>
              )}

              <div>
                <h3 className="text-sm font-semibold">
                  直接下级（{(selected.children || []).length}）
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(selected.children || []).length === 0 && (
                    <span className="text-sm text-muted-foreground">
                      没有下级分类节点
                    </span>
                  )}
                  {(selected.children || []).map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      className="rounded-full border px-3 py-1 text-xs hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                      onClick={() => {
                        setSelected(child)
                        setExpanded((prev) => new Set(prev).add(child.id))
                      }}
                    >
                      {child.name}
                    </button>
                  ))}
                </div>
              </div>

              {(selected.speciesList || []).length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold">
                    下属物种（{(selected.speciesList || []).length}）
                  </h3>
                  <div className="mt-1 divide-y">
                    {(selected.speciesList || []).map((s) => (
                      <Link
                        key={s.id}
                        to={`/species/${s.id}`}
                        className="flex items-center justify-between gap-3 py-2 text-sm hover:text-emerald-700 dark:hover:text-emerald-300"
                      >
                        <span>
                          {s.cnName}
                          <span className="ml-2 text-xs italic text-muted-foreground">
                            {s.scientificName}
                          </span>
                        </span>
                        {s.protectedLevel && s.protectedLevel !== '无' && (
                          <Badge
                            variant="secondary"
                            className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                          >
                            {s.protectedLevel}
                          </Badge>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}
