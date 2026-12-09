import { request, toQuery } from '@/api/request'
import type { BatchDeleteResult, PageResult } from '@/types/common'
import type {
  RevisionApplyPayload,
  Species,
  SpeciesQuery,
  SpeciesRevision,
  SpeciesSavePayload,
  Taxon,
} from '@/types/species'

/** 分类树（界→门→纲→目→科→属，含下级物种与路径） */
export function getTaxonTree() {
  return request<Taxon[]>('/taxa/tree')
}

/** 扁平分类节点列表（用于筛选下拉） */
export function listTaxa() {
  return request<Taxon[]>('/taxa')
}

export function getTaxon(id: number) {
  return request<Taxon>(`/taxa/${id}`)
}

/** 物种列表分页（支持 keyword/taxonId/status） */
export function listSpecies(query: SpeciesQuery) {
  return request<PageResult<Species>>(`/species${toQuery({ ...query })}`)
}

export function getSpecies(id: number) {
  return request<Species>(`/species/${id}`)
}

/** 可选的「属」级分类（新增/编辑物种时选择） */
export function listGenusOptions() {
  return request<Taxon[]>('/species/taxa/options')
}

export function createSpecies(payload: SpeciesSavePayload) {
  return request<number>('/species', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateSpecies(id: number, payload: SpeciesSavePayload) {
  return request<void>(`/species/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteSpecies(id: number) {
  return request<void>(`/species/${id}`, { method: 'DELETE' })
}

export function batchDeleteSpecies(ids: number[], reason?: string) {
  return request<BatchDeleteResult>('/species/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ ids, reason }),
  })
}

/** 收藏/取消收藏，返回最新收藏状态 */
export function toggleFavorite(id: number) {
  return request<boolean>(`/species/${id}/favorite`, { method: 'POST' })
}

export function listMyFavorites() {
  return request<Species[]>('/species/favorites/mine')
}

/** 某物种的全部修订记录（详情页展示） */
export function listSpeciesRevisions(id: number) {
  return request<SpeciesRevision[]>(`/species/${id}/revisions`)
}

/** 提交资料修订申请（普通用户/专家） */
export function applyRevision(payload: RevisionApplyPayload) {
  return request<void>('/species/revisions', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** 修订审核列表（管理员/专家） */
export function listRevisions(params: {
  status?: string
  page?: number
  pageSize?: number
}) {
  return request<PageResult<SpeciesRevision>>(
    `/species/revisions${toQuery({ ...params })}`,
  )
}

export function reviewRevision(
  id: number,
  payload: { approve: boolean; comment?: string },
) {
  return request<void>(`/species/revisions/${id}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
