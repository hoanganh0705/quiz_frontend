import { isUuidShape } from "@/shared/utils/uuid";

export function isUuid(value: string | null | undefined): value is string {
  return isUuidShape(value);
}
