import { request, toQuery } from '@/api/request'
import type {
  BatchDeleteRequest,
  BatchDeleteResult,
  PageResult,
} from '@/types/common'
import type {
  SampleCreatePayload,
  SampleQuery,
  SampleStatsVO,
  SampleVO,
} from '@/types/sample'

export function createSample(payload: SampleCreatePayload) {
  return request<number>('/samples', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listSamples(query: SampleQuery) {
  return request<PageResult<SampleVO>>(`/samples${toQuery({ ...query })}`)
}

export function getSample(id: number) {
  return request<SampleVO>(`/samples/${id}`)
}

export function deleteSample(id: number) {
  return request<void>(`/samples/${id}`, { method: 'DELETE' })
}

export function batchDeleteSamples(ids: number[], reason?: string) {
  const payload: BatchDeleteRequest = { ids, reason }
  return request<BatchDeleteResult>('/samples/batch-delete', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getSampleStats(speciesIds?: number[]) {
  const speciesIdText =
    speciesIds && speciesIds.length > 0 ? speciesIds.join(',') : undefined
  return request<SampleStatsVO>(`/samples/stats${toQuery({ speciesIds: speciesIdText })}`)
}
