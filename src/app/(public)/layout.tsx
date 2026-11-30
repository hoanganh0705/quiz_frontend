import type { ReactNode } from "react";

import { FollowedLookupHydrator } from "@/components/shell/FollowedLookupHydrator";

import { BookmarksLookupHydrator } from "@/features/bookmarks/components/BookmarksLookupHydrator";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <FollowedLookupHydrator />
      <BookmarksLookupHydrator />
      {children}
    </>
  );
}
