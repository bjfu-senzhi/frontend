// M8 现场执行模块类型定义（与后端 fieldexec 包 DTO/VO 对齐）

/** 位置来源：只有 GPS_SYSTEM 且未人工补位才算 GPS 实测 */
export type LocationSource = 'GPS_SYSTEM' | 'MAP_PICK' | 'MANUAL' | 'SIMULATED'

export const LOCATION_SOURCE_LABELS: Record<LocationSource, string> = {
  GPS_SYSTEM: '设备GPS/系统定位',
  MAP_PICK: '地图选点',
  MANUAL: '手工输入',
  SIMULATED: '测试模拟',
}

/** GPS 到达核验结果 */
export type GpsCheckResult =
  | 'PENDING'
  | 'ARRIVED'
  | 'NOT_ARRIVED'
  | 'LOW_ACCURACY'
  | 'EXCEPTION'

export const GPS_CHECK_RESULT_LABELS: Record<GpsCheckResult, string> = {
  PENDING: '待核验',
  ARRIVED: '已到达',
  NOT_ARRIVED: '未到达',
  LOW_ACCURACY: '精度不足',
  EXCEPTION: '人工补位/例外',
}

/** 现场观察记录状态 */
export type ObservationStatus = 'DRAFT' | 'SUBMITTED' | 'NEED_FIX' | 'APPROVED'

export const OBSERVATION_STATUS_LABELS: Record<ObservationStatus, string> = {
  DRAFT: '草稿',
  SUBMITTED: '已提交',
  NEED_FIX: '需补正',
  APPROVED: '已通过',
}

/** 无人机架次状态 */
export type SortieStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'NEED_FIX'

export const SORTIE_STATUS_LABELS: Record<SortieStatus, string> = {
  DRAFT: '草稿',
  SUBMITTED: '已提交',
  APPROVED: '已通过',
  NEED_FIX: '需补正',
}

export interface GpsCheckRequest {
  taskId: number
  siteId?: number | null
  lng: string
  lat: string
  accuracyMeters?: string | null
  locateTime?: string | null
  coordinateSystem?: string
  source: LocationSource
  radiusMeters?: string | null
  siteLng?: string | null
  siteLat?: string | null
  manualOverride?: boolean
  correctedLng?: string | null
  correctedLat?: string | null
  overrideReason?: string | null
  unitId?: number | null
}

export interface GpsCheckVO {
  id: number
  taskId: number
  siteId?: number | null
  checkResult: GpsCheckResult
  checkResultName: string
  inRange?: boolean | null
  distanceMeters?: string | null
  radiusMeters?: string | null
  gpsActual?: boolean | null
  manualOverride?: boolean | null
  source: LocationSource
  sourceName: string
  lng: string
  lat: string
  coordinateSystem: string
  locateTime?: string | null
}

export interface GpsCheckQuery {
  page?: number
  pageSize?: number
  taskId?: number
  siteId?: number
  checkResult?: GpsCheckResult
  executorId?: number
}

export interface MediaFileCommand {
  fileId: number
  sampleType?: string | null
  collectedAt?: string | null
  remark?: string | null
}

export interface ObservationCreateRequest {
  id?: number | null
  taskId: number
  taskSnapshotVer?: string | null
  zoneId?: number | null
  siteId?: number | null
  gpsCheckId?: number | null
  unitId?: number | null
  observeAt?: string | null
  habitat?: string | null
  quantity?: number | null
  behaviorDesc?: string | null
  tentativeSpecies?: string | null
  speciesId?: number | null
  lng?: string | null
  lat?: string | null
  source?: LocationSource | null
  mediaFiles?: MediaFileCommand[]
  photoCount?: number | null
  audioCount?: number | null
  remark?: string | null
  submit?: boolean
}

export interface ObservationVO {
  id: number
  taskId: number
  taskSnapshotVer?: string | null
  zoneId?: number | null
  siteId?: number | null
  gpsCheckId?: number | null
  executorId?: number | null
  observeAt?: string | null
  habitat?: string | null
  quantity?: number | null
  behaviorDesc?: string | null
  tentativeSpecies?: string | null
  speciesId?: number | null
  identifyStatus?: string | null
  lng?: string | null
  lat?: string | null
  source?: LocationSource | null
  mediaSampleIds?: number[] | null
  photoCount?: number | null
  audioCount?: number | null
  status: ObservationStatus
  statusName: string
  remark?: string | null
  createdAt?: string | null
}

export interface ObservationQuery {
  page?: number
  pageSize?: number
  taskId?: number
  siteId?: number
  status?: ObservationStatus
  mineOnly?: boolean
}

export interface DroneSortieRequest {
  id?: number | null
  taskId: number
  zoneId?: number | null
  planVersion?: string | null
  unitId?: number | null
  sortieNo: string
  startAt?: string | null
  endAt?: string | null
  anomalyDesc?: string | null
  summary?: string | null
  imageFileIds?: number[] | null
  status?: SortieStatus | null
}

export interface DroneSortieVO {
  id: number
  taskId: number
  zoneId?: number | null
  planVersion?: string | null
  executorId?: number | null
  unitId?: number | null
  sortieNo: string
  startAt?: string | null
  endAt?: string | null
  anomalyDesc?: string | null
  summary?: string | null
  imageFileIds?: string | null
  mediaSampleIds?: string | null
  status: SortieStatus
  isDeleted?: number
  createdAt?: string | null
  updatedAt?: string | null
}
