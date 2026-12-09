import { getCurrentUser } from '@/api/auth'
import { ApiError } from '@/api/request'
import type { CurrentUserVO } from '@/types/auth'
import type { PageResult } from '@/types/common'
import {
  questionStates, type Application, type ApplicationStatus, type ArchiveItem, type ArchiveResult,
  type Conclusion, type FileSummary, type LongId, type Published, type Question, type Review, type Specialist, type TurnType,
} from '@/types/expert'

// These fixtures model M6 only. Protected calls still use the real session.
const ownerName = 'user_demo'
const botany = 'expert_botany'
const zoology = 'expert_zoology'
const stamp = '2026-12-01T10:00:00'
const directory: Array<Specialist & { username: string }> = [
  { expertId: 101, displayName: '植物形态专家（模拟）', specialty: '植物形态', username: botany },
  { expertId: 102, displayName: '鸟类声音专家（模拟）', specialty: '鸟类声音', username: zoology },
]
const date = () => new Date().toISOString()
let sequence = 900
const next = () => ++sequence
type MockQuestion = { owner: string; row: Question; publication?: Published; archived?: boolean; transferKey?: string }
type MockReview = { owner: string; row: Review; sourceId: LongId; taskId?: LongId }
type MockApplication = { owner: string; row: Application }
const questions: MockQuestion[] = Array.from({ length: 18 }, (_, index) => {
  const status = questionStates[index % questionStates.length]
  const row: Question = {
    id: '9007199254741' + String(100 + index), title: '模拟提问 ' + (index + 1) + ' · 林间观察',
    body: '请问记录时应关注哪些特征？', specialty: '植物形态', status, version: 0,
    visibility: index === 4 || index === 5 ? 'PUBLIC' : 'PRIVATE', createdAt: stamp,
    closedAt: status === 'CLOSED' ? stamp : undefined, files: [], turns: [],
    assignments: status === 'PENDING_ASSIGNMENT' ? [] : [{
      id: 200 + index, expertId: 101, assignedAt: stamp,
      status: status === 'PENDING_ACCEPTANCE' ? 'OFFERED' : status === 'CLOSED' ? 'COMPLETED' : 'ACCEPTED',
    }],
  }
  if (status === 'PENDING_SUPPLEMENT') row.turns.push({ id: 300 + index, type: 'SUPPLEMENT_REQUEST', text: '请补充叶背照片。', createdAt: stamp, files: [] })
  if (status === 'ANSWERED' || status === 'CLOSED') row.turns.push({ id: 300 + index, type: 'ANSWER', text: '建议记录叶脉、叶缘和叶背。', createdAt: stamp, files: [] })
  const publication = row.visibility === 'PUBLIC'
    ? { id: row.id, title: row.title!, body: '怎样记录树叶形态？', answerBody: '建议对照观察叶脉、叶缘和叶背。', createdAt: stamp, closedAt: row.closedAt }
    : undefined
  return { owner: ownerName, row, publication }
})
const applications: MockApplication[] = [
  { owner: ownerName, row: { id: 401, expertId: 103, specialty: '湿地植物', bio: '开展湿地样线调查。', status: 'REJECTED',
    submittedAt: stamp, reviewedAt: stamp, reviewNote: '请补充近期研究或鉴定经历。', files: [] } },
  { owner: botany, row: { id: 402, expertId: 101, specialty: '植物形态', bio: '开展分类鉴定工作。', status: 'APPROVED',
    submittedAt: stamp, reviewedAt: stamp, files: [] } },
  { owner: zoology, row: { id: 403, expertId: 102, specialty: '鸟类声音', bio: '开展声纹调查。', status: 'APPROVED',
    submittedAt: stamp, reviewedAt: stamp, files: [] } },
]
const reviews: MockReview[] = [{
  owner: ownerName, sourceId: 502, taskId: 501, row: {
    id: 601, expertId: 101, status: 'PENDING_REVIEW', version: 0, note: '模拟复核 · 请协助核实候选物种。',
    sourceType: 'IDENTIFICATION', createdAt: stamp, files: [], rounds: [],
  },
}]

