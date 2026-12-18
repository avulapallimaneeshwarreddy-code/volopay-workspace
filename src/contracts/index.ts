/**
 * Shared contracts. LEAD-OWNED: change only via the lead.
 * Mirrors docs/contracts.md. Every API route validates input with these zod schemas
 * and returns ApiResult<T>.
 */
import { z } from "zod";

// ---------- Identity / access ----------
export const TEAMS = ["product", "engineering", "sales", "partnerships", "design", "leadership"] as const;
export type Team = (typeof TEAMS)[number];
export const ROLES = ["admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export interface AuthContext {
  userId: string;
  email: string;
  workspaceId: string;
  role: Role;
  teams: Team[];
}

// ---------- API envelope ----------
export type ApiErrorCode =
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "validation"
  | "conflict"
  | "provider_error"
  | "send_uncertain"
  | "internal";
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ApiErrorCode; message: string; details?: unknown } };

// ---------- Contacts ----------
export const REQUEST_TYPES = [
  "direct_sales",
  "referral_advisory",
  "erp_implementation",
  "technical_partnership",
] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];
export const OBJECTIVES = ["network_route", "issuing_apis_sandbox"] as const;
export type Objective = (typeof OBJECTIVES)[number];
export const OrgRole = z.enum(["issuer", "processor", "network", "other"]);
export type OrgRole = z.infer<typeof OrgRole>;
export const VerificationState = z.enum(["verified", "needs_verification", "role_level_only"]);
export type VerificationState = z.infer<typeof VerificationState>;
export const ContactSource = z.enum(["seeded_directory", "imported_list", "live_integration"]);
export type ContactSource = z.infer<typeof ContactSource>;

