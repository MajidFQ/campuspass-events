// Midterm timestamps are local campus times without a timezone offset.
// Format the wall time consistently in the browser and on the server.
export function eventDate(value: string) {
  const date = new Date(value.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return { full: value, month: "", day: "", time: "" };
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(date);
  return {
    full: format({ weekday: "short", month: "short", day: "numeric", year: "numeric" }),
    month: format({ month: "short" }),
    day: format({ day: "2-digit" }),
    time: format({ hour: "numeric", minute: "2-digit" }),
  };
}
