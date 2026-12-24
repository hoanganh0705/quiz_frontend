"use client";

import { useState } from "react";
import Image from "next/image";

import { Search, UserPlus, Users, X } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { useAuthState } from "@/features/auth/hooks/use-auth-state";
import { SEARCH_MIN_QUERY_LENGTH } from "@/features/social/discovery-invariants";
import { useSendFriendRequest } from "@/features/social/hooks/useSendFriendRequest";
import { useUserSearch } from "@/features/social/hooks/useUserSearch";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

import type { SearchableUserDto } from "@/lib/api/generated/schemas";

interface FindFriendsPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Modal dialog on the leaderboard for searching users and sending friend requests.
 */
export function FindFriendsPopup({ isOpen, onClose }: FindFriendsPopupProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const { isAuthenticated } = useAuthState();

  const trimmedQuery = searchQuery.trim();
  const isTooShort = trimmedQuery.length < SEARCH_MIN_QUERY_LENGTH;

  // Radix Dialog keeps children mounted when closed; pass "" while closed so no search runs.
  const activeQuery = isOpen && isAuthenticated ? searchQuery : "";
  const { items, isLoading, error } = useUserSearch(activeQuery);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-2 border-border text-foreground max-w-2xl max-h-[85vh] rounded-2xl overflow-hidden p-6 brutal-shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Find Friends
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Search and connect with players to compare your quiz rankings and achievements.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="relative">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Search by username or display name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchQuery) {
                  e.preventDefault();
                  setSearchQuery("");
                }
              }}
              aria-label="Search users"
              className="pl-10 pr-10 w-full bg-muted/50 border border-border/70 text-foreground placeholder:text-muted-foreground rounded-xl h-10 px-3.5 text-sm transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {!isAuthenticated ? (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <Users
                className="w-12 h-12 mx-auto opacity-50"
                aria-hidden="true"
              />
              <p>Sign in to search for friends</p>
            </div>
          ) : isTooShort ? (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <Search
                className="w-12 h-12 mx-auto opacity-50"
                aria-hidden="true"
              />
              <p>
                Enter at least {SEARCH_MIN_QUERY_LENGTH} characters to search
                for players.
              </p>
            </div>
          ) : isLoading && items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Searching players…</p>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <p>Could not search players right now.</p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <Users
                className="w-12 h-12 mx-auto opacity-50"
                aria-hidden="true"
              />
              <p>{`No players matching "${trimmedQuery}"`}</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {items.map((user) => (
                <UserSearchRow key={user.userId} user={user} />
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-border text-muted-foreground hover:bg-accent"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface UserSearchRowProps {
  user: SearchableUserDto;
}

function UserSearchRow({ user }: UserSearchRowProps) {
  const toast = useToast();
  const { send, isPending } = useSendFriendRequest(user.userId, {
    onSuccess: () => {
      toast.success(
        "Friend request sent",
        `Sent a friend request to @${user.username}.`,
      );
    },
    onError: (err) => {
      pushErrorToast(toast, err, "Couldn't send friend request");
    },
  });
  const rawAvatarUrl: unknown = user.avatarUrl;
  const rawDisplayName: unknown = user.displayName;
  const avatarSrc =
    typeof rawAvatarUrl === "string" && rawAvatarUrl.length > 0
      ? rawAvatarUrl
      : "/placeholder.svg";
  const displayName =
    typeof rawDisplayName === "string" && rawDisplayName.length > 0
      ? rawDisplayName
      : `@${user.username}`;

  return (
    <div className="flex items-center justify-between gap-3 p-3.5 bg-muted/60 rounded-lg border border-border/60 hover:bg-accent transition-colors">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="w-11 h-11 shrink-0 rounded-full overflow-hidden">
          <Image
            src={avatarSrc}
            alt={user.username}
            width={44}
            height={44}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3
            title={displayName}
            className="truncate text-sm font-semibold text-foreground"
          >
            {displayName}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            @{user.username}
          </p>
        </div>
      </div>

      {user.isBlocked || user.isBlockedBy ? (
        <Badge variant="secondary" className="shrink-0 text-xs">
          Blocked
        </Badge>
      ) : user.isFriend ? (
        <Badge variant="secondary" className="shrink-0 text-xs">
          Friends
        </Badge>
      ) : user.hasPendingRequest ? (
        <Badge variant="secondary" className="shrink-0 text-xs">
          Pending
        </Badge>
      ) : (
        <Button
          size="sm"
          className="shrink-0 bg-default hover:bg-default-hover text-default-foreground"
          type="button"
          disabled={isPending}
          onClick={send}
        >
          <UserPlus className="w-4 h-4 mr-1" aria-hidden="true" />
          Add Friend
        </Button>
      )}
    </div>
  );
}
