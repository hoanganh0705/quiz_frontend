"use client";

import { unwrapEnvelope } from "@/lib/api";
import { useSupportControllerSubmitContact } from "@/lib/api/generated/hooks/support/support";

import type {
  ContactFormDto,
  ContactFormResponseDto,
} from "@/lib/api/generated/schemas";

export function useSubmitContactForm() {
  const mutation = useSupportControllerSubmitContact();

  return {
    ...mutation,
    mutate: (payload: ContactFormDto) => mutation.mutate({ data: payload }),
    mutateAsync: async (
      payload: ContactFormDto,
    ): Promise<ContactFormResponseDto> => {
      const response = await mutation.mutateAsync({ data: payload });
      return unwrapEnvelope(
        response,
        "Contact form response missing data envelope",
      );
    },
  };
}
