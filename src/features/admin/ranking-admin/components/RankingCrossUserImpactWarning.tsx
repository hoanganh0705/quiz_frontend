"use client";

import { Info } from "lucide-react";

export interface RankingCrossUserImpactWarningProps {
  affectedUserCount?: number | null;
}

export function RankingCrossUserImpactWarning({
  affectedUserCount,
}: RankingCrossUserImpactWarningProps) {
  return (
    <div
      data-testid="ranking-cross-user-impact-warning"
      role="note"
      className="flex items-start gap-2.5 border-l-2 border-destructive pl-3 py-1 text-xs text-foreground"
    >
      <Info
        className="mt-0.5 size-3.5 shrink-0 text-destructive"
        aria-hidden="true"
      />
      <p className="leading-relaxed text-pretty">
        Snapshots current standings to history, crowns the period leader, and
        resets this period&apos;s XP to{" "}
        <span className="font-mono font-semibold tabular-nums">0</span> across
        all ranked players.
        {affectedUserCount !== undefined && affectedUserCount !== null ? (
          <>
            {" "}
            Last run affected{" "}
            <strong
              data-testid="ranking-affected-user-count"
              className="font-mono font-semibold tabular-nums text-destructive"
            >
              {affectedUserCount.toLocaleString()}
            </strong>{" "}
            user{affectedUserCount === 1 ? "" : "s"}.
          </>
        ) : null}
      </p>
    </div>
  );
}
