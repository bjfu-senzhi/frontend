# M6 frontend API mapping

The supplied `backend-feature-expert.zip` controllers, service policies, DTOs and VOs define the implemented contracts below. The supplied OpenAPI and M6 API guide were cross-checked against the source. Frontend URLs use HashRouter. Each page has an equivalent `/m` route. HTTP paths in the tables include `/api`; the M6 client passes the relative path to the shared request wrapper.

All JSON responses use the platform `{code, message, data}` envelope. `Page<T>` means `{records, total, page, pageSize, totalPages}` with one-based pages. `v` means the current detail or list `version`. The table entries marked “wired” are frontend integrations. See the [verification report](frontend-verification.md) for what was exercised.

## Certification

| Page route | User action | Method and API path | Request fields | Response data | Role and state | Status |
|---|---|---|---|---|---|---|
| `/expert/apply` | Read current application | GET `/api/expert/applications/me` | — | Application or null | Authenticated applicant | Wired |
| Same | Read history, filter, page | GET `/api/expert/applications/me/history` | — | Application array | Authenticated applicant, all own attempts | Wired. Filters and page slicing are local |
| Same | Apply or resubmit | POST `/api/expert/applications` | `specialty, bio, fileIds` | Application ID | Authenticated applicant, first attempt or last attempt rejected | Wired |
| `/expert/apply/:id`, `/admin/experts/applications/:id` | View application and proof | GET `/api/expert/applications/{id}` | Path ID | Application with authorized files | Applicant or platform admin | Wired |
| `/admin/experts?tab=applications` | Search and page approval queue | GET `/api/expert/admin/applications` | `applicationStatus, keyword, page, pageSize` | Page of applications | Platform admin, defaults to pending review | Wired |
| `/admin/experts/applications/:id` | Reject or approve | POST `/api/expert/admin/applications/{id}/review` | `decision, note`. Note is required for rejection | Empty | Platform admin, `PENDING_REVIEW` | Rejection wired. Approval requires M1 grant adapter |
| Assignment and optional preference forms | Find an eligible expert | GET `/api/expert/specialists` | `keyword, page, pageSize` | Page of `expertId, displayName, specialty` | Authenticated. Results are approved and eligible | Wired |

Application fields include `id, expertId, specialty, bio, status, submittedAt, reviewedAt, reviewNote, files`. A file summary has `id, name, mediaType`. Admin means `SYS_ADMIN` or `SUPER_ADMIN`. Specialist IDs identify expert profiles.

## Questions

| Page route | User action | Method and API path | Request fields | Response data | Role and state | Status |
|---|---|---|---|---|---|---|
| `/expert` | Search and filter public Q&A | GET `/api/expert/questions/public` | `keyword, status, page, pageSize` | Page of public projections | Anyone, published `ANSWERED` or `CLOSED` | Wired |
| `/expert/public/:id` | Read public Q&A | GET `/api/expert/questions/public/{id}` | Path ID | `id, title, body, answerBody, createdAt, closedAt` | Anyone, explicitly published | Wired |
| `/expert/questions/new` | Create private question | POST `/api/expert/questions` | `title, body`; optional `specialty, preferredExpertId, observationId, observationUnitId, chatSessionId, chatMessageId, fileIds` | Question ID | Authenticated requester with authorized source and files | Wired |
| `/expert/questions/transfer` | Transfer assistant answer | POST `/api/expert/questions/ai-transfer` | `sessionId, messageId, background` | New or existing question ID | Owner of eligible M3 session/assistant answer | Wired |
| `/expert/questions` | Search and page own questions | GET `/api/expert/questions/mine` | `keyword, status, page, pageSize` | Page of question summaries | Requester, six states | Wired |
| `/admin/experts?tab=questions` | Search and page queue | GET `/api/expert/questions/admin` | `keyword, status, page, pageSize` | Page of question summaries | Platform admin, six states | Wired |
| `/expert/workbench` | Search active assignments | GET `/api/expert/questions/workbench` | `keyword, status, page, pageSize` | Page with `questionId, assignmentId, questionStatus, assignmentStatus, requestedSpecialty, assignedAt` | Expert, own active offers and assignments | Wired |
| `/expert/workbench?tab=history` | Search handled closed questions | GET `/api/expert/questions/workbench/history` | `keyword, status, page, pageSize` | Page of question summaries | Expert, own completed assignments | Wired |
| Owner, expert or admin question detail | View content, evidence, assignments and turns | GET `/api/expert/questions/{id}` | Path ID | Question detail with scoped content | Requester, platform admin, or authorized assigned expert. An offered assignment has masked content | Wired |
| Admin question detail | Assign or reassign after decline | POST `/api/expert/questions/{id}/assign` | `v, expertId` | Empty | Platform admin, `PENDING_ASSIGNMENT` | Wired |
| Expert question detail | Accept | POST `/api/expert/questions/{id}/accept` | `v` | Empty | Offered expert, `PENDING_ACCEPTANCE` | Wired |
| Same | Decline | POST `/api/expert/questions/{id}/decline` | `v, reason` | Empty | Offered expert, `PENDING_ACCEPTANCE` | Wired |
| Same | Request more evidence | POST `/api/expert/questions/{id}/request-supplement` | `v, text, fileIds?` | Turn ID | Accepted expert, `PROCESSING` | Wired |
| Owner question detail | Submit requested evidence | POST `/api/expert/questions/{id}/supplement` | `v, text?, fileIds?` | Turn ID | Requester, `PENDING_SUPPLEMENT`. Text or evidence required | Wired |
| Expert question detail | Answer | POST `/api/expert/questions/{id}/answer` | `v, text, fileIds?` | Turn ID | Accepted expert, `PROCESSING` | Wired |
| Owner or expert detail | Add discussion turn | POST `/api/expert/questions/{id}/comments` | `v, text, fileIds?` | Turn ID | Requester or accepted expert, `PROCESSING` | Wired |
| Owner question detail | Confirm resolution | POST `/api/expert/questions/{id}/close` | `v` | Empty | Requester, `ANSWERED` | Wired |
| Same | Publish sanitized text or withdraw | PUT `/api/expert/questions/{id}/publication` | `v, visibility`; `title, question, answer` for `PUBLIC` | Empty | Requester, `ANSWERED` or `CLOSED` | Wired |
| Own/admin question list | Archive one | POST `/api/expert/questions/{id}/archive` | `v` | Empty | Requester or platform admin, `CLOSED` | Wired |
| Same | Archive multiple | POST `/api/expert/questions/batch-archive` | `items: [{id, version}]` | `successCount, failCount, failures[{id, name?, reason}]` | Requester or platform admin, eligible `CLOSED` rows | Wired |

