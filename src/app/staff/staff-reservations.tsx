"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestJson } from "@/lib/client-api";
import Reservations from "@/components/reservations";
import type { Reservation, Status } from "@/lib/types";

const queryKey = ["staff", "reservations"];
const url = "/api/staff/reservations";
const actions: Record<Status, [Status, string][]> = {
  pending: [
    ["confirmed", "Confirm"],
    ["cancelled", "Cancel"],
  ],
  confirmed: [
    ["completed", "Complete"],
    ["cancelled", "Cancel"],
  ],
  completed: [],
  cancelled: [],
};

export default function StaffReservations() {
  const client = useQueryClient();
  const bookings = useQuery({
    queryKey,
    queryFn: ({ signal }) => requestJson<Reservation[]>(url, { signal }),
  });
  const change = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Status }) =>
      requestJson<{ message: string }>(url + "/" + id + "/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    onSettled: () => client.invalidateQueries({ queryKey }),
  });
  return (
    <>
      {change.error && (
        <p className="notice failure mb-4" role="alert">
          {change.error.message}
        </p>
      )}
      {change.data && (
        <p className="notice success mb-4" role="status">
          {change.data.message}
        </p>
      )}
      <Reservations
        rows={bookings.data}
        error={bookings.error}
        retry={() => bookings.refetch()}
        actions={(row) => (
          <div className="flex gap-2">
            {actions[row.status].map(([status, label]) => (
              <button
                className={`btn small ${status === "cancelled" ? "btn-outline" : "btn-primary"}`}
                key={status}
                disabled={change.isPending}
                onClick={() => {
                  if (
                    status !== "cancelled" ||
                    window.confirm("Cancel reservation #" + row.id + " and release its seats?")
                  ) {
                    change.mutate({ id: row.id, status });
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      />
    </>
  );
}
