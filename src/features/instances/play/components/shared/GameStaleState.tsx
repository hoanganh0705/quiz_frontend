"use client";

import { InstanceStaleState } from "@/features/instances/components/shared/InstanceStaleState";

interface GameStaleStateProps {
  onRetry?: () => void;
  className?: string;
}

export function GameStaleState({ onRetry, className }: GameStaleStateProps) {
  return (
    <InstanceStaleState
      onRetry={onRetry}
      className={className}
      data-testid="game-stale-state"
    />
  );
}
