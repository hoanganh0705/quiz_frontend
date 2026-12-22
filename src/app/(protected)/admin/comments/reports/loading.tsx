import { Skeleton } from "@/components/ui/Skeleton";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

export default function AdminCommentReportsLoading() {
  return (
    <div className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}>
      <div className="pb-6">
        <Skeleton className="h-9 w-56" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-44 rounded-md" />
          <Skeleton className="h-8 w-20 rounded-md" />
        </div>
        <Skeleton className="h-4 w-28" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-border bg-card p-3 space-y-2.5">
          {[1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-24 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="hidden lg:block lg:col-span-7 h-[75vh] w-full rounded-xl" />
      </div>
    </div>
  );
}
