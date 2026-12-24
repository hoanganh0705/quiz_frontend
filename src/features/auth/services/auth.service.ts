import {
  ApiError,
  coerceToApiError,
  unwrapEnvelope,
  type AccountSecurityDto,
  type AuthControllerCheckUsernameParams,
  type ChangePasswordDto,
  type ChangePasswordResponseDto,
  type DeleteAccountDto,
  type DeleteAccountResponseDto,
  type SessionListResponseDto,
  type SessionManagementResultDto,
  type VerifyPasswordDto,
  type VerifyPasswordResponseDto,
} from "@/lib/api";
import {
  broadcastAuthEvent,
  type LoggedInEvent,
} from "@/lib/api/core/broadcast-channel";
import {
  authControllerChangePassword,
  authControllerCheckUsername,
  authControllerDeleteAccount,
  authControllerForgotPassword,
  authControllerGetActiveSessions,
  authControllerGetSecurityDashboard,
  authControllerGoogleLogin,
  authControllerLogin,
  authControllerLogout,
  authControllerLogoutAll,
  authControllerRegister,
  authControllerResendVerificationEmail,
  authControllerResetPassword,
  authControllerRevokeOtherSessions,
  authControllerRevokeSession,
  authControllerVerifyEmail,
  authControllerVerifyPassword,
} from "@/lib/api/generated/hooks/auth/auth";
import {
  clearAuthToken,
  setAuthToken,
  setRememberMeActive,
} from "@/lib/auth/auth-cookies";
import { clearVerificationFlags } from "@/lib/auth/verification-flag";
import { getQueryClient } from "@/providers/QueryProvider";

import { clearAuthState } from "@/features/auth/utils/clear-auth-state";

import type { LoginResponseDto } from "@/lib/api/generated/schemas/loginResponseDto";

type AuthControllerChangePasswordResult = Awaited<
  ReturnType<typeof authControllerChangePassword>
>;
type AuthControllerCheckUsernameResult = Awaited<
  ReturnType<typeof authControllerCheckUsername>
>;
type AuthControllerDeleteAccountResult = Awaited<
  ReturnType<typeof authControllerDeleteAccount>
>;
type AuthControllerForgotPasswordResult = Awaited<
  ReturnType<typeof authControllerForgotPassword>
>;
type AuthControllerGetActiveSessionsResult = Awaited<
  ReturnType<typeof authControllerGetActiveSessions>
>;
type AuthControllerLogoutAllResult = Awaited<
  ReturnType<typeof authControllerLogoutAll>
>;
type AuthControllerLogoutResult = Awaited<
  ReturnType<typeof authControllerLogout>
>;
type AuthControllerRegisterResult = Awaited<
  ReturnType<typeof authControllerRegister>
>;
type AuthControllerResendVerificationEmailResult = Awaited<
  ReturnType<typeof authControllerResendVerificationEmail>
>;
type AuthControllerResetPasswordResult = Awaited<
  ReturnType<typeof authControllerResetPassword>
>;
type AuthControllerVerifyEmailResult = Awaited<
  ReturnType<typeof authControllerVerifyEmail>
>;
type AuthControllerVerifyPasswordResult = Awaited<
  ReturnType<typeof authControllerVerifyPassword>
>;

function readEnvelopeMessage(wire: { data?: { message?: string } } | null | undefined): string {
  return wire?.data?.message ?? "";
}

function broadcastLogin(userId: string, accessToken: string): void {
  const event: Omit<LoggedInEvent, "tabId" | "timestamp"> = {
    type: "LOGGED_IN",
    userId,
    accessToken,
  };
  broadcastAuthEvent(event);
}

function broadcastTokenRefreshed(accessToken: string): void {
  broadcastAuthEvent({
    type: "TOKEN_REFRESHED",
    accessToken,
  });
}

export function broadcastAuth(
  event: Parameters<typeof broadcastAuthEvent>[0],
): void {
  broadcastAuthEvent(event);
}

export async function checkUsername(
  params: AuthControllerCheckUsernameParams,
): Promise<AuthControllerCheckUsernameResult> {
  return authControllerCheckUsername(params);
}

export async function register(
  dto: Parameters<typeof authControllerRegister>[0],
): Promise<AuthControllerRegisterResult> {
  return authControllerRegister(dto);
}

const VIEWER_QUERY_KEY_PREFIXES = [
  ["auth"],
  ["users", "me"],
  ["bookmarks"],
  ["follow-lookup"],
  ["attempts"],
  ["daily-challenge"],
  ["reviews"],
] as const;

function invalidateViewerQueries(): void {
  if (typeof window === "undefined") return;
  try {
    const queryClient = getQueryClient();
    for (const queryKey of VIEWER_QUERY_KEY_PREFIXES) {
      void queryClient.invalidateQueries({ queryKey });
    }
  } catch {
    // Fail-open when QueryClient is unavailable
  }
}

