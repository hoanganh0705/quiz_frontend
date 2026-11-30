import { ApiError } from "@/lib/api/core/ApiError";

export function makeTestApiError(
  status: number,
  code = `CODE_${status}`,
  message = `Mock ${status}: ${code}`,
): ApiError {
  return ApiError.fromInput({
    status,
    code,
    title: `Error ${status}`,
    message,
  });
}
