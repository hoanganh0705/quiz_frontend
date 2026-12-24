"use client";

import Link from "next/link";

import {
  Bookmark,
  Check,
  Crown,
  History,
  RotateCcw,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

import type React from "react";
import type { LucideIcon } from "lucide-react";
import type { VipUpgradeTrigger } from "../types/vip.types";

interface TriggerCopy {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly description: string;
  readonly highlights: readonly string[];
}

const TRIGGER_COPY: Readonly<Record<VipUpgradeTrigger, TriggerCopy>> = {
  "large-room": {
    icon: Users,
    title: "Host up to 100 players with VIP",
    description:
      "Free live battles support up to 30 players. Upgrade to a prepaid VIP Pass to host classrooms, clubs, and large community events.",
    highlights: [
      "Up to 100 players per live battle room",
      "Unlimited bookmark collections",
      "Full lifetime attempt history & Practice Missed Questions",
      "Luminous VIP avatar ring & badge",
    ],
  },
  "bookmark-collections": {
    icon: Bookmark,
    title: "Unlock unlimited bookmark collections",
    description:
      "Free accounts include up to 3 collections. Upgrade to VIP to organize unlimited study decks without ever removing existing ones.",
    highlights: [
      "Unlimited bookmark collections",
      "Host live battle rooms up to 100 players",
      "Full attempt history & Practice Missed Questions drills",
      "Luminous VIP avatar ring & badge",
    ],
  },
  "attempt-history": {
    icon: History,
    title: "Unlock full lifetime attempt history",
    description:
      "Free accounts display the last 30 days of quiz history and accuracy trends. Upgrade to VIP to inspect every past attempt.",
    highlights: [
      "Unlimited lifetime attempt history & accuracy stats",
      "Practice Missed Questions zero-XP drills",
      "Unlimited bookmark collections & 100-player live rooms",
      "Luminous VIP avatar ring & badge",
    ],
  },
  "practice-missed": {
    icon: RotateCcw,
    title: "Practice Missed Questions with VIP",
    description:
      "Turn mistakes into mastery. VIP lets you launch focused, zero-XP retry drills containing only the questions you missed.",
    highlights: [
      "Focused retry drills on missed & skipped questions",
      "Instant explanations with zero leaderboard or XP impact",
      "Full lifetime attempt history & unlimited collections",
      "100-player live battle rooms & VIP avatar ring",
    ],
  },
};

export interface VipUpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: VipUpgradeTrigger;
}

export function VipUpgradeDialog({
  open,
  onOpenChange,
  trigger,
}: VipUpgradeDialogProps): React.ReactElement {
  const copy = TRIGGER_COPY[trigger];
  const Icon = copy.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md rounded-xl"
        data-testid="vip-upgrade-dialog"
      >
        <DialogHeader className="space-y-2">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-border bg-brutal-yellow text-sidebar-accent-foreground brutal-shadow-xs">
            <Icon className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
          </div>
          <DialogTitle className="font-display text-xl font-extrabold tracking-tight">
            {copy.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {copy.description}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 py-2 text-sm text-foreground">
          {copy.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <Check
                className="h-4 w-4 shrink-0 text-brand stroke-[2.5] mt-0.5"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">
          Prepaid passes start at{" "}
          <span className="font-mono font-semibold tabular-nums text-foreground">
            10.000 VND
          </span>{" "}
          for 30 days — no auto-renewal, zero pay-to-win.
        </p>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Not now
          </Button>
          <Button asChild onClick={() => onOpenChange(false)}>
            <Link href="/vip">
              <Crown className="h-4 w-4 mr-1.5" aria-hidden="true" />
              View VIP Passes
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
