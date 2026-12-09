import { useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { expertApi, expertMockEnabled, longId } from '@/api/expert'
import { getIdentifyTask } from '@/api/identify'
import { getFileMetadata } from '@/api/file'
import { request } from '@/api/request'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { SimulationBadge } from '@/components/common/SimulationBadge'
import type { FileMetadataVO } from '@/types/common'
import { reviewStates, type Conclusion, type FileSummary, type LongId, type Review, type ReviewSource, type ReviewStatus } from '@/types/expert'
import { ActionLink, ErrorBox, Evidence, Field, Loading, NoHistory, Page, Panel, State, Timestamp, Uploads } from './components/ExpertUi'
import { PagedList } from './components/PagedList'
import { SpeciesPicker, SpecialistPicker } from './components/Pickers'
import { TextAction } from './Questions'
import { useCommand, useLoad } from './hooks'

export type ReviewScope = 'mine' | 'workbench' | 'admin'
const pathFor = (prefix: string, scope: ReviewScope, id: LongId) => prefix + (
  scope === 'admin' ? '/admin/experts/verifications/' : scope === 'workbench'
    ? '/expert/workbench/verifications/' : '/expert/verifications/') + id

export function ReviewList({ prefix, mobile, scope }: { prefix: string; mobile: boolean; scope: ReviewScope }) {
  return <PagedList<Review> mobile={mobile} initialStatus={scope === 'workbench' ? 'PENDING_REVIEW' : ''} statusOptions={reviewStates}
    verificationStates allowAll={scope !== 'workbench'} load={(query, status) => expertApi.reviews(scope, { ...query, verificationStatus: (status || undefined) as ReviewStatus | undefined })}
    render={(row) => <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 max-w-xl">
        <p className="line-clamp-2 font-medium [overflow-wrap:anywhere]">{row.note}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2"><State value={row.status} verification />
          <span className="text-sm text-muted-foreground">{row.sourceType === 'OBSERVATION' ? '观察记录' : '机器识别'}</span><Timestamp value={row.createdAt} /></div>
      </div>
      <ActionLink to={pathFor(prefix, scope, row.id)} state={{ scopedId: String(row.id) }}>复核详情</ActionLink>
    </div>} />
}

export function MyReviews({ prefix, mobile }: { prefix: string; mobile: boolean }) {
  return <Page prefix={prefix} title="我的专家复核" description="分开查看机器识别结果与历次专家鉴定意见。">
    <div><ActionLink primary to={prefix + '/expert/verifications/new'}>发起复核申请</ActionLink></div>
    <ReviewList prefix={prefix} mobile={mobile} scope="mine" />
  </Page>
}

export function ReviewForm({ prefix }: { prefix: string }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [type, setType] = useState(params.has('observationId') ? 'OBSERVATION' : 'IDENTIFICATION')
  const [files, setFiles] = useState<FileMetadataVO[]>([])
  const [uploadOpen, hold] = useState(false)
  const command = useCommand()
  return <Page prefix={prefix} title="发起专家复核">
    <Panel title="复核来源" description="使用本人可访问的成功识别任务，或已提交、已通过的观察记录。">
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        event.preventDefault()
        const entries = new FormData(event.currentTarget)
        const value = (name: string) => String(entries.get(name) ?? '').trim()
        void command.run(() => expertApi.createReview({
          ...(type === 'OBSERVATION' ? { observationId: longId(value('observationId')), observationUnitId: longId(value('observationUnitId')) }
            : { identifyTaskId: longId(value('taskId')), identifyResultId: longId(value('resultId')) }),
          note: value('note'), fileIds: files.map((file) => longId(file.id)),
        }), (id) => navigate(pathFor(prefix, 'mine', id), { state: {
          scopedId: String(id), taskId: value('taskId') || undefined, unitId: value('observationUnitId') || undefined,
        } }))
      }}>
        <Field label="来源类型">{(id) => <select id={id} value={type} onChange={(e) => setType(e.target.value)}
          className="min-h-9 rounded-md border bg-background px-2 text-sm">
          <option value="IDENTIFICATION">识图 / 知音</option><option value="OBSERVATION">观察记录</option>
        </select>}</Field>
        {type === 'OBSERVATION' ? <div className="grid gap-3 sm:grid-cols-2" key={type}>
          <Field label="观察记录编号">{(id) => <Input id={id} name="observationId" required inputMode="numeric"
            pattern="[1-9][0-9]*" defaultValue={params.get('observationId') ?? ''} />}</Field>
          <Field label="观察所属单位编号">{(id) => <Input id={id} name="observationUnitId" required inputMode="numeric"
            pattern="[1-9][0-9]*" defaultValue={params.get('observationUnitId') ?? ''} />}</Field>
        </div> : <div className="grid gap-3 sm:grid-cols-2" key={type}>
          <Field label="识别任务编号">{(id) => <Input id={id} name="taskId" required inputMode="numeric"
            pattern="[1-9][0-9]*" defaultValue={params.get('identifyTaskId') ?? ''} />}</Field>
          <Field label="候选结果编号">{(id) => <Input id={id} name="resultId" required inputMode="numeric"
            pattern="[1-9][0-9]*" defaultValue={params.get('identifyResultId') ?? ''} />}</Field>
        </div>}
        <Field label="申请说明">{(id) => <Textarea id={id} name="note" required maxLength={12000} rows={5} />}</Field>
        <Uploads files={files} onChange={setFiles} onHold={hold} disabled={command.busy} />
        <ErrorBox message={command.error} />
        <Button type="submit" className="self-start" disabled={command.busy || uploadOpen}>{command.busy ? '正在提交…' : '提交复核申请'}</Button>
      </form>
    </Panel>
  </Page>
}