export const EvidenceSchema = z.object({
  url: z.string().url(),
  label: z.string(),
  kind: z.enum(["company_page", "press_release", "event", "social_post", "news", "other"]),
  checkedOn: z.string(), // ISO date
  supports: z.enum(["identity", "title", "ownership", "market"]),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

/** A publicly listed email or phone found verbatim on a fetched page; never guessed. */
export const PublicDetailSchema = z.object({
  kind: z.enum(["email", "phone"]),
  value: z.string(),
  sourceUrl: z.string().url(),
});
export type PublicDetail = z.infer<typeof PublicDetailSchema>;

/** A company-level fact found verbatim on a fetched page, with that page as its source. */
export const SourcedValueSchema = z.object({ value: z.string(), sourceUrl: z.string().url() });
export type SourcedValue = z.infer<typeof SourcedValueSchema>;

export const CompanyInfoSchema = z.object({
  company: z.string(),
  linkedin: z.object({ url: z.string().url(), sourceUrl: z.string().url() }).optional(),
  website: z.object({ url: z.string().url(), sourceUrl: z.string().url() }).optional(),
  hq: SourcedValueSchema.optional(),
  description: SourcedValueSchema.optional(),
  /** Generic public inbox or phone from the company's own site only. */
  contactDetails: z.array(PublicDetailSchema).optional(),
  checkedOn: z.string(),
});
export type CompanyInfo = z.infer<typeof CompanyInfoSchema>;

export const ContactSchema = z.object({
  id: z.string(),
  fullName: z.string().nullable(), // null => role-level recommendation only
  designation: z.string(),
  organization: z.string(), // canonical, e.g. "NPCI"
  brand: z.string().optional(), // e.g. "RuPay"
  orgRoles: z.array(OrgRole),
  team: z.string().optional(),
  market: z.string(), // e.g. "India"
  capabilities: z.array(z.string()), // e.g. ["issuing","sandbox","card_network","commercial_cards"]
  linkedinUrl: z.string().url().nullable(), // only if verified; NEVER constructed
  /** Publicly listed business email/phone, each with its source page. Optional; absent when none found. */
  publicDetails: z.array(PublicDetailSchema).optional(),
  /** Company website taken from a fetched page (or the domain the user typed), with its source. */
  website: z.object({ url: z.string().url(), sourceUrl: z.string().url() }).optional(),
  evidence: z.array(EvidenceSchema),
  verification: VerificationState,
  source: ContactSource,
  synthetic: z.boolean().default(false),
});
export type Contact = z.infer<typeof ContactSchema>;

export const RequestFieldsSchema = z.object({
  need: z.string().min(1),
  why: z.string().default(""),
  market: z.string().default("India"),
  product: z.string().default(""), // e.g. "AP > Cards"
  capability: z.string().default(""),
  requestType: z.enum(REQUEST_TYPES),
  objective: z.enum(OBJECTIVES).optional(),
  companies: z.array(z.object({ name: z.string(), domain: z.string().optional() })),
  ownerUserId: z.string().optional(),
  desiredNextStep: z.string().default(""),
});
export type RequestFields = z.infer<typeof RequestFieldsSchema>;

export const RankedContactSchema = z.object({
  contact: ContactSchema,
  rank: z.number().int(),
  score: z.number(),
  scoreBreakdown: z.object({
    capability: z.number(),
    ownership: z.number(),
    market: z.number(),
    freshness: z.number(),
    seniority: z.number(),
  }),
  fitReason: z.string(),
  firstAsk: z.string(),
  role: z.enum(["lead", "technical", "executive_sponsor"]),
});
export type RankedContact = z.infer<typeof RankedContactSchema>;

export interface ContactProvider {
  id: string;
  source: ContactSource;
  search(fields: RequestFields): Promise<Contact[]>;
}

// ---------- Requests / pipeline ----------
export const STAGES = [
  "researching",
  "contact_selected",
  "email_sent",
  "meeting_booked",
  "technical_evaluation",
  "pilot_or_closed",
] as const;
export type Stage = (typeof STAGES)[number];

export const SaveRequestInput = z.object({
  id: z.string().uuid().optional(),
  fields: RequestFieldsSchema,
  stage: z.enum(STAGES).default("researching"),
  selectedContactId: z.string().optional(),
  nextAction: z.string().optional(),
  nextActionDue: z.string().optional(),
  stageNote: z.string().optional(),
});
export type SaveRequestInput = z.infer<typeof SaveRequestInput>;

// ---------- Outreach ----------
export const DraftInput = z.object({
  requestId: z.string().uuid(),
  contactId: z.string(),
  senderName: z.string(),
  pastedConversation: z.string().optional(),
  desiredNextStep: z.string(),
  channel: z.enum(["email", "linkedin_note"]).default("email"),
});
export type DraftInput = z.infer<typeof DraftInput>;

export const ExtractedFactSchema = z.object({
  text: z.string(),
  kind: z.enum(["fact", "commitment"]),
  confirmed: z.boolean().default(false),
});
export interface Draft {
  id: string;
  requestId: string;
  contactId: string;
  subject: string;
  body: string;
  facts: z.infer<typeof ExtractedFactSchema>[];
  sources?: { assetId: string; title: string; excerpt: string }[]; // approved facts quoted in the draft
  recommendedAttachment: { assetId: string; title: string; revision: number; reason: string } | null;
  state: "draft" | "sending" | "sent" | "failed" | "send_uncertain";
}

export const SendInput = z.object({
  draftId: z.string().uuid(),
  to: z.string().email(),
  mailboxId: z.string(),
  subject: z.string().min(1),
  body: z.string().min(1),
  attachmentAssetIds: z.array(z.string().uuid()).default([]),
  idempotencyKey: z.string().min(8), // client-generated per send intent; duplicates return the first result
});
export type SendInput = z.infer<typeof SendInput>;
export interface SendResult {
  messageId: string; // our row id
  state: "sent" | "failed" | "send_uncertain";
  providerMessageId?: string;
  providerAccepted: boolean;
  duplicate: boolean;
}
export interface MailProvider {
  id: "smtp" | "resend" | "gmail" | "test_sink";
  send(m: {
    from: string;
    to: string;
    subject: string;
    text: string;
    attachments: { filename: string; content: Uint8Array; contentType: string }[];
    idempotencyKey: string;
  }): Promise<{ providerMessageId?: string; accepted: boolean }>;
}

// ---------- Knowledge ----------
export const ASSET_STATES = ["live", "planned", "archived"] as const;
export const LIBRARIES = ["product", "design", "leadership", "engineering", "sales", "partnerships"] as const; // library == owning team
export type Library = (typeof LIBRARIES)[number];
export interface Asset {
  id: string;
  title: string;
  library: Library;
  owner: string;
  fileType: string;
  product?: string;
  publishState: (typeof ASSET_STATES)[number];
  revision: number;
  tags: string[];
  approvedForExternal: boolean;
  restricted: boolean; // restricted => leadership vault, members of that team only
}
export const AskInput = z.object({ question: z.string().min(3), library: z.enum(LIBRARIES).optional() });
export interface Citation {
  assetId: string;
  title: string;
  excerpt: string;
  section?: string;
  page?: number;
  url: string;
}
export interface AskAnswer {
  answer: string;
  citations: Citation[];
  evidence: "supported" | "partial" | "conflicting" | "none";
}

export const DeckInput = z.object({
  audience: z.string(),
  purpose: z.string(),
  assetIds: z.array(z.string().uuid()).min(1),
  format: z.enum(["pptx", "docx"]).default("pptx"),
  outlineOnly: z.boolean().default(false),
});
export interface DeckOutline {
  title: string;
  slides: { heading: string; bullets: string[]; sources: string[]; gaps: string[] }[];
}
export interface GeneratedArtifact {
  id: string;
  name: string;
  format: "pptx" | "docx";
  restrictedBy: Library[];
  downloadUrl: string;
}

// ---------- Audit ----------
export type AuditAction =
  | "request.save"
  | "draft.create"
  | "email.send"
  | "asset.upload"
  | "asset.download"
  | "ask"
  | "export.generate"
  | "access.denied"
  | "reply.log"
  | "sequence.start"
  | "followup.update";
