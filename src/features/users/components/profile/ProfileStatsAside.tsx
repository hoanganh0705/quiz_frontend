"use client";

import { memo } from "react";

import { TrendingUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import CategoryRow from "./CategoryRow";

export interface ProfileStatsAsideProps {
  completionRate: number | null;
  bestCategory: string;
  mostPlayedCategory: string;
}

export const ProfileStatsAside = memo(function ProfileStatsAside({
  completionRate,
  bestCategory,
  mostPlayedCategory,
}: ProfileStatsAsideProps) {
  return (
    <aside className="lg:col-span-1 space-y-6" aria-labelledby="stats-heading">
      <Card className="bg-card border-border/80 rounded-xl shadow-xs overflow-hidden">
        <CardHeader className="pb-3 border-b border-border/60 bg-muted/20">
          <CardTitle
            id="stats-heading"
            className="text-base font-bold text-foreground flex items-center gap-2"
          >
            <TrendingUp className="w-4 h-4 text-primary" aria-hidden="true" />
            Performance &amp; Stats
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <p className="text-xs text-muted-foreground mb-1">Completion</p>
            <p className="text-lg font-bold font-mono tabular-nums text-foreground">
              {completionRate !== null ? `${completionRate}%` : "—"}
            </p>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-border/60 text-sm">
            <CategoryRow label="Favorite Category" value={bestCategory} />
            <CategoryRow label="Top Tag" value={mostPlayedCategory} />
          </div>
        </CardContent>
      </Card>
    </aside>
  );
});
