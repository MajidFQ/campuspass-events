import { ClipboardList, LoaderCircle, RotateCw } from "lucide-react";
import { eventDate } from "@/lib/date";
import type { Reservation } from "@/lib/types";

interface ListProps {
  rows?: Reservation[];
  error: Error | null;
  retry: () => void;
  actions?: (row: Reservation) => React.ReactNode;
}

export default function Reservations({ rows, error, retry, actions }: ListProps) {
  return (
    <div aria-live="polite">
      {error && (
        <div role="alert" className="notice failure mb-4">
          {error.message}
          <button className="flex items-center gap-2 mt-2 font-bold" onClick={retry}>
            <RotateCw size={15} />
            Try again
          </button>
        </div>
      )}
      {!rows && !error && (
        <div role="status" className="panel empty">
          <LoaderCircle className="animate-spin" />
          Loading reservations…
        </div>
      )}
      {rows?.length === 0 && (
        <div className="panel empty">
          <ClipboardList className="text-primary" size={34} />
          <h3>No reservations yet</h3>
          <p>
            {actions
              ? "Student requests will appear here."
              : "Select an event to make your first reservation."}
          </p>
        </div>
      )}
      {!!rows?.length && (
        <ul aria-label="Reservations" className="grid gap-4">
          {rows.map((row) => {
            const date = eventDate(row.event_date);
            return (
              <li className="panel reservation" key={row.id}>
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <h3>{row.event_title}</h3>
                  <span className={`status ${row.status}`}>
                    {row.optimistic ? "Saving…" : row.status}
                  </span>
                </div>
                <p>
                  {date.full} · {date.time} · {row.seats} seat{row.seats === 1 ? "" : "s"}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                  <span className="text-sm text-muted">
                    {row.student_name && row.student_name + " · "}
                    {!row.optimistic && "Reservation #" + row.id}
                  </span>
                  {actions?.(row)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
