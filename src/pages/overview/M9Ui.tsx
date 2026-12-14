import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { UnifiedDataTable, type UnifiedColumn } from '@/components/common/UnifiedDataTable'
import { MobileCardList } from '@/components/common/MobileCardList'
import type { BatchDeleteResult, PageResult } from '@/types/common'

export function M9Nav({ mobile = false }: { mobile?: boolean }) {
  const p = mobile ? '/m' : ''
  const backend = import.meta.env.VITE_API_PROXY_TARGET?.replace(/\/$/, '') || ''
  return <nav aria-label="超管工作台" className="flex flex-wrap gap-2 text-sm">
    {[[ '/overview', '全局概览' ], [ '/admin/logs', '操作日志与历史' ], [ '/admin/api-config', '接口配置' ]].map(([path, label]) => <Link key={path} className="rounded-md border bg-card px-3 py-2 text-primary" to={p + path}>{label}</Link>)}
    <a className="rounded-md border bg-card px-3 py-2 text-primary" href={`${backend}/classic/observations`} target="_blank" rel="noreferrer">经典 Java Web</a>
  </nav>
}
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="min-w-0 space-y-3 rounded-xl border bg-card p-3 sm:p-4"><h2 className="font-semibold">{title}</h2>{children}</section>
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex min-w-0 flex-col gap-1 text-sm"><span className="text-muted-foreground">{label}</span>{children}</label>
}
export function Status({ loading, error, retry }: { loading: boolean; error?: string; retry: () => void }) {
  return loading ? <p role="status" className="text-sm text-muted-foreground">正在加载…</p> : error ? <div role="alert" className="space-y-2 rounded-lg border border-destructive/40 p-3 text-sm text-destructive"><p>{error}</p><Button variant="outline" onClick={retry}>重试</Button></div> : null
}
export function Facts({ values }: { values: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-sm">{values.map(([k,v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 whitespace-pre-wrap break-all">{v ?? '—'}</dd></div>)}</dl>
}
export function M9List<T extends { id: number }>({ mobile, data, loading, columns, renderCard, selected, setSelected, page, pageSize, onPage, onPageSize, onBatch, selectable, batchLabel, extra }: {
  mobile: boolean; data?: PageResult<T>; loading: boolean; columns: UnifiedColumn<T>[]; renderCard: (row:T)=>ReactNode; selected:number[]; setSelected:(ids:number[])=>void; page:number; pageSize:number; onPage:(p:number)=>void; onPageSize?:(s:number)=>void; onBatch?:()=>void; selectable?:(row:T)=>boolean; batchLabel?:string; extra?:ReactNode
}) {
  const props = { data: data?.records ?? [], total: data?.total ?? 0, page: data?.page ?? page, pageSize: data?.pageSize ?? pageSize, loading, selectedIds: selected, onSelectChange: setSelected, onPageChange: onPage, canBatchDelete: Boolean(onBatch), onBatchDelete: onBatch, batchDeleteLabel: batchLabel, isRowSelectable: selectable, selectionBarExtra: extra }
  return mobile ? <MobileCardList {...props} renderCard={renderCard} /> : <UnifiedDataTable {...props} columns={columns} onPageSizeChange={onPageSize} />
}
export function ConfirmAction({ title, count, busy, reason, onReason, onCancel, onConfirm }: { title:string; count:number; busy:boolean; reason?:string; onReason?:(s:string)=>void; onCancel:()=>void; onConfirm:()=>void }) {
  return <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-card p-3"><p className="font-medium">{title}（{count} 条）</p><p className="text-sm text-muted-foreground">此操作为逻辑删除或归档，不会物理删除历史数据。</p>{onReason && <Field label="操作原因"><input className="m9-input" value={reason} onChange={e=>onReason(e.target.value)} maxLength={200} /></Field>}<div className="flex flex-wrap gap-2"><Button variant="destructive" disabled={busy} onClick={onConfirm}>{busy?'处理中…':'确认'}</Button><Button variant="outline" disabled={busy} onClick={onCancel}>取消</Button></div></div>
}
export function BatchFeedback({ result }: { result: BatchDeleteResult | null }) {
  return result && <div role="status" className="space-y-1 rounded-lg border p-3 text-sm"><p>成功 {result.successCount} 条，失败 {result.failCount} 条</p>{result.failures.map(f=><p key={f.id} className="break-all text-destructive">#{f.id}：{f.reason}</p>)}</div>
}
