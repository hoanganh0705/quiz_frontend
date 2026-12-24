import { TablePageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function AdminQuizzesLoading() {
  return (
    <TablePageSkeleton
      ariaLabel="Loading quizzes"
      showHeaderAction
      showToolbar
      rows={8}
    />
  );
}
