# M6 expert collaboration frontend

This module covers certification, expert Q&A, and verification for desktop and mobile. The public entry is `#/expert` or `#/m/expert`. The specialist workbench and platform admin workspace use the existing session and role guards.

## Start the application

Use the team lockfile and apply the separate shared routing patch in a test copy or after M1 approval. Configure `VITE_API_PROXY_TARGET` if the backend differs from the team's default `http://localhost:8080`.

```sh
npm ci
npm run lint
npm run build
npm run dev
```

In normal mode, M6 uses the supplied backend and the common request wrapper. For example, with PowerShell, run `$env:VITE_API_PROXY_TARGET = 'http://127.0.0.1:8080'` before starting Vite. M6 writes use server-validated visibility, session ownership, and current record versions. Evidence uploads are private; M6 business endpoints bind uploaded IDs at submission.

## Development Mock

Set `VITE_M6_MOCK=true` before starting Vite. M6 routes show a simulation badge in development. Data lives in the current page runtime and resets on a full reload. Use the actual M1 login and seeded roles. The supplied demo expert usernames map to the mock directory. Uploads and previews still use M1. Species searches still use M2. Mock application approval simulates the workflow without modifying session roles. Production builds always use the real API. API failures in normal mode surface as errors.

To switch back in PowerShell, run `Remove-Item Env:VITE_M6_MOCK -ErrorAction SilentlyContinue` and restart Vite.

## Contribution scope

- `Applications.tsx`, `Questions.tsx`, `Reviews.tsx`, `Workspace.tsx` implement the user and staff screens.
- `components/`, `hooks.ts`, and `labels.ts` provide M6-specific lists, forms, feedback, and state labels.
- `mock.ts` contains the development-only M6 fixtures and workflow dispatcher.
- `src/api/expert.ts` and `src/types/expert.ts` define the typed API and response models.
- `src/routes/modules/expert.tsx` exports the two guarded layout trees. The public registry and placeholder edits are delivered in the separate routing patch.
- `docs/m6/` contains the API mapping, gap analysis and verification report.

See the [API mapping](../../../docs/m6/frontend-api-mapping.md), [gap analysis](../../../docs/m6/api-gap-analysis.md), and [verification report](../../../docs/m6/frontend-verification.md).
