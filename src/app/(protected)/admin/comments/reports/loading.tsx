import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function AdminCommentReportsLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading comment reports"
      showSearchBar
      splitLayout="sidebar-left"
      rows={4}
      rowHeightClass="h-24"
    />
  );
}
