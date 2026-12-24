import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function CategoriesLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading categories"
      showFilterBar
      columns={5}
      cards={12}
      cardVariant="media"
    />
  );
}