Question detail has `id, title, specialty, body, status, visibility, version, createdAt, closedAt, observationId, chatMessageId, files, turns, assignments`. The public view uses its own projection. Private detail is never used to build the public page.

## Verifications

| Page route | User action | Method and API path | Request fields | Response data | Role and state | Status |
|---|---|---|---|---|---|---|
| `/expert/verifications/new` | Request verification | POST `/api/expert/verifications` | `note, fileIds?` with either `identifyTaskId, identifyResultId` or `observationId, observationUnitId` | Request ID | Authenticated requester with an eligible source | Wired |
| `/expert/verifications` | Search own requests | GET `/api/expert/verifications/mine` | `keyword, verificationStatus, page, pageSize` | Page of reviews | Requester | Wired |
| `/admin/experts?tab=verifications` | Search requests | GET `/api/expert/verifications/admin` | Same | Page of reviews | Platform admin | Wired |
| `/expert/workbench?tab=verifications` | Search assigned reviews | GET `/api/expert/verifications/workbench` | Same | Page of reviews | Assigned expert, defaults to `PENDING_REVIEW` | Wired |
| Owner, expert or admin review detail | Show request and numbered rounds | GET `/api/expert/verifications/{id}` | Path ID | Review including `rounds` | Requester, platform admin or assigned expert | Wired |
| Same | Read standalone round history | GET `/api/expert/verifications/{id}/history` | Path ID | Review round array | Same | Client available. Detail already includes rounds |
| Cross-module source entry | Query existing requests by source | GET `/api/expert/verifications/by-identification/{id}` or `/by-observation/{id}` | Result or observation ID | Own review array | Requester | Client available for later source-module adoption |
| Owner review detail | Read original source | GET `/api/expert/verifications/{id}/source` | `unitId` for observation, `taskId` for legacy identification | `id, taskId, kind, speciesId, speciesName, score, mock, targetCount` | Requester only | Wired with manual fields for missing source context |
| Admin review detail | Assign expert | POST `/api/expert/verifications/{id}/assign` | `v, expertId` | Empty | Platform admin, assignable pending request | Wired |
| Expert review detail | Submit decision | POST `/api/expert/verifications/{id}/decisions` | `v, conclusion, opinion, speciesId?` | Round ID | Assigned expert, `PENDING_REVIEW`. Confirming a species-bearing record requires species | Wired |
| Owner review detail | Submit evidence | POST `/api/expert/verifications/{id}/supplement` | `v, text, fileIds?` | Empty | Requester, `PENDING_SUPPLEMENT` | Wired |

Review fields are `id, version, note, status, expertId, sourceType, createdAt, files, rounds`. Each round has `id, roundNo, conclusion, speciesId, expertId, opinion, reviewedAt, supplement, supplementedAt, files`. Review states are `PENDING_REVIEW, PENDING_SUPPLEMENT, COMPLETED`. Conclusions are `CONFIRMED, NEEDS_SUPPLEMENT, INCONCLUSIVE`.

## Shared platform calls

| Use | Method and API | Request and response | Behavior |
|---|---|---|---|
| Session and roles | GET `/api/auth/me` | Session cookie → `CurrentUserVO` | Shared auth store, guards and role refresh |
| Private proof and attachment upload | POST `/api/files/upload` | Multipart `file, accessScope=PRIVATE` → `FileMetadataVO` | Shared uploader. M6 binds IDs when the business submission succeeds |
| Evidence preview and download | GET `/api/files/{id}/preview`, `/download` | File ID → media stream | M1 rules still apply. Use the shared URL helpers for numeric IDs and the same paths for decimal-string IDs |
| Original media metadata | GET `/api/identify/tasks/{id}`, then `/api/files/{id}` | Task ID → `fileId`; file ID → metadata | Source owner only unless M4/M1 grant more access |
| Confirmed species lookup | GET `/api/species` | `keyword, status=1, page, pageSize` → page with `id, cnName, scientificName` | Real M2 lookup in both modes |

M6 uses the common wrapper for error envelopes and session events. Unauthorized and forbidden errors use the existing authentication behavior in real mode. Writes use server versions and refresh the affected state after success or concurrency conflicts.
