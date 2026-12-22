import { Skeleton } from "@/components/ui/Skeleton";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

export default function SupportLoading() {
  return (
    <main
      className={`${PAGE_CONTAINER_CLASS} space-y-8`}
      aria-busy="true"
      aria-label="Loading support center"
    >
      <header className="space-y-2 text-center">
        <Skeleton className="mx-auto h-4 w-40" />
        <Skeleton className="mx-auto h-9 w-56" />
        <Skeleton className="mx-auto h-5 w-96 max-w-full" />
      </header>

      <div className="space-y-6">
        <Skeleton className="h-10 w-80 max-w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]">
          <Skeleton className="h-72 rounded-xl" />
          <div className="min-w-0 space-y-4">
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      </div>
    </main>
  );
}
