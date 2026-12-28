# Rendering decisions

| Page | Strategy | Reason |
| --- | --- | --- |
| `/` | SSG, static Server Component | The introduction and links are identical for all visitors. The build emits HTML without requesting an account or the catalogue. |
| `/resources` | SSR, dynamic Server Component | Each request reads its search parameters and sends `q`, `page` and `limit` to Express with `cache: "no-store"`. After a write the next request sees new seat counts. |
| `/resources/[id]` | ISR, Server Component with `revalidate = 60` | A shared event description can be reused for a minute. An empty `generateStaticParams` array permits on-demand generation. The tagged fetch expires on a successful student reservation. SQLite rechecks capacity at write time. |
| `/dashboard` | Dynamic server guard with a Client Component | The server checks the student session and loads public event choices. TanStack Query fetches private reservations in the browser and manages optimistic insertion, rollback and refetch. |
| `/login` | Dynamic Server Component with a client form | The server redirects existing sessions and validates the return destination. The form submits credentials via NextAuth and displays errors inline. |
| `/staff` | Dynamic Server Component with a client list | The server verifies the staff session on each visit. The interactive list refetches after a status change. Both staff handlers independently validate the encrypted session and the API rechecks the account role. |
| Custom 404 | Static shared error UI | Invalid IDs and upstream 404s trigger `notFound()`. The root layout keeps the same navigation and identity footer. |
| Runtime error | Client error boundary | A failed render exposes a retry action without treating a catalogue outage as an unknown event. |

The navigation reads session state in a small client subtree. Reading cookies in the root layout would make public pages depend on the visitor.
