import type { z } from "zod";
import type {
  Asset,
  AskAnswer,
  Draft,
  DeckOutline,
  DraftInput,
  GeneratedArtifact,
  Library,
  RankedContact,
  RequestFields,
  SaveRequestInput,
  SendInput,
  SendResult,
} from "@/contracts";
import type { DeckInput as DeckInputSchema } from "@/contracts";
import { callApi, jsonInit } from "./envelope";
import { FIXTURE_ASSETS, fixtureAsk, fixtureOutline, fixtureRanking } from "./fixtures";
import { localGet, localSet } from "./localStore";

export interface RequestRecord {
  id: string;
  fields: RequestFields;
  stage: SaveRequestInput["stage"];
  selectedContactId?: string;
  nextAction?: string;
  nextActionDue?: string;
  stageNote?: string;
  owner?: string;
  drafts?: Draft[];
  messages?: { id: string; subject?: string; state: string; createdAt?: string }[];
  updatedAt?: string;
}

const REQ_KEY = "fx-requests";

export const rankContacts = (fields: RequestFields) =>
  callApi<{ contacts: RankedContact[]; providerLabel: string }>("/api/contacts/rank", jsonInit("POST", fields), () =>
    fixtureRanking(fields),
  );

export const saveRequest = (input: Omit<SaveRequestInput, "stage"> & { stage?: SaveRequestInput["stage"] }) =>
  callApi<RequestRecord>("/api/requests", jsonInit("POST", input), () => {
    const all = localGet<Record<string, RequestRecord>>(REQ_KEY) ?? {};
    const id = input.id ?? crypto.randomUUID();
    const rec: RequestRecord = { ...all[id], ...input, id, stage: input.stage ?? all[id]?.stage ?? "researching" };
    localSet(REQ_KEY, { ...all, [id]: rec });
    return rec;
  });

interface RequestDetailWire {
  request: RequestRecord & { selectedContactId?: string };
  selectedContact?: { id: string } | null;
  drafts?: Draft[];
  messages?: RequestRecord["messages"];
}

/** The API returns {request, selectedContact, drafts, messages}; flatten into the RequestRecord the UI uses. */
export const getRequest = async (id: string) => {
  const res = await callApi<RequestRecord | RequestDetailWire>(
    `/api/requests/${encodeURIComponent(id)}`,
    undefined,
    () => {
      const rec = localGet<Record<string, RequestRecord>>(REQ_KEY)?.[id];
      if (!rec) throw new Error("not found");
      return rec;
    },
  );
  if (!res.ok) return res;
  const d = res.data as RequestDetailWire;
  if (!d.request) return res as { ok: true; data: RequestRecord } & typeof res;
  const data: RequestRecord = {
    ...d.request,
    selectedContactId: d.selectedContact?.id ?? d.request.selectedContactId,
    drafts: d.drafts,
    messages: d.messages,
  };
  return { ...res, data } as typeof res & { data: RequestRecord };
};

export const listRequests = () =>
  callApi<RequestRecord[]>("/api/requests", undefined, () =>
    Object.values(localGet<Record<string, RequestRecord>>(REQ_KEY) ?? {}),
  );

export const createDraft = (input: DraftInput) =>
  callApi<Draft>("/api/outreach/draft", jsonInit("POST", input), () => ({
    id: crypto.randomUUID(),
    requestId: input.requestId,
    contactId: input.contactId,
    subject: "Introduction: commercial card collaboration",
    body: `Hello,\n\nI am ${input.senderName} at Volopay. ${input.desiredNextStep}\n\nBest regards,\n${input.senderName}`,
    facts: input.pastedConversation
      ? [{ text: "Conversation provided; confirm key facts before sending.", kind: "fact" as const, confirmed: false }]
      : [],
    recommendedAttachment: null,
    state: "draft" as const,
  }));

export const sendEmail = (input: SendInput) =>
  callApi<SendResult>("/api/outreach/send", jsonInit("POST", input), () => ({
    messageId: crypto.randomUUID(),
    state: "sent" as const,
    providerAccepted: true,
    duplicate: false,
  }));

export const listAssets = (library?: Library) =>
  callApi<Asset[]>(`/api/assets${library ? `?library=${library}` : ""}`, undefined, () =>
    FIXTURE_ASSETS.filter((a) => !library || a.library === library),
  );

export interface UploadMeta {
  title: string;
  library: Library;
  tags: string;
  product: string;
  publishState: string;
  approvedForExternal: boolean;
}
export function uploadAsset(file: File, meta: UploadMeta) {
  const form = new FormData();
  form.set("file", file);
  Object.entries(meta).forEach(([k, v]) => form.set(k, String(v)));
  return callApi<Asset>("/api/assets", { method: "POST", body: form }, () => ({
    id: crypto.randomUUID(),
    title: meta.title || file.name,
    library: meta.library,
    owner: "you",
    fileType: file.name.split(".").pop() ?? "file",
    publishState: meta.publishState as Asset["publishState"],
    revision: 1,
    tags: meta.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    approvedForExternal: meta.approvedForExternal,
    restricted: meta.library === "leadership",
  }));
}

export const getDownloadUrl = (id: string) =>
  callApi<string | { url: string }>(`/api/assets/${encodeURIComponent(id)}/download`);

export const askVolopay = (question: string, library?: Library) =>
  callApi<AskAnswer>("/api/ask", jsonInit("POST", { question, library }), () => fixtureAsk(question));

export const exportDeck = (input: z.input<typeof DeckInputSchema>, titles: string[]) =>
  callApi<DeckOutline | GeneratedArtifact>("/api/exports", jsonInit("POST", input), () =>
    fixtureOutline(input.audience, titles),
  );
