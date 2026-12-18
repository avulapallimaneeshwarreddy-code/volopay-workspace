import type { ApiResult } from "@/contracts";
import type { FollowUpTask, StoredMessage, StoredReply } from "@/features/outreach/server/types";

export interface Tracking {
  messages: Pick<StoredMessage, "id" | "subject" | "state" | "toAddress" | "updatedAt">[];
  followUps: FollowUpTask[];
  replies: StoredReply[];
}

async function call<T>(path: string, method = "GET", body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    return (await res.json()) as ApiResult<T>;
  } catch {
    return { ok: false, error: { code: "internal", message: "Network error" } };
  }
}

export const loadTracking = (requestId: string) => call<Tracking>(`/api/requests/${encodeURIComponent(requestId)}`);
export const logReply = (body: {
  requestId: string;
  messageId?: string;
  outcome: StoredReply["outcome"];
  summary: string;
}) => call<{ closedFollowUps: number }>("/api/outreach/replies", "POST", body);
export const startSequence = (messageId: string) =>
  call<FollowUpTask[]>("/api/outreach/sequence", "POST", { messageId });
export const setDone = (id: string, done: boolean) =>
  call<FollowUpTask>(`/api/outreach/follow-ups/${id}`, "PATCH", { done });
