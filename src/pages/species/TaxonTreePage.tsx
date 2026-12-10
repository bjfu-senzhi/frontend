import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TreePine } from 'lucide-react'
import { toast } from 'sonner'
import { getTaxonTree } from '@/api/species'
import { TaxonTreePanel } from '@/components/species/TaxonTreePanel'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import type { Taxon } from '@/types/species'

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

export function TaxonTreePage() {
  const [tree, setTree] = useState<Taxon[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Taxon | null>(null)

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

  const totalSpecies = useMemo(() => countSpecies(tree), [tree])
  const totalNodes = useMemo(() => countNodes(tree), [tree])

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
          <TaxonTreePanel
            tree={tree}
            loading={loading}
            selectedId={selected?.id}
            onSelectTaxon={setSelected}
            className="max-h-[640px]"
            bodyClassName="max-h-[590px]"
          />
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
                      onClick={() => setSelected(child)}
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

              <Link
                to={`/species?taxonId=${selected.id}`}
                className="inline-block text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300"
              >
                查看该节点下全部物种 →
              </Link>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}
