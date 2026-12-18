import { randomUUID } from "node:crypto";
import type { AuthContext, Contact, DraftInput } from "@/contracts";
import { findKnownContact } from "@/features/contacts";
import { getAssetCatalog } from "./assets";
import { getRepo } from "./repo";
import { citeFacts } from "./citations";
import { extractFacts, recommendAsset, renderDraft, wantsContext } from "./template";
import { ServiceError, type DraftWithSources, type StoredMessage } from "./types";

export type CreateDraftArgs = DraftInput & { contact?: Contact };

export async function createDraft(ctx: AuthContext, input: CreateDraftArgs): Promise<DraftWithSources> {
  const repo = await getRepo();
  const request = await repo.getRequest(ctx.workspaceId, input.requestId);
  if (!request) throw new ServiceError("not_found", "Request not found");

  // Resolve the contact server-side from the directory first; fall back to data saved with the request.
  const contact =
    findKnownContact(input.contactId) ??
    (request.selectedContact?.id === input.contactId ? request.selectedContact : null) ??
    (input.contact && input.contact.id === input.contactId ? input.contact : null);
  if (!contact) throw new ServiceError("validation", "Contact data for contactId is required");

  const assets = await getAssetCatalog().list(ctx);
  const isEmail = input.channel === "email";
  const context = wantsContext(request.fields, input.pastedConversation, input.desiredNextStep);
  const recommendedAttachment = isEmail ? recommendAsset(request.fields, assets, { wantsContext: context }) : null;
  const cited = isEmail ? await citeFacts(ctx, assets, request.fields.market ?? "") : { sentences: [], sources: [] };
  const facts = extractFacts(input.pastedConversation);
  const { subject, body } = renderDraft({
    fields: request.fields,
    contact,
    senderName: input.senderName,
    desiredNextStep: input.desiredNextStep,
    channel: input.channel,
    hasConversation: facts.length > 0 || !!input.pastedConversation?.trim(),
    attachment: recommendedAttachment,
    factSentences: cited.sentences,
  });

  const now = new Date().toISOString();
  const msg: StoredMessage = {
    id: randomUUID(),
    workspaceId: ctx.workspaceId,
    requestId: request.id,
    contactId: contact.id,
    channel: input.channel,
    state: "draft",
    subject,
    body,
    facts,
    recommendedAttachment,
    attachmentAssetIds: [],
    attempts: 0,
    createdBy: ctx.userId,
    createdAt: now,
    updatedAt: now,
  };
  await repo.putMessage(msg);
  if (!request.selectedContact || request.selectedContact.id !== contact.id) {
    await repo.putRequest({ ...request, selectedContactId: contact.id, selectedContact: contact, updatedAt: now });
  }
  await repo.addAudit({
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action: "draft.create",
    entityType: "message",
    entityId: msg.id,
    meta: { requestId: request.id, channel: input.channel },
  });
  return {
    id: msg.id,
    requestId: msg.requestId,
    contactId: msg.contactId,
    subject,
    body,
    facts,
    recommendedAttachment,
    state: "draft",
    sources: cited.sources,
  };
}
