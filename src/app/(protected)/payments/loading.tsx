import { TablePageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function PaymentsLoading() {
  return (
    <TablePageSkeleton
      ariaLabel="Loading payments"
      showToolbar
      rows={6}
    />
  );
}
