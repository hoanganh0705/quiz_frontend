import { unwrapEnvelope } from "@/lib/api";
import { orvalCustomInstance } from "@/lib/api/core/custom-instance";
import {
  cancelCountdown as cancelCountdownApi,
  closeInstance as closeInstanceApi,
  createInstance as createInstanceApi,
  getInstanceById,
  getInstanceLeaderboard as getInstanceLeaderboardApi,
  joinInstance as joinInstanceApi,
  listInstancePlayers as listInstancePlayersApi,
  listInstances as listInstancesApi,
  startCountdown as startCountdownApi,
  startInstance as startInstanceApi,
} from "@/lib/api/generated/hooks/instances/instances";

import type {
  CreateInstanceDto,
  ListInstancePlayersParams,
  ListInstancesParams,
  StartCountdownDto,
} from "@/lib/api/generated/schemas";

type CancelCountdownResult = Awaited<ReturnType<typeof cancelCountdownApi>>;
type CloseInstanceResult = Awaited<ReturnType<typeof closeInstanceApi>>;
type CreateInstanceResult = Awaited<ReturnType<typeof createInstanceApi>>;
type GetInstanceByIdResult = Awaited<ReturnType<typeof getInstanceById>>;
type GetInstanceLeaderboardResult = Awaited<
  ReturnType<typeof getInstanceLeaderboardApi>
>;
type JoinInstanceResult = Awaited<ReturnType<typeof joinInstanceApi>>;
type ListInstancePlayersResult = Awaited<
  ReturnType<typeof listInstancePlayersApi>
>;
type ListInstancesResult = Awaited<ReturnType<typeof listInstancesApi>>;
type StartCountdownResult = Awaited<ReturnType<typeof startCountdownApi>>;
type StartInstanceResult = Awaited<ReturnType<typeof startInstanceApi>>;

export async function listInstances(
  params?: ListInstancesParams,
): Promise<ListInstancesResult["data"]> {
  const response = await listInstancesApi(params);
  return unwrapEnvelope(
    response,
    "List instances response missing data envelope",
  );
}

export async function getInstance(
  id: string,
): Promise<GetInstanceByIdResult["data"]> {
  const response = await getInstanceById(id);
  const instance = unwrapEnvelope(
    response,
    "Get instance response missing data envelope",
  );
  const serverTimestamp = (
    response as unknown as { meta?: { timestamp?: string } }
  ).meta?.timestamp;
  return serverTimestamp
    ? ({ ...instance, serverTimestamp } as GetInstanceByIdResult["data"])
    : instance;
}

export async function getInstanceLeaderboard(
  id: string,
): Promise<GetInstanceLeaderboardResult["data"]> {
  const response = await getInstanceLeaderboardApi(id);
  return unwrapEnvelope(
    response,
    "Instance leaderboard response missing data envelope",
  );
}

export async function listInstancePlayers(
  id: string,
  params?: ListInstancePlayersParams,
): Promise<ListInstancePlayersResult["data"]> {
  const response = await listInstancePlayersApi(id, params);
  return unwrapEnvelope(
    response,
    "List instance players response missing data envelope",
  );
}

export async function createInstance(
  params: CreateInstanceDto,
): Promise<CreateInstanceResult["data"]> {
  const response = await createInstanceApi(params);
  return unwrapEnvelope(
    response,
    "Create instance response missing data envelope",
  );
}

export async function joinInstance(
  id: string,
): Promise<JoinInstanceResult["data"]> {
  const response = await joinInstanceApi(id);
  return unwrapEnvelope(
    response,
    "Join instance response missing data envelope",
  );
}

export async function startInstance(
  id: string,
): Promise<StartInstanceResult["data"]> {
  const response = await startInstanceApi(id);
  return unwrapEnvelope(
    response,
    "Start instance response missing data envelope",
  );
}

export async function closeInstance(
  id: string,
): Promise<CloseInstanceResult["data"]> {
  const response = await closeInstanceApi(id);
  return unwrapEnvelope(
    response,
    "Close instance response missing data envelope",
  );
}

export async function startCountdown(
  id: string,
  params: StartCountdownDto,
): Promise<StartCountdownResult["data"]> {
  const response = await startCountdownApi(id, params);
  return unwrapEnvelope(
    response,
    "Start countdown response missing data envelope",
  );
}

export async function cancelCountdown(
  id: string,
): Promise<CancelCountdownResult["data"]> {
  const response = await cancelCountdownApi(id);
  return unwrapEnvelope(
    response,
    "Cancel countdown response missing data envelope",
  );
}

export async function leaveInstance(
  id: string,
): Promise<{ message: string }> {
  const wire = await orvalCustomInstance<{
    data?: { message: string };
  }>({
    url: `/api/v1/instances/${id}/leave`,
    method: "POST",
  });
  return wire?.data ?? { message: "Left instance successfully" };
}

export async function finishInstancePlayer(
  id: string,
  attemptId?: string | null,
): Promise<{ marked: boolean; allFinished: boolean; status: string }> {
  const wire = await orvalCustomInstance<{
    data?: { marked: boolean; allFinished: boolean; status: string };
  }>({
    url: `/api/v1/instances/${id}/finish-player`,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: attemptId ? { attemptId } : {},
  });
  return (
    wire?.data ?? { marked: true, allFinished: false, status: "running" }
  );
}
