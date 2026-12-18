import Link from "next/link";

export function MailTabs({ active }: { active: "email" | "linkedin" }) {
  const t = (on: boolean) =>
    `rounded-lg px-4 py-1.5 text-sm font-medium ${on ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-600 hover:text-neutral-900"}`;
  return (
    <nav className="inline-flex gap-1 rounded-xl bg-neutral-100 p-1">
      <Link href="/mail" className={t(active === "email")}>
        Email
      </Link>
      <Link href="/mail/linkedin" className={t(active === "linkedin")}>
        LinkedIn note
      </Link>
    </nav>
  );
}
