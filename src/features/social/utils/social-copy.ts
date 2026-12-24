export interface FriendRequestErrorCopy {
  readonly title: string;
  readonly description: string;
  readonly actionLabel: string | null;
  readonly dataTestid: string;
}

const FRIEND_REQUEST_ERRORS: Readonly<
  Record<string, readonly [string, string, string?]>
> = {
  SOCIAL_FRIEND_REQUEST_NOT_FOUND: ["Action completed", "This friend request is no longer pending. The recipient may have already responded."],
  SOCIAL_FRIEND_REQUEST_FORBIDDEN: ["Action not allowed", "You don't have permission to perform this action on this friend request."],
  SOCIAL_SELF_FRIEND_REQUEST: ["Can't send to yourself", "You cannot send a friend request to yourself."],
  SOCIAL_FRIENDSHIP_NOT_FOUND: ["Action completed", "You're no longer friends with this user. The friendship may have ended already."],
  SOCIAL_USER_BLOCKED: ["Can't complete action", "You can't act on this user. They have blocked you."],
  SOCIAL_BLOCKED_USER: ["Action not allowed", "Unblock this user to send them a friend request."],
  SOCIAL_ALREADY_FRIENDS: ["Already friends", "You're already friends with this user."],
  SOCIAL_PENDING_REQUEST_EXISTS: ["Request already pending", "A friend request is already pending. Cancel it before sending a new one."],
  SOCIAL_FRIEND_LIST_FORBIDDEN: ["Not available", "You don't have permission to view this."],
  GLOBAL_UNAUTHENTICATED: ["Sign in required", "Please sign in to manage friend requests."],
  GLOBAL_FORBIDDEN: ["Action not allowed", "You don't have permission to perform this action."],
  GLOBAL_RATE_LIMITED: ["You're going too fast", "Please wait a moment and try again.", "Try again"],
  GLOBAL_INTERNAL_ERROR: ["Something went wrong", "Please try again.", "Try again"],
  GLOBAL_NOT_FOUND: ["Not found", "We couldn't find what you were looking for."],
  GLOBAL_BAD_REQUEST: ["Invalid request", "Please refresh the page and try again."],
  GLOBAL_CONFLICT: ["Conflict", "The state changed while you were interacting. Refresh to retry.", "Refresh"],
  NETWORK_ERROR: ["Network error", "Check your connection and try again.", "Try again"],
};

export function getFriendRequestErrorCopy(code: string): FriendRequestErrorCopy {
  const entry = FRIEND_REQUEST_ERRORS[code];
  if (!entry) {
    return {
      title: "Something went wrong",
      description: "Please try again.",
      actionLabel: "Try again",
      dataTestid: "friend-request-error.generic",
    };
  }
  return {
    title: entry[0],
    description: entry[1],
    actionLabel: entry[2] ?? null,
    dataTestid: `friend-request-error.${code.toLowerCase().replace(/_/g, "-")}`,
  };
}

const BLOCK_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  SOCIAL_BLOCKED_USER: "You've already blocked this user.",
  SOCIAL_USER_BLOCKED: "This user has blocked you.",
  SOCIAL_USER_NOT_BLOCKED: "This user isn't blocked.",
  GLOBAL_UNAUTHENTICATED: "Sign in to block users.",
  GLOBAL_RATE_LIMITED: "You're doing that too much. Please wait a moment and try again.",
  GLOBAL_INTERNAL_ERROR: "Something went wrong. Please try again.",
  NETWORK_ERROR: "Network error. Check your connection and try again.",
};

export function getBlockErrorMessage(code: string): string {
  return BLOCK_ERROR_MESSAGES[code] ?? "Something went wrong. Please try again.";
}