function OriginalSource({ row, taskId, unitId }: { row: Review; taskId?: string; unitId?: string }) {
  const [source, setSource] = useState<ReviewSource>()
  const [media, setMedia] = useState<{ file?: FileSummary; error?: string }>()
  const command = useCommand()
  return <Panel title="原始记录" description="按原数据的访问规则读取。专家鉴定不会覆盖原始记录。">
    <form className="flex flex-col gap-3" onSubmit={(event) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const value = String(fields.get('sourceKey') ?? '').trim()
      void command.run(async () => {
        setSource(undefined); setMedia(undefined)
        const original = await expertApi.source(row.id, row.sourceType === 'OBSERVATION'
          ? { unitId: longId(value) } : { taskId: value ? longId(value) : undefined })
        setSource(original)
        if (original.taskId != null && !expertMockEnabled) {
          try {
            const task = typeof original.taskId === 'number' ? await getIdentifyTask(original.taskId)
              : await request<{ fileId: LongId }>('/identify/tasks/' + encodeURIComponent(original.taskId))
            const id = longId(task.fileId)
            const file: FileMetadataVO & { mimeType?: string } = typeof id === 'number' ? await getFileMetadata(id)
              : await request<FileMetadataVO & { mimeType?: string }>('/files/' + encodeURIComponent(id))
            setMedia({ file: { id, name: file.originalName,
              mediaType: file.mimeType || file.contentType || (original.kind === 'AUDIO' ? 'audio/*' : 'image/*') } })
          } catch { setMedia({ error: '当前无法读取原始媒体，请核对文件权限。' }) }
        }
        return original
      }, () => {})
    }}>
      <Field label={row.sourceType === 'OBSERVATION' ? '观察所属单位编号' : '原识别任务编号（旧申请需要）'}>{(id) =>
        <Input id={id} name="sourceKey" inputMode="numeric" pattern="[1-9][0-9]*" required={row.sourceType === 'OBSERVATION'}
          defaultValue={row.sourceType === 'OBSERVATION' ? unitId : taskId} />}</Field>
      <Button type="submit" className="self-start" variant="outline" disabled={command.busy}>{command.busy ? '正在读取…' : '查看原始记录'}</Button>
    </form>
    <ErrorBox message={command.error} />
    {source ? <dl className="grid gap-2 text-sm [overflow-wrap:anywhere]">
      {source.mock ? <dt><SimulationBadge label="模拟识别结果" /></dt> : null}
      <div><dt className="font-medium">原始记录编号</dt><dd>{source.id}</dd></div>
      <div><dt className="font-medium">{row.sourceType === 'OBSERVATION' ? '观察物种' : '机器候选物种'}</dt>
        <dd>{source.speciesName ?? '未确认'}{source.speciesId ? ' · #' + source.speciesId : ''}</dd></div>
      {source.score != null ? <div><dt className="font-medium">机器置信评分</dt><dd>{source.score}%</dd></div> : null}
      {source.targetCount != null ? <div><dt className="font-medium">机器计数</dt><dd>{source.targetCount}</dd></div> : null}
    </dl> : null}
    {media?.file ? <Evidence files={[media.file]} /> : null}
    {media?.error ? <p className="text-sm text-muted-foreground">{media.error}</p> : null}
  </Panel>
}

