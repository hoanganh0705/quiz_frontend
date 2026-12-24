import { z } from "zod";

import {
  isSelfAction,
  UUID_REGEX,
  validateUuid,
} from "@/shared/utils/uuid";

export const UUIDV4_REGEX = UUID_REGEX;
export const validateUserId = validateUuid;
export const validateBadgeId = validateUuid;
export const isSelfRevokeAttempt = isSelfAction;

export const zodUuidV4 = z.string().regex(UUIDV4_REGEX, "Must be a valid UUID");
