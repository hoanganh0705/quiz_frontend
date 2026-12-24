import Link from "next/link";
import { memo } from "react";

import {
  ChevronRight,
  Edit,
  Flame,
  Settings,
  Trophy,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

export const QuickActions = memo(function QuickActions() {
  return (
    <Card className="py-0 overflow-hidden">
      <CardContent className="p-5">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground mb-4">
          Quick Actions
        </h2>
        <nav className="space-y-2.5" aria-label="Quick actions">
          <Button
            variant="default"
            className="w-full justify-start gap-2.5 rounded-xl h-11 px-4"
            asChild
          >
            <Link href="/create-quiz" aria-label="Create a new quiz">
              <Edit className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Create New Quiz</span>
            </Link>
          </Button>
          <Button
            variant="secondary"
            className="w-full justify-start gap-2.5 rounded-xl h-11 px-4"
            asChild
          >
            <Link href="/daily-challenge" aria-label="Take daily challenge">
              <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Daily Challenge</span>
            </Link>
          </Button>

          <div className="pt-1.5 space-y-1 border-t-2 border-border/15">
            <Link
              href="/leaderboard"
              aria-label="View leaderboard"
              className="flex w-full items-center justify-between rounded-xl border-2 border-transparent px-3 py-2.5 text-sm font-bold text-foreground transition-all hover:border-border hover:bg-accent"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Trophy className="w-4 h-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate">View Leaderboard</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>

            <Link
              href="/friends"
              aria-label="Open friends and social page"
              className="flex w-full items-center justify-between rounded-xl border-2 border-transparent px-3 py-2.5 text-sm font-bold text-foreground transition-all hover:border-border hover:bg-accent"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <UserPlus className="w-4 h-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate">Friends &amp; Social</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>

            <Link
              href="/settings"
              aria-label="Open account settings"
              className="flex w-full items-center justify-between rounded-xl border-2 border-transparent px-3 py-2.5 text-sm font-bold text-foreground transition-all hover:border-border hover:bg-accent"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Settings className="w-4 h-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate">Account Settings</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </CardContent>
    </Card>
  );
});
