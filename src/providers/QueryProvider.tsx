"use client";

import dynamic from "next/dynamic";
import { useContext } from "react";

import {
  isServer,
  QueryClient,
  QueryClientContext,
  QueryClientProvider,
} from "@tanstack/react-query";

import { ApiError } from "@/lib/api";

import type { ReactNode } from "react";

const ENABLE_RQ_DEVTOOLS =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_RQ_DEVTOOLS === "true";

const ReactQueryDevtools = ENABLE_RQ_DEVTOOLS
  ? dynamic(
      () =>
        import("@tanstack/react-query-devtools").then(
          (mod) => mod.ReactQueryDevtools,
        ),
      { ssr: false },
    )
  : () => null;

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (process.env.NODE_ENV === "test") return false;
          if (failureCount >= 3) return false;
          if (error instanceof ApiError) {
            return error.status === 429 || error.status >= 500;
          }
          return false;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient(): QueryClient {
  if (isServer) {
    return makeQueryClient();
  } else {
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}

export function useResolvedQueryClient(): QueryClient {
  const contextClient = useContext(QueryClientContext);
  return contextClient ?? getQueryClient();
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {ENABLE_RQ_DEVTOOLS && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
