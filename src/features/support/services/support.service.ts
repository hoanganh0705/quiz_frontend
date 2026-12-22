import { getSupport, unwrapEnvelope } from "@/lib/api";

import { addTelemetryBreadcrumb } from "@/lib/observability/telemetry";

import type {
  ContactFormDto,
  ContactFormDtoCategory,
  ContactFormResponseDto,
  FaqCategoryDto,
  FaqItemDto,
  SupportArticleDto,
  SupportInfoDto,
} from "@/lib/api/generated/schemas";

export type ContactCategory = ContactFormDtoCategory;
export type ContactFormRequest = ContactFormDto;
export type ContactFormResponse = ContactFormResponseDto;
export type FAQCategory = FaqCategoryDto;
export type FAQ = FaqItemDto;
export type SupportArticle = SupportArticleDto;
export type SupportInfo = SupportInfoDto;

const BREADCRUMB_OPTIONS = { categoryPrefix: "support.service" } as const;

function unwrapSupportPayload<T>(
  response: T | { data?: T },
  missingMessage: string,
): T {
  if (
    response !== null &&
    typeof response === "object" &&
    !Array.isArray(response) &&
    "data" in response
  ) {
    return unwrapEnvelope<T>(response as { data?: T }, missingMessage);
  }
  return response as T;
}

export async function submitContactForm(
  payload: ContactFormRequest,
): Promise<ContactFormResponse> {
  addTelemetryBreadcrumb(
    "api-call",
    "support.submitContactForm",
    { category: payload.category },
    BREADCRUMB_OPTIONS,
  );
  const response = await getSupport().supportControllerSubmitContact(payload);
  return unwrapSupportPayload<ContactFormResponse>(
    response,
    "Contact form response missing data envelope",
  );
}

export async function getSupportInfo(): Promise<SupportInfo> {
  addTelemetryBreadcrumb("api-call", "support.getSupportInfo", {}, BREADCRUMB_OPTIONS);
  const response = await getSupport().supportControllerGetInfo();
  return unwrapSupportPayload<SupportInfo>(
    response,
    "Support info response missing data envelope",
  );
}

export async function getFAQs(): Promise<FAQCategory[]> {
  addTelemetryBreadcrumb("api-call", "support.getFAQs", {}, BREADCRUMB_OPTIONS);
  const response = await getSupport().supportControllerGetFaqs();
  return unwrapSupportPayload<FAQCategory[]>(
    response,
    "FAQs response missing data envelope",
  );
}

export async function getSupportArticles(): Promise<SupportArticle[]> {
  addTelemetryBreadcrumb(
    "api-call",
    "support.getSupportArticles",
    {},
    BREADCRUMB_OPTIONS,
  );
  const response = await getSupport().supportControllerGetArticles();
  return unwrapSupportPayload<SupportArticle[]>(
    response,
    "Support articles response missing data envelope",
  );
}
