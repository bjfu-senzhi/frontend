import { useEffect, useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { reportApi } from '@/api/fieldReport'
import type { Evidence, Revision } from '@/types/fieldReport'
import { ReportRows } from '@/components/fieldexec/ReportRows'
import '@/components/fieldexec/field-report.css'

function Plan({ raw }: { raw: string | null }) {
  if (!raw) return <p>尚无已发布计划。</p>
  const plan = JSON.parse(raw)
  return <details><summary>发布时的区域、点位与材料要求</summary>
    <dl>{[['作业区',plan.workArea?.name],['执行范围',plan.executionRange?.name],['任务目标',plan.objective],
      ['材料要求',plan.materialRequirement],['影像要求',plan.imageRequirement]].map(([k,v]) =>
      <div key={k}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}</dl>
    <details><summary>查看完整 WGS84 计划快照</summary><pre>{JSON.stringify(plan,null,2)}</pre></details>
  </details>
}
export default function Acceptance({ taskId, mobile }: { taskId: string; mobile: boolean }) {
  const [refresh, setRefresh] = useState(0)
  const [loaded, setLoaded] = useState<{ version: number; plan?: Evidence; revision?: Revision; error?: string }>()
  const [opinion, setOpinion] = useState('')
  const [exceptionId, setExceptionId] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const filters = useMemo(() => ({taskId}),[taskId])
  useEffect(() => {
    const abort = new AbortController()
    Promise.all([reportApi.evidence(taskId, abort.signal), reportApi.latest(taskId, abort.signal)])
      .then(([plan, history]) => { if (!abort.signal.aborted) setLoaded({ version: refresh, plan, revision: history.records[0] }) })
      .catch(e => { if (!abort.signal.aborted) setLoaded({ version: refresh, error: e.message }) })
    return () => abort.abort()
  }, [taskId, refresh])
  const data = loaded?.version === refresh ? loaded : undefined
  const plan = data?.plan
  const rev = data?.revision
  const pending = rev?.status === 'SUBMITTED'
  const canSubmit = !rev || ['NEED_FIX','REJECTED'].includes(rev.status) || rev.taskSnapshotVer !== plan?.version
  async function act(status: string) {
    if (!plan || busy) return
    const isException = Boolean(exceptionId)
    const path = isException ? 'tasks/' + taskId + '/exceptions/' + exceptionId :
      status === 'SUBMIT' ? 'submit' : rev?.id + '/review'
    const body = status === 'SUBMIT' ? { taskId: Number(taskId), taskSnapshotVer: plan.version, remark: opinion } : { status, opinion }
    setBusy(true)
    try {
      await reportApi.act(path, body)
      setNotice(isException ? '定位例外已处理' : status === 'SUBMIT' ? '已提交验收' : '审核意见已保存')
      setOpinion(''); setExceptionId(''); setConfirmed(false); setRefresh(n => n+1)
    } catch (e) { setNotice((e as Error).message) }
    finally { setBusy(false) }
  }
  return <main className="m8"><header><a href={'#'+(mobile?'/m':'')+'/field/export'}>返回成果统计</a>
    <h1>{plan?.name || '任务成果验收'}</h1><p>任务 {taskId} · 计划版本 {plan?.version || '—'}</p></header>
    <p role="status">{notice || data?.error || (!data ? '正在加载任务…' : '')}</p>
    {data?.error && <Button onClick={() => setRefresh(n => n+1)}>重试</Button>}
    {plan && <>
      <section className="m8-panel"><h2>验收依据</h2><Plan raw={plan.planJson}/>
        {plan.blockers.length ? <ul>{plan.blockers.map(x=><li key={x}>{x}</li>)}</ul> : <p>点位与材料的自动核对已通过。</p>}
        <p>当前验收状态 · {({SUBMITTED:'待审核',APPROVED:'已通过',NEED_FIX:'需补正',REJECTED:'已驳回'} as Record<string,string>)[rev?.status || ''] || '尚未提交'}</p>
      </section>
      <section className="m8-panel" id="m8-decision"><h2>{exceptionId ? '处理定位例外 #'+exceptionId : '验收操作'}</h2>
        {(canSubmit || (pending && plan.canReview) || exceptionId) && <label>{exceptionId ? '例外处理依据' : '现场总结或审核意见'}
          <textarea maxLength={1000} rows={3} value={opinion} onChange={e=>setOpinion(e.target.value)}/></label>}
        <div className="m8-actions">
          {exceptionId ? <>
            <Button disabled={busy || !opinion.trim()} onClick={()=>act('APPROVED')}>批准例外</Button>
            <Button variant="outline" disabled={busy || !opinion.trim()} onClick={()=>act('REJECTED')}>驳回例外</Button>
            <Button variant="outline" onClick={()=>{setExceptionId('');setOpinion('')}}>取消</Button>
          </> : <>
            {canSubmit && <Button disabled={busy || !!plan.blockers.length} onClick={()=>act('SUBMIT')}>提交验收</Button>}
            {pending && plan.canReview && <>
              <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> 已核对计划、影像及补充材料</label>
              <Button disabled={busy || !confirmed || !!plan.blockers.length} onClick={()=>act('APPROVED')}>通过验收</Button>
              <Button variant="outline" disabled={busy || !opinion.trim()} onClick={()=>act('NEED_FIX')}>退回补正</Button>
            </>}
            {!canSubmit && !pending && <span>查看下方验收历史及审核意见。</span>}
            {pending && !plan.canReview && <span>已提交，等待单位管理者审核。</span>}
          </>}
        </div>
      </section>
      <ReportRows key={refresh} refresh={refresh} filters={filters} mobile={mobile} canReview={plan.canReview}
        exception={id=>{setExceptionId(id);setOpinion('');document.getElementById('m8-decision')?.scrollIntoView()}}
        initial={plan.executionType === 'UAV' ? 'SORTIES' : 'SITES'} />
    </>}
  </main>
}

export function AcceptanceRoute({ mobile }: { mobile: boolean }) {
  const { taskId } = useParams<'taskId'>()
  if (!taskId || !/^\d+$/.test(taskId)) {
    return <Navigate to={mobile ? '/m/field/export' : '/field/export'} replace />
  }

  return <Acceptance key={taskId} taskId={taskId} mobile={mobile} />
}
