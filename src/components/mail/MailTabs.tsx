import Link from "next/link";

export function MailTabs({ active }: { active: "email" | "linkedin" }) {
  const t = (on: boolean) => `rounded-md px-3 py-1.5 text-sm ${on ? "bg-neutral-900 text-white" : "text-neutral-600"}`;
  return (
    <nav className="flex gap-2">
      <Link href="/mail" className={t(active === "email")}>
        Email
      </Link>
      <Link href="/mail/linkedin" className={t(active === "linkedin")}>
        LinkedIn note
      </Link>
    </nav>
  );
}
