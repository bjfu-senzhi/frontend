import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { overview, overviewFilters } from '@/api/overviewAudit'
import type { M9OverviewSummary, M9OverviewObservation, M9OverviewSpeciesStat } from '@/types/overviewAudit'
import { M9Nav, Panel, Field, Status, Facts, M9List } from './M9Ui'
import { AreaMap } from './AreaMap'
import { useM9Data } from './useM9Data'
import './m9.css'

const summaryLabels: [keyof M9OverviewSummary,string][] = [['speciesTotal','物种总数'],['animalSpecies','动物物种'],['plantSpecies','植物物种'],['observationTotal','观察记录'],['sampleTotal','样本总数'],['unidentifiedSampleTotal','待鉴定样本'],['droneSampleTotal','无人机样本'],['workAreaTotal','作业区'],['surveyLineTotal','样线'],['surveyPointTotal','样点'],['surveySiteTotal','调查点位'],['taskTotal','任务总数'],['organizationTotal','单位数'],['activeUserTotal','有效用户'],['unidentifiedObservationTotal','待鉴定观察']]
const statusNames: Record<string,string>={DRAFT:'草稿',PUBLISHED:'已发布',ASSIGNED:'已分派',IN_PROGRESS:'进行中',SUBMITTED:'已提交',APPROVED:'已通过',NEED_FIX:'待整改',CANCELLED:'已取消',COMPLETED:'已完成',ACCEPTED:'已验收'}
function Bars({ rows }: { rows:{label:string;value:number}[] }) {
  const max=Math.max(1,...rows.map(r=>r.value))
  return rows.length?<div className="max-h-72 space-y-2 overflow-y-auto">{rows.map(r=><div key={r.label} className="grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)_2.5rem] items-center gap-2 text-xs"><span className="break-words">{r.label}</span><div className="h-3 rounded bg-muted"><div className="h-full rounded bg-primary" style={{width:`${r.value/max*100}%`}} /></div><span className="text-right tabular-nums">{r.value}</span></div>)}</div>:<p className="text-sm text-muted-foreground">暂无统计数据</p>
}
function Trend({ rows }: { rows:{statDate:string;observationCount:number;unidentifiedCount:number}[] }) {
  if(!rows.length)return <p className="text-sm text-muted-foreground">当前范围暂无观察记录</p>
  const max=Math.max(1,...rows.map(r=>r.observationCount))
  const x=(i:number)=>rows.length===1?220:35+i*370/(rows.length-1)
  const y=(v:number)=>145-v/max*115
  return <div><svg viewBox="0 0 440 180" className="w-full" aria-label="观察记录趋势折线图"><path d="M35 20 V145 H410" fill="none" stroke="currentColor" opacity=".4"/><text x="8" y="30" fontSize="11" fill="currentColor">{max}</text><text x="15" y="145" fontSize="11" fill="currentColor">0</text><polyline points={rows.map((r,i)=>`${x(i)},${y(r.observationCount)}`).join(' ')} fill="none" stroke="#15803d" strokeWidth="2.5"/>{rows.map((r,i)=><circle key={r.statDate} cx={x(i)} cy={y(r.observationCount)} r="4" fill="#15803d"><title>{r.statDate}：{r.observationCount} 条，待鉴定 {r.unidentifiedCount}</title></circle>)}<text x="35" y="165" fontSize="11" fill="currentColor">{rows[0].statDate}</text>{rows.length>1&&<text x="410" y="165" fontSize="11" textAnchor="end" fill="currentColor">{rows[rows.length-1].statDate}</text>}</svg><p className="text-xs text-muted-foreground">仅展示有记录的日期；观察记录合计 {rows.reduce((s,r)=>s+r.observationCount,0)} 条。</p></div>
}
export function OverviewPage({ mobile=false }: {mobile?:boolean}) {
  const [params,setParams]=useSearchParams()
  const orgId=params.get('orgId')??'', areaId=params.get('areaId')??'', bioType=params.get('bioType')??'ALL'
  const startDate=params.get('startDate')??'', endDate=params.get('endDate')??''
  const page=Number(params.get('page'))||1, pageSize=Number(params.get('pageSize'))||10
  const [selection,setSelection]=useState<{key:string;ids:number[]}>({key:'',ids:[]})
  const key=params.toString(), prefix=mobile?'/m':''
  const data=useM9Data(key,()=>overview({orgId,areaId,bioType,startDate,endDate,page,pageSize}))
  const filters=useM9Data(orgId,()=>overviewFilters(orgId))
  const [observation,setObservation]=useState<M9OverviewObservation|null>(null)
  const d=data.data
  // 筛选条件保存在 HashRouter 查询参数，浏览器返回时可恢复。
  function change(values:Record<string,string|number>, resetPage=true) {
    const next=new URLSearchParams(params)
    Object.entries(values).forEach(([k,v])=>String(v)?next.set(k,String(v)):next.delete(k))
    if(resetPage)next.set('page','1')
    setSelection({key:'',ids:[]});setObservation(null);setParams(next)
  }
  function drill(row:M9OverviewSpeciesStat,type:string) {
    const q=new URLSearchParams(params);q.delete('page');q.delete('pageSize');q.set('sampleType',type);q.set('speciesName',row.speciesName)
    // 服务端默认日期也显式带入，确保下钻统计范围完全一致。
    if(d){q.set('startDate',d.startDate);q.set('endDate',d.endDate)}
    return `${prefix}/overview/samples/${row.speciesId}?${q}`
  }
  const details=d?{...d.details,records:d.details.records.map(r=>({...r,id:r.observationId}))}:undefined
  return <div className="min-w-0 space-y-4"><M9Nav mobile={mobile}/><header><h1 className="text-xl font-bold">超级管理员 · 全局数据概览</h1><p className="text-sm text-muted-foreground">数据库实时聚合 · {d?`统计时间 ${d.generatedAt}`:'等待统计结果'}</p></header>
    <Panel title="筛选条件"><div className={`grid gap-3 ${mobile?'grid-cols-1':'grid-cols-1 sm:grid-cols-2 xl:grid-cols-5'}`}>
      <Field label="开始日期"><input type="date" className="m9-input" value={startDate} onChange={e=>change({startDate:e.target.value})}/></Field>
      <Field label="结束日期"><input type="date" className="m9-input" value={endDate} onChange={e=>change({endDate:e.target.value})}/></Field>
      <Field label="所属单位"><select className="m9-input" value={orgId} onChange={e=>change({orgId:e.target.value,areaId:''})}><option value="">全部单位</option>{filters.data?.organizations.map(o=><option key={o.orgId} value={o.orgId}>{o.orgName}</option>)}</select></Field>
      <Field label="作业区 / 分区"><select className="m9-input" value={areaId} onChange={e=>change({areaId:e.target.value})}><option value="">全部作业区</option>{filters.data?.workAreas.map(a=><option key={a.areaId} value={a.areaId}>{a.parentId?'↳ ':''}{a.areaName}</option>)}</select></Field>
      <Field label="生物类别"><select className="m9-input" value={bioType} onChange={e=>change({bioType:e.target.value})}><option value="ALL">全部</option><option value="ANIMAL">动物</option><option value="PLANT">植物</option></select></Field>
    </div><Status {...filters} retry={filters.reload}/><div className="flex flex-wrap gap-2"><Button onClick={data.reload}>刷新统计</Button><Button variant="outline" onClick={()=>{setParams({});setSelection({key:'',ids:[]});setObservation(null)}}>重置筛选</Button></div><p className="text-xs text-muted-foreground">日期留空使用后端默认范围{d?`：${d.startDate} 至 ${d.endDate}`:''}。物种、样本按 ID 去重，无人机样本包含于总样本数。</p></Panel>
    <Status {...data} retry={data.reload}/>
    {d&&<><div className={`grid gap-2 ${mobile?'grid-cols-2':'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5'}`}>{summaryLabels.map(([k,label])=><div key={k} className="min-w-0 rounded-xl border bg-card p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-2xl font-semibold tabular-nums text-primary">{d.summary[k]??0}</div></div>)}</div>
    <div className={`grid gap-3 ${mobile?'grid-cols-1':'grid-cols-1 lg:grid-cols-2'}`}><Panel title="任务状态分布"><Bars rows={d.taskStatusStats.map(r=>({label:statusNames[r.status]??r.status,value:r.total}))}/></Panel><Panel title="观察记录趋势"><Trend rows={d.observationTrend}/></Panel><Panel title="样本类型统计"><Bars rows={d.sampleTypeStats.map(r=>({label:r.sampleType==='IMAGE'?'图像':r.sampleType==='AUDIO'?'音频':r.sampleType,value:r.sampleCount}))}/></Panel><Panel title="作业区地理分布"><AreaMap key={key} points={d.mapPoints} selected={areaId} onSelect={id=>change({areaId:id})}/></Panel></div>
    <Panel title="物种样本统计（点击数量下钻）"><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{d.speciesSampleStats.map(r=><article key={r.speciesId} className="min-w-0 space-y-2 rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-1"><strong>{r.speciesName}</strong><span className="text-xs text-muted-foreground">{r.bioType}</span></div><div className="flex flex-wrap gap-2 text-sm"><Link className="rounded border px-2 py-1 text-primary" to={drill(r,'IMAGE')}>图像 {r.imageCount}</Link><Link className="rounded border px-2 py-1 text-primary" to={drill(r,'AUDIO')}>音频 {r.audioCount}</Link></div><p className="text-xs text-muted-foreground">总样本 {r.sampleCount} · 无人机 {r.droneSampleCount}</p>{r.speciesId>0&&<Link className="text-sm text-primary underline" to={`${prefix}/species/${r.speciesId}`}>物种介绍</Link>}</article>)}</div>{!d.speciesSampleStats.length&&<p className="text-sm text-muted-foreground">暂无物种样本</p>}</Panel>
    <Panel title="观察记录明细"><p className="text-xs text-muted-foreground">概览为只读统计，不能从聚合页面删除观察记录。</p><M9List mobile={mobile} data={details} loading={false} selected={selection.key===key?selection.ids:[]} setSelected={ids=>setSelection({key,ids})} page={page} pageSize={pageSize} onPage={p=>change({page:p},false)} onPageSize={s=>change({pageSize:s})} columns={[{key:'id',header:'记录ID',cell:r=>r.id},{key:'species',header:'物种',cell:r=>r.speciesName??r.tentativeSpecies??'待鉴定'},{key:'area',header:'作业区',cell:r=>r.areaName},{key:'quantity',header:'数量',cell:r=>r.quantity},{key:'status',header:'状态',cell:r=>statusNames[r.status]??r.status},{key:'time',header:'观察时间',cell:r=>r.observeAt},{key:'detail',header:'详情',cell:r=><Button size="sm" variant="outline" onClick={()=>setObservation(r)}>查看</Button>}]} renderCard={r=><div className="space-y-2"><strong>#{r.id} {r.speciesName??'待鉴定'}</strong><Facts values={[[ '作业区',r.areaName],['数量',r.quantity],['状态',r.status],['观察时间',r.observeAt]]}/><Button size="sm" variant="outline" onClick={()=>setObservation(r)}>查看详情</Button></div>}/>{observation&&<div className="rounded-lg border p-3"><Facts values={[[ '记录ID',observation.observationId],['单位',observation.orgName],['作业区',observation.areaName],['物种',observation.speciesName??observation.tentativeSpecies],['生境',observation.habitat],['经度',observation.longitude],['纬度',observation.latitude],['数量',observation.quantity],['状态',observation.status],['观察时间',observation.observeAt]]}/><Button variant="outline" onClick={()=>setObservation(null)}>关闭详情</Button></div>}</Panel></>}
  </div>
}
