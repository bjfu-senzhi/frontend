import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { M9OverviewMapPoint } from '@/types/overviewAudit'

type Point = [number, number]
function validPoint(p: unknown): p is Point {
  return Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number' && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90
}
function rings(raw: string | null): Point[][] {
  if (!raw) return []
  try {
    const g = JSON.parse(raw)
    const geometry = g.type === 'Feature' ? g.geometry : g
    const groups: unknown[] = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
    return groups.flatMap(group => Array.isArray(group) ? group.filter((ring): ring is Point[] => Array.isArray(ring) && ring.length >= 3 && ring.every(validPoint)) : [])
  } catch { return [] }
}
// 本地 WGS84 区域轮廓图，不依赖外部地图服务或固定图片。
export function AreaMap({ points, selected, onSelect }: { points:M9OverviewMapPoint[]; selected:string; onSelect:(id:number)=>void }) {
  const [zoom,setZoom]=useState(1)
  const shapes=points.map(p=>({p, rings:rings(p.boundaryJson), center:validPoint([p.longitude,p.latitude])?[p.longitude!,p.latitude!] as Point:null}))
  const coords=shapes.flatMap(s=>[...s.rings.flat(), ...(s.center?[s.center]:[])])
  if (!coords.length) return <p className="text-sm text-muted-foreground">当前筛选范围暂无有效地理坐标。</p>
  const xs=coords.map(p=>p[0]), ys=coords.map(p=>p[1])
  const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys)
  const cx=(minX+maxX)/2, cy=(minY+maxY)/2
  const cos=Math.max(.1,Math.cos(cy*Math.PI/180))
  const scale=Math.min(540/Math.max((maxX-minX)*cos,.0001),280/Math.max(maxY-minY,.0001))
  const x=(p:Point)=>300+(p[0]-cx)*cos*scale
  const y=(p:Point)=>160-(p[1]-cy)*scale
  const w=600/zoom,h=320/zoom
  return <div className="space-y-2"><div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Button size="sm" variant="outline" disabled={zoom>=4} onClick={()=>setZoom(z=>Math.min(4,z*1.4))}>放大</Button><Button size="sm" variant="outline" disabled={zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z/1.4))}>缩小</Button><Button size="sm" variant="outline" onClick={()=>setZoom(1)}>复位</Button><span>WGS84 · 北向上 · 点击区域筛选</span></div>
    <svg viewBox={`${300-w/2} ${160-h/2} ${w} ${h}`} className="h-56 w-full rounded-lg border bg-muted/30 sm:h-80" aria-label="作业区地理分布图">
      {[...shapes].sort((a,b)=>Number(a.p.parentId!==null)-Number(b.p.parentId!==null)).map(s=><g key={s.p.areaId} onClick={()=>onSelect(s.p.areaId)} className="cursor-pointer"><title>{s.p.areaName}：物种 {s.p.speciesCount}，观察 {s.p.observationCount}</title>{s.rings.length>0&&<path d={s.rings.map(r=>r.map((p,i)=>`${i?'L':'M'}${x(p)},${y(p)}`).join(' ')+' Z').join(' ')} fillRule="evenodd" fill={String(s.p.areaId)===selected?'#f59e0b':'#16a34a'} fillOpacity={.19} stroke="#15803d" strokeWidth={1.5/zoom}/>}</g>)}
      {shapes.map(s=>s.center&&<g key={s.p.areaId} onClick={()=>onSelect(s.p.areaId)} className="cursor-pointer"><title>{s.p.areaName} · 观察 {s.p.observationCount}</title><circle cx={x(s.center)} cy={y(s.center)} r={6/zoom} fill={String(s.p.areaId)===selected?'#d97706':'#166534'} stroke="white" strokeWidth={1.5/zoom}/><text x={x(s.center)+9/zoom} y={y(s.center)-7/zoom} fontSize={11/zoom} fill="currentColor">{s.p.areaId}</text></g>)}
    </svg>
    <div className="max-h-48 space-y-1 overflow-y-auto">{points.map(p=><button key={p.areaId} type="button" onClick={()=>onSelect(p.areaId)} className={`w-full rounded-md border p-2 text-left text-xs ${String(p.areaId)===selected?'bg-secondary':'bg-card'}`}><strong>{p.areaName}</strong>（{p.areaId}） · 物种 {p.speciesCount} / 观察 {p.observationCount}<span className="block text-muted-foreground">{p.adminRegion??'—'} · {p.longitude??'—'}, {p.latitude??'—'}</span></button>)}</div></div>
}
