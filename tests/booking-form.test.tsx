import { fireEvent, render, screen } from "@testing-library/react";
import BookingForm from "@/app/dashboard/booking-form";

test("reservation requires an event and a positive whole seat count", () => {
  const reserve = jest.fn();
  const event = {
    id: 2,
    title: "AI in Everyday Life",
    description: "A campus talk.",
    event_date: "2027-01-10 12:00",
    available_seats: 4,
    total_seats: 50,
  };
  render(
    <BookingForm
      events={[event]}
      selectedId={0}
      disabled={false}
      saving={false}
      error={null}
      onReserve={reserve}
      reset={jest.fn()}
    />,
  );
  const submit = screen.getByRole("button", { name: "Reserve seats" });
  fireEvent.click(submit);
  expect(screen.getByRole("alert")).toHaveTextContent("Choose an event.");
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
  const input = screen.getByRole("spinbutton");
  fireEvent.change(input, { target: { value: "" } });
  fireEvent.click(submit);
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a whole number of seats");
  expect(reserve).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "2" } });
  fireEvent.click(submit);
  expect(reserve).toHaveBeenCalledWith({ event, seats: 2 });
});
