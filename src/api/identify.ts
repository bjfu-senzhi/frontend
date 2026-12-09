import { request, toQuery } from '@/api/request'
import type { PageResult } from '@/types/common'
import type {
  IdentifyCreatePayload,
  IdentifyTaskQuery,
  IdentifyTaskVO,
} from '@/types/identify'

export function createIdentifyTask(payload: IdentifyCreatePayload) {
  return request<number>('/identify/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getIdentifyTask(id: number) {
  return request<IdentifyTaskVO>(`/identify/tasks/${id}`)
}

export function listIdentifyTasks(query: IdentifyTaskQuery) {
  return request<PageResult<IdentifyTaskVO>>(
    `/identify/tasks${toQuery({ ...query })}`,
  )
}

export function retryIdentifyTask(id: number) {
  return request<IdentifyTaskVO>(`/identify/tasks/${id}/retry`, {
    method: 'POST',
  })
}
