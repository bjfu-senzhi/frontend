/** M3 知识图谱 / 知道问答 —— 类型定义（与 docs/m3-kg-qa-api.md 一一对应） */

/** 统一响应结构 { code, message, data } */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

/** 图谱节点 */
export interface GraphNode {
  /** 唯一键：类型-实体ID，如 SPECIES-5 */
  id: string
  label: string
  /** SPECIES / HABITAT / FOOD / CATEGORY / OBSERVATION / KNOWLEDGE */
  entityType: string
  entityId: number
  /** 物种类型时指向 bio_species.id */
  refId?: number | null
  size?: number
}

/** 图谱边：一条三元组 */
export interface GraphEdge {
  source: string
  target: string
  predicate: string
  label: string
  weight?: number
}

/** 图谱数据 */
export interface GraphData {
  centerEntityId?: number | null
  centerName?: string | null
  nodes: GraphNode[]
  edges: GraphEdge[]
  nodeCount: number
  edgeCount: number
}

/** 回答引用 */
export interface QaRef {
  refType: string
  refId: number
  refTitle: string
  refUrl?: string
}

/** 一次问答的结果 */
export interface QaAnswer {
  sessionId: number
  userMsgId?: number
  answerMsgId: number
  question?: string
  answer: string
  /** MATCHED 命中知识库 / NO_MATCH 未命中 / TRANSFER 已转专家 */
  answerMode: string
  /** 是否为模板/模拟回答，前端必须展示模拟标识 */
  mock: boolean
  refs: QaRef[]
  suggestions?: string[]
}

/** 会话 */
export interface QaSession {
  id: number
  title: string
  createdAt?: string
  updatedAt?: string
}

/** 历史消息 */
export interface QaMessage {
  id: number
  role: string
  content: string
  answerMode?: string | null
  mock?: boolean
  createdAt?: string
  refs: QaRef[]
}

/** 物种下拉选项 */
export interface SpeciesOption {
  entityId: number
  speciesId?: number | null
  name: string
}
