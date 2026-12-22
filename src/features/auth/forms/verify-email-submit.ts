import {
  mapVerifyEmailError,
  type VerifyEmailErrorKind,
} from "@/features/auth/errors/verify-email-error-mapper";
import { verifyEmail as defaultVerifyEmail } from "@/features/auth/services/auth.service";

export type VerifySubmitResult =
  | { kind: "done" }
  | {
      kind: "error";
      errorKind: VerifyEmailErrorKind;
    };

export const VERIFY_ACK_IN_PLACE = null;

export interface VerifyEmailPayload {
  email: string;
  otp: string;
}

export interface SubmitVerifyEmailDeps {
  verifyEmail: (dto: VerifyEmailPayload) => Promise<unknown>;
}

export const defaultSubmitVerifyEmailDeps: SubmitVerifyEmailDeps = {
  verifyEmail: defaultVerifyEmail,
};

export function isWellFormedOtp(otp: string): boolean {
  return typeof otp === "string" && /^\d{6}$/.test(otp.trim());
}

export async function submitVerifyEmail(
  payload: VerifyEmailPayload,
  deps: SubmitVerifyEmailDeps = defaultSubmitVerifyEmailDeps,
): Promise<VerifySubmitResult> {
  try {
    await deps.verifyEmail({
      email: payload.email.trim(),
      otp: payload.otp.trim(),
    });
    return { kind: "done" };
  } catch (err: unknown) {
    const mapped = mapVerifyEmailError(err);
    return {
      kind: "error",
      errorKind: mapped.kind,
    };
  }
}
