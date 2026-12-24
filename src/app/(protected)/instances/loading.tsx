import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function InstancesLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading live battles"
      showHeaderAction
      showFilterBar
      columns={3}
      cards={6}
      cardVariant="media"
    />
  );
}
