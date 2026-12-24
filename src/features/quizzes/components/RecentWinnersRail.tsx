import { Sparkles } from "lucide-react";
import type { RecentWinnersResponseDto } from "@/lib/api/generated/schemas";

interface RecentWinnersRailProps {
  data: RecentWinnersResponseDto | null | undefined;
}

export function RecentWinnersRail({
  data,
}: RecentWinnersRailProps): React.ReactElement | null {
  const winners = data?.winners ?? [];

  if (winners.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recent winners"
      className="rounded-2xl border-2 border-border bg-brutal-yellow-soft dark:bg-card bg-editorial-grid p-5 sm:p-6 brutal-shadow-md"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          Recent Winners
        </h2>
      </div>
      <ul
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        data-testid="recent-winners-rail"
      >
        {winners.slice(0, 6).map((winner) => (
          <li
            key={winner.userId + winner.wonAt}
            className="flex items-start gap-3 rounded-xl border-2 border-border bg-card p-3.5 brutal-shadow-xs"
            data-testid="recent-winners-item"
          >
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-bold text-foreground">
                {winner.username}
              </p>
              <p className="truncate text-xs text-muted-foreground mt-0.5">
                {winner.quizTitle}
              </p>
              <p className="mt-1.5 text-xs font-mono font-bold text-brand tabular-nums">
                {winner.amountWon} · {winner.timeAgo}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
