"use client";

import { memo, useState } from "react";

import { Sparkles } from "lucide-react";

import { useMyBadges } from "@/features/achievements/hooks";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

import { BadgeFlairPickerDialog } from "./BadgeFlairPickerDialog";

export const FlairManagementCard = memo(function FlairManagementCard() {
  const { badges, isLoading } = useMyBadges();
  const [open, setOpen] = useState(false);

  return (
    <Card data-testid="flair-management-card">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
          Profile flair
        </CardTitle>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          disabled={isLoading}
          data-testid="flair-management-change"
        >
          Pick a flair
        </Button>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        {isLoading ? (
          <Skeleton className="h-5 w-48" />
        ) : (
          <p className="text-xs text-muted-foreground">
            Pick one of your earned badges to display it as your profile flair
            for 7 days.
          </p>
        )}
      </CardContent>

      <BadgeFlairPickerDialog
        open={open}
        onOpenChange={setOpen}
        badges={badges.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          rarity: b.tier,
        }))}
      />
    </Card>
  );
});
