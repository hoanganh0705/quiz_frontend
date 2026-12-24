import { ListPageSkeleton } from "@/components/ui/loading-states/PageSkeletons";

export default function SettingsLoading() {
  return (
    <ListPageSkeleton
      ariaLabel="Loading settings"
      showHeaderAction
      splitLayout="sidebar-left"
      rows={5}
      rowHeightClass="h-20"
    />
  );
}
