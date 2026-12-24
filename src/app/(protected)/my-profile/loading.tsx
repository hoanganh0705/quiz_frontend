import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function ProfileLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading profile"
      showStatsRow
      statsCount={4}
      splitLayout="sidebar-right"
      rows={4}
      rowHeightClass="h-20"
    />
  );
}
