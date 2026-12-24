import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function MessagesLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading messages"
      splitLayout="sidebar-left"
      rows={5}
      rowHeightClass="h-14"
    />
  );
}
