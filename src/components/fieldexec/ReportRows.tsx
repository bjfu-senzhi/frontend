import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { reportApi } from '@/api/fieldReport'
import { datasets, type Dataset, type Filters, type ReportPage, type Row } from '@/types/fieldReport'

const translations: Record<string, string> = {
  GROUND: '地面走查', UAV: '无人机', PENDING_ACCEPTANCE: '待验收', COMPLETED: '已完成',
  SUBMITTED: '已提交', DRAFT: '草稿', APPROVED: '已通过', NEED_FIX: '需补正', REJECTED: '已驳回',
  ARRIVED: '已到达', NOT_ARRIVED: '未到达', EXCEPTION: '例外', PENDING: '待处理', NONE: '无',
  LOW_ACCURACY: '精度不足', UNVERIFIED: '未核验', APPROVED_EXCEPTION: '例外获批', PLAN: '发布计划',
  GPS_SYSTEM: '设备定位', MANUAL: '手工输入', SIMULATED: '测试模拟', MAP_PICK: '地图选点',
  IN_PROGRESS: '进行中', PENDING_START: '待开始', PENDING_RECEIVE: '待接收', CANCELLED: '已取消',
  IMAGE: '图像', AUDIO: '音频',
}
function display(key: string, value: Row[string]) {
  if (value === null || value === undefined || value === '') return '—'
  if (['requiredFlag', 'complete'].includes(key)) return Number(value) ? '是' : '否'
  if (['lng', 'lat', 'correctedLng', 'correctedLat'].includes(key)) return Number(value).toFixed(6)
  return translations[String(value)] ?? String(value)
}
export function ReportRows({ filters, mobile, canReview, refresh, exception, initial = 'TASKS' }: {
  filters: Filters; mobile: boolean; canReview?: boolean; refresh: number; initial?: Dataset
  exception?: (id: string) => void
}) {
  const [kind, setKind] = useState<Dataset>(initial)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [result, setResult] = useState<{ key: string; data?: ReportPage; error?: string }>()
  const [download, setDownload] = useState({ busy: false, message: '' })
  const [selected, setSelected] = useState<string[]>([])
  const key = JSON.stringify([filters, kind, page, size, refresh])
  const data = result?.key === key ? result.data : undefined
  const error = result?.key === key ? result.error : ''
  useEffect(() => {
    const abort = new AbortController()
    reportApi.rows(kind, filters, page, size, abort.signal)
      .then(data => { if (!abort.signal.aborted) setResult({ key, data }) })
      .catch(e => { if (!abort.signal.aborted) setResult({ key, error: e.message }) })
    return () => abort.abort()
  }, [key, filters, kind, page, size])
  const records = data?.page.records || []
  const columns = Object.entries(data?.columns || {})
  const rowKey = (r: Row) => String(r.taskId ?? r.id) + '-' + String(r.id)
  const toggle = (id: string) => setSelected(ids => ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id])
  const taskPath = '#' + (mobile ? '/m' : '') + '/field/acceptance/'
  function cell(r: Row, k: string) {
    if (k === 'id' && kind === 'TASKS') return <a href={taskPath + r.id}>查看任务 {r.id}</a>
    if (k === 'exceptionStatus' && r[k] === 'PENDING' && canReview && exception) {
      return <button className="m8-link" onClick={() => exception(String(r.id))}>处理例外</button>
    }
    return display(k, r[k])
  }
  async function exportAll() {
    setDownload({ busy: true, message: '' })
    try { await reportApi.download(kind, filters); setDownload({ busy: false, message: 'CSV 已生成' }) }
    catch (e) { setDownload({ busy: false, message: (e as Error).message }) }
  }
  return <section className="m8-panel" aria-label="成果明细">
    <div className="m8-toolbar">
      <label>明细类型<select value={kind} onChange={e => { setKind(e.target.value as Dataset); setPage(1); setSelected([]) }}>
        {Object.entries(datasets).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
      <Button variant="outline" disabled={!data || download.busy} onClick={exportAll}>
        {download.busy ? '正在导出…' : '导出全部筛选结果 CSV'}</Button>
    </div>
    <p role="status">{download.message || (error ?? '')}</p>
    {!error && !data && <p role="status">正在读取{datasets[kind]}…</p>}
    {data && <>
      <div className="m8-selection"><label><input type="checkbox" checked={records.length > 0 && selected.length === records.length}
        onChange={e => setSelected(e.target.checked ? records.map(rowKey) : [])} /> 全选本页</label>
        <span>已选 {selected.length} 条 · 历史与汇总只读</span></div>
      {!records.length ? <p>当前条件下没有{datasets[kind]}记录。</p> : <>
        <div className="m8-table"><table><thead><tr><th>选择</th>{columns.map(([k,v]) => <th key={k}>{v}</th>)}</tr></thead>
          <tbody>{records.map(r => <tr key={rowKey(r)}>
            <td><input aria-label={'选择记录 ' + r.id} type="checkbox" checked={selected.includes(rowKey(r))} onChange={() => toggle(rowKey(r))} /></td>
            {columns.map(([k]) => <td key={k}>{cell(r,k)}</td>)}</tr>)}</tbody></table></div>
        <div className="m8-cards">{records.map(r => <article key={rowKey(r)}>
          <label><input type="checkbox" checked={selected.includes(rowKey(r))} onChange={() => toggle(rowKey(r))} /> 选择记录 {r.id}</label>
          <dl>{columns.map(([k,v]) => <div key={k}><dt>{v}</dt><dd>{cell(r,k)}</dd></div>)}</dl>
        </article>)}</div>
      </>}
      <div className="m8-pages"><span>共 {data.page.total} 条 · 第 {data.page.page} / {data.page.totalPages || 1} 页</span>
        <select aria-label="每页条数" value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); setSelected([]) }}>
          {[10,20,50].map(n => <option value={n} key={n}>{n} 条/页</option>)}</select>
        <Button variant="outline" disabled={data.page.page <= 1} onClick={() => { setPage(data.page.page-1); setSelected([]) }}>上一页</Button>
        <Button variant="outline" disabled={data.page.page >= data.page.totalPages} onClick={() => { setPage(data.page.page+1); setSelected([]) }}>下一页</Button>
      </div></>}
  </section>
}
