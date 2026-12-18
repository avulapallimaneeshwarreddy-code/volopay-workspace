import type { Objective, OrgRole, RequestType } from "@/contracts";

export interface Weights {
  capability: number;
  ownership: number;
  market: number;
  freshness: number;
  seniority: number; // small tie-breaker
}

export interface Profile {
  caps: string[]; // wanted capabilities
  orgRoles: OrgRole[]; // org roles that own this objective
  weights: Weights;
}

export const OBJECTIVE_PROFILES: Record<Objective, Profile> = {
  network_route: {
    caps: ["card_network", "commercial_cards", "money_movement", "rupay"],
    orgRoles: ["network"],
    weights: { capability: 0.36, ownership: 0.32, market: 0.12, freshness: 0.17, seniority: 0.03 },
  },
  issuing_apis_sandbox: {
    caps: ["issuing", "processing", "sandbox", "virtual_cards"],
    orgRoles: ["issuer", "processor"],
    weights: { capability: 0.4, ownership: 0.28, market: 0.1, freshness: 0.19, seniority: 0.03 },
  },
};

export interface TypeProfile {
  caps: string[];
  leadTeams: string[]; // functional owners (first role)
  sponsorTeams: string[]; // separate executive sponsor
  technicalTeams: string[];
  orgRoles: OrgRole[];
  weights: Weights;
}

const DEFAULT_WEIGHTS: Weights = { capability: 0.3, ownership: 0.4, market: 0.1, freshness: 0.17, seniority: 0.03 };

export const TYPE_PROFILES: Record<RequestType, TypeProfile> = {
  direct_sales: {
    caps: ["ap_workflow", "finance_ops", "budget_approval"],
    leadTeams: ["ap_ops", "finance_ops"],
    sponsorTeams: ["controller_cfo"],
    technicalTeams: [],
    orgRoles: [],
    weights: DEFAULT_WEIGHTS,
  },
  referral_advisory: {
    caps: ["referral", "advisory", "introductions"],
    leadTeams: ["advisory"],
    sponsorTeams: [],
    technicalTeams: [],
    orgRoles: [],
    weights: DEFAULT_WEIGHTS,
  },
  erp_implementation: {
    caps: ["erp_implementation", "integration"],
    leadTeams: ["erp"],
    sponsorTeams: [],
    technicalTeams: [],
    orgRoles: [],
    weights: DEFAULT_WEIGHTS,
  },
  technical_partnership: {
    caps: ["issuing", "processing", "sandbox", "virtual_cards"],
    leadTeams: [],
    sponsorTeams: [],
    technicalTeams: ["issuer_sponsor"],
    orgRoles: ["issuer", "processor"],
    weights: OBJECTIVE_PROFILES.issuing_apis_sandbox.weights,
  },
};
