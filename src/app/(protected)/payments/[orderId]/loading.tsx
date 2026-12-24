import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function PaymentOrderLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading payment order"
      splitLayout="sidebar-left"
      rows={4}
      rowHeightClass="h-20"
    />
  );
}
