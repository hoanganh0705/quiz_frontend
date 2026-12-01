import { Skeleton } from "@/components/ui/Skeleton";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";
import { cn } from "@/shared/utils/merge-class-names";

export default function MessagesLoading() {
  return (
    <div className={cn(PAGE_CONTAINER_CLASS, "space-y-6")}>
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid h-[calc(100vh-14rem)] min-h-[30rem] overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[320px_1fr]">
        <div className="space-y-3 border-r border-border p-3">
          <Skeleton className="h-10 w-full rounded-md" />
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3 p-2">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden flex-col justify-between p-4 lg:flex">
          <Skeleton className="h-10 w-48" />
          <div className="space-y-3">
            <Skeleton className="h-10 w-2/5 rounded-xl" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-xl" />
          </div>
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}
