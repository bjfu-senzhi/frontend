import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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

interface TreeRowProps {
  node: Taxon
  expanded: Set<number>
  toggle: (id: number) => void
  selectedId?: number
  onSelect?: (node: Taxon) => void
  keyword: string
}

function TreeRow({ node, expanded, toggle, selectedId, onSelect, keyword }: TreeRowProps) {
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
          'group flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-500/10',
          selectedId === node.id && 'bg-emerald-100 dark:bg-emerald-500/20',
          hit && 'bg-amber-100 dark:bg-amber-500/20',
        )}
        onClick={() => onSelect?.(node)}
        title={node.path ?? node.name}
      >
        <button
          type="button"
          className={cn(
            'flex size-5 shrink-0 items-center justify-center text-muted-foreground',
            !hasChildren && 'invisible',
          )}
          onClick={(event) => {
            event.stopPropagation()
            if (hasChildren) toggle(node.id)
          }}
        >
          <ChevronRight className={cn('size-3.5 transition-transform', open && 'rotate-90')} />
        </button>
        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-indigo-50 px-1 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
          {node.rankLabel || '·'}
        </span>
        <span className="min-w-0 truncate text-sm font-medium">{node.name}</span>
        {node.latinName && (
          <span className="hidden min-w-0 truncate text-xs italic text-muted-foreground xl:inline">
            {node.latinName}
          </span>
        )}
        <span className="ml-auto shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {node.speciesCount}
        </span>
      </div>

      {open && hasChildren && (
        <ul className="ml-3 border-l border-dashed pl-1.5">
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
                  'flex items-center gap-1.5 rounded-md px-1.5 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-500/10',
                  kw &&
                    (s.cnName.toLowerCase().includes(kw) ||
                      (s.scientificName || '').toLowerCase().includes(kw)) &&
                    'bg-amber-100 dark:bg-amber-500/20',
                )}
              >
                <span className="text-[10px] text-emerald-600">●</span>
                <span className="min-w-0 truncate text-sm">{s.cnName}</span>
                {s.protectedLevel && s.protectedLevel !== '无' && (
                  <Badge
                    variant="secondary"
                    className="ml-auto shrink-0 bg-amber-100 text-[10px] text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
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

export interface TaxonTreePanelProps {
  tree: Taxon[]
  loading?: boolean
  selectedId?: number
  onSelectTaxon?: (node: Taxon) => void
  className?: string
  bodyClassName?: string
  /** 展开状态持久化键，用于从详情返回时保留展开位置 */
  persistKey?: string
}

export function TaxonTreePanel({
  tree,
  loading = false,
  selectedId,
  onSelectTaxon,
  className,
  bodyClassName,
  persistKey = 'm2:taxon-tree:expanded',
}: TaxonTreePanelProps) {
  const [keyword, setKeyword] = useState('')
  const [expanded, setExpanded] = useState<Set<number>>(() => {
    if (typeof window === 'undefined') return new Set()
    try {
      const raw = window.sessionStorage.getItem(persistKey)
      if (raw) return new Set(JSON.parse(raw) as number[])
    } catch {
      /* ignore */
    }
    return new Set()
  })
  const [autoExpanded, setAutoExpanded] = useState(false)

  useEffect(() => {
    if (!autoExpanded && tree.length > 0) {
      if (expanded.size > 0) {
        setAutoExpanded(true)
        return
      }
      const ids: number[] = []
      tree.forEach((root) => {
        ids.push(root.id)
        ;(root.children || []).forEach((child) => ids.push(child.id))
      })
      setExpanded(new Set(ids))
      setAutoExpanded(true)
    }
  }, [tree, autoExpanded, expanded.size])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.sessionStorage.setItem(persistKey, JSON.stringify(Array.from(expanded)))
    } catch {
      /* ignore */
    }
  }, [expanded, persistKey])

  const filtered = useMemo(() => filterTree(tree, keyword), [tree, keyword])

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
    <div className={cn('flex min-h-0 flex-col overflow-hidden', className)}>
      <div className="flex flex-wrap items-center gap-1.5 border-b bg-emerald-50/60 px-2.5 py-2 dark:bg-emerald-500/10">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-7 w-full pl-7 text-xs"
            placeholder="搜索分类或物种…"
            value={keyword}
            onChange={(event) => handleSearch(event.target.value)}
          />
        </div>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setExpanded(new Set(collectIds(tree)))}
        >
          展开
        </Button>
        <Button variant="ghost" size="xs" onClick={() => setExpanded(new Set())}>
          折叠
        </Button>
      </div>

      <div className={cn('min-h-0 flex-1 overflow-auto p-1.5', bodyClassName)}>
        {loading && (
          <div className="p-8 text-center text-xs text-muted-foreground">加载中…</div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="p-8 text-center text-xs text-muted-foreground">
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
              selectedId={selectedId}
              onSelect={onSelectTaxon}
              keyword={keyword}
            />
          ))}
        </ul>
      </div>
    </div>
  )
}