type MockBody = {
  id?: LongId; expertId?: LongId; version?: LongId; fileIds?: LongId[]; items?: ArchiveItem[]
  title?: string; body?: string; specialty?: string; bio?: string; note?: string; text?: string
  decision?: 'APPROVED' | 'REJECTED'; reason?: string; visibility?: 'PRIVATE' | 'PUBLIC'
  question?: string; answer?: string; background?: string; sessionId?: LongId; messageId?: LongId; chatMessageId?: LongId
  observationId?: LongId; identifyTaskId?: LongId; identifyResultId?: LongId
  conclusion?: Conclusion; speciesId?: LongId; opinion?: string
}
const fail = (code: number, message: string): never => { throw new ApiError(message, code, code) }
function checked<T>(value: T | undefined): T {
  if (value === undefined) return fail(404, '模拟记录不存在')
  return value
}
const same = (left: LongId | null | undefined, right: LongId | null | undefined) => left != null && right != null && String(left) === String(right)
const isAdmin = (user: CurrentUserVO) => user.superAdmin || user.roles.includes('SYS_ADMIN') || user.roles.includes('SUPER_ADMIN')
const adminOnly = (user: CurrentUserVO) => { if (!isAdmin(user)) fail(403, '模拟管理员权限不足') }
const specialistId = (user: CurrentUserVO) => user.roles.includes('EXPERT') ? directory.find((row) => row.username === user.username)?.expertId : undefined
const specialistOnly = (user: CurrentUserVO) => {
  const id = specialistId(user)
  if (id === undefined) return fail(403, '此账号没有模拟专家档案')
  return id
}
const verifyVersion = (row: { version: LongId }, version: LongId | undefined) => {
  if (!same(row.version, version)) fail(409, '模拟状态已发生变化')
}
const bump = (row: { version: LongId }) => { row.version = Number(row.version) + 1 }
const evidence = (ids: LongId[] = []): FileSummary[] => ids.map((id) => ({ id, name: '私密附件 #' + id }))
const keyword = (query: URLSearchParams, ...values: Array<string | null | undefined>) =>
  values.join(' ').toLowerCase().includes((query.get('keyword') ?? '').toLowerCase().trim())
function page<T>(all: T[], query: URLSearchParams): PageResult<T> {
  const pageSize = Math.max(1, Math.min(100, Number(query.get('pageSize')) || 10))
  const totalPages = Math.ceil(all.length / pageSize)
  const page = Math.max(1, Math.min(totalPages || 1, Number(query.get('page')) || 1))
  return { records: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, totalPages, page, pageSize }
}
const findQuestion = (id: LongId) => checked(questions.find((entry) => !entry.archived && same(entry.row.id, id)))
const findReview = (id: LongId) => checked(reviews.find((entry) => same(entry.row.id, id)))
const findApplication = (id: LongId) => checked(applications.find((entry) => same(entry.row.id, id)))
function archive(entry: MockQuestion, user: CurrentUserVO, version?: LongId) {
  if (entry.owner !== user.username && !isAdmin(user)) fail(404, '超出模拟归档范围')
  verifyVersion(entry.row, version)
  if (entry.row.status !== 'CLOSED') fail(409, '仅已关闭的问题可以归档')
  entry.archived = true
  bump(entry.row)
}

function applicationRoutes(parts: string[], query: URLSearchParams, method: string, input: MockBody, user: CurrentUserVO): unknown {
  const [first, second, third, fourth] = parts
  const mine = applications.filter((entry) => entry.owner === user.username).reverse()
  if (first === 'specialists') return page(directory.filter((row) => keyword(query, row.displayName, row.specialty))
    .map(({ expertId, displayName, specialty }) => ({ expertId, displayName, specialty })), query)
  if (first === 'admin') {
    adminOnly(user)
    if (method === 'GET') return page(applications.filter(({ row, owner }) =>
      row.status === (query.get('applicationStatus') ?? 'PENDING_REVIEW') && keyword(query, row.specialty, row.bio, owner))
      .map(({ row }) => row).reverse(), query)
    if (fourth === 'review') {
      const { row } = findApplication(third)
      if (row.status !== 'PENDING_REVIEW') fail(409, '申请已经审核')
      if (!input.decision || (input.decision === 'REJECTED' && !input.note?.trim())) fail(400, '请填写审核决定及理由')
      row.status = input.decision as ApplicationStatus
      row.reviewNote = input.note
      row.reviewedAt = date()
      return
    }
  }
  if (second === 'me') return third === 'history' ? mine.map(({ row }) => row) : mine[0]?.row ?? null
  if (method === 'GET' && second) {
    const entry = findApplication(second)
    if (entry.owner !== user.username && !isAdmin(user)) fail(404, '超出模拟申请范围')
    return entry.row
  }
  if (method === 'POST' && !second) {
    if (mine[0] && mine[0].row.status !== 'REJECTED') fail(409, '当前申请状态不允许重新提交')
    if (!input.specialty || !input.bio || !input.fileIds?.length) fail(400, '请完整填写申请并添加证明')
    const id = next()
    applications.push({ owner: user.username, row: { id, expertId: mine[0]?.row.expertId ?? next(),
      specialty: input.specialty!, bio: input.bio!, submittedAt: date(), status: 'PENDING_REVIEW', files: evidence(input.fileIds) } })
    return id
  }
  return fail(404, '没有对应的模拟认证接口')
}

