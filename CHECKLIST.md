# CampusPass implementation checklist

Majid Farooq Qureshi (FA23-BCS-045) • 5 mod 4 = 1 • Events and reservations

The scope for this phase is Q1 and Q2. The exam gives a combined score for Q1. The items below track implementation and verification, without predicting a grade.

## Q1 · Architecture and rendering (7 marks)

- [x] TypeScript, App Router, Tailwind, Server Components by default.
- [x] Static landing page with description and links.
- [x] Dynamically rendered catalogue with uncached API search and pagination.
- [x] Event detail with timed regeneration, unknown IDs render a custom 404.
- [x] Student dashboard with an interactive Client Component.
- [x] Shared navigation and identity footer, including login, staff and errors.
- [x] One row per page in DECISIONS.md. Verify production rendering and caching.

## Q2 · Data and authentication (8 marks)

- [x] 2 · TanStack Query loads the student's reservations. Loading, empty, success and error states.
- [x] 2 · Choose an event and seat count. Optimistic insertion, snapshot, rollback and reconciliation on a real mutation.
- [x] 1 · Exact API 409 message next to the form. Handle validation errors including 422.
- [x] 1 · NextAuth Credentials calls the API. Keep the token private and expose the role in the session.
- [x] 1 · Middleware redirects anonymous dashboard visitors and restricts staff access.
- [x] 1 · Independent server role checks for staff data and status updates. Verify both accounts, student ownership and forward-only transitions.

## Q3 · Testing (5 marks)

- [x] 2 · Two Jest and React Testing Library component tests.
- [x] 2 · Playwright logs in as the exam student, creates a reservation and checks the list.
- [x] 1 · Save a screenshot of passing npm test output in evidence/tests.png.

## Q4 · Operations (6 marks)

- [x] 1.5 · GET /api/health reports status, uptime, timestamp and dependencies. Verify 200 when up and 503 when down.
- [x] 2.5 · Pino with forwarded or generated x-correlation-id in middleware, response and all request logs. Record two lines from the same curl request using exam-FA23-BCS-045 in evidence/logs.txt.
- [ ] 2 · Deploy to Vercel with API base URL in settings. Verify the public footer and live health response.

## Verification record

| Check | Observed result |
| --- | --- |
| Next.js 15.5.31 production build | Static `/`, dynamic `/resources`, prerenderable `/resources/[id]`, dynamic login and protected pages. The build lists middleware separately. |
| Caching | The landing response was a cache HIT. After a direct three-seat Express booking the uncached catalogue immediately showed 37 of 40 seats. Detail still served 40 with `s-maxage=60`, then returned STALE and regenerated to a HIT with 37. |
| Account and navigation checks | Both exam accounts signed in, an invalid password failed, and the browser session exposed role without accessToken. Anonymous protected requests redirected with HTTP 307. Staff data and mutations denied students. A second student could neither see nor cancel another student's reservation. |
| Dashboard | The browser observed loading, an interrupted request, retry, empty state, optimistic rows and saved data after a reload. A real overbooking restored the previous list and displayed [the exact 409 error](evidence/conflict-mobile.png). A zero-seat request returned 422 and the form displayed “Invalid event or seat count.” |
| Staff | Staff confirmed and completed an actual reservation. A backward change returned 422. Cancellation released capacity and terminal reservations had no actions. |
| Layout | Checked the home, listing, detail, custom 404, login, dashboard and staff views in Chrome at 1440 and 390 pixels. [Home](evidence/home.png), [dashboard](evidence/dashboard.png), [staff](evidence/staff-mobile.png), [404](evidence/404-mobile.png). |
| Local operations | The health handler returned 503 with the API stopped and 200 with it running. The response generated a missing correlation ID and echoed the supplied one. [Two Pino lines](evidence/logs.txt) share the requested ID. |

## Baseline and submission

The matching AWTLabMid+045 service is Express with better-sqlite3. On a fresh database the original login, catalogue, create (201), mine, 409 "No seats left", staff list, student denial (403), approval, backward-transition rejection and seat release were exercised. The original API requires email and a session cookie, lacks /api/v1 (404), public search, pagination and detail, and returns 400 for invalid seats. Its sample dates have passed. The versioned API shares the original booking transaction and status logic. The README describes setup and compatibility.

- [x] [GitHub repository](https://github.com/MajidFQ/campuspass-events) created and pushed. Visibility is private.
- [ ] Arrange grader access if submitting a link to a private repository.
- [ ] Host the API with durable SQLite storage and an HTTPS origin accessible to Vercel. A developer's localhost cannot serve a deployed frontend.
- [ ] Submit the live URL, repository link and genuine screenshots at the deadline.
