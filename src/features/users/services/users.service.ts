import {
  userControllerUpdateMe,
  userControllerUpdateMeSettings,
} from "@/lib/api/generated/hooks/users/users";

import type { userControllerMe } from "@/lib/api/generated/hooks/users/users";
import type {
  UpdateMeDto,
  UpdateMeSettingsDto,
} from "@/lib/api/generated/schemas";

export type UserControllerMeResult = Awaited<
  ReturnType<typeof userControllerMe>
>;
export type UserControllerUpdateMeResult = Awaited<
  ReturnType<typeof userControllerUpdateMe>
>;
export type UserControllerUpdateMeSettingsResult = Awaited<
  ReturnType<typeof userControllerUpdateMeSettings>
>;

export async function updateMyProfile(payload: UpdateMeDto) {
  return userControllerUpdateMe(payload);
}

export async function updateMySettings(payload: UpdateMeSettingsDto) {
  return userControllerUpdateMeSettings(payload);
}
