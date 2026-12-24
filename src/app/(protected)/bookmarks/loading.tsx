import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function BookmarksLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading bookmarks"
      showTabs
      showFilterBar
      columns={4}
      cards={8}
      cardVariant="media"
    />
  );
}
