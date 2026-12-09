import type { BatchDeleteFailure, BatchDeleteResult } from '@/types/common'

export type LongId = number | string
export type Version = LongId
export const questionStates = ['PENDING_ASSIGNMENT', 'PENDING_ACCEPTANCE', 'PROCESSING',
  'PENDING_SUPPLEMENT', 'ANSWERED', 'CLOSED'] as const
export type QuestionStatus = typeof questionStates[number]
export const applicationStates = ['PENDING_REVIEW', 'APPROVED', 'REJECTED'] as const
export type ApplicationStatus = typeof applicationStates[number]
export const reviewStates = ['PENDING_REVIEW', 'PENDING_SUPPLEMENT', 'COMPLETED'] as const
export type ReviewStatus = typeof reviewStates[number]
export type Conclusion = 'CONFIRMED' | 'NEEDS_SUPPLEMENT' | 'INCONCLUSIVE'
export type AssignmentStatus = 'OFFERED' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED'
export type Visibility = 'PRIVATE' | 'PUBLIC'
export type TurnType = 'COMMENT' | 'SUPPLEMENT_REQUEST' | 'SUPPLEMENT' | 'ANSWER'
export interface Search { page?: number; pageSize?: number; keyword?: string }
export interface QuestionSearch extends Search { status?: QuestionStatus }
export interface ApplicationSearch extends Search { applicationStatus?: ApplicationStatus }
export interface ReviewSearch extends Search { verificationStatus?: ReviewStatus }
export interface FileSummary { id: LongId; name: string; mediaType?: string | null }
export interface Specialist { expertId: LongId; displayName: string; specialty: string }
export interface Application {
  id: LongId; expertId: LongId; specialty: string; bio: string; status: ApplicationStatus
  submittedAt: string; reviewedAt?: string | null; reviewNote?: string | null; files: FileSummary[]
}
export interface Assignment {
  id: LongId; expertId: LongId; status: AssignmentStatus; assignedAt: string
  respondedAt?: string | null; completedAt?: string | null; declineReason?: string | null
}
export interface Turn { id: LongId; type: TurnType; text: string; createdAt: string; files: FileSummary[] }
export interface Question {
  id: LongId; title: string | null; specialty: string | null; body: string | null
  status: QuestionStatus; visibility: Visibility; version: Version; createdAt: string; closedAt?: string | null
  observationId?: LongId | null; chatMessageId?: LongId | null
  files: FileSummary[]; turns: Turn[]; assignments: Assignment[]
}
export interface Published {
  id: LongId; title: string; body: string; answerBody: string; createdAt: string; closedAt?: string | null
}
export interface WorkbenchRow {
  questionId: LongId; assignmentId: LongId; questionStatus: QuestionStatus; assignmentStatus: AssignmentStatus
  requestedSpecialty?: string | null; assignedAt: string
}
export interface ReviewRound {
  id: LongId; roundNo: LongId; conclusion: Conclusion; speciesId?: LongId | null; expertId: LongId
  opinion: string; reviewedAt: string; supplement?: string | null; supplementedAt?: string | null; files: FileSummary[]
}
export interface Review {
  id: LongId; version: Version; note: string; status: ReviewStatus; expertId?: LongId | null
  sourceType: 'OBSERVATION' | 'IDENTIFICATION'; createdAt: string; files: FileSummary[]; rounds: ReviewRound[]
}
export interface ReviewSource {
  id: LongId; taskId?: LongId | null; kind: string; speciesId?: LongId | null; speciesName?: string | null
  score?: number | null; mock?: boolean | null; targetCount?: number | null
}
export interface ApplicationInput { specialty: string; bio: string; fileIds: LongId[] }
export interface QuestionInput {
  title: string; body: string; specialty?: string; preferredExpertId?: LongId
  observationId?: LongId; observationUnitId?: LongId; chatSessionId?: LongId; chatMessageId?: LongId
  fileIds?: LongId[]
}
export interface ReviewInput {
  identifyTaskId?: LongId; identifyResultId?: LongId; observationId?: LongId; observationUnitId?: LongId
  note: string; fileIds?: LongId[]
}
export interface VersionInput { version: Version }
export interface EvidenceInput extends VersionInput { text: string; fileIds?: LongId[] }
export interface ArchiveItem extends VersionInput { id: LongId }
export type ArchiveResult = Omit<BatchDeleteResult, 'failures'> & {
  failures: Array<Omit<BatchDeleteFailure, 'id'> & { id: LongId }>
}
