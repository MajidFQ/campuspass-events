# CampusPass implementation checklist

Majid Farooq Qureshi (FA23-BCS-045) • 5 mod 4 = 1 • Events and reservations

This checklist tracks observable results against the three exam pages. See [the rubric map](REQUIREMENTS.md) for individual weights, source files, commands and supporting evidence.

## Q1 · Architecture and rendering (7 marks)

- [x] TypeScript, App Router, Tailwind, Server Components by default.
- [x] Static landing page with description and links.
- [x] Dynamically rendered catalogue with uncached API search and pagination.
- [x] Event detail with timed regeneration, unknown IDs render a custom 404.
- [x] Student dashboard with an interactive Client Component.
- [x] Shared navigation and identity footer, including login, staff and errors.
- [x] One row per page in DECISIONS.md. Production rendering and caching checked.

## Q2 · Data and authentication (8 marks)

- [x] 2 · TanStack Query loads the student's reservations. Loading, empty, success and error states.
- [x] 2 · Choose an event and seat count. Optimistic insertion, snapshot, rollback and reconciliation on a real mutation.
- [x] 1 · Exact API 409 message next to the form. Handle validation errors including 422.
- [x] 1 · NextAuth Credentials calls the API. Keep the token private and expose the role in the session.
- [x] 1 · Middleware redirects anonymous dashboard visitors and restricts staff access.
- [x] 1 · Independent server role checks for staff data and status updates. Both roles, student ownership and forward-only transitions checked.

## Q3 · Testing (5 marks)

- [x] 2 · Jest and React Testing Library exercise required event and seat inputs in [BookingForm](tests/booking-form.test.tsx) and available and sold-out states in [EventCard](tests/event-card.test.tsx).
- [x] 2 · [Playwright](e2e/reservations.spec.ts) opens the home page, signs in as `student1`, selects an event and creates a real reservation. Its server-issued ID and title appear in the dashboard after reloading.
- [x] 1 · [Terminal screenshot](evidence/tests.png) of `npm test`, covering 2 passing Jest tests, 2 passing Express API tests and 4 passing Playwright tests.

## Q4 · Operations (6 marks)

- [x] 1.5 · [Controlled health check](e2e/health.spec.ts) verifies status, uptime, timestamp and dependency state for both HTTP 200 and 503. The API request has a three-second timeout.
- [x] 2.5 · [Curl transcript and Pino logs](evidence/logs.txt) show `exam-FA23-BCS-045` in the response header and two log lines. Two requests without the header received distinct UUIDs. The test also matched both successful requests to the headers observed by Express.
- [x] 2 · [Deployed on Vercel](https://campuspass-events-045.vercel.app) with API_BASE_URL in production settings. [Public health](https://campuspass-events-045.vercel.app/api/health) returned HTTP 200 and the API was up.

## Verification record

| Check | Observed result |
| --- | --- |
| Reproduction | Run `npm test` for the whole suite, including a production build. Run `npm run evidence:logs` to refresh the recorded curl evidence. Both commands use a disposable local API. See the [setup instructions](README.md#reproduce-the-tests). |
| Next.js 15.5.31 production build | Static `/`, dynamic `/resources`, prerenderable `/resources/[id]`, dynamic login and protected pages. The build lists middleware separately. |
| Caching | The landing response was a cache HIT. After a direct three-seat Express booking the uncached catalogue immediately showed 37 of 40 seats. Detail still served 40 with `s-maxage=60`, then returned STALE and regenerated to a HIT with 37. |
| Public routes | The second event page contained a different set of results. A search for “robotics” returned a single matching card and opened the correct details. The missing ID returned HTTP 404 with the custom page and footer. |
| Account and navigation checks | Both exam accounts signed in, an invalid password failed, and the browser session exposed role without accessToken. Anonymous protected requests redirected with HTTP 307. A student visiting `/staff` returned to the dashboard. Direct calls to the Next.js staff list and status handlers returned 403 and the Express listener observed neither request. A second student could neither see nor cancel another student's reservation. |
| Dashboard | The browser observed loading, an interrupted request, retry, empty state and saved data after a reload. Playwright held the outgoing POST until the temporary reservation row appeared. A real overbooking restored the previous list and displayed [the exact 409 error](evidence/conflict-mobile.png). A zero-seat request returned 422 and the form displayed “Invalid event or seat count.” |
| Staff | Staff confirmed and completed an actual reservation. A backward change returned 422. Cancellation released capacity and terminal reservations had no actions. |
| Layout | Checked the home, listing, detail, custom 404, login, dashboard and staff views in Chrome at 1440 and 390 pixels. [Home](evidence/home.png), [dashboard](evidence/dashboard.png), [staff](evidence/staff-mobile.png), [404](evidence/404-mobile.png). |
| Local operations | The same running Next.js server reported 200 with the Express listener running and 503 after the test closed that listener. Each request produced two Pino entries, one at the start and one with status, dependency state and elapsed milliseconds. |

## Midterm baseline

The matching AWTLabMid+045 service is Express with better-sqlite3. On a fresh database the original login, catalogue, create (201), mine, 409 "No seats left", staff list, student denial (403), approval, backward-transition rejection and seat release were exercised. The original API requires email and a session cookie, lacks /api/v1 (404), public search, pagination and detail, and returns 400 for invalid seats. Its sample dates have passed. The versioned API shares the original booking transaction and status logic. The README describes setup and compatibility.

## Deployment and submission

- [x] [GitHub repository](https://github.com/MajidFQ/campuspass-events) with locked dependencies, source, tests, environment template and evidence.
- [x] Express API on Vercel with private SQLite snapshots. Local tests use isolated, in-memory SQLite.
- [x] [Production checks](evidence/production.txt) cover the footer on all seven UI views, role checks, booking, conflict, rollback, persistence and the live dependency.
- [ ] Deliver the repository URL, live URL and ZIP with screenshots to the examiner. A private repository requires an invitation for direct GitHub access. The ZIP can be assessed independently.
