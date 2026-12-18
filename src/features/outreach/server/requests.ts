import { randomUUID } from "node:crypto";
import type { AuthContext, Contact, SaveRequestInput } from "@/contracts";
import { getRepo } from "./repo";
import { ServiceError, type StoredMessage, type StoredRequest } from "./types";

export type SaveRequestArgs = SaveRequestInput & { selectedContact?: Contact };

export async function saveRequest(ctx: AuthContext, input: SaveRequestArgs): Promise<StoredRequest> {
  const repo = await getRepo();
  const now = new Date().toISOString();
  if (input.nextActionDue && Number.isNaN(Date.parse(input.nextActionDue)))
    throw new ServiceError("validation", "nextActionDue must be a date");
  if (input.selectedContact && input.selectedContactId && input.selectedContact.id !== input.selectedContactId)
    throw new ServiceError("validation", "selectedContact does not match selectedContactId");

  const existing = input.id ? await repo.getRequest(ctx.workspaceId, input.id) : null;
  if (input.id && !existing) throw new ServiceError("not_found", "Request not found");

  const ownerUserId = input.fields.ownerUserId ?? existing?.ownerUserId ?? ctx.userId;
  const selectedContactId = input.selectedContactId ?? input.selectedContact?.id ?? existing?.selectedContactId;
  const changed =
    !existing ||
    existing.stage !== input.stage ||
    !!input.stageNote ||
    existing.ownerUserId !== ownerUserId ||
    existing.nextAction !== input.nextAction ||
    existing.nextActionDue !== input.nextActionDue;

  const req: StoredRequest = {
    id: existing?.id ?? input.id ?? randomUUID(),
    workspaceId: ctx.workspaceId,
    createdBy: existing?.createdBy ?? ctx.userId,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    fields: { ...input.fields, ownerUserId },
    ownerUserId,
    stage: input.stage,
    selectedContactId,
    selectedContact:
      input.selectedContact ??
      (existing?.selectedContact?.id === selectedContactId ? existing?.selectedContact : undefined),
    nextAction: input.nextAction,
    nextActionDue: input.nextActionDue,
    stageNote: input.stageNote,
    stageHistory: [
      ...(existing?.stageHistory ?? []),
      ...(changed
        ? [
            {
              stage: input.stage,
              note: input.stageNote,
              ownerUserId,
              nextAction: input.nextAction,
              nextActionDue: input.nextActionDue,
              at: now,
              by: ctx.userId,
            },
          ]
        : []),
    ],
  };
  await repo.putRequest(req);
  await repo.addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "request.save",
    entityType: "request",
    entityId: req.id,
    meta: { stage: req.stage, created: !existing },
  });
  return req;
}

export interface RequestDetail {
  request: StoredRequest;
  selectedContact: Contact | null;
  drafts: StoredMessage[];
  messages: StoredMessage[];
  followUps: Awaited<ReturnType<Awaited<ReturnType<typeof getRepo>>["listFollowUps"]>>;
  replies: Awaited<ReturnType<Awaited<ReturnType<typeof getRepo>>["listReplies"]>>;
  nextAction: { action: string; due?: string; ownerUserId: string } | null;
}

export async function getRequest(ctx: AuthContext, id: string): Promise<RequestDetail | null> {
  const repo = await getRepo();
  const request = await repo.getRequest(ctx.workspaceId, id);
  if (!request) return null;
  const all = await repo.listMessages(ctx.workspaceId, id);
  return {
    request,
    selectedContact: request.selectedContact ?? null,
    drafts: all.filter((m) => m.state === "draft"),
    messages: all.filter((m) => m.state !== "draft"),
    followUps: await repo.listFollowUps(ctx.workspaceId, id),
    replies: await repo.listReplies(ctx.workspaceId, id),
    nextAction: request.nextAction
      ? { action: request.nextAction, due: request.nextActionDue, ownerUserId: request.ownerUserId }
      : null,
  };
}

export async function listRequests(ctx: AuthContext): Promise<StoredRequest[]> {
  return (await getRepo()).listRequests(ctx.workspaceId);
}
