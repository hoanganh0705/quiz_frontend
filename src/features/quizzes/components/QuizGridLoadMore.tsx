import { LoadMoreButton } from "@/components/ui/Pagination";

export interface QuizGridLoadMoreProps {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
}

export function QuizGridLoadMore({
  hasMore,
  isLoading,
  onLoadMore,
}: QuizGridLoadMoreProps): React.ReactElement | null {
  if (!hasMore) {
    return null;
  }

  return (
    <div
      className="mt-6 flex flex-col items-center gap-2"
      role="status"
      aria-live="polite"
      data-testid="quiz-grid-load-more"
    >
      <LoadMoreButton
        hasMore={hasMore}
        isLoading={isLoading}
        onLoadMore={onLoadMore}
        label="Load more quizzes"
        loadingLabel="Loading more quizzes…"
        data-testid="quiz-grid-load-more-button"
        className="pt-0"
      />
    </div>
  );
}
