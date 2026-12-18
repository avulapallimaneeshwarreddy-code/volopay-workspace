import type { Contact } from "@/contracts";

/**
 * Seeded directory: ONLY documented public examples, as supplied by the lead.
 * Never add URLs, emails or titles that were not documented. See docs/contact-provenance.md.
 * Evidence here is announcements/event pages, so verification stays needs_verification.
 */
const CHECKED = "2026-12-18";

export const SEEDED_CONTACTS: Contact[] = [
  {
    id: "seed-pine-labs-shashank-kohli",
    fullName: "Shashank Kohli",
    designation: "EVP, Product, Issuing Business",
    organization: "Pine Labs",
    orgRoles: ["issuer", "processor"],
    team: "issuing_product",
    market: "India",
    capabilities: ["issuing", "processing", "sandbox", "virtual_cards"],
    linkedinUrl: "https://in.linkedin.com/in/kohlishashank",
    evidence: [
      {
        url: "https://marketing.pinelabs.com/gff",
        label: "Pine Labs event team page (speaker listing)",
        kind: "event",
        checkedOn: CHECKED,
        supports: "title",
      },
      {
        url: "https://www.pinelabs.com/credit-processing",
        label: "Pine Labs credit processing page",
        kind: "company_page",
        checkedOn: CHECKED,
        supports: "ownership",
      },
    ],
    verification: "needs_verification",
    source: "seeded_directory",
    synthetic: false,
  },
  {
    id: "seed-visa-shruti-gupta",
    fullName: "Shruti Gupta",
    designation: "Head of Commercial & Money Movement Solutions, India and South Asia",
    organization: "Visa",
    orgRoles: ["network"],
    team: "commercial_solutions",
    market: "India",
    capabilities: ["card_network", "commercial_cards", "money_movement"],
    linkedinUrl: "https://in.linkedin.com/in/shruti-gupta-18805725",
    evidence: [
      {
        url: "https://www.visa.co.in/about-visa/newsroom/press-releases/visa-appoints-shruti-gupta-as-vice-president-and-head-commercial-and-money-movement-solutions-india-and-south-asia.html",
        label: "Visa press release announcing the appointment",
        kind: "press_release",
        checkedOn: CHECKED,
        supports: "title",
      },
      {
        url: "https://economictimes.indiatimes.com/ai/ai-insights/the-next-big-chapter-in-indias-payments-story-could-be-b2b/videoshow/134698435.cms",
        label: "Economic Times video feature on India B2B payments",
        kind: "news",
        checkedOn: CHECKED,
        supports: "market",
      },
    ],
    verification: "needs_verification",
    source: "seeded_directory",
    synthetic: false,
  },
  {
    id: "seed-npci-viral-maru",
    fullName: "Viral Maru",
    designation: "Head of RuPay, NPCI",
    organization: "NPCI",
    brand: "RuPay",
    orgRoles: ["network"],
    team: "rupay",
    market: "India",
    capabilities: ["card_network", "rupay"],
    linkedinUrl: "https://in.linkedin.com/in/viralvora333",
    evidence: [
      {
        url: "https://www.linkedin.com/posts/npci_npci-npcialwaysforward-activity-7405115672994988032-1Zbl",
        label: "NPCI LinkedIn post",
        kind: "social_post",
        checkedOn: CHECKED,
        supports: "identity",
      },
    ],
    verification: "needs_verification",
    source: "seeded_directory",
    synthetic: false,
  },
];

const synth = (
  c: Partial<Contact> & Pick<Contact, "id" | "designation" | "organization" | "capabilities">,
): Contact => ({
  fullName: null,
  orgRoles: ["other"],
  market: "India",
  linkedinUrl: null,
  evidence: [],
  verification: "role_level_only",
  source: "seeded_directory",
  synthetic: true,
  ...c,
});

/** Clearly labelled SYNTHETIC role-level placeholders. Not real people or companies. */
export const SYNTHETIC_CONTACTS: Contact[] = [
  synth({
    id: "synthetic-ap-ops-lead",
    designation: "[SYNTHETIC] AP Operations / Finance Operations lead (workflow owner)",
    organization: "[SYNTHETIC] Prospect company",
    team: "ap_ops",
    capabilities: ["ap_workflow", "finance_ops"],
  }),
  synth({
    id: "synthetic-controller-cfo",
    designation: "[SYNTHETIC] Controller / CFO (executive sponsor)",
    organization: "[SYNTHETIC] Prospect company",
    team: "controller_cfo",
    capabilities: ["executive_sponsor", "finance_leadership", "budget_approval"],
  }),
  synth({
    id: "synthetic-erp-implementation",
    designation: "[SYNTHETIC] ERP implementation partner lead",
    organization: "[SYNTHETIC] ERP implementation partner",
    team: "erp",
    capabilities: ["erp_implementation", "integration"],
  }),
  synth({
    id: "synthetic-referral-advisory",
    designation: "[SYNTHETIC] Referral / advisory partner lead",
    organization: "[SYNTHETIC] Advisory firm",
    team: "advisory",
    capabilities: ["referral", "advisory", "introductions"],
  }),
  synth({
    id: "synthetic-issuer-sponsor",
    designation: "[SYNTHETIC] Issuer-sponsor partnerships lead (placeholder)",
    organization: "[SYNTHETIC] Issuer-sponsor bank",
    orgRoles: ["issuer"],
    team: "issuer_sponsor",
    capabilities: ["issuing", "issuer_sponsor"],
  }),
];

export const ALL_FIXTURES: Contact[] = [...SEEDED_CONTACTS, ...SYNTHETIC_CONTACTS];

/** Per-record caveats surfaced in docs and fit reasons. */
export const PROVENANCE_NOTES: Record<string, string> = {
  "seed-pine-labs-shashank-kohli":
    "Title comes from an event-team page; credit-processing page supports the business area only. Confirm current role.",
  "seed-visa-shruti-gupta":
    "Evidence is an appointment announcement plus a news video; the appointment may be dated. Confirm current role.",
  "seed-npci-viral-maru":
    "Evidence is a LinkedIn post only; the LinkedIn profile slug does not match the name, so confirm the profile belongs to this person before use.",
};
