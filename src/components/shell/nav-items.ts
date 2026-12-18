export interface NavItem {
  href: string;
  label: string;
  /** Path prefixes that mark this item active. */
  match: readonly string[];
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home", match: ["/"] },
  { href: "/library/product", label: "Library", match: ["/library", "/ask", "/vault", "/builder"] },
  { href: "/requests", label: "Outreach", match: ["/requests"] },
  { href: "/contacts", label: "Contacts", match: ["/contacts"] },
  { href: "/mail", label: "Mail", match: ["/mail"] },
];

export const SETTINGS_ITEM: NavItem = { href: "/admin", label: "Settings (Admin)", match: ["/admin"] };
