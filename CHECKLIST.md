# CampusPass implementation checklist

Majid Farooq Qureshi (FA23-BCS-045) • 5 mod 4 = 1 • Events and reservations

The scope for this phase is Q1 and Q2. The exam gives a combined score for Q1. The items below track implementation and verification, without predicting a grade.

## Q1 · Architecture and rendering (7 marks)

- [ ] TypeScript, App Router, Tailwind, Server Components by default.
- [ ] Static landing page with description and links.
- [ ] Dynamically rendered catalogue with uncached API search and pagination.
- [ ] Event detail with timed regeneration, unknown IDs render a custom 404.
- [ ] Student dashboard with an interactive Client Component.
- [ ] Shared navigation and identity footer, including login, staff and errors.
- [ ] One row per page in DECISIONS.md. Verify production rendering and caching.

## Q2 · Data and authentication (8 marks)

- [ ] 2 · TanStack Query loads the student's reservations. Loading, empty, success and error states.
- [ ] 2 · Choose an event and seat count. Optimistic insertion, snapshot, rollback and reconciliation on a real mutation.
- [ ] 1 · Exact API 409 message next to the form. Handle validation errors including 422.
- [ ] 1 · NextAuth Credentials calls the API. Keep the token private and expose the role in the session.
- [ ] 1 · Middleware redirects anonymous dashboard visitors and restricts staff access.
- [ ] 1 · Independent server role checks for staff data and status updates. Verify both accounts, student ownership and forward-only transitions.

## Q3 · Testing (5 marks)

- [ ] 2 · Two Jest and React Testing Library component tests.
- [ ] 2 · Playwright logs in as the exam student, creates a reservation and checks the list.
- [ ] 1 · Save a screenshot of passing npm test output in evidence/tests.png.

## Q4 · Operations (6 marks)

- [ ] 1.5 · GET /api/health reports status, uptime, timestamp and dependencies. Verify 200 when up and 503 when down.
- [ ] 2.5 · Pino with forwarded or generated x-correlation-id in middleware, response and all request logs. Record two lines from the same curl request using exam-FA23-BCS-045 in evidence/logs.txt.
- [ ] 2 · Deploy to Vercel with API base URL in settings. Verify the public footer and live health response.

## Baseline and submission

The matching AWTLabMid+045 service is Express with better-sqlite3. On a fresh database the original login, catalogue, create (201), mine, 409 "No seats left", staff list, student denial (403), approval, backward-transition rejection and seat release were exercised. The original API requires email and a session cookie, lacks /api/v1 (404), public search, pagination and detail, and returns 400 for invalid seats. Its sample dates have passed. Preserve the booking transaction and legacy endpoints while adding the specified contract.

- [ ] Provide the repository link and ensure the grader can access it.
- [ ] Host the API with durable SQLite storage and an HTTPS origin accessible to Vercel. A developer's localhost cannot serve a deployed frontend.
- [ ] Submit the live URL, repository link and genuine screenshots at the deadline.
