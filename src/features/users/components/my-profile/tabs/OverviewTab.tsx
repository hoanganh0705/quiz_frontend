import { memo } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";

export interface OverviewTabProps {
  level?: number;

  currentLevelXP?: number;

  nextLevelXP?: number;

  levelProgress?: number;
}

function formatXP(xp: number): string {
  return xp.toLocaleString();
}

export const OverviewTab = memo(function OverviewTab({
  level = 1,
  currentLevelXP = 0,
  nextLevelXP = 100,
  levelProgress = 0,
}: OverviewTabProps) {
  const xpToNextLevel = Math.max(0, nextLevelXP - currentLevelXP);

  return (
    <div className="space-y-6 mt-6">
      {/* Level Progress Card */}
      <Card className="p-4">
        <CardHeader>
          <CardTitle className="text-base flex items-center">
            Level Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Level {level}</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {formatXP(currentLevelXP)} / {formatXP(nextLevelXP)} XP
              </span>
            </div>
            <Progress
              value={levelProgress}
              className="h-2"
              aria-label={`Level progress: ${levelProgress.toFixed(1)}%`}
            />
            <p className="text-xs text-muted-foreground">
              {formatXP(xpToNextLevel)} XP to reach Level {level + 1}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});
