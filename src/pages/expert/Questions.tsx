import { useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { expertApi, longId } from '@/api/expert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { FileMetadataVO } from '@/types/common'
import { questionStates, type LongId, type Question, type QuestionStatus, type WorkbenchRow } from '@/types/expert'
import { ActionLink, ErrorBox, Evidence, Field, Loading, NoHistory, Page, Panel, State, Timestamp, Uploads } from './components/ExpertUi'
import { PagedList } from './components/PagedList'
import { SpecialistPicker } from './components/Pickers'
import { useCommand, useLoad } from './hooks'

export type QuestionScope = 'mine' | 'admin' | 'workbench'
function questionPath(prefix: string, scope: QuestionScope, id: LongId) {
  return prefix + (scope === 'admin' ? '/admin/experts/questions/' : scope === 'workbench'
    ? '/expert/workbench/questions/' : '/expert/questions/') + id
}

export function QuestionList({ prefix, mobile, scope, history = false }: {
  prefix: string; mobile: boolean; scope: QuestionScope; history?: boolean
}) {
  if (scope === 'workbench' && !history) return <PagedList<WorkbenchRow> mobile={mobile} statusOptions={questionStates.slice(1, 5)}
    load={(query, status) => expertApi.questionWorkbench({ ...query, status: (status || undefined) as QuestionStatus | undefined })}
    render={(row) => <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 [overflow-wrap:anywhere]"><p>问题 #{row.questionId} {row.requestedSpecialty ?? ''}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2"><State value={row.questionStatus} /><Timestamp value={row.assignedAt} /></div>
      </div>
      <ActionLink to={questionPath(prefix, scope, row.questionId)} state={{ scopedId: String(row.questionId) }}>查看问题</ActionLink>
    </div>} />
  return <PagedList<Question> mobile={mobile} initialStatus={scope === 'admin' ? 'PENDING_ASSIGNMENT' : ''}
    statusOptions={scope === 'workbench' ? ['CLOSED'] : questionStates}
    load={(query, status) => expertApi.questions(scope === 'workbench' ? 'workbench/history' : scope,
      { ...query, status: (status || undefined) as QuestionStatus | undefined })}
    archive={scope !== 'workbench' ? (row) => row.status === 'CLOSED' ? { id: row.id, version: row.version } : undefined : undefined}
    render={(row) => <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 max-w-xl [overflow-wrap:anywhere]">
        <p className="font-medium">{row.title ?? '问题 #' + row.id}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2"><State value={row.status} /><Timestamp value={row.createdAt} /></div>
      </div>
      <ActionLink to={questionPath(prefix, scope, row.id)} state={{ scopedId: String(row.id) }}>查看问题</ActionLink>
    </div>} />
}

export function MyQuestions({ prefix, mobile }: { prefix: string; mobile: boolean }) {
  return <Page prefix={prefix} title="我的提问" description="跟进专家分派、补充材料和答复。">
    <div className="flex flex-wrap gap-2">
      <ActionLink primary to={prefix + '/expert/questions/new'}>提交问题</ActionLink>
      <ActionLink to={prefix + '/expert/questions/transfer'}>转接智能问答</ActionLink>
    </div>
    <QuestionList prefix={prefix} mobile={mobile} scope="mine" />
  </Page>
}

export function PublicQuestions({ prefix, mobile }: { prefix: string; mobile: boolean }) {
  return <Page prefix={prefix} title="专家问答" description="浏览提问人确认公开的专家问答，或提交识别与观察中的疑问。">
    <div className="flex flex-wrap gap-2">
      <ActionLink primary to={prefix + '/expert/questions/new'}>向专家提问</ActionLink>
      <ActionLink to={prefix + '/expert/verifications/new'}>申请专家复核</ActionLink>
    </div>
    <Panel title="公开问答">
      <PagedList mobile={mobile} statusOptions={['ANSWERED', 'CLOSED']}
        load={(query, status) => expertApi.publishedList({ ...query, status: (status || undefined) as QuestionStatus | undefined })}
        render={(row) => <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 max-w-2xl">
            <p className="font-medium [overflow-wrap:anywhere]">{row.title}</p>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{row.body}</p>
            <Timestamp value={row.createdAt} />
          </div>
          <ActionLink to={prefix + '/expert/public/' + row.id}>阅读答复</ActionLink>
        </div>} />
    </Panel>
  </Page>
}

export function PublicQuestion({ prefix }: { prefix: string }) {
  const { id } = useParams()
  const query = useLoad(id ?? '', () => expertApi.published(longId(id)))
  return <Page prefix={prefix} title="公开答复">
    <ActionLink to={prefix + '/expert'}>返回公开问答</ActionLink>
    {query.loading ? <Loading /> : <ErrorBox message={query.error} retry={query.refresh} />}
    {query.data ? <Panel title={query.data.title} description="由提问人确认的公开版本">
      <Timestamp value={query.data.createdAt} />
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{query.data.body}</p>
      <h2 className="font-semibold">公开答复</h2>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{query.data.answerBody}</p>
    </Panel> : null}
  </Page>
}

export function QuestionForm({ prefix, transfer = false }: { prefix: string; transfer?: boolean }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [preferred, setPreferred] = useState<LongId>()
  const [files, setFiles] = useState<FileMetadataVO[]>([])
  const [uploadOpen, hold] = useState(false)
  const [showPicker, choose] = useState(false)
  const command = useCommand()
  return <Page prefix={prefix} title={transfer ? '智能问答转专家' : '提交专家问题'}>
    <Panel title={transfer ? '关联原始会话' : '问题内容'} description={transfer
      ? '请使用本人会话的原始助手回答编号。同一个回答重复转接会返回原问题。' : '新问题默认私密，答复后可以单独发布公开文本。'}>
      <form className="flex flex-col gap-4" onSubmit={(event) => {
        event.preventDefault()
        const entries = new FormData(event.currentTarget)
        const value = (key: string) => String(entries.get(key) ?? '').trim()
        const optionalId = (key: string) => value(key) ? longId(value(key)) : undefined
        void command.run(() => transfer ? expertApi.transfer({
          sessionId: longId(value('chatSessionId')), messageId: longId(value('chatMessageId')), background: value('body'),
        }) : expertApi.createQuestion({ title: value('title'), body: value('body'), specialty: value('specialty') || undefined,
          preferredExpertId: preferred, observationId: optionalId('observationId'), observationUnitId: optionalId('observationUnitId'),
          chatSessionId: optionalId('chatSessionId'), chatMessageId: optionalId('chatMessageId'),
          fileIds: files.map((file) => longId(file.id)),
        }), (id) => navigate(questionPath(prefix, 'mine', id), { state: { scopedId: String(id) } }))
      }}>
        {!transfer ? <Field label="问题标题">{(id) => <Input id={id} name="title" required maxLength={240} />}</Field> : null}
        <Field label={transfer ? '补充背景' : '问题描述与观察背景'}>{(id) =>
          <Textarea id={id} name="body" required rows={6} minLength={transfer ? 5 : 1} maxLength={transfer ? 3000 : 12000} />}</Field>
        {!transfer ? <>
          <Field label="专业方向（选填）">{(id) => <Input id={id} name="specialty" maxLength={120} />}</Field>
          <Button type="button" className="self-start" variant="outline" aria-expanded={showPicker} onClick={() => choose(!showPicker)}>
            {showPicker ? '收起专家查询' : '选择意向专家'}
          </Button>
          {showPicker ? <SpecialistPicker value={preferred} onChange={setPreferred} /> : null}
          {!showPicker && preferred !== undefined ? <p className="text-sm">意向专家 #{preferred}</p> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="观察记录编号（选填）">{(id) => <Input id={id} name="observationId" inputMode="numeric"
              pattern="[1-9][0-9]*" defaultValue={params.get('observationId') ?? ''} />}</Field>
            <Field label="观察所属单位编号">{(id) => <Input id={id} name="observationUnitId" inputMode="numeric"
              pattern="[1-9][0-9]*" defaultValue={params.get('observationUnitId') ?? ''} />}</Field>
          </div>
          <Uploads files={files} onChange={setFiles} onHold={hold} disabled={command.busy} />
        </> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={transfer ? '智能会话编号' : '智能会话编号（选填）'}>{(id) => <Input id={id} name="chatSessionId"
            required={transfer} inputMode="numeric" pattern="[1-9][0-9]*" defaultValue={params.get('sessionId') ?? ''} />}</Field>
          <Field label={transfer ? '原助手回答编号' : '原助手回答编号（选填）'}>{(id) =>
            <Input id={id} name="chatMessageId" required={transfer} inputMode="numeric" pattern="[1-9][0-9]*"
              defaultValue={params.get('messageId') ?? ''} />}</Field>
        </div>
        <ErrorBox message={command.error} />
        <Button type="submit" className="self-start" disabled={command.busy || uploadOpen}>{command.busy ? '正在提交…' : '提交问题'}</Button>
      </form>
    </Panel>
  </Page>
}

type TurnAction = 'request-supplement' | 'supplement' | 'answer' | 'comments'
export function TextAction({ title, note, onSubmit, busy }: {
  title: string; note?: string; busy: boolean; onSubmit: (text: string, ids: LongId[]) => void
}) {
  const [value, setValue] = useState('')
  const [files, setFiles] = useState<FileMetadataVO[]>([])
  const [uploadOpen, hold] = useState(false)
  return <form className="flex min-w-0 flex-col gap-3" onSubmit={(event) => {
    event.preventDefault(); onSubmit(value.trim(), files.map((file) => longId(file.id)))
  }}>
    <Field label={title}>{(id) => <Textarea id={id} rows={4} maxLength={12000} value={value}
      onChange={(event) => setValue(event.target.value)} />}</Field>
    {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
    <Uploads files={files} onChange={setFiles} onHold={hold} disabled={busy} />
    <Button className="self-start" type="submit" disabled={busy || uploadOpen || (!value.trim() && (title !== '提交补充材料' || !files.length))}>
      {busy ? '正在提交…' : title}
    </Button>
  </form>
}

function QuestionActions({ row, scope, refresh, scoped }: { row: Question; scope: QuestionScope; refresh: () => void; scoped: boolean }) {
  const [selected, setSelected] = useState<LongId>()
  const [reason, setReason] = useState('')
  const [turn, setTurn] = useState<TurnAction | null>(null)
  const [publishing, showPublishing] = useState(false)
  const command = useCommand(refresh)
  const { id, status, version } = row
  const allowed = status === 'ANSWERED' || status === 'CLOSED'
  const activeOffer = row.assignments.find((offer) => offer.status === 'OFFERED' || offer.status === 'ACCEPTED')
  const ownerActions = scope === 'mine' && scoped
  const expertActions = scope === 'workbench' && scoped && activeOffer
  const actionLabels = { 'request-supplement': '要求补充材料', supplement: '提交补充材料', answer: '提交专家答复', comments: '添加交流记录' }
  const action = (action: 'accept' | 'decline' | 'close') =>
    command.run(() => expertApi.questionAction(id, action, { version, reason: action === 'decline' ? reason.trim() : undefined }))
  return <>
    {scope === 'admin' && status === 'PENDING_ASSIGNMENT' ? <Panel title="分派专家">
      <SpecialistPicker value={selected} onChange={setSelected} />
      <Button className="self-start" disabled={command.busy || selected === undefined}
        onClick={() => { if (selected !== undefined) void command.run(() => expertApi.assignQuestion(id, version, selected)) }}>确认分派</Button>
    </Panel> : null}
    {expertActions && status === 'PENDING_ACCEPTANCE' && activeOffer.status === 'OFFERED' ? <Panel title="处理分派">
      <Button className="self-start" disabled={command.busy} onClick={() => void action('accept')}>接受分派</Button>
      <Field label="拒接原因">{(key) => <Textarea id={key} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
      <Button className="self-start" variant="outline" disabled={command.busy || !reason.trim()} onClick={() => void action('decline')}>拒绝分派</Button>
    </Panel> : null}
    {expertActions && activeOffer.status === 'ACCEPTED' && status === 'PROCESSING' ? <Panel title="专家处理">
      <div className="flex flex-wrap gap-2">
        {(['request-supplement', 'answer', 'comments'] as const).map((type) =>
          <Button key={type} variant={turn === type ? 'secondary' : 'outline'} onClick={() => setTurn(type)}>{actionLabels[type]}</Button>)}
      </div>
      {turn ? <TextAction key={turn} title={actionLabels[turn]} busy={command.busy}
        onSubmit={(text, fileIds) => void command.run(() => expertApi.questionAction(id, turn, { version, text, fileIds }))} /> : null}
    </Panel> : null}
    {ownerActions && status === 'PENDING_SUPPLEMENT' ? <Panel title="专家正在等待材料">
      <TextAction title="提交补充材料" busy={command.busy} onSubmit={(text, fileIds) =>
        void command.run(() => expertApi.questionAction(id, 'supplement', { version, text, fileIds }))} />
    </Panel> : null}
    {ownerActions && status === 'PROCESSING' ? <Panel title="交流">
      <TextAction title="添加交流记录" busy={command.busy} onSubmit={(text, fileIds) =>
        void command.run(() => expertApi.questionAction(id, 'comments', { version, text, fileIds }))} />
    </Panel> : null}
    {ownerActions && allowed ? <Panel title="关闭与公开">
      <div className="flex flex-wrap gap-2">
        {status === 'ANSWERED' ? <Button disabled={command.busy} onClick={() => void action('close')}>确认问题已解决</Button> : null}
        <Button variant="outline" disabled={command.busy} onClick={() => showPublishing(!publishing)}>
          {publishing ? '收起公开表单' : '编辑公开文本'}
        </Button>
        {row.visibility === 'PUBLIC' ? <Button variant="outline" disabled={command.busy}
          onClick={() => void command.run(() => expertApi.publication(id, { version, visibility: 'PRIVATE' }))}>撤回公开</Button> : null}
      </div>
      {publishing ? <form className="flex flex-col gap-3" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const text = (name: string) => String(form.get(name) ?? '').trim()
        void command.run(() => expertApi.publication(id, {
          version, visibility: 'PUBLIC', title: text('title'), question: text('question'), answer: text('answer'),
        }))
      }}>
        <p className="text-sm text-muted-foreground">请单独填写可公开的文本。不要包含个人资料、敏感位置或私密内容。</p>
        <Field label="公开标题">{(key) => <Input id={key} name="title" required maxLength={240} />}</Field>
        <Field label="公开问题摘要">{(key) => <Textarea id={key} name="question" required maxLength={4000} />}</Field>
        <Field label="公开答复文本">{(key) => <Textarea id={key} name="answer" required maxLength={4000} />}</Field>
        <Button type="submit" className="self-start" disabled={command.busy}>发布公开文本</Button>
      </form> : null}
    </Panel> : null}
    <ErrorBox message={command.error} />
  </>
}

export function QuestionDetail({ prefix, scope }: { prefix: string; scope: QuestionScope }) {
  const { id } = useParams()
  const { state } = useLocation()
  const detail = useLoad(id ?? '', () => expertApi.question(longId(id)))
  const row = detail.data
  const owned = state?.scopedId === id
  const scoped = owned || scope === 'workbench' || Boolean(row?.chatMessageId || row?.observationId)
  return <Page prefix={prefix} title="问题详情">
    <ActionLink to={prefix + (scope === 'admin' ? '/admin/experts?tab=questions' : scope === 'workbench' ? '/expert/workbench' : '/expert/questions')}>返回问题列表</ActionLink>
    {detail.loading ? <Loading /> : <ErrorBox message={detail.error} retry={detail.refresh} />}
    {row ? <>
      <Panel title={row.title ?? '问题 #' + row.id} description={!row.body ? '接收分派后可查看完整问题。' : undefined}>
        <div className="flex flex-wrap items-center gap-2"><State value={row.status} /><Timestamp value={row.createdAt} />
          <span className="text-sm text-muted-foreground">{row.visibility === 'PUBLIC' ? '已设置公开' : '私密'}</span></div>
        {row.specialty ? <p className="[overflow-wrap:anywhere]">专业方向：{row.specialty}</p> : null}
        {row.body ? <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{row.body}</p> : null}
        {row.observationId ? <p className="text-sm">关联观察 #{row.observationId}</p> : null}
        {row.chatMessageId ? <p className="text-sm">原智能回答 #{row.chatMessageId}</p> : null}
        <Evidence files={row.files} />
        {scope === 'mine' && !scoped ? <p className="text-sm text-muted-foreground">可从「我的提问」打开本人问题并执行操作。</p> : null}
      </Panel>
      {row.assignments.length ? <Panel title="分派历史">{row.assignments.map((entry) => <div key={String(entry.id)} className="flex flex-wrap items-center gap-2">
        <span>专家 #{entry.expertId}</span><State value={entry.status} /><Timestamp value={entry.respondedAt ?? entry.assignedAt} />
        {entry.declineReason ? <span className="[overflow-wrap:anywhere]">{entry.declineReason}</span> : null}
      </div>)}</Panel> : null}
      {row.body ? <Panel title="交流与答复">{row.turns.length ? row.turns.map((entry) => <div className="flex flex-col gap-2 rounded-lg border p-3" key={String(entry.id)}>
        <div className="flex flex-wrap gap-2"><State value={entry.type} /><Timestamp value={entry.createdAt} /></div>
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.text}</p><Evidence files={entry.files} />
      </div>) : <NoHistory title="暂无交流记录" />}</Panel> : null}
      {scope === 'workbench' && row.body ? <p className="text-sm text-muted-foreground">证据仅显示当前账号已获授权的文件。</p> : null}
      <QuestionActions key={String(row.id) + ':' + row.version} row={row} scope={scope} scoped={scoped} refresh={detail.refresh} />
    </> : null}
  </Page>
}
