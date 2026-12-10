import { ApiError, request, toQuery } from '@/api/request'
import type { GraphData, QaAnswer, QaMessage, QaSession, SpeciesOption } from '@/types/kgQa'

/**
 * M3 接口封装：知识关系图谱 + 知道问答
 *
 * 统一走 M1 的 src/api/request.ts：
 * - 自动携带 HttpSession 凭证（credentials: include）
 * - 自动拆 { code, message, data } 信封，非 200 抛 ApiError
 * - 401/403 自动派发 auth 事件，由 Guard 统一处理
 *
 * 注意：request 内部会拼 `/api` 前缀，所以这里 path 不写 /api。
 */

// ---------------- 知识关系图谱 ----------------

/**
 * 物种下拉选项（仅含有知识实体的物种）
 *
 * 后端 KnowledgeGraphController 目前只提供 /graph/** 三个接口，
 * /kg/species-options 尚未实现（联调返回 404）；这里优先按契约调用，
 * 404 时回退到全局图谱中的 SPECIES 节点——它天然就是「有知识实体的物种」，
 * 且自带 entityId / refId / label，可直接映射为下拉选项。
 */
export async function listSpeciesOptions(): Promise<SpeciesOption[]> {
  try {
    return await request<SpeciesOption[]>('/kg/species-options')
  } catch (error) {
    const notImplemented =
      error instanceof ApiError && (error.status === 404 || error.code === 404)
    if (!notImplemented) throw error
  }

  const graph = await request<GraphData>('/kg/graph/global')
  return graph.nodes
    .filter((node) => node.entityType === 'SPECIES')
    .map((node) => ({
      entityId: node.entityId,
      speciesId: node.refId ?? node.entityId,
      name: node.label,
    }))
}

/** 以物种为中心的一跳图谱，speciesId 为 bio_species.id */
export function getGraphBySpecies(speciesId: number): Promise<GraphData> {
  return request<GraphData>(`/kg/graph/species/${speciesId}`)
}

/** 以任意知识实体为中心，用于点击生境/分类节点下钻 */
export function getGraphByEntity(entityId: number): Promise<GraphData> {
  return request<GraphData>(`/kg/graph/entity${toQuery({ entityId })}`)
}

/** 全局图谱 */
export function getGlobalGraph(): Promise<GraphData> {
  return request<GraphData>('/kg/graph/global')
}

// ---------------- 知道问答 ----------------

/** 提问；sessionId 为空则新建会话 */
export function askQuestion(question: string, sessionId?: number | null): Promise<QaAnswer> {
  return request<QaAnswer>('/qa/ask', {
    method: 'POST',
    body: JSON.stringify({ question, sessionId: sessionId ?? null }),
  })
}

/** 我的会话列表 */
export function listSessions(): Promise<QaSession[]> {
  return request<QaSession[]>('/qa/sessions')
}

/** 某会话的历史消息（含引用） */
export function listMessages(sessionId: number): Promise<QaMessage[]> {
  return request<QaMessage[]>(`/qa/messages${toQuery({ sessionId })}`)
}

/** 删除会话（逻辑删除） */
export function deleteSession(id: number): Promise<void> {
  return request<void>(`/qa/sessions/${id}`, { method: 'DELETE' })
}

/** 转交专家：携带原回答与补充背景 */
export function transferToExpert(messageId: number, background: string): Promise<QaAnswer> {
  return request<QaAnswer>(`/qa/messages/${messageId}/transfer`, {
    method: 'POST',
    body: JSON.stringify({ background }),
  })
}
