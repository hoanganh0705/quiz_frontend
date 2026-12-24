import { logger } from "@/shared/log";

import { getCurrentTabId as defaultGetCurrentTabId } from "./tab-id";

export type ChannelValidator<TEvent> = (data: unknown) => TEvent | null;

export type ChannelSubscriber<TEvent> = (event: TEvent) => void;

export type ChannelPublishInput<TEvent> = TEvent extends unknown
  ? Omit<TEvent, "tabId" | "timestamp" | "at">
  : never;

export interface BroadcastChannelApi<TEvent> {
  readonly name: string;

  isAvailable(): boolean;

  getChannel(): BroadcastChannel | null;

  ensureChannel(): BroadcastChannel | null;

  closeChannel(): void;

  unsubscribeAll(): void;

  subscribe(handler: ChannelSubscriber<TEvent>): () => void;

  publish: (event: ChannelPublishInput<TEvent>) => void;
}

let lastProbedBroadcastChannel: unknown = undefined;
let cachedAvailability = false;

function isBroadcastChannelAvailable(): boolean {
  const currentCtor =
    typeof BroadcastChannel !== "undefined" ? BroadcastChannel : undefined;
  if (currentCtor === undefined) {
    lastProbedBroadcastChannel = undefined;
    cachedAvailability = false;
    return false;
  }
  if (lastProbedBroadcastChannel === currentCtor) {
    return cachedAvailability;
  }
  try {
    const probe = new BroadcastChannel("factory-probe");
    probe.close();
    cachedAvailability = true;
  } catch {
    cachedAvailability = false;
  }
  lastProbedBroadcastChannel = currentCtor;
  return cachedAvailability;
}

export function __resetBroadcastAvailabilityForTest(): void {
  lastProbedBroadcastChannel = undefined;
  cachedAvailability = false;
}

export function createBroadcastChannel<TEvent extends { tabId: string }>(
  name: string,
  options: {
    validate: ChannelValidator<TEvent>;

    timestampField?: "timestamp" | "at";

    getCurrentTabId?: () => string;
  },
): BroadcastChannelApi<TEvent> {
  const stampField = options.timestampField ?? "timestamp";
  const readTabId = options.getCurrentTabId ?? defaultGetCurrentTabId;

  let channel: BroadcastChannel | null = null;
  const subscribers = new Set<ChannelSubscriber<TEvent>>();
  let listenerInstalled = false;

  function getChannel(): BroadcastChannel | null {
    if (typeof window === "undefined") return null;
    if (!isBroadcastChannelAvailable()) return null;
    if (channel === null) {
      channel = new BroadcastChannel(name);
    }
    return channel;
  }

  function installListener(): void {
    if (listenerInstalled) return;
    const ch = getChannel();
    if (ch === null) return;
    ch.addEventListener("message", (event: MessageEvent) => {
      const validated = options.validate(event.data);
      if (validated === null) return;

      if (validated.tabId === readTabId()) return;
      dispatchToSubscribers(validated);
    });
    listenerInstalled = true;
  }

  function dispatchToSubscribers(event: TEvent): void {
    subscribers.forEach((handler) => {
      try {
        handler(event);
      } catch (err) {
        logger.error("broadcast.subscriber", `error in ${name}`, err);
      }
    });
  }

  function subscribe(handler: ChannelSubscriber<TEvent>): () => void {
    installListener();
    subscribers.add(handler);
    return () => {
      subscribers.delete(handler);
    };
  }

  function publish(event: ChannelPublishInput<TEvent>): void {
    const ch = getChannel();
    if (ch === null) return;

    installListener();
    const fullEvent = {
      ...event,
      tabId: readTabId(),
      [stampField]: Date.now(),
    } as unknown as TEvent;
    ch.postMessage(fullEvent);
  }

  function ensureChannel(): BroadcastChannel | null {
    return getChannel();
  }

  function closeChannel(): void {
    if (channel !== null) {
      channel.close();
      channel = null;
    }
    listenerInstalled = false;
    subscribers.clear();
  }

  function unsubscribeAll(): void {
    subscribers.clear();
  }

  return {
    name,
    isAvailable: isBroadcastChannelAvailable,
    getChannel,
    ensureChannel,
    closeChannel,
    unsubscribeAll,
    subscribe,
    publish,
  };
}

/**
 * Convenience wrapper for single-event-type channels that share the standard
 * `{ type, tabId, timestamp }` envelope.
 */
export function createTypedEventChannel<
  TType extends string,
  TEvent extends { type: TType; tabId: string; timestamp: number },
>(
  name: string,
  eventType: TType,
  validatePayload: (data: Partial<TEvent>) => boolean,
): BroadcastChannelApi<TEvent> {
  return createBroadcastChannel<TEvent>(name, {
    validate: (data): TEvent | null => {
      if (typeof data !== "object" || data === null) return null;
      const candidate = data as Partial<TEvent>;
      if (candidate.type !== eventType) return null;
      if (typeof candidate.tabId !== "string" || candidate.tabId.length === 0) {
        return null;
      }
      if (!validatePayload(candidate)) return null;
      return candidate as TEvent;
    },
  });
}
