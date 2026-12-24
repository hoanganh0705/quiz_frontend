import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function Loading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading my quizzes"
      showHeaderAction
      showTabs
      columns={3}
      cards={6}
      cardVariant="media"
    />
  );
}
