# CampusPass · Campus event reservations

[Live application](https://campuspass-events-045.vercel.app) · [Health check](https://campuspass-events-045.vercel.app/api/health) · [Source](https://github.com/MajidFQ/campuspass-events) · [Marking guide](REQUIREMENTS.md) · [Rendering decisions](DECISIONS.md)

CampusPass lets COMSATS University Islamabad students find events, reserve seats and track approval. Staff can confirm a reservation, record attendance or cancel and release the seats. The catalogue is public.

**Majid Farooq Qureshi · FA23-BCS-045**
CSC337 Advanced Web Technologies · Variant 1 (5 mod 4) · Event / Reservation

![CampusPass landing page](evidence/home.png)

## How it works

The Next.js 15 App Router frontend uses TypeScript, React 19 and Tailwind CSS. Server Components read the public catalogue directly from the Express API. Browser mutations go through same-origin Route Handlers. The included midterm service checks ownership, role, capacity and status transitions against SQLite.

- Search matches event names and descriptions. Pagination keeps the search term.
- Students see a temporary reservation immediately. TanStack Query restores the previous list on failure. A 409 displays the server's message beside the form.
- NextAuth Credentials calls the midterm login endpoint. The browser session exposes the user ID and role. The API token stays inside an encrypted HTTP-only cookie. Middleware, protected pages, Route Handlers and the API each enforce access at their respective boundaries.
- Pino records request IDs, outcomes and durations for health checks. Jest, React Testing Library, Node's test runner and Playwright cover the workflows.

| Route | Rendering and access |
| --- | --- |
| `/` | Static landing page generated at build time (SSG). |
| `/resources` | Dynamic SSR with uncached search and pagination. |
| `/resources/[id]` | On-demand ISR with 60-second revalidation. A successful reservation invalidates the event tag. Invalid IDs show the shared custom 404. |
| `/login` | Server session check and client sign-in form. |
| `/dashboard` | Student-only server page with a TanStack Query Client Component for reservation history and creation. |
| `/staff` | Staff-only server page and interactive review list. |
| `/api/auth/*` | NextAuth sign-in, session and sign-out. |
| `/api/bookings`, `/api/bookings/mine` | Student POST and GET. |
| `/api/staff/reservations`, `/api/staff/reservations/[id]/status` | Staff GET and PATCH. |
| `/api/health` | Uncached public GET with an upstream probe. |

## Run locally

From the extracted project root, use Node.js 22.14 or later in the 22.x series and npm. If a native SQLite binary is unavailable for your platform, install Python 3 and your platform’s C++ build tools for node-gyp. The repository uses npm workspaces. One install at the root covers Next.js and the reused Express API.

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

In one terminal run `npm run api`. In a second run `npm run dev` and open [localhost:3000](http://localhost:3000). For a production run use `npm run build` followed by `npm start` in the second terminal. Keep the API running. If port 3000 is busy, change the port in `NEXTAUTH_URL` and start Next.js on the same port, for example with `npm start -- -p 3108`.

On first launch SQLite creates `backend/campus.db` and seeds nine upcoming events. Set `DATABASE_PATH` to use a different database. Existing accounts keep their password hashes on restart. For an independent local demonstration without the exam sheet, choose your own private value for `EXAM_PASSWORD` before the first launch. To reproduce the exam use the usernames `student1` and `staff1` with the exam password. No password or signing secret is included in the repository.

## Verify the workflows

1. Search [events](http://localhost:3000/resources) for “workshop”, clear the query and go to the next page. Open an event. An [unknown event](http://localhost:3000/resources/99999999) returns HTTP 404 with the custom page.
2. Select **Reserve seats** while signed out. Sign in as the student. The selected event carries through to the dashboard. Reserve one seat and reload to verify persistence.
3. Request more seats than remain. The temporary row disappears and the form displays the API message **No seats left**. Use the browser test below to observe the temporary row even on a fast connection.
4. Sign out and sign in as staff. Confirm a pending reservation, then complete it. Cancelling a pending or confirmed reservation returns its seats. Completed and cancelled reservations have no further actions.

## Reproduce the tests

After `npm ci`, set `EXAM_PASSWORD` in `.env.local` or the shell to the password on page 1. The test servers generate their own signing secrets. Install curl and a browser if needed. Playwright uses Google Chrome when available at `/usr/bin/google-chrome`. Otherwise run `npx playwright install chromium` (on a minimal Linux installation use `npx playwright install --with-deps chromium`) or set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome.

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

## Reproduce the Vercel deployment

Use two Vercel projects with Node.js 22.x. From an authenticated Vercel CLI, link the Express project with `vercel link --cwd backend` and the Next.js project with `vercel link` at the repository root. Configure **Production** variables in each project's settings before deploying. Keep all secrets out of source control.

1. **Express** · Set `SESSION_SECRET` and `EXAM_PASSWORD`. Attach a **private** Vercel Blob store to this project in Production, which provides `BLOB_READ_WRITE_TOKEN`. Deploy with `vercel deploy --prod --cwd backend`. Verify the public catalogue at the resulting origin plus `/api/v1/resources?limit=1`.
2. **Next.js** · Set `API_BASE_URL` to the deployed Express HTTPS origin followed by `/api`. Set `NEXTAUTH_URL` to the frontend's production HTTPS origin and generate a distinct `NEXTAUTH_SECRET`. Run `vercel deploy --prod` at the root. Redeploy after changing settings.
3. Open the public frontend without a Vercel session. Check the footer, run the student and staff workflows and verify HTTP 200 with `dependencies.api` equal to `up` at [the live health endpoint](https://campuspass-events-045.vercel.app/api/health).

On Vercel, [the storage adapter](backend/storage.js) opens a fresh SQLite snapshot from private storage for each request. It saves writes with a conditional ETag and retries a transaction if another writer changed the snapshot. This keeps the original SQL and persists reservations across function instances. The [Blob SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk) transfers the whole database, so this design suits a small teaching catalogue. The hosted API exposes the versioned routes and existing staff list. The original cookie-based administration and event stream remain local. Local development and all automated tests require no Vercel account or Blob credentials.

## Production walkthrough

![Event search with pagination](evidence/resources.png)

![Saved reservation with updated availability](evidence/booking.png)

See the [event detail](evidence/detail.png), [student dashboard](evidence/dashboard.png), [conflict and rollback](evidence/conflict-mobile.png), [staff review](evidence/staff-mobile.png), [custom 404](evidence/404-mobile.png), [health response](evidence/health.png) and [browser verification record](evidence/production.txt).
