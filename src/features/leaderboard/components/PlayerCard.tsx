import Link from "next/link";
import { VipAvatarRing } from "@/features/vip";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Trophy, Zap, Flame } from "lucide-react";
import { cn } from "@/shared/utils/merge-class-names";
import type { Player } from "@/features/users/types";

function getRankTheme(rank: number) {
  if (rank === 1) {
    return {
      label: "#1",
      bannerClass: "bg-brutal-yellow",
      badgeClass: "bg-card text-foreground border-border",
    };
  }
  if (rank === 2) {
    return {
      label: "#2",
      bannerClass: "bg-accent",
      badgeClass: "bg-card text-foreground border-border",
    };
  }
  if (rank === 3) {
    return {
      label: "#3",
      bannerClass: "bg-brutal-yellow-soft",
      badgeClass: "bg-card text-foreground border-border",
    };
  }
  return {
    label: `#${rank}`,
    bannerClass: "bg-muted",
    badgeClass: "bg-card text-foreground border-border",
  };
}

export function PlayerCard({
  id,
  name,
  rank,
  score,
  avatarUrl,
  levelString,
  streak,
  isVip,
}: Player & { isVip?: boolean }) {
  const rankTheme = getRankTheme(rank);
  const profileHref = `/profile/${id || ""}`;

  return (
    <Link
      href={profileHref}
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border-2 border-border bg-card text-foreground brutal-shadow-sm brutal-press"
    >
      {/* Rank-tinted Editorial Grid Top Banner */}
      <div
        className={cn(
          "relative flex h-20 w-full items-start justify-between border-b-2 border-border bg-editorial-grid p-3",
          rankTheme.bannerClass,
        )}
      >
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums",
            rankTheme.badgeClass,
          )}
        >
          {rank <= 3 && <Trophy className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />}
          <span>{rankTheme.label}</span>
        </span>

        {levelString ? (
          <span className="rounded-full border-2 border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
            {levelString}
          </span>
        ) : null}
      </div>

      {/* Avatar & Player Info */}
      <div className="relative -mt-9 flex flex-1 flex-col items-center px-4 pb-4">
        <VipAvatarRing isVip={Boolean(isVip)} size="md" gapClassName="bg-card">
          <Avatar className="h-16 w-16 border-[3px] border-border bg-card">
            <AvatarImage src={avatarUrl || "/placeholder.svg"} alt={name} />
            <AvatarFallback className="bg-accent font-extrabold text-foreground text-sm">
              {name
                .split(" ")
                .filter(Boolean)
                .map((n) => n[0])
                .slice(0, 2)
                .join("") || "U"}
            </AvatarFallback>
          </Avatar>
        </VipAvatarRing>

        <h3 className="mt-3 max-w-full truncate text-center font-display text-lg font-extrabold tracking-tight text-foreground transition-colors group-hover:text-brand">
          {name}
        </h3>

        {/* Inset Neo-Brutalist XP & Streak Bar */}
        <div className="mt-auto pt-3 w-full">
          <div className="flex items-center justify-around gap-2 rounded-xl border-2 border-border bg-background px-3 py-2">
            <div className="flex flex-col items-center">
              <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Zap className="h-3 w-3 text-brand fill-brand" aria-hidden="true" />
                <span>XP</span>
              </span>
              <span className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-foreground">
                {(score ?? 0).toLocaleString()}
              </span>
            </div>

            {streak !== undefined && streak > 0 ? (
              <div className="flex flex-col items-center border-l-2 border-border/25 pl-3">
                <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <Flame className="h-3 w-3 text-amber-500 fill-amber-500" aria-hidden="true" />
                  <span>Streak</span>
                </span>
                <span className="mt-0.5 font-mono text-base font-extrabold tabular-nums text-foreground">
                  {streak}d
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