function questionWrite(entry: MockQuestion, action: string, input: MockBody, user: CurrentUserVO) {
  const { row } = entry
  const own = entry.owner === user.username
  const active = row.assignments.find((item) => item.status === 'OFFERED' || item.status === 'ACCEPTED')
  const assigned = same(active?.expertId, specialistId(user))
  if (action === 'archive') return archive(entry, user, input.version)
  verifyVersion(row, input.version)
  function state(expected: Question['status']) { if (row.status !== expected) fail(409, '模拟问题状态不允许此操作') }
  function requireOwner() { if (!own) fail(403, '仅提问人可以执行此操作') }
  function requireAssigned() { if (!assigned) fail(403, '仅当前模拟专家可以执行此操作') }
  function turn(type: TurnType) {
    const text = input.text?.trim() || (type === 'SUPPLEMENT' && input.fileIds?.length ? '已补充附件。' : '')
    if (!text) fail(400, '请填写内容')
    const id = next()
    row.turns.push({ id, type, text, createdAt: date(), files: evidence(input.fileIds) })
    return id
  }
  let replyId: number | undefined
  switch (action) {
    case 'assign': {
      adminOnly(user)
      state('PENDING_ASSIGNMENT')
      const selected = checked(directory.find((expert) => same(expert.expertId, input.expertId)))
      if (selected.username === entry.owner) fail(409, '不能将问题分派给提问人本人')
      row.assignments.push({ id: next(), expertId: selected.expertId, status: 'OFFERED', assignedAt: date() })
      row.status = 'PENDING_ACCEPTANCE'
      break
    }
    case 'accept':
    case 'decline': {
      requireAssigned()
      state('PENDING_ACCEPTANCE')
      const offer = checked(active)
      if (action === 'decline' && !input.reason?.trim()) fail(400, '请填写拒接原因')
      offer.status = action === 'accept' ? 'ACCEPTED' : 'DECLINED'
      offer.respondedAt = date()
      offer.declineReason = input.reason
      row.status = action === 'accept' ? 'PROCESSING' : 'PENDING_ASSIGNMENT'
      break
    }
    case 'request-supplement':
      requireAssigned(); state('PROCESSING')
      replyId = turn('SUPPLEMENT_REQUEST'); row.status = 'PENDING_SUPPLEMENT'
      break
    case 'supplement':
      requireOwner(); state('PENDING_SUPPLEMENT')
      replyId = turn('SUPPLEMENT'); row.status = 'PROCESSING'
      break
    case 'answer':
      requireAssigned(); state('PROCESSING')
      replyId = turn('ANSWER'); row.status = 'ANSWERED'
      break
    case 'comments':
      if (!own && !assigned) fail(403, '仅问答参与者可以留言')
      state('PROCESSING'); replyId = turn('COMMENT')
      break
    case 'close':
      requireOwner(); state('ANSWERED')
      row.status = 'CLOSED'
      row.closedAt = date()
      if (entry.publication) entry.publication.closedAt = row.closedAt
      if (active) { active.status = 'COMPLETED'; active.completedAt = row.closedAt }
      break
    case 'publication':
      requireOwner()
      if (row.status !== 'ANSWERED' && row.status !== 'CLOSED') fail(409, '问题需已答复或关闭')
      if (input.visibility === 'PUBLIC') {
        if (!input.title || !input.question || !input.answer) fail(400, '请提供脱敏内容')
        entry.publication = { id: row.id, title: input.title!, body: input.question!, answerBody: input.answer!, createdAt: row.createdAt, closedAt: row.closedAt }
      } else {
        entry.publication = undefined
      }
      row.visibility = input.visibility ?? 'PRIVATE'
      break
    default: return fail(404, '没有对应的模拟问答操作')
  }
  bump(row)
  return replyId
}