export async function login(
  dto: Parameters<typeof authControllerLogin>[0] & {
    rememberMe?: boolean;
  },
): Promise<LoginResponseDto> {
  const rememberMe = Boolean(dto?.rememberMe);
  setRememberMeActive(rememberMe);

  const wire = await authControllerLogin(dto);
  const data = unwrapEnvelope<LoginResponseDto>(
    wire as { data?: LoginResponseDto },
    "Login response missing data envelope",
  );
  const accessToken = data.accessToken;

  setAuthToken(accessToken, {
    sessionOnly: !rememberMe,
    days: rememberMe ? 30 : undefined,
  });

  const userId = data.userId ?? "";

  if (userId) {
    broadcastLogin(userId, accessToken);
  } else {
    broadcastTokenRefreshed(accessToken);
  }

  invalidateViewerQueries();

  return data;
}

export async function googleLogin(idToken: string): Promise<LoginResponseDto> {
  const wire = await authControllerGoogleLogin({
    idToken,
  });
  const data = unwrapEnvelope<LoginResponseDto>(
    wire as { data?: LoginResponseDto },
    "Google login response missing data envelope",
  );
  const accessToken = data.accessToken;

  setAuthToken(accessToken);

  const userId = data.userId ?? "";

  if (userId) {
    broadcastLogin(userId, accessToken);
  } else {
    broadcastTokenRefreshed(accessToken);
  }

  invalidateViewerQueries();

  return data;
}

export async function logout(): Promise<AuthControllerLogoutResult> {
  try {
    return await authControllerLogout();
  } finally {
    clearAuthState();
  }
}

export async function logoutAll(): Promise<AuthControllerLogoutAllResult> {
  try {
    return await authControllerLogoutAll();
  } finally {
    clearAuthState();
  }
}

export async function getSecurityDashboard(): Promise<AccountSecurityDto> {
  const wire = await authControllerGetSecurityDashboard();
  return unwrapEnvelope(
    wire,
    "Security dashboard response missing data envelope",
  );
}

export async function getActiveSessions(): Promise<SessionListResponseDto> {
  const wire: AuthControllerGetActiveSessionsResult =
    await authControllerGetActiveSessions();
  return unwrapEnvelope(
    wire,
    "Active sessions response missing data envelope",
  );
}

export async function revokeOtherSessions(): Promise<SessionManagementResultDto> {
  const wire = await authControllerRevokeOtherSessions();
  return {
    message: readEnvelopeMessage(wire as { data?: { message?: string } }),
  };
}

export async function revokeSession(
  sessionId: string,
): Promise<SessionManagementResultDto> {
  const wire = await authControllerRevokeSession(sessionId);
  return {
    message: readEnvelopeMessage(wire as { data?: { message?: string } }),
  };
}

export type RevokeCurrentSessionResult =
  | { kind: "success"; message: string }
  | { kind: "error"; error: ApiError };

export async function revokeCurrentSession(
  sessionId: string,
): Promise<RevokeCurrentSessionResult> {
  try {
    const wire = await authControllerRevokeSession(sessionId);
    const message = readEnvelopeMessage(
      wire as { data?: { message?: string } },
    );

    clearVerificationFlags();
    clearAuthToken();
    broadcastAuthEvent({ type: "LOGGED_OUT" });
    return { kind: "success", message };
  } catch (error) {
    return { kind: "error", error: coerceToApiError(error) };
  }
}

export async function verifyEmail(
  dto: Parameters<typeof authControllerVerifyEmail>[0],
): Promise<AuthControllerVerifyEmailResult> {
  return authControllerVerifyEmail(dto);
}

export async function resendVerificationEmail(
  dto: Parameters<typeof authControllerResendVerificationEmail>[0],
): Promise<AuthControllerResendVerificationEmailResult> {
  return authControllerResendVerificationEmail(dto);
}

export async function forgotPassword(
  dto: Parameters<typeof authControllerForgotPassword>[0],
): Promise<AuthControllerForgotPasswordResult> {
  return authControllerForgotPassword(dto);
}

export async function resetPassword(
  dto: Parameters<typeof authControllerResetPassword>[0],
): Promise<AuthControllerResetPasswordResult> {
  return authControllerResetPassword(dto);
}

export async function verifyPassword(
  dto: VerifyPasswordDto,
): Promise<VerifyPasswordResponseDto> {
  const wire: AuthControllerVerifyPasswordResult =
    await authControllerVerifyPassword(dto);
  return unwrapEnvelope(
    wire,
    "Verify password response missing data envelope",
  );
}

export async function changePassword(
  dto: ChangePasswordDto,
): Promise<ChangePasswordResponseDto> {
  const wire: AuthControllerChangePasswordResult =
    await authControllerChangePassword(dto);
  return unwrapEnvelope(
    wire,
    "Change password response missing data envelope",
  );
}

export async function revalidateAfterPasswordChange(): Promise<{
  dashboard: AccountSecurityDto;
  sessions: SessionListResponseDto;
}> {
  const [dashboard, sessions] = await Promise.all([
    getSecurityDashboard(),
    getActiveSessions(),
  ]);
  return { dashboard, sessions };
}

export async function deleteAccount(
  dto: DeleteAccountDto,
): Promise<DeleteAccountResponseDto> {
  const wire: AuthControllerDeleteAccountResult =
    await authControllerDeleteAccount(dto);
  return unwrapEnvelope(
    wire,
    "Delete account response missing data envelope",
  );
}
