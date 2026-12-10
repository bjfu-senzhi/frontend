import { ApiError, request, toQuery } from '@/api/request'
import type { PageResult } from '@/types/common'
import type {
  Application, ApplicationInput, ApplicationSearch, ArchiveItem, ArchiveResult, Conclusion,
  EvidenceInput, LongId, Published, Question, QuestionInput, QuestionSearch, Review, ReviewInput,
  ReviewRound, ReviewSearch, ReviewSource, Search, Specialist, Version, Visibility, WorkbenchRow,
} from '@/types/expert'

export const expertMockEnabled = import.meta.env.DEV && import.meta.env.VITE_M6_MOCK === 'true'
const root = '/expert'
const q = root + '/questions'
const v = root + '/verifications'

export function longId(value: unknown, allowZero = false): LongId {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= (allowZero ? 0 : 1)) return value
  if (typeof value === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(value) &&
    (allowZero || value !== '0') && BigInt(value) <= 9223372036854775807n) return value
  throw new ApiError('编号超出可安全处理的范围，或编号无效。', 400, 400)
}

function validateLongFields(data: unknown): void {
  if (Array.isArray(data)) { data.forEach(validateLongFields); return }
  if (data === null || typeof data !== 'object') return
  for (const [key, value] of Object.entries(data)) {
    if (value != null && (/^(id|version|roundNo)$/.test(key) || /Id$/.test(key))) longId(value, key === 'version')
    else validateLongFields(value)
  }
}

async function call<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const data = expertMockEnabled
    ? await (await import('@/pages/expert/mock')).expertMock<T>(path, method, body)
    : await request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })
  validateLongFields(data)
  return data
}

async function create(path: string, body: object) { return longId(await call<unknown>(path, 'POST', body)) }
const byId = (path: string, id: LongId) => path + '/' + encodeURIComponent(String(longId(id)))
const paging = (params: Search) => toQuery({ page: params.page, pageSize: params.pageSize, keyword: params.keyword })
const qp = (params: QuestionSearch) => toQuery({ ...params })
const vp = (params: ReviewSearch) => toQuery({ ...params })
type QuestionAction = 'accept' | 'decline' | 'request-supplement' | 'supplement' | 'answer' | 'comments' | 'close' | 'archive'

export const expertApi = {
  currentApplication: () => call<Application | null>(root + '/applications/me'),
  applicationHistory: () => call<Application[]>(root + '/applications/me/history'),
  application: (id: LongId) => call<Application>(byId(root + '/applications', id)),
  apply: (body: ApplicationInput) => create(root + '/applications', body),
  applications: (params: ApplicationSearch) => call<PageResult<Application>>(root + '/admin/applications' + toQuery({ ...params })),
  reviewApplication: (id: LongId, body: { decision: 'APPROVED' | 'REJECTED'; note?: string }) =>
    call<void>(byId(root + '/admin/applications', id) + '/review', 'POST', body),
  specialists: (params: Search) => call<PageResult<Specialist>>(root + '/specialists' + paging(params)),
  createQuestion: (body: QuestionInput) => create(q, body),
  transfer: (body: { sessionId: LongId; messageId: LongId; background: string }) => create(q + '/ai-transfer', body),
  questions: (scope: 'mine' | 'admin' | 'workbench/history', params: QuestionSearch) =>
    call<PageResult<Question>>(q + '/' + scope + qp(params)),
  questionWorkbench: (params: QuestionSearch) => call<PageResult<WorkbenchRow>>(q + '/workbench' + qp(params)),
  publishedList: (params: QuestionSearch) => call<PageResult<Published>>(q + '/public' + qp(params)),
  published: (id: LongId) => call<Published>(byId(q + '/public', id)),
  question: (id: LongId) => call<Question>(byId(q, id)),
  assignQuestion: (id: LongId, version: Version, expertId: LongId) =>
    call<void>(byId(q, id) + '/assign', 'POST', { version, expertId }),
  questionAction: (id: LongId, action: QuestionAction, body: { version: Version; text?: string; fileIds?: LongId[]; reason?: string }) =>
    call<void | LongId>(byId(q, id) + '/' + action, 'POST', body),
  publication: (id: LongId, body: { version: Version; visibility: Visibility; title?: string; question?: string; answer?: string }) =>
    call<void>(byId(q, id) + '/publication', 'PUT', body),
  archiveBatch: (items: ArchiveItem[]) => call<ArchiveResult>(q + '/batch-archive', 'POST', { items }),
  createReview: (body: ReviewInput) => create(v, body),
  reviews: (scope: 'mine' | 'admin' | 'workbench', params: ReviewSearch) => call<PageResult<Review>>(v + '/' + scope + vp(params)),
  review: (id: LongId) => call<Review>(byId(v, id)),
  history: (id: LongId) => call<ReviewRound[]>(byId(v, id) + '/history'),
  bySource: (source: 'identification' | 'observation', id: LongId) => call<Review[]>(byId(v + '/by-' + source, id)),
  source: (id: LongId, params: { taskId?: LongId; unitId?: LongId }) =>
    call<ReviewSource>(byId(v, id) + '/source' + toQuery({ ...params })),
  assignReview: (id: LongId, version: Version, expertId: LongId) => call<void>(byId(v, id) + '/assign', 'POST', { version, expertId }),
  decide: (id: LongId, body: { version: Version; conclusion: Conclusion; opinion: string; speciesId?: LongId }) =>
    create(byId(v, id) + '/decisions', body),
  supplementReview: (id: LongId, body: EvidenceInput) => call<void>(byId(v, id) + '/supplement', 'POST', body),
  species: async (params: Search) => {
    const data = await request<PageResult<{ id: LongId; cnName: string; scientificName?: string }>>('/species' + toQuery({ ...params, status: 1 }))
    validateLongFields(data)
    return data
  },
}

export function expertError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 409 && /additive expert grant/i.test(error.message)) return '审批未完成。M1 尚未提供安全的专家授权接口，申请仍待审核。'
    if (error.code === 409) return '操作冲突，请确认最新状态后重试。' + (error.message ? ' ' + error.message : '')
    if (error.code === 401) return '登录已过期，请重新登录。'
    if (error.code === 403) return '当前账号没有执行此操作的权限。'
    if (error.code === 404) return '记录不存在或当前账号无权查看。'
    return error.message
  }
  return error instanceof TypeError ? '网络连接失败，请稍后重试。' : '操作未完成，请重试。'
}
