"use client";

import { memo, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Calendar,
  Edit,
  MapPin,
  Star,
  UserCheck,
  UserPlus,
} from "lucide-react";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import {
  useFollow,
  useRelationship,
  useUnfollow,
} from "@/features/social/hooks";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";

import { LOGIN_ROUTE } from "@/shared/config/routes";

import type { Player } from "@/features/users/types";
import type { UserSummaryResponseDto } from "@/lib/api/generated/schemas";

export interface ProfileHeroProps {
  player: Player;
  joinedDate: string | null;
  summary: UserSummaryResponseDto | null;
  resolvedUserId: string | null;
  username: string;
  isSelf: boolean;
}

export const ProfileHero = memo(function ProfileHero({
  player,
  joinedDate,
  summary,
  resolvedUserId,
  username,
  isSelf,
}: ProfileHeroProps) {
  const router = useRouter();
  const auth = useAuthSession();

  const { relationship } = useRelationship(resolvedUserId);
  const { follow, isPending: isFollowPending } = useFollow(resolvedUserId);
  const { unfollow, isPending: isUnfollowPending } =
    useUnfollow(resolvedUserId);

  const isFollowing = relationship === "following" || relationship === "friend";

  const handleFollowToggle = useCallback(() => {
    if (!auth.isAuthenticated) {
      router.push(LOGIN_ROUTE);
      return;
    }
    if (isFollowing) {
      unfollow();
    } else {
      follow();
    }
  }, [auth.isAuthenticated, isFollowing, unfollow, follow, router]);

  const displayName = summary?.displayName ?? player.name;
  const initials =
    displayName
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const level = summary?.level ?? player.level ?? 1;
  const currentLevelXP = summary?.currentLevelXP ?? 0;
  const nextLevelXP = summary?.nextLevelXP ?? 100;
  const levelProgressPercent =
    summary?.xpProgressPercent ??
    (nextLevelXP > 0
      ? Math.min(100, Math.max(0, (currentLevelXP / nextLevelXP) * 100))
      : 0);
  const xpToNextLevel = Math.max(0, nextLevelXP - currentLevelXP);
  const totalXP = summary?.xpTotal ?? currentLevelXP;

  return (
    <div className="relative rounded-xl border border-border/80 bg-card overflow-hidden shadow-xs mb-6">
      <section
        aria-label="Cover banner"
        className="relative h-44 sm:h-52 w-full overflow-hidden bg-linear-to-r from-brand/25 via-indigo-600/15 to-purple-600/25 dark:from-brand/35 dark:via-indigo-950/40 dark:to-purple-950/50"
      >
        {summary?.bgImageUrl ? (
          <Image
            src={summary.bgImageUrl}
            alt="Profile banner"
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="absolute inset-0">
            <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-brand/15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
          </div>
        )}
      </section>

      <div className="px-6 sm:px-8 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
          <div className="relative">
            <Avatar className="h-28 w-28 sm:h-36 sm:w-36 border-4 border-card rounded-2xl shadow-lg ring-2 ring-primary/20 bg-card">
              <AvatarImage
                src={summary?.avatarUrl ?? player.avatarUrl ?? undefined}
                alt={`${displayName}'s avatar`}
                className="object-cover"
              />
              <AvatarFallback className="text-3xl font-bold rounded-2xl bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
          </div>

          <nav
            className="flex items-center gap-3 self-start sm:self-end pt-2"
            aria-label="Profile actions"
          >
            {isSelf ? (
              <Button
                asChild
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-md shadow-xs"
              >
                <Link href="/settings?tab=account">
                  <Edit className="w-4 h-4" aria-hidden="true" />
                  Edit Profile
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleFollowToggle}
                variant={isFollowing ? "outline" : "default"}
                disabled={
                  !resolvedUserId || isFollowPending || isUnfollowPending
                }
                aria-label={
                  isFollowing
                    ? `Unfollow ${displayName}`
                    : `Follow ${displayName}`
                }
                className={`gap-2 rounded-md font-medium transition-all ${
                  isFollowing
                    ? "border-primary/40 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40"
                    : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck
                      className="w-4 h-4 text-emerald-500"
                      aria-hidden="true"
                    />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Follow</span>
                  </>
                )}
              </Button>
            )}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              {displayName}
            </h1>
            <Badge
              variant="outline"
              className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full font-mono tabular-nums"
              aria-label={`Level ${level}`}
            >
              <Star
                className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                aria-hidden="true"
              />
              <span>Level {level}</span>
            </Badge>
            {summary?.levelTitleLocalised ? (
              <Badge
                variant="secondary"
                className="text-xs px-2.5 py-0.5 font-medium rounded-full bg-secondary/80 text-secondary-foreground"
              >
                {summary.levelTitleLocalised}
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-y-2 gap-x-5 text-sm text-muted-foreground">
            <span className="font-mono font-medium text-foreground/80">
              @{username}
            </span>
            {summary?.country ? (
              <span className="flex items-center gap-1.5">
                <MapPin
                  className="w-4 h-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>{summary.country}</span>
              </span>
            ) : null}
            {joinedDate ? (
              <span className="flex items-center gap-1.5">
                <Calendar
                  className="w-4 h-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>Joined {joinedDate}</span>
              </span>
            ) : null}
          </div>

          {summary?.bio ? (
            <p className="text-foreground/90 text-sm max-w-2xl leading-relaxed">
              {summary.bio}
            </p>
          ) : null}
        </div>

        <div className="mt-6 pt-5 border-t border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-foreground">XP Progression</span>
            </div>
            <div className="font-mono tabular-nums text-muted-foreground">
              <span className="font-semibold text-foreground">
                {currentLevelXP.toLocaleString()}
              </span>{" "}
              / {nextLevelXP.toLocaleString()} XP
              <span className="ml-2 text-primary font-medium">
                ({Math.round(levelProgressPercent)}%)
              </span>
            </div>
          </div>
          <Progress
            value={levelProgressPercent}
            className="h-2 rounded-full"
            aria-label={`Level progress: ${levelProgressPercent.toFixed(0)}%`}
          />
          <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground font-mono tabular-nums">
            <span>
              {xpToNextLevel.toLocaleString()} XP to Level {level + 1}
            </span>
            <span>Total XP: {totalXP.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
});
