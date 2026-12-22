import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import type React from "react";

export default function VipLoading(): React.ReactElement {
  return (
    <div className={`${PAGE_CONTAINER_CLASS} space-y-8`}>
      <div className="space-y-2">
        <div className="h-8 w-44 rounded-md bg-muted animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded-md bg-muted animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-56 rounded-xl border bg-muted/40 animate-pulse"
          />
        ))}
      </div>
      <div className="h-64 rounded-xl border bg-muted/40 animate-pulse" />
    </div>
  );
}
