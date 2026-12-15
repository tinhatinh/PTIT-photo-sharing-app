/**
 * Format a date/time string or Date object into a user-friendly string.
 */
export function formatDateTime(value) {
  if (!value) {
    return "";
  }

  let dateObj;
  if (value instanceof Date) {
    dateObj = value;
  } else if (typeof value === "string") {
    // Handle "YYYY-MM-DD HH:mm:ss" format consistently across browsers
    const normalized =
      /^\d{4}-\d{2}-\d{2} \d{1,2}:\d{2}:\d{2}$/.test(value)
        ? value.replace(" ", "T")
        : value;
    dateObj = new Date(normalized);
  } else {
    dateObj = new Date(value);
  }

  if (Number.isNaN(dateObj.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(dateObj);
}
