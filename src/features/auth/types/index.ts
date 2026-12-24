import type { authControllerGetCurrentUser } from "@/lib/api/generated/hooks/auth/auth";

export type {
  CurrentUserResponseDto,
  UserMeResponseDto,
} from "@/lib/api/generated/schemas";

export type AuthControllerGetCurrentUserResult = Awaited<
  ReturnType<typeof authControllerGetCurrentUser>
>;
