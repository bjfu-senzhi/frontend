import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { getApiFileDownloadUrl, getApiFilePreviewUrl } from '@/api/request'
import { overviewSamples } from '@/api/overviewAudit'
import type { M9OverviewSample } from '@/types/overviewAudit'
import { Facts, M9List, M9Nav, Panel, Status } from './M9Ui'
import { useM9Data } from './useM9Data'
export function OverviewSamplesPage({mobile=false}:{mobile?:boolean}) {
  const {speciesId}=useParams(), [params,setParams]=useSearchParams()
  const id=Number(speciesId), page=Number(params.get('samplePage'))||1, pageSize=Number(params.get('samplePageSize'))||20
  const prefix=mobile?'/m':'', key=`${speciesId}:${params}`
  const [selected,setSelected]=useState<{key:string;ids:number[]}>({key:'',ids:[]})
  const [detail,setDetail]=useState<M9OverviewSample|null>(null)
  const query=Object.fromEntries(['startDate','endDate','orgId','areaId','bioType','sampleType'].map(k=>[k,params.get(k)]))
  const state=useM9Data(key,()=>overviewSamples(id,{...query,page,pageSize}))
  const data=state.data?{...state.data,records:state.data.records.map(r=>({...r,id:r.sampleId}))}:undefined
  const back=new URLSearchParams(params);['samplePage','samplePageSize','sampleType','speciesName'].forEach(k=>back.delete(k))
  function change(k:string,v:number){const next=new URLSearchParams(params);next.set(k,String(v));if(k==='samplePageSize')next.set('samplePage','1');setParams(next);setDetail(null);setSelected({key:'',ids:[]})}
  return <div className="min-w-0 space-y-4"><M9Nav mobile={mobile}/><div className="flex flex-wrap gap-3"><Link className="text-primary underline" to={`${prefix}/overview?${back}`}>返回概览（保留筛选）</Link>{id>0&&<Link className="text-primary underline" to={`${prefix}/species/${id}`}>物种介绍</Link>}</div><h1 className="text-xl font-bold">{params.get('speciesName')??(id===0?'待鉴定':`物种 ${id}`)} · {query.sampleType==='AUDIO'?'音频':'图像'}样本</h1><Panel title="同口径样本下钻"><Facts values={[[ '日期',`${query.startDate??'默认'} 至 ${query.endDate??'默认'}`],['单位ID',query.orgId??'全部'],['作业区ID',query.areaId??'全部'],['生物类别',query.bioType??'ALL']]}/><Status {...state} retry={state.reload}/><M9List mobile={mobile} data={data} loading={state.loading} selected={selected.key===key?selected.ids:[]} setSelected={ids=>setSelected({key,ids})} page={page} pageSize={pageSize} onPage={p=>change('samplePage',p)} onPageSize={s=>change('samplePageSize',s)} columns={[{key:'id',header:'样本ID',cell:r=>r.id},{key:'file',header:'文件名',cell:r=>r.originalName??'—'},{key:'type',header:'类型',cell:r=>r.sampleType},{key:'drone',header:'无人机关联',cell:r=>r.droneLinked?'是':'否'},{key:'time',header:'采集时间',cell:r=>r.collectedAt??'—'},{key:'detail',header:'操作',cell:r=><Button size="sm" variant="outline" onClick={()=>setDetail(r)}>查看</Button>}]} renderCard={r=><div className="space-y-2"><strong>#{r.id} {r.originalName}</strong><Facts values={[[ '类型',r.sampleType],['无人机关联',r.droneLinked?'是':'否'],['采集时间',r.collectedAt]]}/><Button size="sm" variant="outline" onClick={()=>setDetail(r)}>查看详情</Button></div>}/></Panel>{detail&&<Panel title={`样本 ${detail.sampleId} 详情`}><Facts values={[[ '文件名',detail.originalName],['物种',detail.speciesName??'待鉴定'],['类型',detail.sampleType],['来源',detail.sourceType],['文件大小',detail.fileSize],['文件ID',detail.fileId],['观察ID',detail.observationId],['采集时间',detail.collectedAt],['访问范围',detail.accessScope],['无人机关联',detail.droneLinked?'是':'否'],['备注',detail.remark]]}/>{detail.fileId!==null&&<div className="flex flex-wrap gap-3"><a className="text-primary underline" href={getApiFilePreviewUrl(detail.fileId)} target="_blank" rel="noreferrer">打开文件预览</a><a className="text-primary underline" href={getApiFileDownloadUrl(detail.fileId)}>下载文件</a></div>}<p className="text-xs text-muted-foreground">文件由后端权限校验；演示种子文件可能没有实际上传内容。</p><Button variant="outline" onClick={()=>setDetail(null)}>关闭详情</Button></Panel>}</div>
}
