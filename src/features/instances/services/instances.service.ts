import { getInstances, unwrapEnvelope } from "@/lib/api";
import { orvalCustomInstance } from "@/lib/api/core/custom-instance";

import type {
  CancelCountdownResult,
  CloseInstanceResult,
  CreateInstanceResult,
  GetInstanceByIdResult,
  GetInstanceLeaderboardResult,
  JoinInstanceResult,
  ListInstancePlayersResult,
  ListInstancesResult,
  StartCountdownResult,
  StartInstanceResult,
} from "@/lib/api/generated/instances/instances";
import type {
  CreateInstanceDto,
  ListInstancePlayersParams,
  ListInstancesParams,
  StartCountdownDto,
} from "@/lib/api/generated/schemas";

export async function listInstances(
  params?: ListInstancesParams,
): Promise<ListInstancesResult["data"]> {
  const response = await getInstances().listInstances(params);
  return unwrapEnvelope(
    response,
    "List instances response missing data envelope",
  );
}

export async function getInstance(
  id: string,
): Promise<GetInstanceByIdResult["data"]> {
  const response = await getInstances().getInstanceById(id);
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
  const response = await getInstances().getInstanceLeaderboard(id);
  return unwrapEnvelope(
    response,
    "Instance leaderboard response missing data envelope",
  );
}

export async function listInstancePlayers(
  id: string,
  params?: ListInstancePlayersParams,
): Promise<ListInstancePlayersResult["data"]> {
  const response = await getInstances().listInstancePlayers(id, params);
  return unwrapEnvelope(
    response,
    "List instance players response missing data envelope",
  );
}

export async function createInstance(
  params: CreateInstanceDto,
): Promise<CreateInstanceResult["data"]> {
  const response = await getInstances().createInstance(params);
  return unwrapEnvelope(
    response,
    "Create instance response missing data envelope",
  );
}

export async function joinInstance(
  id: string,
): Promise<JoinInstanceResult["data"]> {
  const response = await getInstances().joinInstance(id);
  return unwrapEnvelope(
    response,
    "Join instance response missing data envelope",
  );
}

export async function startInstance(
  id: string,
): Promise<StartInstanceResult["data"]> {
  const response = await getInstances().startInstance(id);
  return unwrapEnvelope(
    response,
    "Start instance response missing data envelope",
  );
}

export async function closeInstance(
  id: string,
): Promise<CloseInstanceResult["data"]> {
  const response = await getInstances().closeInstance(id);
  return unwrapEnvelope(
    response,
    "Close instance response missing data envelope",
  );
}

export async function startCountdown(
  id: string,
  params: StartCountdownDto,
): Promise<StartCountdownResult["data"]> {
  const response = await getInstances().startCountdown(id, params);
  return unwrapEnvelope(
    response,
    "Start countdown response missing data envelope",
  );
}

export async function cancelCountdown(
  id: string,
): Promise<CancelCountdownResult["data"]> {
  const response = await getInstances().cancelCountdown(id);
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
