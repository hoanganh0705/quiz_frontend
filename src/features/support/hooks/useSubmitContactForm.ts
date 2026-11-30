"use client";

import { useMutation } from "@tanstack/react-query";

import { submitContactForm } from "@/features/support/services/support.service";

import type {
  ContactFormRequest,
  ContactFormResponse,
} from "@/features/support/services/support.service";

export function useSubmitContactForm() {
  return useMutation<ContactFormResponse, Error, ContactFormRequest>({
    mutationFn: submitContactForm,
  });
}
