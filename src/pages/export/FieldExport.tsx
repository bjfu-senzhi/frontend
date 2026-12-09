import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { reportApi } from '@/api/fieldReport'
import type { Filters } from '@/types/fieldReport'
import { ReportRows } from '@/components/fieldexec/ReportRows'
import '@/components/fieldexec/field-report.css'

const fields = [['orgId','单位 ID'],['areaId','作业区 ID'],['zoneId','分区 ID'],['executorId','执行人 ID'],['speciesId','观察物种 ID']]
const metrics = [['tasks','任务'],['areas','作业区'],['zones','分区'],['completedSites','已完成点位'],['sites','计划点位'],['observations','观察记录'],['samples','媒体样本'],['sorties','无人机架次']]
export default function FieldExport({ mobile }: { mobile: boolean }) {
  const [draft,setDraft] = useState<Filters>({})
  const [filters,setFilters] = useState<Filters>({})
  const [version,setVersion] = useState(0)
  const [result,setResult] = useState<{ version: number; stats?: Record<string,number>; error?: string }>()
  useEffect(() => {
    const abort = new AbortController()
    reportApi.summary(filters,abort.signal).then(stats => {
      if (!abort.signal.aborted) setResult({version,stats})
    }).catch(e => { if (!abort.signal.aborted) setResult({version,error:e.message}) })
    return () => abort.abort()
  },[filters,version])
  function update(k: string,v: string) { setDraft(d => ({...d,[k]:v})) }
  function apply(next: Filters) { setFilters(next); setVersion(v => v+1) }
  const current = result?.version === version ? result : undefined
  return <main className="m8"><header><a href="#/">森知平台</a><h1>野外成果统计</h1></header>
    <form className="m8-panel" onSubmit={e => {e.preventDefault(); apply({...draft})}}>
      <div className="m8-grid">{fields.map(([k,label]) => <label key={k}>{label}
        <Input type="number" min="1" step="1" value={draft[k] || ''} onChange={e => update(k,e.target.value)} /></label>)}
        <label>执行方式<select value={draft.executionType || ''} onChange={e => update('executionType',e.target.value)}>
          <option value="">全部</option><option value="GROUND">地面走查</option><option value="UAV">无人机巡查</option></select></label>
        <label>计划开始日期（起）<Input type="date" max={draft.toDate} value={draft.fromDate || ''} onChange={e => update('fromDate',e.target.value)} /></label>
        <label>计划开始日期（止）<Input type="date" min={draft.fromDate} value={draft.toDate || ''} onChange={e => update('toDate',e.target.value)} /></label>
      </div><div className="m8-actions"><Button type="submit">查询</Button>
        <Button type="button" variant="outline" onClick={() => {setDraft({}); apply({})}}>重置</Button></div>
    </form>
    {current?.error && <p role="alert">{current.error}</p>}
    <dl className="m8-metrics">{metrics.map(([k,v]) => <div key={k}><dt>{v}</dt><dd>{current?.stats?.[k] ?? '—'}</dd></div>)}</dl>
    <ReportRows key={version} filters={filters} refresh={version} mobile={mobile} />
  </main>
}
