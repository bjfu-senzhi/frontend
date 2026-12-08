import { request, toQuery } from '@/api/request'
import type { PageResult, BatchDeleteRequest, BatchDeleteResult } from '@/types/common'
import type {
  GpsCheckRequest,
  GpsCheckVO,
  GpsCheckQuery,
  ObservationCreateRequest,
  ObservationVO,
  ObservationQuery,
  DroneSortieRequest,
  DroneSortieVO,
} from '@/types/fieldExec'

// 注意：request() 会自动给路径加 /api 前缀，后端接口为 /api/field/...

/** 提交 GPS 到达核验（服务端判定到达/精度/补位） */
export function checkGps(payload: GpsCheckRequest) {
  return request<GpsCheckVO>('/field/gps-checks', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** 分页查询 GPS 核验记录 */
export function listGpsChecks(query: GpsCheckQuery) {
  return request<PageResult<GpsCheckVO>>(`/field/gps-checks${toQuery({ ...query })}`)
}

/** GPS 核验详情 */
export function getGpsCheck(id: number) {
  return request<GpsCheckVO>(`/field/gps-checks/${id}`)
}

/** 新增/更新现场观察记录，返回 id */
export function saveObservation(payload: ObservationCreateRequest) {
  return request<number>('/field/observations', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** 分页查询现场观察记录 */
export function listObservations(query: ObservationQuery) {
  return request<PageResult<ObservationVO>>(`/field/observations${toQuery({ ...query })}`)
}

/** 现场观察详情 */
export function getObservation(id: number) {
  return request<ObservationVO>(`/field/observations/${id}`)
}

/** 删除单条观察记录 */
export function deleteObservation(id: number) {
  return request<void>(`/field/observations/${id}`, { method: 'DELETE' })
}

/** 批量删除观察记录 */
export function batchDeleteObservations(payload: BatchDeleteRequest) {
  return request<BatchDeleteResult>('/field/observations/batch-delete', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** 新增/更新无人机架次，返回 id */
export function saveDroneSortie(payload: DroneSortieRequest) {
  return request<number>('/field/drone-sorties', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** 按任务查询无人机架次列表 */
export function listDroneSorties(taskId: number) {
  return request<DroneSortieVO[]>(`/field/drone-sorties${toQuery({ taskId })}`)
}
