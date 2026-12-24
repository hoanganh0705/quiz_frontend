import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function SearchLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading search"
      showSearchBar
      rows={4}
      rowHeightClass="h-16"
    />
  );
}
