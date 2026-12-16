/**
 * One date style for the whole app: "Dec 16, 2026" and "Dec 16, 2026, 3:36 PM".
 * Use these instead of toLocaleString(), which adds seconds and switches to
 * numeric dates.
 */
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDate(time: number | string | Date) {
  return dateFormat.format(new Date(time));
}

export function formatDateTime(time: number | string | Date) {
  return dateTimeFormat.format(new Date(time));
}
