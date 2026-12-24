import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function AdminLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading admin page"
      testId="admin-loading-boundary"
      showStatsRow
      statsCount={4}
      rows={4}
    />
  );
}
