"use client";

import { Ticket } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/client-api";
import type { CampusEvent } from "@/lib/types";

export interface BookingInput {
  event: CampusEvent;
  seats: number;
}

interface BookingFormProps {
  events: CampusEvent[];
  selectedId: number;
  disabled: boolean;
  saving: boolean;
  error: Error | null;
  success?: string;
  onReserve: (input: BookingInput) => void;
  reset: () => void;
}

export default function BookingForm({
  events,
  selectedId,
  disabled,
  saving,
  error,
  success,
  onReserve,
  reset,
}: BookingFormProps) {
  const [id, setId] = useState(events.find((event) => event.id === selectedId)?.id ?? 0);
  const [validation, setValidation] = useState("");
  const selected = events.find((event) => event.id === id);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const seats = Number(new FormData(e.currentTarget).get("seats"));
    if (!selected) return setValidation("Choose an event.");
    if (!Number.isSafeInteger(seats) || seats < 1)
      return setValidation("Enter a whole number of seats, at least 1.");
    setValidation("");
    onReserve({ event: selected, seats });
  }
  const conflict = error instanceof ApiError && error.status === 409;
  const invalid = error instanceof ApiError && error.status === 422;
  return (
    <form
      noValidate
      className="form"
      onSubmit={submit}
      onChange={() => {
        setValidation("");
        reset();
      }}
    >
      <label>
        Event
        <select
          name="event"
          value={id}
          disabled={saving}
          required
          onChange={(e) => setId(Number(e.target.value))}
        >
          <option value="0">Choose an event</option>
          {events.map((event) => (
            <option value={event.id} key={event.id}>
              {event.title}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <p className="text-sm -mt-3">
          {selected.available_seats} of {selected.total_seats} seats left
        </p>
      )}
      <label>
        Number of seats
        <input
          name="seats"
          type="number"
          min="1"
          step="1"
          defaultValue="1"
          disabled={saving}
          required
        />
      </label>
      {(validation || error) && (
        <div className="notice failure" role="alert">
          {conflict && <strong>Reservation conflict</strong>}
          {invalid && <strong>Check your reservation</strong>}
          <span>{validation || error?.message}</span>
        </div>
      )}
      {success && (
        <p role="status" className="notice success">
          {success}
        </p>
      )}
      <button className="btn btn-primary" disabled={disabled || saving}>
        <Ticket size={18} />
        {saving ? "Reserving…" : "Reserve seats"}
      </button>
    </form>
  );
}
