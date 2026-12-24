"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { unwrapEnvelope } from "@/lib/api";
import {
  authControllerLinkGoogleAccount,
  authControllerListOAuthAccounts,
  authControllerUnlinkGoogleAccount,
} from "@/lib/api/generated/hooks/auth/auth";

import type {
  OAuthAccountListResponseDto,
  OAuthLinkedAccountDto,
  UnlinkOAuthAccountResponseDto,
} from "@/lib/api/generated/schemas";

export const OAUTH_ACCOUNT_KEYS = {
  all: ["auth", "oauth", "accounts"] as const,
};

export function useOAuthAccounts() {
  return useQuery<OAuthLinkedAccountDto[], Error>({
    queryKey: OAUTH_ACCOUNT_KEYS.all,
    queryFn: async () => {
      const response = await authControllerListOAuthAccounts();
      const unwrapped = unwrapEnvelope<OAuthAccountListResponseDto>(
        response,
        "OAuth accounts response missing data envelope",
      );
      return unwrapped.accounts;
    },
    staleTime: 60_000,
    retry: false,
  });
}

export function useLinkGoogleAccount() {
  const queryClient = useQueryClient();

  return useMutation<OAuthLinkedAccountDto, Error, { idToken: string }>({
    mutationFn: async ({ idToken }) => {
      const response = await authControllerLinkGoogleAccount({
        idToken,
      });
      return unwrapEnvelope<OAuthLinkedAccountDto>(
        response,
        "Link Google account response missing data envelope",
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: OAUTH_ACCOUNT_KEYS.all,
      });
    },
  });
}

export function useUnlinkGoogleAccount() {
  const queryClient = useQueryClient();

  return useMutation<UnlinkOAuthAccountResponseDto, Error, void>({
    mutationFn: async () => {
      const response = await authControllerUnlinkGoogleAccount();
      return unwrapEnvelope<UnlinkOAuthAccountResponseDto>(
        response,
        "Unlink Google account response missing data envelope",
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: OAUTH_ACCOUNT_KEYS.all,
      });
    },
  });
}
