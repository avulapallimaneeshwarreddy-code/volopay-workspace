import type { Contact, Objective, RequestFields, RequestType } from "@/contracts";

const who = (c: Contact) => (c.fullName ? `${c.fullName} (${c.designation})` : c.designation);
const org = (c: Contact) => (c.brand ? `${c.organization} / ${c.brand}` : c.organization);

export function firstAsk(c: Contact, f: RequestFields, objective: Objective | undefined, type: RequestType): string {
  const topic = f.product || f.capability || f.need;
  const functional =
    c.synthetic ||
    ["ap_ops", "finance_ops", "controller_cfo", "erp", "advisory", "issuer_sponsor"].includes(c.team ?? "");
  if (functional || !objective) {
    switch (type) {
      case "direct_sales":
        return c.team === "controller_cfo"
          ? `Confirm budget ownership and sign-off criteria for ${topic}; keep separate from the day-to-day workflow owner.`
          : `Walk through the current AP workflow and pain points; ask for a 20-minute discovery call on ${topic}.`;
      case "referral_advisory":
        return `Ask who in their network owns ${topic} and whether they would make a warm introduction.`;
      case "erp_implementation":
        return `Ask about integration scope, supported ERPs and implementation timelines for ${topic}.`;
      case "technical_partnership":
        return `Ask for the right technical owner and sponsor-bank requirements for ${topic}.`;
    }
  }
  if (objective === "network_route")
    return `Ask who owns commercial card / B2B payments programs for ${f.market || "India"} at ${org(c)} and for a short call on a network route for ${topic}.`;
  return `Ask for sandbox and API access plus the technical owner for issuing and processing (${topic}) at ${org(c)}.`;
}

export function fitReason(
  c: Contact,
  f: RequestFields,
  objective: Objective | undefined,
  matched: string[],
  evidenceNote: string,
  caveat?: string,
): string {
  const roles = c.orgRoles.join("+");
  const lens =
    objective === "network_route"
      ? "Network route"
      : objective === "issuing_apis_sandbox"
        ? "Issuing/API sandbox"
        : f.requestType;
  const caps = matched.length ? `matches ${matched.join(", ")}` : "no direct capability match";
  return [`${lens}: ${who(c)} at ${org(c)} [${roles}] ${caps}.`, evidenceNote, caveat].filter(Boolean).join(" ");
}
