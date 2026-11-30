export interface MilestoneTierDefinition {
  readonly key: string;
  readonly label: string;
  readonly threshold: number;
}

export const MILESTONE_LADDER: readonly MilestoneTierDefinition[] = [
  { key: "TOP_10000", label: "Top 10,000", threshold: 10000 },
  { key: "TOP_1000", label: "Top 1,000", threshold: 1000 },
  { key: "TOP_100", label: "Top 100", threshold: 100 },
  { key: "TOP_50", label: "Top 50", threshold: 50 },
  { key: "TOP_10", label: "Top 10", threshold: 10 },
  { key: "TOP_3", label: "Top 3 Podium", threshold: 3 },
  { key: "TOP_1", label: "#1 Champion", threshold: 1 },
];

export const FEATURED_MILESTONES: ReadonlySet<string> = new Set([
  "TOP_100",
  "TOP_50",
  "TOP_10",
  "TOP_3",
  "TOP_1",
]);

const MILESTONE_LABEL_MAP: Readonly<Record<string, string>> =
  Object.fromEntries(MILESTONE_LADDER.map((tier) => [tier.key, tier.label]));

export function humanizeMilestone(code: string): string {
  return MILESTONE_LABEL_MAP[code] ?? code;
}

export function extractIsoTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.iso === "string") return record.iso;
    if (typeof record.value === "string") return record.value;
    if (typeof record.date === "string") return record.date;
  }
  return null;
}

export function getRankColor(rank: number): string {
  if (rank <= 3) return "text-amber-600 dark:text-yellow-400";
  if (rank <= 10) return "text-blue-600 dark:text-blue-400";
  if (rank <= 50) return "text-emerald-600 dark:text-emerald-400";
  return "text-muted-foreground";
}

export function formatPeriodReset(resetInSeconds: number | null): string {
  if (resetInSeconds === null || Number.isNaN(resetInSeconds)) return "—";
  if (resetInSeconds <= 0) return "Resetting…";
  if (resetInSeconds < 60) return "less than a minute";
  if (resetInSeconds < 60 * 60) {
    const mins = Math.floor(resetInSeconds / 60);
    return `${mins} min`;
  }
  if (resetInSeconds < 60 * 60 * 24) {
    const hours = Math.floor(resetInSeconds / (60 * 60));
    return `${hours} hr`;
  }
  const days = Math.floor(resetInSeconds / (60 * 60 * 24));
  return `${days} days`;
}
