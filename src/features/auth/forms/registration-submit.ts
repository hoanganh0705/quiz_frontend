import {
  mapRegisterError,
  type RegisterErrorKind,
  type RegisterFieldErrors,
} from "@/features/auth/errors/register-error-mapper";
import { register as defaultRegister } from "@/features/auth/services/auth.service";
import { savePendingVerificationEmail } from "@/features/auth/utils/pending-verification-email";

import { toRegisterDto } from "./schemas/register.schema";

import type { RegisterFormValues } from "./schemas/register.schema";

export type RegistrationSubmitResult =
  | { kind: "ok"; nextRoute: string }
  | {
      kind: "error";
      errorKind: RegisterErrorKind;
      fieldErrors?: RegisterFieldErrors;
      globalMessage?: string;
    };

export const VERIFY_EMAIL_ROUTE = "/verify-email";
export const ACKNOWLEDGE_ROUTE = VERIFY_EMAIL_ROUTE;

export interface SubmitRegistrationDeps {
  register: (dto: {
    username: string;
    email: string;
    password: string;
  }) => Promise<unknown>;

  ackRoute?: string;
}

export const defaultSubmitDeps: SubmitRegistrationDeps = {
  register: defaultRegister,
  ackRoute: VERIFY_EMAIL_ROUTE,
};

export async function submitRegistration(
  values: RegisterFormValues,
  deps: SubmitRegistrationDeps = defaultSubmitDeps,
): Promise<RegistrationSubmitResult> {
  const ackRoute = deps.ackRoute ?? VERIFY_EMAIL_ROUTE;
  const dto = toRegisterDto(values);
  try {
    await deps.register(dto);
    savePendingVerificationEmail(dto.email);
    return { kind: "ok", nextRoute: ackRoute };
  } catch (err: unknown) {
    const mapped = mapRegisterError(err);
    return {
      kind: "error",
      errorKind: mapped.kind,
      fieldErrors: mapped.fieldErrors,
      globalMessage: mapped.globalMessage,
    };
  }
}
