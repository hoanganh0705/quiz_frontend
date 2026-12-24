import {
  FORMATTED_DATE_PLACEHOLDER,
  formatTimestamp as formatSharedTimestamp,
} from "@/shared/utils/date-utils";

export type ModerationReportStatus =
  | "open"
  | "reviewed"
  | "dismissed"
  | "actioned";

export type ModerationRowStatus = "pending" | "resolved";

export type ModerationStatusTone = "warning" | "success";

export interface ModerationStatusView {
  label: string;
  pill: ModerationRowStatus;
  tone: ModerationStatusTone;
}

export const MODERATION_STATUS_BADGE: Readonly<
  Record<ModerationReportStatus, ModerationStatusView>
> = Object.freeze({
  open: { label: "Pending", pill: "pending", tone: "warning" },
  reviewed: { label: "Reviewed", pill: "resolved", tone: "success" },
  dismissed: { label: "Dismissed", pill: "resolved", tone: "success" },
  actioned: { label: "Actioned", pill: "resolved", tone: "success" },
});

export const MODERATION_SHOW_OPTIONS: ReadonlyArray<{
  value: ModerationRowStatus;
  label: string;
}> = Object.freeze([
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
] as const);

export function formatModerationReason(
  reason: string,
  fallback = "Reported content",
): string {
  if (!reason) return fallback;
  return reason
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatModerationTimestamp(
  value: string | null | undefined,
): string {
  if (typeof value !== "string" || value.length === 0) return "";
  const formatted = formatSharedTimestamp(value);
  return formatted === FORMATTED_DATE_PLACEHOLDER ? value : formatted;
}

export function formatModerationRowTimestamp(
  value: string | null | undefined,
  includeYear = false,
): string {
  if (typeof value !== "string" || value.length === 0) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    ...(includeYear ? { year: "numeric" as const } : {}),
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}
