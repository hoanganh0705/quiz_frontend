import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function SupportLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading support center"
      showSearchBar
      splitLayout="sidebar-left"
      rows={4}
      rowHeightClass="h-20"
    />
  );
}
