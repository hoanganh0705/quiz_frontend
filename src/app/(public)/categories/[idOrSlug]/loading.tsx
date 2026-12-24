import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function CategoryDetailLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading category detail page"
      testId="category-detail-loading"
      gridTestId="category-detail-grid-skeleton"
      showHeaderAction
      columns={4}
      cards={12}
      cardVariant="media"
    />
  );
}
