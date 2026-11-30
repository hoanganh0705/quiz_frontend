"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  getPositionForPeriod,
  useMyRanking,
} from "@/features/leaderboard/hooks/useMyRanking";

import { ArenaPulseRailCard } from "./ArenaPulseRailCard";
import { FindFriendsPopup } from "./FindFriendsPopup";
import { FriendsLeaderboardStage } from "./FriendsLeaderboardStage";
import {
  LeaderboardHeader,
  type LeaderboardArenaScope,
} from "./LeaderboardHeader";
import {
  LeaderboardPage,
  type LeaderboardSummarySnapshot,
} from "./LeaderboardPage";
import { MilestonesList } from "./MilestonesList";
import { PersonalTelemetryRailCard } from "./PersonalTelemetryRailCard";
import { PlayerDossierSheet } from "./PlayerDossierSheet";
import { RankingHistoryCard } from "./RankingHistoryCard";
import { RankingSummaryCard } from "./RankingSummaryCard";

import type { SelectedPlayerPreview } from "@/features/leaderboard/hooks/usePlayerDossier";
import type { LeaderboardPeriod } from "@/features/leaderboard/services/leaderboard.service";

const QUERY_PERIOD = "period";
const DEFAULT_PERIOD: LeaderboardPeriod = "all_time";

function parsePeriod(
  value: string | null | undefined,
): LeaderboardPeriod | undefined {
  if (value === "weekly" || value === "monthly" || value === "all_time") {
    return value;
  }
  return undefined;
}

export function LeaderboardArena() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const urlPeriod = useMemo(
    () => parsePeriod(searchParams?.get(QUERY_PERIOD)),
    [searchParams],
  );
  const [localPeriod, setLocalPeriod] = useState<LeaderboardPeriod>(
    urlPeriod ?? DEFAULT_PERIOD,
  );
  const period = urlPeriod ?? localPeriod;

  const [scope, setScope] = useState<LeaderboardArenaScope>("global");
  const [summary, setSummary] = useState<LeaderboardSummarySnapshot>({
    totalParticipants: null,
    resetInSeconds: null,
  });
  const [selectedPlayer, setSelectedPlayer] =
    useState<SelectedPlayerPreview | null>(null);
  const [showFindFriends, setShowFindFriends] = useState(false);

  const { data: myRanking } = useMyRanking();
  const myPosition = getPositionForPeriod(myRanking, period);
  const currentUserRank = myPosition?.rank ?? null;

  const handlePeriodChange = useCallback(
    (next: LeaderboardPeriod) => {
      setLocalPeriod(next);
      try {
        const params = new URLSearchParams(
          searchParams ? Array.from(searchParams.entries()) : [],
        );
        if (next === DEFAULT_PERIOD) {
          params.delete(QUERY_PERIOD);
        } else {
          params.set(QUERY_PERIOD, next);
        }
        const qs = params.toString();
        router.replace(qs.length > 0 ? `${pathname}?${qs}` : pathname, {
          scroll: false,
        });
      } catch {
        // Fallback for isolated test environments without Next router context
      }
    },
    [pathname, router, searchParams],
  );

  const handleSummaryChange = useCallback(
    (next: LeaderboardSummarySnapshot) => {
      setSummary((prev) =>
        prev.totalParticipants === next.totalParticipants &&
        prev.resetInSeconds === next.resetInSeconds
          ? prev
          : next,
      );
    },
    [],
  );

  const handleOpenFindFriends = useCallback(() => {
    setShowFindFriends(true);
  }, []);

  const handleCloseFindFriends = useCallback(() => {
    setShowFindFriends(false);
  }, []);

  const handleSelectPlayer = useCallback((player: SelectedPlayerPreview) => {
    setSelectedPlayer(player);
  }, []);

  const handleCloseDossier = useCallback(() => {
    setSelectedPlayer(null);
  }, []);

  return (
    <div className="@container space-y-6 md:space-y-8">
      <LeaderboardHeader
        period={period}
        onPeriodChange={handlePeriodChange}
        scope={scope}
        onScopeChange={setScope}
        totalParticipants={summary.totalParticipants}
        resetInSeconds={summary.resetInSeconds}
        onOpenFindFriends={handleOpenFindFriends}
      />

      <RankingSummaryCard period={period} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-6">
          <div
            role="tabpanel"
            id={`arena-scope-panel-${scope}`}
            aria-labelledby={`arena-scope-tab-${scope}`}
          >
            {scope === "global" ? (
              <LeaderboardPage
                period={period}
                onPeriodChange={handlePeriodChange}
                onSummaryChange={handleSummaryChange}
                onSelectPlayer={handleSelectPlayer}
                hideInlinePeriodSelector
              />
            ) : (
              <FriendsLeaderboardStage
                period={period}
                onOpenFindFriends={handleOpenFindFriends}
                onSelectPlayer={handleSelectPlayer}
              />
            )}
          </div>

          <RankingHistoryCard period={period} />
        </div>

        <aside
          aria-label="Competitive telemetry and arena pulse"
          className="lg:col-span-4 lg:sticky lg:top-20 space-y-6 min-w-0"
        >
          <PersonalTelemetryRailCard
            period={period}
            onSelectPlayer={handleSelectPlayer}
            hideStandingSummary
          />
          <MilestonesList />
          <ArenaPulseRailCard
            period={period}
            currentUserRank={currentUserRank}
            onSelectPlayer={handleSelectPlayer}
          />
        </aside>
      </div>

      <PlayerDossierSheet
        player={selectedPlayer}
        period={period}
        onClose={handleCloseDossier}
      />

      <FindFriendsPopup
        isOpen={showFindFriends}
        onClose={handleCloseFindFriends}
      />
    </div>
  );
}
