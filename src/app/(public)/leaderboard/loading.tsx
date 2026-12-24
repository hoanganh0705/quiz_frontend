import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function LeaderboardLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading leaderboard page"
      showHeaderAction
      showSearchBar
      showStatsRow
      statsCount={3}
      splitLayout="sidebar-right"
      rows={10}
      rowHeightClass="h-14"
    />
  );
}
