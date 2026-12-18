export interface NavItem {
  href: string;
  label: string;
  /** Path prefixes that mark this item active. */
  match: readonly string[];
}

export interface NavGroup {
  title: string;
  items: readonly NavItem[];
}

export const NAV_GROUPS: readonly NavGroup[] = [
  { title: "Workspace", items: [{ href: "/", label: "Home", match: ["/"] }] },
  {
    title: "Outreach",
    items: [
      { href: "/requests", label: "Requests", match: ["/requests"] },
      { href: "/mail", label: "Mail", match: ["/mail"] },
    ],
  },
  {
    title: "Knowledge",
    items: [{ href: "/library/product", label: "Library", match: ["/library", "/ask", "/vault", "/builder"] }],
  },
];

export const NAV_ITEMS: readonly NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export const SETTINGS_ITEM: NavItem = { href: "/admin", label: "Settings", match: ["/admin"] };