function ReviewActions({ row, scope, owner, refresh }: { row: Review; scope: ReviewScope; owner: boolean; refresh: () => void }) {
  const command = useCommand(refresh)
  const [expert, setExpert] = useState<LongId>()
  const [species, setSpecies] = useState<LongId>()
  const [conclusion, setConclusion] = useState<Conclusion>('CONFIRMED')
  const [opinion, setOpinion] = useState('')
  const { id, status, version } = row
  return <>
    {scope === 'admin' && status === 'PENDING_REVIEW' ? <Panel title="分派复核">
      <SpecialistPicker value={expert} onChange={setExpert} />
      <Button disabled={command.busy || expert === undefined} className="self-start" onClick={() => {
        if (expert !== undefined) void command.run(() => expertApi.assignReview(id, version, expert))
      }}>确认分派</Button>
    </Panel> : null}
    {scope === 'workbench' && status === 'PENDING_REVIEW' && row.expertId != null ? <Panel title="提交专家结论">
      <form className="flex flex-col gap-4" onSubmit={(e) => {
        e.preventDefault()
        void command.run(() => expertApi.decide(id, { version, conclusion, opinion: opinion.trim(),
          speciesId: conclusion === 'CONFIRMED' ? species : undefined }))
      }}>
        <Field label="鉴定结论">{(field) => <select id={field} value={conclusion} onChange={(e) => setConclusion(e.target.value as Conclusion)}
          className="min-h-9 rounded-md border bg-background px-2 text-sm">
          <option value="CONFIRMED">确认</option><option value="NEEDS_SUPPLEMENT">需补充材料</option>
          <option value="INCONCLUSIVE">暂不能确定</option></select>}</Field>
        {conclusion === 'CONFIRMED' ? <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">物种识别或观察记录确认时请选择物种。计数和个体比对按服务端规则处理。</p>
          <SpeciesPicker value={species} onChange={setSpecies} />
        </div> : null}
        <Field label="鉴定意见">{(field) => <Textarea id={field} required maxLength={12000} rows={5}
          value={opinion} onChange={(e) => setOpinion(e.target.value)} />}</Field>
        <Button type="submit" className="self-start" disabled={command.busy || !opinion.trim()}>提交结论</Button>
      </form>
    </Panel> : null}
    {scope === 'mine' && owner && status === 'PENDING_SUPPLEMENT' ? <Panel title="补充复核材料">
      <TextAction title="提交补充材料" busy={command.busy}
        onSubmit={(text, fileIds) => void command.run(() => expertApi.supplementReview(id, { version, text, fileIds }))} />
    </Panel> : null}
    <ErrorBox message={command.error} />
  </>
}

export function ReviewDetail({ prefix, scope }: { prefix: string; scope: ReviewScope }) {
  const { id } = useParams()
  const { state } = useLocation()
  const detail = useLoad(id ?? '', () => expertApi.review(longId(id)))
  const row = detail.data
  const owner = state?.scopedId === id
  return <Page prefix={prefix} title="专家复核详情">
    <ActionLink to={prefix + (scope === 'admin' ? '/admin/experts?tab=verifications' :
      scope === 'workbench' ? '/expert/workbench?tab=verifications' : '/expert/verifications')}>返回复核列表</ActionLink>
    {detail.loading ? <Loading /> : <ErrorBox message={detail.error} retry={detail.refresh} />}
    {row ? <>
      <Panel title={row.sourceType === 'OBSERVATION' ? '观察记录复核' : '识别结果复核'}>
        <div className="flex flex-wrap items-center gap-2"><State value={row.status} verification /><Timestamp value={row.createdAt} /></div>
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{row.note}</p>
        {row.expertId ? <p className="text-sm">复核专家 #{row.expertId}</p> : null}
        <Evidence files={row.files} />
        {scope !== 'mine' ? <p className="text-sm text-muted-foreground">原始数据仅申请人可读取；附件仅显示已授权材料。</p> : null}
      </Panel>
      {scope === 'mine' ? <OriginalSource key={String(row.id)} row={row} taskId={state?.taskId} unitId={state?.unitId} /> : null}
      <Panel title="专家鉴定历史">
        {row.rounds.length ? row.rounds.map((round) => <div className="flex flex-col gap-2 rounded-lg border p-3" key={String(round.id)}>
          <div className="flex flex-wrap items-center gap-2"><span className="font-medium">第 {round.roundNo} 轮</span>
            <State value={round.conclusion} /><Timestamp value={round.reviewedAt} /></div>
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{round.opinion}</p>
          {round.speciesId ? <p className="text-sm">专家确认物种 #{round.speciesId}</p> : null}
          {round.supplement ? <div className="rounded-md bg-muted p-2 text-sm">
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">补充材料：{round.supplement}</p><Timestamp value={round.supplementedAt} />
          </div> : null}<Evidence files={round.files} />
        </div>) : <NoHistory title="暂无专家鉴定意见" />}
      </Panel>
      <ReviewActions key={String(row.id) + ':' + row.version} row={row} owner={owner} scope={scope} refresh={detail.refresh} />
    </> : null}
  </Page>
}
