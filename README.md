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

## Tests

```sh
npm run typecheck
npm run lint
npm test
npm run test:api
npm run build
npm run test:e2e
```

Jest and React Testing Library cover the form and event card. The Node API tests exercise the real Express handlers with in-memory SQLite. Playwright starts a production frontend on port 3207 and its own API on 5207 using another in-memory database. Leave these two ports free. It uses installed Google Chrome on Linux when available. Otherwise install Chromium with `npx playwright install chromium` or set `PLAYWRIGHT_CHANNEL=chrome` for installed Chrome.

The browser tests cover account roles, middleware, denied API operations, search, pagination, the custom 404, failed loads and retry, persisted bookings, conflicts and forward-only staff changes. To observe the optimistic row, the test pauses delivery of a real HTTP response and passes it through unchanged.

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
curl -i -H "x-correlation-id: exam-FA23-BCS-045" http://localhost:3000/api/health
```

The response reports dependency availability, uptime and timestamp. Stop the API to check 503, then restart it for 200. Middleware returns the supplied correlation ID or creates one. The Next.js process writes Pino JSON to stdout. See [request logs](evidence/logs.txt), [test output](evidence/tests.png), [rendering decisions](DECISIONS.md) and [verification checklist](CHECKLIST.md).

For deployment, run Express on a persistent host with an HTTPS origin, the two backend secrets and a writable SQLite volume. Use one API process for the midterm catalogue cache and session store. Configure the frontend's three server variables in Vercel, using the hosted API root, the deployed site origin and a fresh NextAuth secret. Verify the deployed footer and health endpoint before submission.
