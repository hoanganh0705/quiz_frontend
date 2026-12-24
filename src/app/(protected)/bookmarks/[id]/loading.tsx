import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function CollectionDetailLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading collection"
      columns={4}
      cards={8}
      cardVariant="media"
      showFooterSection
    />
  );
}
