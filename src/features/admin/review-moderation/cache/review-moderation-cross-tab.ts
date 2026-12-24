import { createTypedEventChannel } from "@/lib/broadcast";

export const REVIEW_MODERATION_CHANNEL_NAME =
  "admin-review-moderation" as const;

export type ReviewModerationEventType = "admin:review-moderation.invalidate";
export type ReviewModerationMutation = "resolve";

export interface ReviewModerationEvent {
  type: ReviewModerationEventType;
  tabId: string;
  timestamp: number;
  action: ReviewModerationMutation;
  reportId: string;
  reviewId: string | null;
}

export type BaseReviewModerationEvent = ReviewModerationEvent;
export type ReviewModerationInvalidatedEvent = ReviewModerationEvent;

const channel = createTypedEventChannel<
  ReviewModerationEventType,
  ReviewModerationEvent
>(
  REVIEW_MODERATION_CHANNEL_NAME,
  "admin:review-moderation.invalidate",
  (d) =>
    typeof d.timestamp === "number" &&
    d.action === "resolve" &&
    typeof d.reportId === "string" &&
    d.reportId.length > 0 &&
    (d.reviewId === null || typeof d.reviewId === "string"),
);

export const getReviewModerationChannel = () => channel.getChannel();
export const initReviewModerationChannel = () => channel.ensureChannel();
export const closeReviewModerationChannel = () => channel.closeChannel();
export const subscribeReviewModerationInvalidate = (
  handler: (event: ReviewModerationEvent) => void,
) => channel.subscribe(handler);

export function broadcastReviewModerationInvalidate(
  action: ReviewModerationMutation,
  reportId: string,
  reviewId: string | null,
): void {
  if (!reportId || action !== "resolve") return;
  channel.publish({
    type: "admin:review-moderation.invalidate",
    action,
    reportId,
    reviewId,
  });
}
