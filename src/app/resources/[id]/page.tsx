import { ArrowLeft, ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Availability, DateBlock } from "@/components/event-card";
import { eventDetail } from "@/lib/api";
import { eventDate } from "@/lib/date";

export const revalidate = 60;

// Cache each valid ID on the first visit, including events added after deployment.
export function generateStaticParams() {
  return [];
}

export default async function EventDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await eventDetail(id);
  if (!event) notFound();
  const date = eventDate(event.event_date);
  return (
    <div className="wrap page narrow">
      <Link className="text-link inline-flex gap-2 items-center mb-7" href="/resources">
        <ArrowLeft size={16} /> All events
      </Link>
      <article className="panel detail">
        <DateBlock event={event} />
        <h1>{event.title}</h1>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <span>
            <CalendarDays size={18} />
            {date.full}
          </span>
          <span>
            <Clock3 size={18} />
            {date.time} PKT
          </span>
        </div>
        <p className="my-7">{event.description}</p>
        <div className="flex flex-wrap justify-between items-center gap-5 border-t border-dashed border-line pt-6">
          <Availability event={event} />
          {event.available_seats > 0 && (
            <Link href={`/dashboard?event=${event.id}`} className="btn btn-primary">
              Reserve seats <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </article>
      <p className="text-center mt-6 text-sm">
        Availability refreshes every minute. Seats are checked again when you reserve.
      </p>
    </div>
  );
}
