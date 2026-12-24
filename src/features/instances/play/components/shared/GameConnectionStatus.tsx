"use client";

import { InstanceConnectionStatus } from "@/features/instances/components/shared/InstanceConnectionStatus";

import type {
  ConnectionIndicatorState,
  ConnectionStatusCopyOverride,
} from "@/features/instances/components/shared/InstanceConnectionStatus";
import type { GameplaySocketConnectionState } from "@/features/instances/play/types";

export interface GameConnectionStatusProps {
  connectionState: GameplaySocketConnectionState;
  className?: string;
}

const GAME_COPY_OVERRIDES: Partial<
  Record<ConnectionIndicatorState, ConnectionStatusCopyOverride>
> = {
  connecting: {
    label: "Connecting to the game…",
  },
  reconnecting: {
    label: "Reconnecting to the game…",
  },
  auth_failed: {
    label: "Session expired",
    description:
      "Your session has expired. Please sign in again to rejoin the game.",
  },
};

export function GameConnectionStatus({
  connectionState,
  className,
}: GameConnectionStatusProps) {
  return (
    <InstanceConnectionStatus
      connectionState={connectionState}
      className={className}
      copyOverrides={GAME_COPY_OVERRIDES}
      data-testid="game-connection-status"
    />
  );
}
