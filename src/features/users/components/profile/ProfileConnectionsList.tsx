"use client";

import { memo } from "react";
import Link from "next/link";

import { Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

import { LOGIN_ROUTE } from "@/shared/config/routes";

export interface ConnectionUserItem {
  readonly userId: string;
  readonly userName: string;
  readonly displayName?: string | null;
  readonly avatarUrl?: string | null;
}

export interface ProfileConnectionsListProps {
  kind: "followers" | "following";
  resolvedUserId: string | null;
  routeName: string;
  playerName: string;
  isAuthenticated: boolean;
  totalCount: number;
  users: readonly ConnectionUserItem[];
  isLoading: boolean;
  error: unknown;
}

export const ProfileConnectionsList = memo(function ProfileConnectionsList({
  kind,
  resolvedUserId,
  routeName,
  playerName,
  isAuthenticated,
  totalCount,
  users,
  isLoading,
  error,
}: ProfileConnectionsListProps) {
  const isFollowers = kind === "followers";

  if (resolvedUserId === null) {
    return (
      <Card className="bg-card border-border/80 rounded-xl">
        <CardContent
          className="p-8 text-center text-muted-foreground"
          role="status"
        >
          Sign in to view <span className="font-mono">@{routeName}</span>&apos;s{" "}
          {kind}.
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-3 border rounded-xl animate-pulse"
          >
            <div className="w-10 h-10 rounded-full bg-muted" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3.5 bg-muted rounded w-24" />
              <div className="h-2.5 bg-muted rounded w-16" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-card border-border/80 rounded-xl">
        <CardContent
          className="p-8 text-center text-muted-foreground"
          role="status"
        >
          <p>Couldn&apos;t load {kind}. Please try again later.</p>
        </CardContent>
      </Card>
    );
  }

  if (!isAuthenticated && totalCount > 0 && users.length === 0) {
    return (
      <Card className="bg-card border-border/80 rounded-xl">
        <CardContent className="p-12 text-center" role="status">
          <Users
            className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3"
            aria-hidden="true"
          />
          <h3 className="text-base font-bold text-foreground mb-1">
            Sign in to view {kind}
          </h3>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto mb-4">
            {isFollowers
              ? `${totalCount} ${totalCount === 1 ? "player follows" : "players follow"} ${playerName}. Sign in to connect!`
              : `${playerName} follows ${totalCount} ${totalCount === 1 ? "player" : "players"}. Sign in to view!`}
          </p>
          <Button
            asChild
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-md"
          >
            <Link href={LOGIN_ROUTE}>Sign In</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (users.length === 0) {
    return (
      <Card className="bg-card border-border/80 rounded-xl">
        <CardContent className="p-12 text-center" role="status">
          <Users
            className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3"
            aria-hidden="true"
          />
          <h3 className="text-base font-bold text-foreground mb-1">
            {isFollowers ? "No Followers Yet" : "Not Following Anyone"}
          </h3>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto">
            {isFollowers
              ? "When other players follow this profile, they will appear here."
              : "Players this user follows will appear here."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      role="list"
      aria-label={isFollowers ? "Followers list" : "Following list"}
    >
      {users.map((user) => (
        <Card
          key={user.userId}
          className="p-3 bg-card border-border/80 rounded-xl hover:border-border transition-colors"
        >
          <div className="flex items-center justify-between gap-3">
            <Link
              href={`/profile/${user.userName}`}
              className="flex items-center gap-3 min-w-0 flex-1 hover:opacity-85 transition-opacity"
            >
              <Avatar className="h-10 w-10 border border-border">
                {user.avatarUrl ? (
                  <AvatarImage
                    src={user.avatarUrl}
                    alt={user.displayName ?? user.userName}
                  />
                ) : null}
                <AvatarFallback className="text-xs font-bold">
                  {(user.displayName ?? user.userName)
                    .slice(0, 2)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">
                  {user.displayName ?? user.userName}
                </p>
                <p className="text-xs text-muted-foreground font-mono truncate">
                  @{user.userName}
                </p>
              </div>
            </Link>
            <Button
              size="sm"
              variant="ghost"
              asChild
              className="rounded-md h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <Link href={`/profile/${user.userName}`}>View</Link>
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
});
