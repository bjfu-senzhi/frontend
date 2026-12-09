import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { expertApi, longId } from '@/api/expert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/stores/authStore'
import type { FileMetadataVO } from '@/types/common'
import { applicationStates, type Application, type ApplicationStatus } from '@/types/expert'
import { ActionLink, ErrorBox, Evidence, Field, Loading, NoHistory, Page, Panel, State, Timestamp, Uploads } from './components/ExpertUi'
import { PagedList } from './components/PagedList'
import { useCommand, useLoad } from './hooks'

export function ApplicationList({ prefix, mobile, admin = false }: { prefix: string; mobile: boolean; admin?: boolean }) {
  const load = (query: { page?: number; pageSize?: number; keyword?: string }, status: string) => {
    if (admin) return expertApi.applications({ ...query, applicationStatus: (status || undefined) as ApplicationStatus | undefined })
    return expertApi.applicationHistory().then((history) => {
      const found = history.filter((row) => (!status || row.status === status) &&
        (!query.keyword || (row.specialty + ' ' + row.bio).toLowerCase().includes(query.keyword.toLowerCase())))
      const size = query.pageSize ?? 10, page = Math.min(query.page ?? 1, Math.max(1, Math.ceil(found.length / size)))
      return { records: found.slice((page - 1) * size, page * size), total: found.length, page, pageSize: size,
        totalPages: Math.ceil(found.length / size) }
    })
  }
  return <PagedList mobile={mobile} load={load} initialStatus={admin ? 'PENDING_REVIEW' : ''} statusOptions={applicationStates} allowAll={!admin}
    render={(row: Application) => <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 [overflow-wrap:anywhere]"><p className="font-medium">{row.specialty}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2"><State value={row.status} /><Timestamp value={row.submittedAt} /></div>
      </div>
      <ActionLink to={prefix + (admin ? '/admin/experts/applications/' : '/expert/apply/') + row.id}>申请详情</ActionLink>
    </div>} />
}

export function ApplyPage({ prefix, mobile }: { prefix: string; mobile: boolean }) {
  const { refreshMe } = useAuth()
  const current = useLoad('current', expertApi.currentApplication)
  const [files, setFiles] = useState<FileMetadataVO[]>([])
  const [uploadOpen, hold] = useState(false)
  const [specialty, setSpecialty] = useState('')
  const [bio, setBio] = useState('')
  const [revision, refreshHistory] = useState(0)
  const command = useCommand(current.refresh)
  const roleRefresh = useCommand()
  return <Page prefix={prefix} title="专家认证" description="提交专业方向与私密资格证明，跟踪审核结果。">
    <Panel title="当前申请">
      <Button type="button" className="self-start" variant="outline" disabled={roleRefresh.busy}
        onClick={() => void roleRefresh.run(refreshMe, () => {
          current.refresh()
          refreshHistory((n) => n + 1)
        })}>刷新认证状态与角色</Button>
      <ErrorBox message={roleRefresh.error} />
      {current.loading ? <Loading /> : <ErrorBox message={current.error} retry={current.refresh} />}
      {current.data ? <div className="flex flex-wrap items-center gap-2">
        <State value={current.data.status} /><span className="[overflow-wrap:anywhere]">{current.data.specialty}</span>
        <ActionLink to={prefix + '/expert/apply/' + current.data.id}>查看申请</ActionLink>
      </div> : null}
      {!current.loading && !current.error && !current.data ? <NoHistory title="尚未提交专家申请" /> : null}
      {current.data?.reviewNote ? <p className="text-sm [overflow-wrap:anywhere]">审核意见：{current.data.reviewNote}</p> : null}
    </Panel>
    {!current.loading && !current.error && (!current.data || current.data.status === 'REJECTED') ? <Panel title={current.data ? '重新申请' : '提交专家申请'}>
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        event.preventDefault()
        void command.run(() => expertApi.apply({ specialty: specialty.trim(), bio: bio.trim(),
          fileIds: files.map((file) => longId(file.id)) }), () => {
          setFiles([]); setSpecialty(''); setBio(''); current.refresh(); refreshHistory((n) => n + 1)
        })
      }}>
        <Field label="专业方向">{(id) => <Input id={id} required maxLength={120} value={specialty} onChange={(e) => setSpecialty(e.target.value)} />}</Field>
        <Field label="专业简介">{(id) => <Textarea id={id} required maxLength={5000} rows={5} value={bio} onChange={(e) => setBio(e.target.value)} />}</Field>
        <Uploads proof files={files} onChange={setFiles} onHold={hold} disabled={command.busy} />
        <ErrorBox message={command.error} />
        <Button type="submit" className="self-start" disabled={command.busy || uploadOpen || !files.length || !specialty.trim() || !bio.trim()}>
          {command.busy ? '正在提交…' : '提交专家申请'}
        </Button>
      </form>
    </Panel> : null}
    <Panel title="历次申请"><ApplicationList key={revision} prefix={prefix} mobile={mobile} /></Panel>
  </Page>
}

export function ApplicationDetail({ prefix, admin }: { prefix: string; admin: boolean }) {
  const { id } = useParams()
  const detail = useLoad(id ?? '', () => expertApi.application(longId(id)))
  const { refreshMe } = useAuth()
  const [note, setNote] = useState('')
  const command = useCommand(detail.refresh)
  return <Page prefix={prefix} title="认证申请详情">
    <ActionLink to={prefix + (admin ? '/admin/experts' : '/expert/apply')}>返回列表</ActionLink>
    {detail.loading ? <Loading /> : <ErrorBox message={detail.error} retry={detail.refresh} />}
    {detail.data ? <Panel title={detail.data.specialty}>
      <div className="flex flex-wrap items-center gap-2"><State value={detail.data.status} /><Timestamp value={detail.data.submittedAt} /></div>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{detail.data.bio}</p>
      {detail.data.reviewNote ? <p className="[overflow-wrap:anywhere]">审核意见：{detail.data.reviewNote}</p> : null}
      <Evidence files={detail.data.files} />
      {admin && detail.data.status === 'PENDING_REVIEW' ? <div className="flex flex-col gap-3">
        <Field label="审核意见（拒绝时必填）">{(field) => <Textarea id={field} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        <p className="text-sm text-muted-foreground">通过审批需完成 M1 专家授权。若服务端报告授权未接入，申请将保留待审核。</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={command.busy} onClick={() => void command.run(
            () => expertApi.reviewApplication(longId(id), { decision: 'APPROVED', note: note.trim() || undefined }),
            () => { detail.refresh(); void refreshMe() })}>审核通过</Button>
          <Button type="button" variant="destructive" disabled={command.busy || !note.trim()} onClick={() => void command.run(
            () => expertApi.reviewApplication(longId(id), { decision: 'REJECTED', note: note.trim() }))}>拒绝申请</Button>
        </div><ErrorBox message={command.error} />
      </div> : null}
    </Panel> : null}
  </Page>
}
