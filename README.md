# CampusPass

A campus event catalogue, seat reservation dashboard and staff approval desk for COMSATS University Islamabad. Built by Majid Farooq Qureshi, FA23-BCS-045. The last digit gives variant 1 (5 mod 4).

![CampusPass home](evidence/home.png)

## Run locally

Use Node.js 22.14 or later in the 22.x series and npm. The repository uses npm workspaces. One install at the root covers Next.js and the reused Express API.

```sh
npm ci
cp .env.example .env.local
```

Skip the copy if `.env.local` already exists. Set the following values in that private file.

| Variable | Purpose |
| --- | --- |
| `API_BASE_URL` | Server-side API root including `/api`. Keep the example value for local use. |
| `NEXTAUTH_URL` | Canonical frontend origin. Use `http://localhost:3000` locally. |
| `NEXTAUTH_SECRET` | Secret for the encrypted NextAuth cookie. |
| `SESSION_SECRET` | Separate Express session and bearer signing secret. |
| `EXAM_PASSWORD` | Shared exam password from page 1 of the exam PDF. Used when creating the student and staff accounts. |

Run the following twice to generate two different secrets.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

In one terminal run `npm run api`. In a second run `npm run dev` and open [localhost:3000](http://localhost:3000). For a production run use `npm run build` followed by `npm start` in the second terminal. Keep the API running.

On first launch SQLite creates `backend/campus.db` and seeds nine upcoming events. Set `DATABASE_PATH` to use a different database. Existing accounts keep their password hashes on restart. Use the usernames `student1` and `staff1` with the exam password. No password or signing secret is included in the repository.

## Verify the workflows

1. Search [events](http://localhost:3000/resources) for “workshop”, clear the query and go to the next page. Open an event. An [unknown event](http://localhost:3000/resources/99999999) returns HTTP 404 with the custom page.
2. Select **Reserve seats** while signed out. Sign in as the student. The selected event carries through to the dashboard. Reserve one seat and reload to verify persistence.
3. Request more seats than remain. The temporary row disappears and the form displays the API message **No seats left**. Use the browser test below to observe the temporary row even on a fast connection.
4. Sign out and sign in as staff. Confirm a pending reservation, then complete it. Cancelling a pending or confirmed reservation returns its seats. Completed and cancelled reservations have no further actions.

## Reproduce the tests

After `npm ci`, set `EXAM_PASSWORD` in `.env.local` or the shell to the password on page 1. The test servers generate their own signing secrets. Install curl and a browser if needed. Playwright uses Google Chrome when available at `/usr/bin/google-chrome`. Otherwise run `npx playwright install chromium` or set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome.

Run **`npm test`** from the repository root. This command runs all three groups in sequence, stopping at the first failing group. It builds Next.js for production before Playwright starts. Leave ports 3207 and 5207 free and stop any development server using this project's `.next` directory.

| Command | What runs |
| --- | --- |
| `npm run test:components` | Jest and React Testing Library exercise the real seat form and event card. |
| `npm run test:api` | Node tests exercise the Express routes, ownership checks, seat transaction and status rules in memory. |
| `npm run test:e2e` | Playwright builds the app and tests the UI, permissions, health and correlation IDs against a local Express API. |
| `npm run evidence:logs` | Rebuilds, runs only the health and correlation checks, then saves the verified curl transcript to `evidence/logs.txt`. |

The Playwright worker loads the midterm API with in-memory SQLite. The student signs in from the landing page, selects an event and reserves seats. The test briefly holds each outgoing POST until it sees the temporary row, then lets Express handle it. It finds the saved reservation by its returned ID, checks persistence after reload and compares the conflict message with the actual 409 response. A separate assertion checks that staff-only requests from a student never reach Express.

Run `npm run typecheck`, `npm run lint` and `npm run build` for standalone code and production checks. To refresh [the test screenshot](evidence/tests.png), capture the terminal after `npm test` exits successfully, including the command and all three summaries. Ordinary test runs leave tracked evidence unchanged.

## Midterm integration

The original Express routes, SQLite schema, transactional reservation insertion, seat checks, status transitions, catalogue cache and event stream live in `backend/`. The original Vite UI is replaced by the App Router. The midterm used email and cookies. The versioned routes add the exam’s username and bearer contract. The server authenticates through the same bcrypt user records. The unversioned staff list already existed in the midterm.

| Express route | Contract |
| --- | --- |
| `POST /api/v1/auth/login` | JSON `{username, password}` returns `{accessToken, user}`. |
| `GET /api/v1/resources?q=&page=1&limit=6` | Public `{data, meta}` with page, limit, total and totalPages. |
| `GET /api/v1/resources/:id` | Public event object or 404. |
| `GET /api/v1/bookings/mine` | Student's own reservation array. |
| `POST /api/v1/bookings` | Student JSON `{event_id, seats}`. Returns 201 with reservationId and message, 409 for insufficient seats, 422 for invalid input. |
| `GET /api/reservations` | Existing staff list, optionally filtered by `event_id`. |
| `PATCH /api/v1/bookings/:id/status` | Staff JSON `{status}`. Pending can become confirmed or cancelled. Confirmed can become completed or cancelled. |

Browser requests use same-origin Next.js handlers. NextAuth keeps the bearer token in its encrypted HTTP-only cookie and exposes the user's role in the session. Middleware guards the two private pages. The pages, handlers and Express permissions apply further role checks. The original cookie-based routes remain available for existing midterm databases.

## Runtime checks

```sh
curl -H "x-correlation-id: exam-FA23-BCS-045" -i http://localhost:3000/api/health
```

The health handler requests one event with caching disabled and a three-second timeout. It returns HTTP 200 for a successful catalogue response and 503 for a failed, malformed or timed-out response. The automated check closes only its own local Express listener to exercise the outage.

The middleware forwards the supplied correlation ID or generates a UUID and sets the response header. The Node.js handlers use Pino child loggers and pass the ID to Express for health and reservation requests. The test verifies the header received by Express, the HTTP response and each matching JSON log line. See [the curl transcript](evidence/logs.txt), [rendering decisions](DECISIONS.md) and [verification checklist](CHECKLIST.md).

For deployment, run Express on a persistent host with an HTTPS origin, the two backend secrets and a writable SQLite volume. Use one API process for the midterm catalogue cache and session store. Configure the frontend's three server variables in Vercel, using the hosted API root, the deployed site origin and a fresh NextAuth secret. Verify the deployed footer and health endpoint before submission.
