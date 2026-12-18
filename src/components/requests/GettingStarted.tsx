import Link from "next/link";

export interface Progress {
  request: boolean;
  draft: boolean;
  sent: boolean;
  document: boolean;
  asked: boolean;
}

const STEPS: { key: keyof Progress; label: string; href: string }[] = [
  { key: "request", label: "Create a request", href: "/requests/new" },
  { key: "draft", label: "Draft an email", href: "/requests" },
  { key: "sent", label: "Send an email", href: "/requests" },
  { key: "document", label: "Upload a document", href: "/library/product" },
  { key: "asked", label: "Ask a question", href: "/ask" },
];

export function GettingStarted({ progress }: { progress: Progress }) {
  return (
    <ol className="flex flex-col divide-y divide-hairline text-[15px]" aria-label="Getting started checklist">
      {STEPS.map((s) => (
        <li key={s.key} className="flex items-center gap-3 py-3" data-done={progress[s.key]}>
          <span
            aria-hidden
            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${progress[s.key] ? "bg-green-600 text-white" : "border border-black/20 text-transparent"}`}
          >
            {"\u2713"}
          </span>
          <Link href={s.href} className="link font-medium">
            {s.label}
          </Link>
          <span className="sr-only">{progress[s.key] ? "(done)" : "(not done)"}</span>
        </li>
      ))}
    </ol>
  );
}
