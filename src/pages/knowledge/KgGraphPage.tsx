import { useCallback, useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'

import {
  getGlobalGraph,
  getGraphByEntity,
  getGraphBySpecies,
  listSpeciesOptions,
} from '@/api/kgQa'
import type { GraphData, GraphNode, SpeciesOption } from '@/types/kgQa'

/** 各类型节点颜色，与图例一致 */
const TYPE_COLOR: Record<string, string> = {
  SPECIES: '#2f7d5d',
  HABITAT: '#4a90d9',
  CATEGORY: '#d98b4a',
  FOOD: '#b06fc9',
  OBSERVATION: '#c94a4a',
  KNOWLEDGE: '#6b7280',
}

const TYPE_TEXT: Record<string, string> = {
  SPECIES: '物种',
  HABITAT: '生境',
  CATEGORY: '分类',
  FOOD: '食物',
  OBSERVATION: '观察记录',
  KNOWLEDGE: '知识',
}

interface Props {
  /** 移动端复用同一页面，仅调整侧栏宽度 */
  mobile?: boolean
}

/**
 * 知识关系图谱页（M3）
 *
 * 节点与边全部来自 /api/kg/**，不存在任何静态图形数据；
 * 点击生境/分类/食物节点可下钻，点击物种节点可跳转物种档案。
 */
export default function KgGraphPage({ mobile = false }: Props) {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.ECharts | null>(null)

  const [options, setOptions] = useState<SpeciesOption[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [data, setData] = useState<GraphData | null>(null)
  const [active, setActive] = useState<GraphNode | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** 渲染图谱 */
  const render = useCallback((graph: GraphData) => {
    if (!chartRef.current) return
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current)
    }
    const chart = chartInstance.current

    const categories = Object.keys(TYPE_TEXT).map((t) => ({
      name: TYPE_TEXT[t],
      itemStyle: { color: TYPE_COLOR[t] },
    }))
    const catIndex: Record<string, number> = {}
    Object.keys(TYPE_TEXT).forEach((t, i) => {
      catIndex[t] = i
    })

    const nodes = graph.nodes.map((n) => ({
      id: n.id,
      name: n.label,
      symbolSize: n.size ?? 20,
      category: catIndex[n.entityType] ?? 0,
      itemStyle: { color: TYPE_COLOR[n.entityType] ?? '#9ca3af' },
      // 附加业务字段，点击时取用
      entityType: n.entityType,
      entityId: n.entityId,
      refId: n.refId ?? null,
    }))

    const edges = graph.edges.map((e) => ({
      source: e.source,
      target: e.target,
      // 边的 value 必须是数值，关系名放在 name 里，由 edgeLabel 读取
      value: e.weight ?? 1,
      name: e.label,
      lineStyle: { width: Math.min(1 + (e.weight ?? 1) * 0.6, 4), curveness: 0.12 },
    }))

    const option: EChartsOption = {
      tooltip: {
        formatter: (p: unknown) => {
          const item = p as { dataType?: string; data?: Record<string, unknown> }
          if (item.dataType === 'edge') return String(item.data?.name ?? '')
          const d = item.data as { name?: string; entityType?: string }
          return `${d?.name ?? ''}<br/>${TYPE_TEXT[d?.entityType ?? ''] ?? ''}`
        },
      },
      legend: [{ data: categories.map((c) => c.name), bottom: 8 }],
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          label: { show: true, fontSize: 12, position: 'bottom', distance: 6 },
          edgeLabel: {
            show: true,
            fontSize: 10,
            color: '#9ca3af',
            formatter: (p: unknown) => String((p as { data?: { name?: string } }).data?.name ?? ''),
          },
          force: { repulsion: 320, edgeLength: [80, 160], gravity: 0.08 },
          categories,
          data: nodes,
          links: edges,
          emphasis: { focus: 'adjacency', lineStyle: { width: 5 } },
        },
      ],
    }

    chart.setOption(option, true)
    chart.off('click')
    chart.on('click', (p: unknown) => {
      const item = p as { dataType?: string; data?: GraphNode & { name?: string } }
      if (item.dataType !== 'node' || !item.data) return
      setActive({
        id: item.data.id,
        label: item.data.name ?? item.data.label,
        entityType: item.data.entityType,
        entityId: item.data.entityId,
        refId: item.data.refId,
      })
    })
  }, [])

  /** 加载物种下拉 */
  useEffect(() => {
    listSpeciesOptions()
      .then((list) => {
        setOptions(list)
        if (list.length > 0) {
          setSelected(list[0].speciesId ?? null)
        }
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  /** 选中物种后加载图谱 */
  useEffect(() => {
    if (selected == null) return
    let active = true
    // 放进微任务：避免在 effect 体内同步 setState（react-hooks/set-state-in-effect）
    queueMicrotask(() => {
      if (!active) return
      setLoading(true)
      getGraphBySpecies(selected)
        .then((graph) => {
          if (!active) return
          setData(graph)
          render(graph)
          setError(null)
        })
        .catch((e: Error) => {
          if (active) setError(e.message)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    })
    return () => {
      active = false
    }
  }, [selected, render])

  /** 窗口尺寸变化时自适应 */
  useEffect(() => {
    const onResize = () => chartInstance.current?.resize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const loadGlobal = () => {
    setLoading(true)
    getGlobalGraph()
      .then((graph) => {
        setData(graph)
        render(graph)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  const expand = (node: GraphNode) => {
    setLoading(true)
    getGraphByEntity(node.entityId)
      .then((graph) => {
        setData(graph)
        render(graph)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  return (
    <div className="flex h-screen">
      {/* 左侧控制区 */}
      <aside
        className="shrink-0 border-r border-gray-200 bg-gray-50 p-4"
        style={{ width: mobile ? 200 : 280 }}
      >
        <h2 className="mb-3 text-base font-semibold text-gray-800">知识关系图谱</h2>

        <label className="mb-1 block text-xs text-gray-500">选择物种</label>
        <select
          className="mb-3 w-full rounded border border-gray-300 p-2 text-sm"
          value={selected ?? ''}
          onChange={(e) => setSelected(Number(e.target.value))}
        >
          {options.map((o) => (
            <option key={o.entityId} value={o.speciesId ?? ''}>
              {o.name}
            </option>
          ))}
        </select>

        <button
          className="mb-2 w-full rounded bg-[#2f7d5d] p-2 text-sm text-white hover:bg-[#276a4f]"
          onClick={() => selected != null && setSelected(selected)}
        >
          刷新该物种关系图
        </button>
        <button
          className="w-full rounded border border-[#2f7d5d] bg-white p-2 text-sm text-[#2f7d5d]"
          onClick={loadGlobal}
        >
          查看全局图谱
        </button>

        <div className="mt-5 text-xs text-gray-600">
          {Object.entries(TYPE_TEXT).map(([k, v]) => (
            <div key={k} className="mb-1 flex items-center">
              <span
                className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                style={{ background: TYPE_COLOR[k] }}
              />
              {v}
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs leading-5 text-gray-400">
          点击生境、分类、食物等节点可下钻查看关联物种；点击物种节点可查看实体信息。
        </p>

        {data && (
          <p className="mt-3 text-xs text-gray-500">
            当前：{data.nodeCount} 个节点 / {data.edgeCount} 条关系
          </p>
        )}
        {loading && <p className="mt-2 text-xs text-[#2f7d5d]">加载中…</p>}
        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      </aside>

      {/* 画布 */}
      <div className="relative flex-1">
        <div ref={chartRef} className="h-full w-full" />
        {data && data.nodeCount === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-400">
            该物种暂无知识关系数据
          </div>
        )}

        {active && (
          <div className="absolute right-4 top-4 w-64 rounded-lg border border-gray-200 bg-white p-3 shadow">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{active.label}</h3>
              <button className="text-xs text-gray-400" onClick={() => setActive(null)}>
                关闭
              </button>
            </div>
            <p className="text-xs text-gray-500">类型：{TYPE_TEXT[active.entityType]}</p>
            <p className="text-xs text-gray-500">实体ID：{active.entityId}</p>

            {['HABITAT', 'CATEGORY', 'FOOD', 'OBSERVATION'].includes(active.entityType) && (
              <button
                className="mt-3 w-full rounded bg-[#2f7d5d] p-2 text-xs text-white"
                onClick={() => expand(active)}
              >
                以此节点为中心展开
              </button>
            )}
            {active.entityType === 'SPECIES' && active.refId != null && (
              <a
                className="mt-3 block w-full rounded border border-[#2f7d5d] p-2 text-center text-xs text-[#2f7d5d]"
                href={`#/species/${active.refId}`}
              >
                查看物种档案
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
