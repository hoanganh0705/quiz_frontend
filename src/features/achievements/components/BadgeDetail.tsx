"use client";

import { createElement } from "react";

import { Award, CheckCircle2, Clock, Lock, Sparkles, Users } from "lucide-react";

import {
  AchievementErrorState,
  BadgeDetailSkeleton,
  getBadgeIconComponent,
  TIER_CONFIG,
} from "@/features/achievements/components/shared/AchievementShared";
import { useBadge } from "@/features/achievements/hooks";

import type { BadgeTier } from "@/features/achievements/types";

interface BadgeDetailProps {
  code: string;
  className?: string;
}

export function BadgeDetail({ code, className }: BadgeDetailProps) {
  const isCodeEmpty = typeof code !== "string" || code.length === 0;
  const effectiveCode = isCodeEmpty ? null : code;
  const { badge, isLoading, error, retry, isPrivate } = useBadge(effectiveCode);

  if (isCodeEmpty) return null;

  if (isLoading && !badge) {
    return <BadgeDetailSkeleton className={className} />;
  }

  if (error && !badge) {
    if (isPrivate) {
      return (
        <section
          data-testid="badge-detail-hidden"
          aria-label="Badge hidden"
          className={`rounded-2xl border-2 border-border bg-card p-8 text-center brutal-shadow-sm ${className ?? ""}`}
        >
          <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Lock aria-hidden="true" className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold tracking-tight">Badge hidden</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            This badge is no longer available. It may have been retired or
            removed from the catalog.
          </p>
        </section>
      );
    }
    return (
      <AchievementErrorState
        error={error}
        onRetry={() => void retry()}
        className={className}
      />
    );
  }

  if (!badge) {
    return null;
  }

  if (badge.deprecated) {
    return (
      <section
        data-testid="badge-detail-tombstone"
        aria-label="Deprecated badge"
        className={`rounded-xl border border-dashed border-border/80 bg-muted/20 p-8 text-center ${className ?? ""}`}
      >
        <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Award aria-hidden="true" className="h-7 w-7" />
        </div>
        <h2 className="text-base font-bold tracking-tight">
          This badge has been retired
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          The &ldquo;{badge.name}&rdquo; badge is no longer awarded. Existing
          earners retain their achievement.
        </p>
      </section>
    );
  }

  const tierCfg = TIER_CONFIG[badge.tier as BadgeTier] ?? TIER_CONFIG.BRONZE;
  const badgeIcon = getBadgeIconComponent(
    badge.name,
    badge.description,
    badge.code,
  );
  const earnConditions = badge.earnConditions ?? [];
  const isDeferredSchedule = badge.evaluationMode === "deferred";

  return (
    <article
      data-testid="badge-detail"
      aria-label={`Badge detail: ${badge.name}`}
      className={`space-y-5 ${className ?? ""}`}
    >
      <header className="flex items-center gap-4">
        <div
          className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-border brutal-shadow-xs ${tierCfg.iconBg}`}
        >
          {createElement(badgeIcon, {
            "aria-hidden": true,
            className: "h-9 w-9 stroke-[2.25]",
          })}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-display text-xl sm:text-2xl font-extrabold tracking-tight">
              {badge.name}
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border-2 border-border px-2.5 py-0.5 text-xs font-extrabold uppercase ${tierCfg.badgeBg} ${tierCfg.textColor}`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {badge.tier}
          </span>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs font-bold text-muted-foreground flex items-center justify-end gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Earned by
          </p>
          <p className="font-mono text-lg font-extrabold tabular-nums">
            {badge.totalEarned.toLocaleString()}
          </p>
        </div>
      </header>

      {badge.description ? (
        <div className="rounded-2xl border-2 border-border bg-brutal-yellow-soft p-4">
          <p className="text-sm leading-relaxed text-foreground">
            {badge.description}
          </p>
        </div>
      ) : null}

      {earnConditions.length > 0 || isDeferredSchedule ? (
        <section
          aria-label="Earn conditions"
          data-testid="badge-earn-conditions"
          className="rounded-2xl border-2 border-border bg-card p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              How to earn
            </h3>
            {isDeferredSchedule ? (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Evaluated on schedule
              </span>
            ) : null}
          </div>
          {earnConditions.length > 0 ? (
            <ul className="space-y-1.5 list-none">
              {earnConditions.map((condition, idx) => (
                <li
                  key={`${condition.ruleType}-${condition.metric ?? idx}`}
                  className="flex items-center gap-2 text-sm text-foreground"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <span>{condition.description}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </article>
  );
}