function questionRoutes(parts: string[], query: URLSearchParams, method: string, input: MockBody, user: CurrentUserVO): unknown {
  const [, id, action] = parts
  if (method === 'POST' && (!id || id === 'ai-transfer')) {
    if ((!id && (!input.title || !input.body)) || (id && (!input.sessionId || !input.messageId || !input.background))) fail(400, '请提供完整的问题来源')
    const transferKey = id && String(input.sessionId) + ':' + input.messageId
    const existing = transferKey && questions.find((entry) => !entry.archived && entry.owner === user.username && entry.transferKey === transferKey)
    if (existing) return existing.row.id
    const questionId = next()
    questions.unshift({ owner: user.username, transferKey, row: {
      id: questionId, title: input.title ?? '模拟智能问答转专家', body: input.body ?? input.background ?? '',
      specialty: input.specialty ?? null, observationId: input.observationId, chatMessageId: input.chatMessageId ?? input.messageId,
      status: 'PENDING_ASSIGNMENT', visibility: 'PRIVATE', version: 0, createdAt: date(), files: evidence(input.fileIds), turns: [], assignments: [],
    } })
    return questionId
  }
  if (id === 'batch-archive') {
    const result: ArchiveResult = { successCount: 0, failCount: 0, failures: [] }
    for (const item of input.items ?? []) {
      try { archive(findQuestion(item.id), user, item.version); result.successCount++ }
      catch (error) {
        if (!(error instanceof ApiError)) throw error
        result.failCount++
        result.failures.push({ id: item.id, reason: error.message })
      }
    }
    return result
  }
  if (id === 'mine' || id === 'admin' || id === 'workbench') {
    if (id === 'admin') adminOnly(user)
    const expert = id === 'workbench' ? specialistOnly(user) : undefined
    const status = query.get('status')
    const visible = questions.filter(({ row, owner, archived }) => !archived
      && (id !== 'mine' || owner === user.username) && (!status || row.status === status)
      && keyword(query, row.title, row.body, row.specialty))
    if (id === 'workbench') {
      if (action === 'history') return page(visible.filter(({ row }) => row.status === 'CLOSED'
        && row.assignments.some((offer) => same(offer.expertId, expert) && offer.status === 'COMPLETED')).map(({ row }) => row), query)
      return page(visible.flatMap(({ row }) => row.status === 'CLOSED' ? [] : row.assignments.filter((offer) =>
        same(offer.expertId, expert) && (offer.status === 'OFFERED' || offer.status === 'ACCEPTED')).map((offer) => ({
        questionId: row.id, questionStatus: row.status, assignmentId: offer.id, assignmentStatus: offer.status,
        requestedSpecialty: row.specialty, assignedAt: offer.assignedAt,
      }))), query)
    }
    return page(visible.map(({ row }) => ({ ...row, assignments: [], turns: [], files: [] })), query)
  }
  const entry = findQuestion(id)
  if (method !== 'GET') return questionWrite(entry, action, input, user)
  if (isAdmin(user)) return entry.row
  if (entry.owner === user.username) return { ...entry.row,
    assignments: entry.row.assignments.map((offer) => ({ ...offer, declineReason: null })) }
  const ownOffer = entry.row.assignments.find((offer) => same(offer.expertId, specialistId(user)) && offer.status !== 'DECLINED')
  if (!ownOffer) return fail(404, '超出模拟问答范围')
  if (ownOffer.status === 'OFFERED') return { ...entry.row, title: null, body: null, observationId: null,
    chatMessageId: null, files: [], turns: [], assignments: [ownOffer] }
  return { ...entry.row, assignments: [ownOffer] }
}

