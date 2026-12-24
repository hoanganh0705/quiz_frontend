import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function QuizzesLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading quizzes"
      testId="quizzes-loading"
      gridTestId="quizzes-loading-grid"
      showFilterBar
      columns={4}
      cards={12}
      cardVariant="media"
    />
  );
}
