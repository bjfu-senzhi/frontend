# M6 frontend verification

## Environment

Tested on December 9, 2026 on Windows with Node.js 22.23.4, npm 10.9.9, Vite 8.4.0, Edge via Playwright, and the supplied frontend lockfile. The shared routing patch was applied only in the extracted test copy. For real mode, the supplied backend Java sources were compiled with the repository dependencies and run on loopback with Java 21, embedded Tomcat 9.0.112, and an isolated MySQL 8.4 database with the team schema, M6 seed and Phase 2 migration. Vite proxied all M1–M6 HTTP calls through the team's existing proxy configuration. The mock run used a separate development server and the same real M1 session service.

## Build and static checks

| Check | Result | Evidence |
|---|---|---|
| `npm ci` | Passed | Installed 363 packages with the original lockfile. Used a workspace-local cache because the default cache was not writable |
| TypeScript | Passed | `tsc -b` completed within `npm run build` |
| Vite production build | Passed with warning | Build output completed. Vite reported the application bundle exceeded its 500 kB chunk advisory |
| Scoped M6 ESLint | Passed | Checked the M6 pages, API, types and route module |
| Repository-wide `npm run lint` | Failed on three existing errors | `react-hooks/set-state-in-effect` in `DroneSortiePage.tsx:63`, `GpsCheckPage.tsx:86`, and `ObservationPage.tsx:102`, all under `src/pages/fieldexec/` |
| `npm run dev` | Passed | Real and explicit mock development servers served the module |
| Production mock exclusion | Passed | Built JavaScript contained no mock-mode label and no mock chunk was emitted |

## Browser and API checks

| Check | Result |
|---|---|
| Real login and role guards | Passed. A 360 px guest returned to the mobile question list after real M1 login. An ordinary user was denied the specialist route |
| Certification | Passed for private proof upload, resubmission, rejection and retained history. The supplied backend returned the expected grant-adapter blocking error on approval. Successful role elevation remains blocked |
| Question lifecycle | Passed for private creation, administrator assignment, offered-content masking, expert decline and reassignment, acceptance, evidence request, requester supplement, discussion, answer and close |
| Access and concurrency | Passed for cross-account 404, stale version 409, requester-only original source and private evidence omitted for an assigned expert lacking file access |
| Publication | Passed for anonymous sanitized public detail and absence of private text and attachment names. Private detail stayed access-controlled |
| Archive and filters | Passed for mobile keyword search and single archive. A mixed real batch produced a success count, a failure count and per-item reason. The explicit mock tested second-page navigation and checkbox-based batch archive |
| M3 transfer | Passed for a real assistant answer, prefilled deep link, retained source message ID and idempotent retry |
| Verification | Passed for M4 identification source lookup, administrator assignment, requested supplement, numbered history, inconclusive result, and unchanged original result. A separate run used the real M2 species lookup and submitted a confirmed result |
| M8 source | Passed for a submitted observation in the isolated database, a prefilled mobile link, request creation and the source owner's unit-scoped lookup |
| Mock workflow and isolation | Passed for all six question states, real M1-authenticated role changes, certification rejection, decline/reassignment, stale-version conflict, supplement, answer, and two verification rounds. An interrupted real request showed its network error, while explicit mock public pages loaded and kept the login guard |
| Large IDs | Passed for a mock decimal-string ID beyond the JavaScript safe integer range; the detail link preserved every digit |
| Responsive rendering | Passed for desktop width 1366 px, mobile browser widths 360 px and 390 px, long titles, long private attachment names and long responses without document-level horizontal overflow |

## Remaining coverage

The supplied backend approval adapter must be available to test a successful review and role refresh. Assigned-expert raw source/media need the shared backend authorization contracts. The browser scenarios used M4 and M8 test fixtures. The Android WebView file bridge and cross-device deployment were outside the executed coverage. The web upload exercised the same shared uploader used by the Android bridge.

The file package contains the module changes and these reports. The shared route patch and optional browser screenshots are separate review materials.
