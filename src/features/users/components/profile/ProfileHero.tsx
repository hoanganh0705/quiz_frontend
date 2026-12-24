"use client";

import { memo, useCallback, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Ban,
  Calendar,
  Clock,
  Edit,
  MapPin,
  MessageCircle,
  Star,
  UserMinus,
  UserPlus,
} from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import { useStartConversation } from "@/features/chat/hooks/useStartConversation";
import {
  useBlock,
  useRelationship,
  useSendFriendRequest,
  useUnblock,
  useUnfriend,
} from "@/features/social/hooks";
import { useUser } from "@/features/users/store/user-store";
import { VipAvatarRing, VipBadge } from "@/features/vip";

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
  const toast = useToast();
  const auth = useAuthSession();
  const currentUser = useUser();
  const isProfileVip = Boolean(summary?.isVip || (isSelf && currentUser?.isVip));

  const { relationship } = useRelationship(resolvedUserId);
  const { send: sendFriendRequest, isPending: isSendPending } =
    useSendFriendRequest(resolvedUserId, {
      onSuccess: () => {
        toast.success(
          "Friend request sent",
          `Sent a friend request to @${username}.`,
        );
      },
      onError: (err) => {
        pushErrorToast(toast, err, "Couldn't send friend request");
      },
    });
  const {
    unfriend,
    isPending: isUnfriendPending,
    error: unfriendError,
  } = useUnfriend(resolvedUserId);
  const {
    block,
    isPending: isBlockPending,
    error: blockError,
  } = useBlock(resolvedUserId);
  const {
    unblock,
    isPending: isUnblockPending,
    error: unblockError,
  } = useUnblock(resolvedUserId);
  const { startConversation, isStarting: isStartingChat } =
    useStartConversation();

  const lastUnfriendErrorRef = useRef<unknown>(null);
  const lastBlockErrorRef = useRef<unknown>(null);
  const lastUnblockErrorRef = useRef<unknown>(null);
  const prevUnfriendPendingRef = useRef(false);
  const prevBlockPendingRef = useRef(false);
  const prevUnblockPendingRef = useRef(false);

  useEffect(() => {
    if (!unfriendError) {
      lastUnfriendErrorRef.current = null;
      return;
    }
    if (lastUnfriendErrorRef.current === unfriendError) return;
    lastUnfriendErrorRef.current = unfriendError;
    pushErrorToast(toast, unfriendError, "Couldn't remove friend");
  }, [unfriendError, toast]);

  useEffect(() => {
    if (!blockError) {
      lastBlockErrorRef.current = null;
      return;
    }
    if (lastBlockErrorRef.current === blockError) return;
    lastBlockErrorRef.current = blockError;
    pushErrorToast(toast, blockError, "Couldn't block user");
  }, [blockError, toast]);

  useEffect(() => {
    if (!unblockError) {
      lastUnblockErrorRef.current = null;
      return;
    }
    if (lastUnblockErrorRef.current === unblockError) return;
    lastUnblockErrorRef.current = unblockError;
    pushErrorToast(toast, unblockError, "Couldn't unblock user");
  }, [unblockError, toast]);

  useEffect(() => {
    if (prevUnfriendPendingRef.current && !isUnfriendPending && !unfriendError) {
      toast.info("Friend removed", `Removed @${username} from your friends.`);
    }
    prevUnfriendPendingRef.current = isUnfriendPending;
  }, [isUnfriendPending, unfriendError, username, toast]);

  useEffect(() => {
    if (prevBlockPendingRef.current && !isBlockPending && !blockError) {
      toast.info("User blocked", `Blocked @${username}.`);
    }
    prevBlockPendingRef.current = isBlockPending;
  }, [isBlockPending, blockError, username, toast]);

  useEffect(() => {
    if (prevUnblockPendingRef.current && !isUnblockPending && !unblockError) {
      toast.success("User unblocked", `Unblocked @${username}.`);
    }
    prevUnblockPendingRef.current = isUnblockPending;
  }, [isUnblockPending, unblockError, username, toast]);

  const isFriend = relationship === "friend";
  const isOutgoingRequest = relationship === "outgoing_request";
  const isIncomingRequest = relationship === "incoming_request";
  const isBlocked = relationship === "blocked";
  const isBlockedBy = relationship === "blocked_by";

  const handleFriendAction = useCallback(() => {
    if (!auth.isAuthenticated) {
      router.push(LOGIN_ROUTE);
      return;
    }
    if (isFriend) {
      unfriend();
    } else if (isIncomingRequest) {
      router.push("/friends");
    } else if (!isOutgoingRequest && !isBlocked && !isBlockedBy) {
      sendFriendRequest();
    }
  }, [
    auth.isAuthenticated,
    isBlocked,
    isBlockedBy,
    isFriend,
    isIncomingRequest,
    isOutgoingRequest,
    router,
    sendFriendRequest,
    unfriend,
  ]);

  const handleBlockToggle = useCallback(() => {
    if (!auth.isAuthenticated) {
      router.push(LOGIN_ROUTE);
      return;
    }
    if (isBlocked) {
      unblock();
    } else {
      block();
    }
  }, [auth.isAuthenticated, block, isBlocked, router, unblock]);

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
    <div className="relative rounded-2xl border-2 border-border bg-card overflow-hidden brutal-shadow-md mb-6">
      <section
        aria-label="Cover banner"
        className="relative h-44 sm:h-52 w-full overflow-hidden bg-sidebar bg-editorial-grid border-b-2 border-border"
      >
        {summary?.bgImageUrl ? (
          <Image
            src={summary.bgImageUrl}
            alt="Profile banner"
            fill
            className="object-cover"
            priority
          />
        ) : null}
      </section>

      <div className="px-6 sm:px-8 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
          <div className="relative">
            <VipAvatarRing
              isVip={isProfileVip}
              size="lg"
              gapClassName="bg-card"
            >
              <Avatar
                className={
                  isProfileVip
                    ? "h-28 w-28 sm:h-36 sm:w-36 bg-card"
                    : "h-28 w-28 sm:h-36 sm:w-36 border-2 border-border rounded-2xl brutal-shadow-sm bg-card"
                }
              >
                <AvatarImage
                  src={summary?.avatarUrl ?? player.avatarUrl ?? undefined}
                  alt={`${displayName}'s avatar`}
                  className="object-cover"
                />
                <AvatarFallback
                  className={
                    isProfileVip
                      ? "text-3xl font-extrabold bg-brutal-yellow text-sidebar-accent-foreground"
                      : "text-3xl font-extrabold rounded-2xl bg-brutal-yellow text-sidebar-accent-foreground"
                  }
                >
                  {initials}
                </AvatarFallback>
              </Avatar>
            </VipAvatarRing>
          </div>

          <nav
            className="flex items-center gap-2 self-start sm:self-end pt-2"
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
              <>
                {isFriend && !isBlocked && !isBlockedBy && resolvedUserId ? (
                  <Button
                    type="button"
                    onClick={() => startConversation(resolvedUserId)}
                    disabled={isStartingChat}
                    aria-label={`Message ${displayName}`}
                    className="gap-2 rounded-md bg-brand font-medium text-brand-foreground hover:bg-brand-hover"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Message</span>
                  </Button>
                ) : null}

                {!isBlocked && !isBlockedBy ? (
                  <Button
                    type="button"
                    onClick={handleFriendAction}
                    variant={
                      isFriend || isOutgoingRequest ? "outline" : "default"
                    }
                    disabled={
                      !resolvedUserId ||
                      isSendPending ||
                      isUnfriendPending ||
                      isOutgoingRequest
                    }
                    aria-label={
                      isFriend
                        ? `Unfriend ${displayName}`
                        : isOutgoingRequest
                          ? `Friend request pending for ${displayName}`
                          : isIncomingRequest
                            ? `Respond to friend request from ${displayName}`
                            : `Add ${displayName} as friend`
                    }
                    className={`gap-2 rounded-md font-medium transition-all ${
                      isFriend
                        ? "border-primary/40 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40"
                        : isOutgoingRequest
                          ? "border-border"
                          : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
                    }`}
                  >
                    {isFriend ? (
                      <>
                        <UserMinus className="w-4 h-4" aria-hidden="true" />
                        <span>Unfriend</span>
                      </>
                    ) : isOutgoingRequest ? (
                      <>
                        <Clock className="w-4 h-4" aria-hidden="true" />
                        <span>Request Sent</span>
                      </>
                    ) : isIncomingRequest ? (
                      <>
                        <UserPlus className="w-4 h-4" aria-hidden="true" />
                        <span>Respond to Request</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" aria-hidden="true" />
                        <span>Add Friend</span>
                      </>
                    )}
                  </Button>
                ) : null}

                {auth.isAuthenticated && !isBlockedBy ? (
                  <Button
                    type="button"
                    onClick={handleBlockToggle}
                    variant="outline"
                    disabled={
                      !resolvedUserId || isBlockPending || isUnblockPending
                    }
                    aria-label={
                      isBlocked
                        ? `Unblock ${displayName}`
                        : `Block ${displayName}`
                    }
                    className="gap-2 rounded-md font-medium border-border/80 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40"
                  >
                    <Ban className="w-4 h-4" aria-hidden="true" />
                    <span>{isBlocked ? "Unblock" : "Block"}</span>
                  </Button>
                ) : null}
              </>
            )}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              {displayName}
            </h1>
            {isProfileVip ? <VipBadge size="sm" /> : null}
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
