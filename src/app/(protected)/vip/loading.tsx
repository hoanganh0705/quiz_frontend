import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function VipLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading VIP plans"
      columns={3}
      cards={3}
      cardHeightClass="h-56"
      showFooterSection
    />
  );
}
