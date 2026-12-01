import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useToast } from "@/providers/ToastProvider";

import { isGoogleAuthConfigured } from "@/features/auth/config/google-identity.config";
import { ConnectedAccounts } from "@/features/users/components/settings/ConnectedAccounts";
import {
  useLinkGoogleAccount,
  useOAuthAccounts,
  useUnlinkGoogleAccount,
} from "@/features/users/hooks/useOAuthAccounts";

vi.mock("@/providers/ToastProvider", () => ({
  useToast: vi.fn(),
}));

vi.mock("@/features/auth/config/google-identity.config", () => ({
  isGoogleAuthConfigured: vi.fn(),
}));

vi.mock("@/features/auth/forms/use-google-login", () => ({
  acquireGoogleIdToken: vi.fn(),
}));

vi.mock("@/features/users/hooks/useOAuthAccounts", () => ({
  useOAuthAccounts: vi.fn(),
  useLinkGoogleAccount: vi.fn(),
  useUnlinkGoogleAccount: vi.fn(),
}));

const mockedUseToast = vi.mocked(useToast);
const mockedIsGoogleConfigured = vi.mocked(isGoogleAuthConfigured);
const mockedUseOAuthAccounts = vi.mocked(useOAuthAccounts);
const mockedUseLink = vi.mocked(useLinkGoogleAccount);
const mockedUseUnlink = vi.mocked(useUnlinkGoogleAccount);

describe("ConnectedAccounts", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders Connect Google button when Google is configured and not yet linked", () => {
    mockedUseToast.mockReturnValue({ push: vi.fn() } as never);
    mockedIsGoogleConfigured.mockReturnValue(true);
    mockedUseOAuthAccounts.mockReturnValue({
      data: [],
      isLoading: false,
    } as never);
    mockedUseLink.mockReturnValue({
      isPending: false,
      mutateAsync: vi.fn(),
    } as never);
    mockedUseUnlink.mockReturnValue({
      isPending: false,
      mutateAsync: vi.fn(),
    } as never);

    render(
      <ConnectedAccounts profile={{ userId: "u-1" } as never} />,
    );

    expect(
      screen.getByRole("button", { name: "Connect Google account" }),
    ).toBeEnabled();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it("renders Connected pill and Disconnect button when Google is linked", () => {
    mockedUseToast.mockReturnValue({ push: vi.fn() } as never);
    mockedIsGoogleConfigured.mockReturnValue(true);
    mockedUseOAuthAccounts.mockReturnValue({
      data: [
        {
          oauthAccountId: "oa-1",
          provider: "google",
          providerUserId: "sub-1",
          createdAt: "2026-01-10T00:00:00Z",
        },
      ],
      isLoading: false,
    } as never);
    mockedUseLink.mockReturnValue({
      isPending: false,
      mutateAsync: vi.fn(),
    } as never);
    mockedUseUnlink.mockReturnValue({
      isPending: false,
      mutateAsync: vi.fn(),
    } as never);

    render(
      <ConnectedAccounts profile={{ userId: "u-1" } as never} />,
    );

    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Disconnect Google account" }),
    ).toBeEnabled();
  });
});
