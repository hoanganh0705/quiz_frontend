export const FORMATTED_DATE_PLACEHOLDER = "—";

export function formatShortDate(
  value: string | null | undefined,
  locale = "en-US",
): string {
  if (!value || typeof value !== "string") {
    return FORMATTED_DATE_PLACEHOLDER;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return FORMATTED_DATE_PLACEHOLDER;
  }
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(parsed);
}

export function formatTimestamp(
  value: string | null | undefined,
  locale = "en-US",
): string {
  if (!value || typeof value !== "string") {
    return FORMATTED_DATE_PLACEHOLDER;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return FORMATTED_DATE_PLACEHOLDER;
  }
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function formatRelativeTime(
  dateString: string | null | undefined,
): string {
  if (!dateString || typeof dateString !== "string") {
    return FORMATTED_DATE_PLACEHOLDER;
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return FORMATTED_DATE_PLACEHOLDER;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  return formatShortDate(dateString);
}