function reviewRoutes(parts: string[], query: URLSearchParams, method: string, input: MockBody, user: CurrentUserVO): unknown {
  const [, id, action] = parts
  if (!id && method === 'POST') {
    const sourceId = input.observationId ?? input.identifyResultId
    if (!sourceId || !input.note || (!input.observationId && !input.identifyTaskId)) return fail(400, '请提供复核来源及说明')
    const sourceType = input.observationId ? 'OBSERVATION' : 'IDENTIFICATION'
    if (reviews.some((entry) => entry.owner === user.username && same(entry.sourceId, sourceId)
      && entry.row.sourceType === sourceType && entry.row.status !== 'COMPLETED')) fail(409, '同一来源已有进行中的复核')
    const reviewId = next()
    reviews.unshift({ owner: user.username, sourceId, taskId: input.identifyTaskId, row: {
      id: reviewId, note: input.note, version: 0, status: 'PENDING_REVIEW',
      sourceType, createdAt: date(), files: evidence(input.fileIds), rounds: [],
    } })
    return reviewId
  }
  if (id === 'admin' || id === 'mine' || id === 'workbench') {
    if (id === 'admin') adminOnly(user)
    const expert = id === 'workbench' ? specialistOnly(user) : undefined
    const status = query.get('verificationStatus') ?? (id === 'workbench' ? 'PENDING_REVIEW' : null)
    return page(reviews.filter(({ row, owner }) => (!status || status === row.status)
      && (id !== 'mine' || owner === user.username) && (id !== 'workbench' || same(row.expertId, expert))
      && keyword(query, row.note)).map(({ row }) => row), query)
  }
  if (id === 'by-identification' || id === 'by-observation') {
    const type = id === 'by-identification' ? 'IDENTIFICATION' : 'OBSERVATION'
    return reviews.filter(({ owner, sourceId, row }) => owner === user.username && same(sourceId, action) && row.sourceType === type).map(({ row }) => row)
  }
  const entry = findReview(id)
  const { row } = entry
  const own = entry.owner === user.username
  const assigned = same(row.expertId, specialistId(user))
  if (!own && !assigned && !isAdmin(user)) fail(404, '超出模拟复核范围')
  if (method === 'GET') {
    if (action === 'history') return row.rounds
    if (action === 'source') {
      if (!own) fail(404, '仅申请人可查看模拟原始来源')
      if (row.sourceType === 'OBSERVATION') {
        if (!query.has('unitId')) fail(400, '请输入观察单位编号')
        return { id: entry.sourceId, kind: 'OBSERVATION' }
      }
      return { id: entry.sourceId, taskId: entry.taskId, kind: 'PLANT', speciesName: '模拟候选 · 银杏', score: 82, mock: true }
    }
    if (!action) return row
  }
  verifyVersion(row, input.version)
  if (action === 'assign') {
    adminOnly(user)
    if (row.status !== 'PENDING_REVIEW') fail(409, '复核状态不允许分派')
    const selected = checked(directory.find((expert) => same(expert.expertId, input.expertId)))
    if (selected.username === entry.owner) fail(409, '不能将复核分派给申请人本人')
    row.expertId = selected.expertId
  } else if (action === 'decisions') {
    if (!assigned) fail(403, '仅当前模拟专家可提交结论')
    if (row.status !== 'PENDING_REVIEW') fail(409, '复核状态不允许鉴定')
    if (!input.conclusion || !input.opinion?.trim()) fail(400, '请填写鉴定结论与意见')
    const roundId = next()
    const opinion = input.opinion!
    row.rounds.push({ id: roundId, roundNo: row.rounds.length + 1, conclusion: input.conclusion!, opinion,
      speciesId: input.speciesId, expertId: specialistOnly(user), reviewedAt: date(), files: [] })
    row.status = input.conclusion === 'NEEDS_SUPPLEMENT' ? 'PENDING_SUPPLEMENT' : 'COMPLETED'
    bump(row)
    return roundId
  } else if (action === 'supplement') {
    if (!own) fail(403, '仅申请人可以补充材料')
    if (row.status !== 'PENDING_SUPPLEMENT') fail(409, '复核状态不允许补材')
    const supplement = input.text?.trim() || (input.fileIds?.length ? '已补充附件。' : '')
    if (!supplement) fail(400, '请填写补充说明')
    const last = checked(row.rounds.at(-1))
    last.supplement = supplement
    last.supplementedAt = date()
    last.files = evidence(input.fileIds)
    row.status = 'PENDING_REVIEW'
  } else return fail(404, '没有对应的模拟复核操作')
  bump(row)
}

export async function expertMock<T>(path: string, method: string, input: MockBody = {}): Promise<T> {
  const { pathname, searchParams } = new URL(path, window.location.origin)
  const parts = pathname.split('/').filter(Boolean).slice(1)
  let result: unknown
  if (parts[0] === 'questions' && parts[1] === 'public') {
    const published = questions.filter((entry) => !entry.archived && entry.publication
      && (!searchParams.has('status') || searchParams.get('status') === entry.row.status))
      .flatMap((entry) => entry.publication ? [entry.publication] : [])
    result = parts[2] ? checked(published.find((item) => same(item.id, parts[2])))
      : page(published.filter((item) => keyword(searchParams, item.title, item.body, item.answerBody)), searchParams)
  } else {
    const user = await getCurrentUser()
    if (parts[0] === 'questions') result = questionRoutes(parts, searchParams, method, input, user)
    else if (parts[0] === 'verifications') result = reviewRoutes(parts, searchParams, method, input, user)
    else result = applicationRoutes(parts, searchParams, method, input, user)
  }
  return structuredClone(result) as T
}
