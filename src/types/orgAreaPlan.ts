export type ActiveStatus = "ACTIVE" | "INACTIVE";
export type ProjectStatus = "ACTIVE" | "ARCHIVED";
export type AreaType = "RECT" | "POLYGON" | "CIRCLE";
export type MemberDuty = "MANAGER" | "WORKER" | "EXPERT";
export type ExecutionType = "GROUND" | "UAV";
export type TaskPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type SiteType = "POINT" | "LINE";
export type TaskStatus =
  | "DRAFT"
  | "PENDING_ACCEPT"
  | "PENDING_START"
  | "IN_PROGRESS"
  | "PENDING_ACCEPTANCE"
  | "COMPLETED"
  | "NEED_FIX"
  | "CANCELLED";

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

export interface PageResult<T> {
  records: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Organization {
  id: number;
  name: string;
  code: string;
  intro: string | null;
  status: ActiveStatus;
  statusName: string;
  projectCount: number;
  createdAt: string;
}

export interface OrganizationSaveRequest {
  name: string;
  code: string;
  intro?: string;
  status?: ActiveStatus;
}

export interface OrgMember {
  id: number;
  orgId: number;
  orgName: string;
  userId: number;
  username: string | null;
  realName: string | null;
  duty: MemberDuty;
  dutyName: string;
  status: ActiveStatus;
  statusName: string;
  createdAt: string;
}

export interface OrgMemberSaveRequest {
  userId: number;
  duty?: MemberDuty;
  status?: ActiveStatus;
}

export interface FieldProject {
  id: number;
  orgId: number;
  orgName: string;
  name: string;
  leaderId: number | null;
  leaderName: string | null;
  startAt: string | null;
  endAt: string | null;
  description: string | null;
  status: ProjectStatus;
  statusName: string;
  areaCount: number;
  taskCount: number;
  createdAt: string;
}

export interface FieldProjectSaveRequest {
  orgId: number;
  name: string;
  leaderId?: number | null;
  startAt?: string | null;
  endAt?: string | null;
  description?: string;
  status?: ProjectStatus;
}

export interface WorkArea {
  id: number;
  orgId: number;
  orgName: string;
  projectId: number;
  projectName: string;
  parentId: number | null;
  parentName: string | null;
  areaNo: string | null;
  name: string;
  areaType: AreaType;
  centerLng: number | null;
  centerLat: number | null;
  radiusM: number | null;
  boundaryJson: string | null;
  leaderId: number | null;
  habitat: string | null;
  focusSpecies: string | null;
  adminRegion: string | null;
  description: string | null;
  version: number;
  status: ActiveStatus;
  statusName: string;
  childCount: number;
  taskCount: number;
  children?: WorkArea[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkAreaSaveRequest {
  projectId: number;
  parentId?: number | null;
  areaNo?: string;
  name: string;
  areaType: AreaType;
  centerLng?: number | null;
  centerLat?: number | null;
  radiusM?: number | null;
  boundaryJson?: string | null;
  leaderId?: number | null;
  habitat?: string;
  focusSpecies?: string;
  adminRegion?: string;
  description?: string;
  status?: ActiveStatus;
  version?: number;
  allowOverlap?: boolean;
}

export interface SurveySite {
  id: number;
  taskId: number;
  seqNo: number;
  name: string;
  siteType: SiteType;
  lng: number | null;
  lat: number | null;
  lineJson: string | null;
  required: boolean;
  radiusM: number;
  minPhotoCount: number;
  habitat: string | null;
  description: string | null;
}

export interface SurveySiteSaveRequest {
  seqNo?: number;
  name: string;
  siteType?: SiteType;
  lng?: number | null;
  lat?: number | null;
  lineJson?: string | null;
  required?: boolean;
  radiusM?: number;
  minPhotoCount?: number;
  habitat?: string;
  description?: string;
}

export interface TaskPlan {
  id: number;
  taskNo: string;
  orgId: number;
  orgName: string;
  projectId: number;
  projectName: string;
  workAreaId: number;
  workAreaName: string;
  zoneId: number | null;
  zoneName: string | null;
  name: string;
  executionType: ExecutionType;
  executionTypeName: string;
  targetSpecies: string | null;
  objective: string | null;
  priority: TaskPriority;
  priorityName: string;
  leaderId: number | null;
  executorId: number | null;
  startAt: string | null;
  endAt: string | null;
  materialRequirement: string | null;
  taskBoundaryJson: string | null;
  surveyAreaJson: string | null;
  takeoffLng: number | null;
  takeoffLat: number | null;
  plannedRouteJson: string | null;
  imageRequirement: string | null;
  status: TaskStatus;
  statusName: string;
  snapshotVersion: string | null;
  planJson: string | null;
  publishedBy: number | null;
  publishedAt: string | null;
  cancelReason: string | null;
  siteCount: number;
  requiredSiteCount: number;
  sites?: SurveySite[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskSaveRequest {
  projectId: number;
  workAreaId: number;
  zoneId?: number | null;
  taskNo: string;
  name: string;
  executionType: ExecutionType;
  targetSpecies?: string;
  objective?: string;
  priority?: TaskPriority;
  leaderId?: number | null;
  executorId?: number | null;
  startAt?: string | null;
  endAt?: string | null;
  materialRequirement?: string;
  taskBoundaryJson?: string | null;
  surveyAreaJson?: string | null;
  takeoffLng?: number | null;
  takeoffLat?: number | null;
  plannedRouteJson?: string | null;
  imageRequirement?: string;
  sites?: SurveySiteSaveRequest[];
}

export interface TaskReassignRequest {
  executorId: number;
  reason: string;
}

export interface TaskCancelRequest {
  reason: string;
}

export interface OrganizationQuery extends PageQuery {
  keyword?: string;
  status?: ActiveStatus;
}

export interface ProjectQuery extends PageQuery {
  orgId?: number;
  keyword?: string;
  status?: ProjectStatus;
}

export interface WorkAreaQuery extends PageQuery {
  projectId?: number;
  parentId?: number;
  keyword?: string;
  status?: ActiveStatus;
  areaType?: AreaType;
}

export interface TaskQuery extends PageQuery {
  projectId?: number;
  workAreaId?: number;
  zoneId?: number;
  executorId?: number;
  executionType?: ExecutionType;
  status?: TaskStatus;
  priority?: TaskPriority;
  keyword?: string;
}

export interface BatchDeleteRequest {
  ids: number[];
  reason?: string;
}

export interface BatchDeleteFailure {
  id: number | null;
  name: string | null;
  reason: string;
}

export interface BatchDeleteResult {
  successCount: number;
  failCount: number;
  failures: BatchDeleteFailure[];
}
