import { render, screen } from "@testing-library/react";
import EventCard from "@/components/event-card";

test("event card shows remaining seats, links to the correct event and handles sell-out", () => {
  const event = {
    id: 8,
    title: "Robotics Workshop",
    description: "Build a robot.",
    event_date: "2027-01-08 09:30",
    available_seats: 3,
    total_seats: 18,
  };
  const { rerender } = render(<EventCard event={event} />);
  expect(screen.getByRole("link", { name: /Robotics Workshop/ })).toHaveAttribute(
    "href",
    "/resources/8",
  );
  expect(screen.getByText("3 of 18 seats left")).toBeVisible();
  rerender(<EventCard event={{ ...event, available_seats: 0 }} />);
  expect(screen.getByText("Sold out")).toBeVisible();
});
