"use client";

import * as React from "react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useTournamentFilters, useTournaments } from "@/features/tournaments/hooks";

import {
  TournamentFilters,
  TournamentList,
} from "@/features/tournaments/components";

export interface TournamentsPageProps {
  className?: string;
}

export function TournamentsPage({ className }: TournamentsPageProps) {
  const toast = useToast();
  const lastLoadMoreErrorRef = React.useRef<unknown>(null);
  const { filters, setFilter, resetFilters } = useTournamentFilters();
  const tournamentsResult = useTournaments(filters);

  React.useEffect(() => {
    if (!tournamentsResult.error || tournamentsResult.items.length === 0) {
      lastLoadMoreErrorRef.current = null;
      return;
    }
    if (lastLoadMoreErrorRef.current === tournamentsResult.error) return;
    lastLoadMoreErrorRef.current = tournamentsResult.error;
    pushErrorToast(
      toast,
      tournamentsResult.error,
      "Couldn't load more tournaments",
    );
  }, [tournamentsResult.error, tournamentsResult.items.length, toast]);

  return (
    <div className={className}>
      <div className="space-y-6">
        <TournamentFilters
          filters={filters}
          onFilterChange={setFilter}
          onReset={resetFilters}
        />
        <TournamentList tournamentsResult={tournamentsResult} />
      </div>
    </div>
  );
}
