import type { AuthEvent } from "@/lib/api/core/broadcast-channel";

export type RemoteAccountDeletedHandler = (event: AuthEvent) => void;

let deletionTerminal = false;
let remoteAccountDeletedHandler: RemoteAccountDeletedHandler | null = null;

export function isDeletionTerminal(): boolean {
  return deletionTerminal;
}

export function markDeletionTerminal(): void {
  deletionTerminal = true;
}

export function clearDeletionTerminal(): void {
  deletionTerminal = false;
}

export function _isDeletionTerminalForTesting(): boolean {
  return deletionTerminal;
}

export function registerRemoteAccountDeletedHandler(
  handler: RemoteAccountDeletedHandler | null,
): void {
  remoteAccountDeletedHandler = handler;
}

export function invokeRemoteAccountDeletedHandler(event: AuthEvent): void {
  remoteAccountDeletedHandler?.(event);
}
