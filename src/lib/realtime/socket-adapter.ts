import { io } from "socket.io-client";

import { env } from "@/shared/config/env";

import {
  getExistingSocket as getExistingSocketFromRegistry,
  getOrCreateSocket,
} from "./connection-registry";

import type { Socket } from "socket.io-client";

export type { Socket };

function createNoopSocket(): Socket {
  return {
    on: () => createNoopSocket(),
    off: () => {},
    emit: () => {},
    disconnect: () => {},
    connect: () => createNoopSocket(),
    connected: false,
  } as unknown as Socket;
}

export function createSocket(
  url: string,
  options?: {
    auth?: Record<string, unknown>;
    transports?: string[];
    withCredentials?: boolean;
  },
): Socket {
  try {
    const fullUrl = url.startsWith("/") ? `${env.wsUrl}${url}` : url;

    return getOrCreateSocket(fullUrl, () =>
      io(fullUrl, options as Parameters<typeof io>[1]),
    ) as Socket;
  } catch {
    return createNoopSocket();
  }
}

export function getExistingSocket(url: string): Socket | null {
  try {
    const fullUrl = url.startsWith("/") ? `${env.wsUrl}${url}` : url;
    return (getExistingSocketFromRegistry(fullUrl) as Socket) ?? null;
  } catch {
    return null;
  }
}
