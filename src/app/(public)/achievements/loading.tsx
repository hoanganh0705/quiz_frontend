import { CardGridPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function AchievementsLoading() {
  return (
    <CardGridPageSkeleton
      ariaLabel="Loading achievements"
      showTabs
      columns={4}
      cards={8}
      cardHeightClass="h-44"
    />
  );
}
