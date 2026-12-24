import { TablePageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function QuizHistoryLoading() {
  return (
    <TablePageSkeleton
      ariaLabel="Loading quiz history"
      showToolbar
      rows={8}
    />
  );
}
