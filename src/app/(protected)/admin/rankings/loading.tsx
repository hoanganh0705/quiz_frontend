import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function AdminRankingsLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading rankings"
      showStatsRow
      statsCount={1}
      columns={2}
      cards={2}
      cardHeightClass="h-80"
    />
  );
}
