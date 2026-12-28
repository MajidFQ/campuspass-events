"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Reservations from "@/components/reservations";
import { requestJson } from "@/lib/client-api";
import type { CampusEvent, Reservation } from "@/lib/types";
import BookingForm, { type BookingInput } from "./booking-form";

interface Props {
  userId: string;
  events: CampusEvent[] | null;
  selectedId: number;
}

export default function Dashboard({ userId, events, selectedId }: Props) {
  const client = useQueryClient();
  const router = useRouter();
  const queryKey = ["reservations", userId];
  const bookings = useQuery({
    queryKey,
    queryFn: ({ signal }) => requestJson<Reservation[]>("/api/bookings/mine", { signal }),
  });
  const create = useMutation({
    mutationFn: ({ event, seats }: BookingInput) =>
      requestJson<{ message: string; reservationId: number }>("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_id: event.id, seats }),
      }),
    async onMutate({ event, seats }) {
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData<Reservation[]>(queryKey);
      const optimistic: Reservation = {
        id: -Date.now(),
        event_id: event.id,
        event_title: event.title,
        event_date: event.event_date,
        created_at: new Date().toISOString(),
        seats,
        status: "pending",
        optimistic: true,
      };
      client.setQueryData(queryKey, [optimistic, ...(previous ?? [])]);
      return { previous, temporaryId: optimistic.id };
    },
    onError(_error, _input, context) {
      if (context) client.setQueryData(queryKey, context.previous);
    },
    onSuccess(data, _input, context) {
      client.setQueryData<Reservation[]>(queryKey, (rows) =>
        rows?.map((row) =>
          row.id === context.temporaryId
            ? { ...row, id: data.reservationId, optimistic: false }
            : row,
        ),
      );
    },
    async onSettled() {
      router.refresh();
      await client.invalidateQueries({ queryKey });
    },
  });

  return (
    <div className="dashboard-grid">
      <section className="panel booking">
        <h2>New reservation</h2>
        {events === null ? (
          <p role="alert" className="notice failure mt-5">
            Couldn’t load events.{" "}
            <button onClick={() => router.refresh()} className="font-bold">
              Try again
            </button>
          </p>
        ) : events.length === 0 ? (
          <p className="mt-5">No events available.</p>
        ) : (
          <BookingForm
            events={events}
            selectedId={selectedId}
            key={selectedId}
            disabled={!bookings.data}
            saving={create.isPending}
            error={create.error}
            success={create.data?.message}
            onReserve={(input) => create.mutate(input)}
            reset={create.reset}
          />
        )}
      </section>
      <section className="min-w-0">
        <h2 className="mb-5">Reservation history</h2>
        <Reservations
          rows={bookings.data}
          error={bookings.error}
          retry={() => bookings.refetch()}
        />
      </section>
    </div>
  );
}
