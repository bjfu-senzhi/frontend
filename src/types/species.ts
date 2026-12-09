/**
 * M2 生物分类树与物种图鉴相关类型。
 *
 * 后端接口前缀 /api/species、/api/taxa，统一返回 {code,message,data}。
 */

export type TaxonRank =
  | 'KINGDOM'
  | 'PHYLUM'
  | 'CLASS'
  | 'ORDER'
  | 'FAMILY'
  | 'GENUS'

export const TAXON_RANK_LABELS: Record<TaxonRank, string> = {
  KINGDOM: '界',
  PHYLUM: '门',
  CLASS: '纲',
  ORDER: '目',
  FAMILY: '科',
  GENUS: '属',
}

export interface SpeciesBrief {
  id: number
  taxonId: number
  cnName: string
  scientificName: string
  protectedLevel?: string | null
  status: number
}

export interface Taxon {
  id: number
  parentId: number | null
  name: string
  latinName?: string | null
  taxonRank: TaxonRank | string
  /** 后端计算字段：界/门/纲/目/科/属 */
  rankLabel?: string | null
  treeLevel?: number | null
  sortNo?: number | null
  description?: string | null
  /** 完整分类路径，如 动物界 > 脊索动物门 > ... > 物种属 */
  path?: string | null
  /** 该节点及其下级节点的物种总数 */
  speciesCount: number
  children?: Taxon[]
  /** 仅「属」级节点返回直接下属物种 */
  speciesList?: SpeciesBrief[]
}

export interface Species {
  id: number
  taxonId: number
  cnName: string
  scientificName: string
  alias?: string | null
  habitat?: string | null
  morphology?: string | null
  intro?: string | null
  source?: string | null
  imageFileId?: number | null
  protectedLevel?: string | null
  /** 1=已发布，0=草稿 */
  status: number
  viewCount: number
  favoriteCount: number
  favorited: boolean
  taxon?: Taxon | null
  createdAt?: string | null
  updatedAt?: string | null
}

export type RevisionStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface SpeciesRevision {
  id: number
  speciesId: number
  applicantId: number
  reason: string
  changesJson: string
  status: RevisionStatus
  reviewerId?: number | null
  reviewComment?: string | null
  createdAt?: string | null
  reviewedAt?: string | null
  speciesName?: string | null
  applicantName?: string | null
  reviewerName?: string | null
}

export interface SpeciesQuery {
  keyword?: string
  taxonId?: number
  status?: number
  page?: number
  pageSize?: number
}

export interface SpeciesSavePayload {
  taxonId: number
  cnName: string
  scientificName: string
  alias?: string | null
  protectedLevel?: string | null
  habitat?: string | null
  morphology?: string | null
  intro?: string | null
  source?: string | null
  status: number
}

export interface RevisionApplyPayload {
  speciesId: number
  reason: string
  changes: Record<string, string>
}

export const PROTECTED_LEVELS = ['无', '国家一级', '国家二级', '省级'] as const

export const REVISION_STATUS_LABELS: Record<RevisionStatus, string> = {
  PENDING: '待审核',
  APPROVED: '已通过',
  REJECTED: '已驳回',
}
