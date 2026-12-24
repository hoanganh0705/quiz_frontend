import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function FriendsLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading friends and social"
      showHeaderAction
      splitLayout="sidebar-right"
      rows={6}
      rowHeightClass="h-20"
    />
  );
}
