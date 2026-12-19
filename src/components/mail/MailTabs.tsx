import Link from "next/link";

export function MailTabs({ active }: { active: "email" | "linkedin" }) {
  const t = (on: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-medium ${on ? "bg-white text-[#1d1d1f] shadow-sm" : "text-[#3a3a3d] hover:text-black"}`;
  return (
    <nav className="inline-flex gap-1 rounded-full bg-black/[0.04] p-1">
      <Link href="/mail" className={t(active === "email")}>
        Email
      </Link>
      <Link href="/mail/linkedin" className={t(active === "linkedin")}>
        LinkedIn reply
      </Link>
    </nav>
  );
}
