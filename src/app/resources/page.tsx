import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { listEvents } from "@/lib/api";
import EventCard from "@/components/event-card";

export const metadata = { title: "Events" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; page?: string }>;

export default async function Resources({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const number = Number(params.page);
  const page = Number.isSafeInteger(number) && number > 0 ? number : 1;
  const { data, meta } = await listEvents(q, page);
  const href = (p: number) =>
    "/resources?" + new URLSearchParams({ ...(q && { q }), page: String(p) });
  return (
    <div className="wrap page">
      <div className="catalogue-top">
        <div>
          <p className="eyebrow">
            <span className="accent-line" />
            Event catalogue
          </p>
          <h1>Campus events</h1>
        </div>
        <form action="/resources" role="search" className="search-form">
          <Search size={19} aria-hidden="true" />
          <input
            name="q"
            key={q}
            type="search"
            aria-label="Search events"
            defaultValue={q}
            placeholder="Search events"
          />
          <button className="btn btn-primary small">Search</button>
        </form>
      </div>
      <div className="mb-5 flex flex-wrap gap-3 text-sm text-muted">
        <span>
          {meta.total} event{meta.total === 1 ? "" : "s"}
          {q && <> matching “{q}”</>}
        </span>
        {q && (
          <Link className="text-link" href="/resources">
            Clear search
          </Link>
        )}
      </div>
      {data.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="panel empty">
          <h2>{meta.total ? "This page is empty" : "No events found"}</h2>
          <Link className="text-link" href="/resources">
            View all events
          </Link>
        </div>
      )}
      {meta.totalPages > 1 && page <= meta.totalPages && (
        <nav aria-label="Pagination" className="pager">
          {page > 1 ? (
            <Link href={href(page - 1)}>
              <ArrowLeft size={16} /> Previous
            </Link>
          ) : (
            <span />
          )}
          <span>
            Page {page} of {meta.totalPages}
          </span>
          {page < meta.totalPages ? (
            <Link href={href(page + 1)}>
              Next <ArrowRight size={16} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
