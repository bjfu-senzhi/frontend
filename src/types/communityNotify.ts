export type PostCategory = 'OBSERVATION' | 'SCIENCE' | 'IDENTIFY'
export type PostStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'PUBLISHED'
  | 'RETURNED'
  | 'TAKEN_DOWN'

export interface PageResult<T> {
  records: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface BatchDeleteFailure {
  id: number
  name?: string
  reason: string
}

export interface BatchDeleteResult {
  successCount: number
  failCount: number
  failures: BatchDeleteFailure[]
}

export interface CommunityPost {
  id: number
  authorId: number
  authorName: string
  category: PostCategory
  categoryName: string
  title: string
  content: string
  coverFileId?: number
  relatedObservationId?: number
  status: PostStatus
  statusName: string
  publishedTitle?: string
  publishedContent?: string
  publishedAt?: string
  reviewNote?: string
  commentCount: number
  likeCount: number
  liked: boolean
  createdAt: string
  updatedAt: string
}

export interface CommunityComment {
  id: number
  postId: number
  userId: number
  userName: string
  content: string
  status: 'VISIBLE' | 'HIDDEN'
  createdAt: string
}

export interface PostPayload {
  title: string
  category: PostCategory
  content: string
  coverFileId?: number
  relatedObservationId?: number
  submit?: boolean
}

export interface LikeResult {
  liked: boolean
  likeCount: number
}

export interface CommunityReport {
  id: number
  reporterId: number
  reporterName: string
  targetType: 'POST' | 'COMMENT'
  targetId: number
  targetTitle?: string
  reason: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  statusName: string
  handlerName?: string
  handleNote?: string
  handledAt?: string
  createdAt: string
}

export interface ContentReview {
  id: number
  targetType: 'POST' | 'COMMENT' | 'REPORT'
  targetId: number
  targetTitle?: string
  action: string
  actionName: string
  beforeStatus?: string
  afterStatus?: string
  reason?: string
  operatorName: string
  createdAt: string
}

export interface SiteNotification {
  id: number
  type: string
  title: string
  content: string
  bizType?: string
  bizId?: number
  linkUrl?: string
  isRead: 0 | 1
  readAt?: string
  createdAt: string
}
