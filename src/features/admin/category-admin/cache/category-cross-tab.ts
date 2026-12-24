import { createTypedEventChannel } from "@/lib/broadcast";

export const CATEGORY_ADMIN_CHANNEL_NAME = "admin-category" as const;

export type CategoryAdminEventType = "admin:category.invalidate";
export type CategoryAdminMutation = "create" | "update" | "delete" | "restore";

const VALID_MUTATIONS = new Set<CategoryAdminMutation>([
  "create",
  "update",
  "delete",
  "restore",
]);

export interface CategoryAdminEvent {
  type: CategoryAdminEventType;
  tabId: string;
  timestamp: number;
  mutation: CategoryAdminMutation;
  categoryId: string;
}

export type BaseCategoryAdminEvent = CategoryAdminEvent;
export type CategoryAdminInvalidatedEvent = CategoryAdminEvent;

const channel = createTypedEventChannel<
  CategoryAdminEventType,
  CategoryAdminEvent
>(
  CATEGORY_ADMIN_CHANNEL_NAME,
  "admin:category.invalidate",
  (d) =>
    typeof d.mutation === "string" &&
    VALID_MUTATIONS.has(d.mutation as CategoryAdminMutation) &&
    typeof d.categoryId === "string" &&
    d.categoryId.length > 0,
);

export const getCategoryAdminChannel = () => channel.getChannel();
export const closeCategoryAdminChannel = () => channel.closeChannel();
export const initCategoryAdminChannel = () => channel.ensureChannel() !== null;
export const subscribeCategoryAdminInvalidate = (
  handler: (event: CategoryAdminEvent) => void,
) => channel.subscribe(handler);

export function broadcastCategoryAdminInvalidate(
  mutation: CategoryAdminMutation,
  categoryId: string,
): void {
  if (!categoryId) return;
  channel.publish({
    type: "admin:category.invalidate",
    mutation,
    categoryId,
  });
}
