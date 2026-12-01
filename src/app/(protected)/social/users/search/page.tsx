"use client";

import Link from "next/link";
import { Suspense, useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { UserSearchResults } from "@/features/social/lists/UserSearchResults";

import { Button } from "@/components/ui/Button";
import { RouteGateSkeleton } from "@/components/ui/loading-states";

import { LOGIN_ROUTE } from "@/shared/config/routes";

function SearchRouteGate(): React.ReactElement {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { isAuthenticated, isBootstrapping } = useAuthSession();

  const query = useMemo(() => searchParams.get("q") ?? "", [searchParams]);

  const handleQueryChange = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next.trim() === "") {
        params.delete("q");
      } else {
        params.set("q", next);
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  if (isBootstrapping) {
    return <RouteGateSkeleton />;
  }

  if (!isAuthenticated) {
    return (
      <section
        data-testid="social-search-auth-required"
        className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6"
      >
        <h1 className="text-xl font-bold text-foreground">
          Sign in to search players
        </h1>
        <p className="text-sm text-muted-foreground">
          You need an active QuizHub session to search profiles and send
          friend requests.
        </p>
        <Button asChild size="sm">
          <Link
            href={`${LOGIN_ROUTE}?redirect=${encodeURIComponent("/social/users/search")}`}
          >
            Sign in
          </Link>
        </Button>
      </section>
    );
  }

  return (
    <UserSearchResults query={query} onQueryChange={handleQueryChange} />
  );
}

export default function SearchRoute(): React.ReactElement {
  return (
    <Suspense fallback={<RouteGateSkeleton />}>
      <SearchRouteGate />
    </Suspense>
  );
}
