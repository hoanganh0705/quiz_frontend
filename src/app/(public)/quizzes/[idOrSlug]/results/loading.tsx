import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function QuizResultsLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading quiz results"
      showStatsRow
      statsCount={3}
      rows={4}
      rowHeightClass="h-24"
    />
  );
}
