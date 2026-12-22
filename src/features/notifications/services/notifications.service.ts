import { ApiError, customInstance, getNotifications, unwrapEnvelope } from "@/lib/api";

import type {
  GetNotificationPreferencesResult,
  GetNotificationsResult,
  GetUnreadCountResult,
  UpdateNotificationPreferencesResult,
} from "@/lib/api/generated/notifications/notifications";
import type {
  GetNotificationsParams,
  UpdatePreferencesDto,
} from "@/lib/api/generated/schemas";

export async function listNotifications(
  params?: GetNotificationsParams,
): Promise<GetNotificationsResult["data"]> {
  const data = await getNotifications().getNotifications(params);
  if (!data || (data.data === undefined && data.meta === undefined)) {
    throw ApiError.fromInput({
      status: 500,
      code: "GLOBAL_INTERNAL_ERROR",
      message: "List notifications response missing data envelope",
    });
  }
  return data as unknown as GetNotificationsResult["data"];
}

export async function getUnreadCount(): Promise<GetUnreadCountResult["data"]> {
  const response = await getNotifications().getUnreadCount();
  return unwrapEnvelope(
    response,
    "Unread count response missing data envelope",
  );
}

export async function getNotificationPreferences(): Promise<
  GetNotificationPreferencesResult["data"]
> {
  const response = await getNotifications().getNotificationPreferences();
  return unwrapEnvelope(
    response,
    "Notification preferences response missing data envelope",
  );
}

export async function updateNotificationPreferences(
  params: UpdatePreferencesDto,
): Promise<UpdateNotificationPreferencesResult["data"]> {
  const response = await getNotifications().updateNotificationPreferences(params);
  return unwrapEnvelope(
    response,
    "Update notification preferences response missing data envelope",
  );
}

export async function deleteNotification(id: string): Promise<void> {
  const _data =
    await getNotifications().notificationControllerDeleteNotification(id);
  void _data;
}

export async function markNotificationRead(id: string): Promise<void> {
  await getNotifications().notificationControllerMarkAsRead(id);
}

export async function markNotificationUnread(id: string): Promise<void> {
  await getNotifications().notificationControllerMarkAsUnread(id);
}

export async function markAllNotificationsRead(): Promise<void> {
  await getNotifications().notificationControllerMarkAllAsRead();
}

export async function deleteAllNotifications(): Promise<void> {
  await customInstance.request<void>({
    url: "/api/v1/notifications",
    method: "DELETE",
  });
}
