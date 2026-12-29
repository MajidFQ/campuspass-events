# CSC337 verification map

**Majid Farooq Qureshi · FA23-BCS-045** · Variant 1, Event / Reservation · [Repository](https://github.com/MajidFQ/campuspass-events) · [Production](https://campuspass-events-045.vercel.app)

The exam allocates **7 + 8 + 5 + 6 = 26** marks. The values below are rubric weights. “Verified” records an observed result, with final grading left to the examiner. Follow the [setup](README.md#run-locally) before running commands from the root. The [browser record](evidence/production.txt) covers the deployed site. [Playwright](e2e/reservations.spec.ts) runs the same workflows against a fresh local API.

## Q1 · Architecture and rendering · 7 marks

The PDF assigns one combined weight to Q1. Each row below contributes to those same seven marks.

| Criterion | Implementation | Verification and evidence | Status |
| --- | --- | --- | --- |
| App Router, TypeScript, Tailwind and Server Components by default | `tsconfig.json`, `postcss.config.mjs`, `src/app/globals.css`, `src/app/layout.tsx` | `npm run typecheck`, `npm run build`, [home](evidence/home.png) | Verified |
| Shared navigation and name / registration footer on every page | `src/components/navigation.tsx`, `src/app/layout.tsx` | Visit all seven views including login and 404. [Footer observations](evidence/production.txt) | Verified |
| Landing introduction and links, SSG | `src/app/page.tsx` | `npm run build` lists static `/`. [Landing](evidence/home.png) | Verified |
| Public list with search and pagination, uncached SSR | `src/app/resources/page.tsx`, `src/lib/api.ts`, `backend/server.js` | `npm run test:e2e` checks page 2 and filters to one card. [Catalogue](evidence/resources.png) | Verified |
| Single event with ISR and explicit 60 s expiry | `src/app/resources/[id]/page.tsx`, `src/lib/api.ts` | `npm run build`, then `npm start` and repeat `curl -i localhost:3000/resources/1` across 60 s. [Cache observations](CHECKLIST.md#verification-record), [detail](evidence/detail.png) | Verified |
| Unknown resource gives custom 404 | `src/app/resources/[id]/page.tsx`, `src/app/not-found.tsx` | `npm run test:e2e` asserts HTTP 404, heading and footer for ID 99999999. [404](evidence/404-mobile.png) | Verified |
| Student's reservations in a Client Component | `src/app/dashboard/page.tsx`, `src/app/dashboard/dashboard.tsx` | `npm run test:e2e` reloads the saved row. [Dashboard](evidence/booking.png) | Verified |
| Rendering rationale for each page | `DECISIONS.md` | Compare [strategy table](DECISIONS.md) to `npm run build` and the page exports above. | Verified |

## Q2 · Fetching, mutations and authentication · 8 marks

| Item | Marks | Implementation | Verification and evidence | Status |
| --- | ---: | --- | --- | --- |
| a1 | 2 | Per-user query, loading, empty, retry and data states in `src/app/dashboard/dashboard.tsx`, `src/components/query-provider.tsx`, `src/components/reservations.tsx`, `src/app/api/bookings/mine/route.ts` | `npm run test:e2e` interrupts one fetch, retries and reloads. [Dashboard](evidence/dashboard.png) | Verified |
| a2 | 2 | Event selection, seat validation, optimistic insert, snapshot rollback and refetch in `src/app/dashboard/booking-form.tsx`, `src/app/dashboard/dashboard.tsx`, `src/app/api/bookings/route.ts` | `npm run test:e2e` holds the POST, sees Saving…, releases it, checks 201 and rolls back on 409. [Saved booking](evidence/booking.png) | Verified |
| a3 | 1 | API error text flows through `src/lib/protected-api.ts` and `src/lib/client-api.ts` to `src/app/dashboard/booking-form.tsx` | `npm run test:e2e` compares the real 409 body to the form. [Conflict](evidence/conflict-mobile.png) | Verified |
| b1 | 1 | Credentials login via Express and session role in `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/auth.ts`, `backend/auth.js` | `npm run test:e2e` and [live role checks](evidence/production.txt) verify both accounts. | Verified |
| b2 | 1 | Guest redirect and role restrictions in `src/middleware.ts` | `npm run test:e2e` checks guest and student redirects. [Live redirects](evidence/production.txt) | Verified |
| b3 | 1 | Server checks in `src/app/staff/page.tsx`, `src/lib/protected-api.ts`, `src/app/api/staff/reservations/route.ts`, `src/app/api/staff/reservations/[id]/status/route.ts` | `npm run test:e2e` checks two direct 403s with zero upstream calls, then staff actions. [Staff](evidence/staff-mobile.png) | Verified |

## Q3 · Testing · 5 marks

| Item | Marks | Implementation | Verification and evidence | Status |
| --- | ---: | --- | --- | --- |
| 1 | 2 | Jest / RTL render the actual form and event card in `tests/booking-form.test.tsx`, `tests/event-card.test.tsx` | `npm run test:components` checks required inputs, valid submission, availability and sell-out. [Output](evidence/tests.png) | Verified |
| 2 | 2 | Playwright opens home, signs in as student1, selects an event, books and checks the server ID after reload in `e2e/reservations.spec.ts`. `e2e/api.ts` starts real Express with in-memory SQLite. | `npm run test:e2e` · [Output](evidence/tests.png) | Verified |
| 3 | 1 | Root `package.json`, `playwright.config.ts` and `backend/api.test.js` | `npm test` · [Terminal screenshot](evidence/tests.png) shows 2 Jest, 2 API and 4 Playwright passes. | Verified |

## Q4 · Monitoring, logging and deployment · 6 marks

| Item | Marks | Implementation | Verification and evidence | Status |
| --- | ---: | --- | --- | --- |
| 1 | 1.5 | `src/app/api/health/route.ts` probes the catalogue within 3 s and reports status, uptime, timestamp and API state. | `npm run evidence:logs` runs `e2e/health.spec.ts` with the disposable API online and offline. [200 and 503](evidence/logs.txt) | Verified |
| 2 | 2.5 | `src/middleware.ts`, `src/lib/correlation.ts`, `src/lib/logger.ts`, `src/app/api/health/route.ts` forward or generate IDs, echo the header and bind Pino request logs. | `npm run evidence:logs` checks curl, response header, Express receipt and both JSON records. [Supplied and generated IDs](evidence/logs.txt) | Verified |
| 3 | 2 | Next.js and Express on Vercel with server-side URL configuration in `src/lib/api.ts`, `.env.example`, `backend/server.js`, `backend/storage.js` | `vercel env ls production` (owner), `curl -i https://campuspass-events-045.vercel.app/api/health`, [health](evidence/health.png), [production checks](evidence/production.txt) | Verified |
