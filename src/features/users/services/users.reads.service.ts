import { userControllerMe } from "@/lib/api/generated/hooks/users/users";

import type { UserMeResponseDto } from "@/lib/api/generated/schemas";

export type UserControllerMeResult = Awaited<
  ReturnType<typeof userControllerMe>
>;

export async function getCurrentUser(): Promise<UserMeResponseDto> {
  const result = await userControllerMe();
  if (!result || (result as { data?: unknown }).data === undefined) {
    throw new Error("No data returned from /users/me");
  }
  return (result as { data: UserMeResponseDto }).data;
}
