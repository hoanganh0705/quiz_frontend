import { ApiError, customInstance, unwrapEnvelope } from "@/lib/api";
import {
  getNotificationPreferences as getNotificationPreferencesApi,
  getNotifications as getNotificationsApi,
  getUnreadCount as getUnreadCountApi,
  notificationControllerDeleteNotification,
  notificationControllerMarkAllAsRead,
  notificationControllerMarkAsRead,
  notificationControllerMarkAsUnread,
  updateNotificationPreferences as updateNotificationPreferencesApi,
} from "@/lib/api/generated/hooks/notifications/notifications";

import type {
  GetNotificationsParams,
  UpdatePreferencesDto,
} from "@/lib/api/generated/schemas";

type GetNotificationPreferencesResult = Awaited<
  ReturnType<typeof getNotificationPreferencesApi>
>;
type GetNotificationsResult = Awaited<ReturnType<typeof getNotificationsApi>>;
type GetUnreadCountResult = Awaited<ReturnType<typeof getUnreadCountApi>>;
type UpdateNotificationPreferencesResult = Awaited<
  ReturnType<typeof updateNotificationPreferencesApi>
>;

export async function listNotifications(
  params?: GetNotificationsParams,
): Promise<GetNotificationsResult["data"]> {
  const data = await getNotificationsApi(params);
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
  const response = await getUnreadCountApi();
  return unwrapEnvelope(
    response,
    "Unread count response missing data envelope",
  );
}

export async function getNotificationPreferences(): Promise<
  GetNotificationPreferencesResult["data"]
> {
  const response = await getNotificationPreferencesApi();
  return unwrapEnvelope(
    response,
    "Notification preferences response missing data envelope",
  );
}

export async function updateNotificationPreferences(
  params: UpdatePreferencesDto,
): Promise<UpdateNotificationPreferencesResult["data"]> {
  const response = await updateNotificationPreferencesApi(params);
  return unwrapEnvelope(
    response,
    "Update notification preferences response missing data envelope",
  );
}

export async function deleteNotification(id: string): Promise<void> {
  const _data = await notificationControllerDeleteNotification(id);
  void _data;
}

export async function markNotificationRead(id: string): Promise<void> {
  await notificationControllerMarkAsRead(id);
}

export async function markNotificationUnread(id: string): Promise<void> {
  await notificationControllerMarkAsUnread(id);
}

export async function markAllNotificationsRead(): Promise<void> {
  await notificationControllerMarkAllAsRead();
}

export async function deleteAllNotifications(): Promise<void> {
  await customInstance.request<void>({
    url: "/api/v1/notifications",
    method: "DELETE",
  });
}
