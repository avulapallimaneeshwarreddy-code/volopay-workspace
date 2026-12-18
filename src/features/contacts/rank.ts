import type { Contact, Objective, RankedContact, RequestFields, VerificationState } from "@/contracts";
import { companyKey } from "./aliases";
import { OBJECTIVE_PROFILES, TYPE_PROFILES } from "./profiles";
import { PROVENANCE_NOTES } from "./fixtures";
import { fitReason, firstAsk } from "./text";
import { liveFit } from "./liveScore";
import { roleFit, rolePlan } from "./roleTarget";

export const STALE_DAYS = 180;
const DAY = 86_400_000;

export interface RankOptions {
  /** Injected clock for deterministic output. */
  now?: Date;
}

export function seniorityScore(designation: string): number {
  const d = designation.toLowerCase();
  if (/chief|\bc[a-z]o\b|\bcfo\b|president\b(?!.*vice)/.test(d)) return 1;
  if (/\bevp\b|\bsvp\b|vice president|\bvp\b/.test(d)) return 0.9;
  if (/\bhead\b|controller|\bpartner\b(?!ships?)|\bprincipal\b|managing director/.test(d)) return 0.8;
  if (/director/.test(d)) return 0.6;
  if (/lead|manager/.test(d)) return 0.45;
  return 0.3;
}

function evidenceAge(c: Contact, now: Date): number | null {
  const times = c.evidence.map((e) => Date.parse(e.checkedOn)).filter((t) => !Number.isNaN(t));
  if (times.length === 0) return null;
  return Math.max(0, Math.floor((now.getTime() - Math.max(...times)) / DAY));
}

function marketScore(c: Contact, market: string): number {
  const a = c.market.toLowerCase();
  const b = market.toLowerCase();
  return a.includes(b) || b.includes(a) ? 1 : a === "global" ? 0.5 : 0;
}

function effectiveVerification(c: Contact, age: number | null): VerificationState {
  if (c.fullName === null) return "role_level_only";
  if (age === null || age > STALE_DAYS) return "needs_verification";
  return c.verification;
}

export function rankContactList(contacts: Contact[], fields: RequestFields, opts: RankOptions = {}): RankedContact[] {
  const now = opts.now ?? new Date();
  const objective: Objective | undefined = fields.objective;
  const tp = TYPE_PROFILES[fields.requestType];
  const op = objective ? OBJECTIVE_PROFILES[objective] : undefined;
  const wantedCaps = op?.caps ?? tp.caps;
  const wantedRoles = op?.orgRoles ?? tp.orgRoles;
  const w = op?.weights ?? tp.weights;
  const plan = rolePlan(fields);
  const requested = new Set(fields.companies.map((x) => companyKey(x.name)).filter(Boolean));

  const scored = contacts.flatMap((c) => {
    const isLive = c.source === "live_integration";
    const lf = isLive ? liveFit(c, fields) : null;
    const matched = lf ? lf.matched : wantedCaps.filter((k) => c.capabilities.includes(k));
    const isRequested = requested.has(companyKey(c.organization)) || (!!c.brand && requested.has(companyKey(c.brand)));
    const company = isRequested ? 0.25 : 0;
    const cap = lf ? lf.cap : Math.min(1, matched.length / wantedCaps.length + (matched.length ? company : 0));
    const team = c.team ?? "";
    const ownBase = c.orgRoles.some((r) => wantedRoles.includes(r))
      ? 1
      : tp.leadTeams.includes(team) || tp.technicalTeams.includes(team)
        ? 1
        : tp.sponsorTeams.includes(team)
          ? 0.7
          : 0;
    // A reviewed import for a company the user asked about stays visible even for companies we know nothing about.
    const own = lf ? lf.own : ownBase === 0 && isRequested && c.source === "imported_list" ? 0.5 : ownBase;
    if (cap === 0 && own === 0) return [];
    const age = evidenceAge(c, now);
    const stale = age !== null && age > STALE_DAYS;
    // Live results: the page was fetched today but how current the claim is stays unknown.
    const fresh = isLive || age === null ? 0 : stale ? 0.1 : 1 - age / (2 * STALE_DAYS);
    const parts = {
      capability: cap * w.capability,
      ownership: own * w.ownership,
      market: marketScore(c, fields.market) * w.market,
      freshness: fresh * w.freshness,
      seniority: seniorityScore(c.designation) * w.seniority,
    };
    const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0) * 10_000) / 100;
    const verification = isLive && c.fullName !== null ? "needs_verification" : effectiveVerification(c, age);
    const evidenceNote = isLive
      ? "Freshness unknown: live web result, verify before outreach."
      : age === null
        ? c.synthetic
          ? "Synthetic role-level placeholder: no evidence, find the real person first."
          : "No evidence on file: needs verification."
        : stale
          ? `Stale evidence (${age} days old, over ${STALE_DAYS}): needs verification.`
          : `Evidence checked ${age} day(s) ago${verification === "needs_verification" ? ", still needs verification" : ""}.`;
    const rf = isLive ? roleFit(c.designation, plan) : null;
    const headline = c.evidence[0]?.label ?? c.designation;
    const why = rf
      ? `Why this person: matched role terms ${rf.matched.map((m) => `"${m}"`).join(", ")}; headline "${headline}". `
      : "";
    const role: RankedContact["role"] = rf?.cluster
      ? rf.cluster.kind
      : tp.sponsorTeams.includes(team)
        ? "executive_sponsor"
        : tp.technicalTeams.includes(team)
          ? "technical"
          : "lead";
    return [
      {
        contact: { ...c, verification },
        score,
        scoreBreakdown: Object.fromEntries(
          Object.entries(parts).map(([k, v]) => [k, Math.round(v * 10_000) / 100]),
        ) as RankedContact["scoreBreakdown"],
        fitReason: why + fitReason(c, fields, objective, matched, evidenceNote, PROVENANCE_NOTES[c.id]),
        roleFit: lf ? lf.fit : null,
        firstAsk: firstAsk(c, fields, objective, fields.requestType),
        role,
      },
    ];
  });

  // Live candidates: role-fit first, seniority only breaks ties (the score still carries it).
  scored.sort((a, b) => {
    if (a.roleFit !== null && b.roleFit !== null && a.roleFit !== b.roleFit) return b.roleFit - a.roleFit;
    return (
      b.score - a.score ||
      seniorityScore(b.contact.designation) - seniorityScore(a.contact.designation) ||
      a.contact.id.localeCompare(b.contact.id)
    );
  });
  return scored.map((s, i) => {
    const { roleFit: _drop, ...rest } = s;
    void _drop;
    return { ...rest, rank: i + 1 };
  });
}
