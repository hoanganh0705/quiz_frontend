import { getSupport, unwrapEnvelope } from "@/lib/api";

import { addSentryBreadcrumb } from "@/lib/observability/telemetry";

import type {
  ContactFormDto,
  ContactFormDtoCategory,
  ContactFormResponseDto,
  FaqCategoryDto,
  FaqItemDto,
  SupportArticleDto,
} from "@/lib/api/generated/schemas";

export type ContactCategory = ContactFormDtoCategory;
export type ContactFormRequest = ContactFormDto;
export type ContactFormResponse = ContactFormResponseDto;
export type FAQCategory = FaqCategoryDto;
export type FAQ = FaqItemDto;
export type SupportArticle = SupportArticleDto;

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
  addSentryBreadcrumb(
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

export async function getFAQs(): Promise<FAQCategory[]> {
  addSentryBreadcrumb("api-call", "support.getFAQs", {}, BREADCRUMB_OPTIONS);
  const response = await getSupport().supportControllerGetFaqs();
  return unwrapSupportPayload<FAQCategory[]>(
    response,
    "FAQs response missing data envelope",
  );
}

export async function getSupportArticles(): Promise<SupportArticle[]> {
  addSentryBreadcrumb(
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

export async function getSupportArticle(slug: string): Promise<SupportArticle> {
  addSentryBreadcrumb(
    "api-call",
    "support.getSupportArticle",
    { slug },
    BREADCRUMB_OPTIONS,
  );
  const response = await getSupport().supportControllerGetArticleBySlug(slug);
  return unwrapSupportPayload<SupportArticle>(
    response,
    "Support article response missing data envelope",
  );
}
