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
    <ol className="flex flex-col gap-2 text-sm" aria-label="Getting started checklist">
      {STEPS.map((s) => (
        <li key={s.key} className="flex items-center gap-2" data-done={progress[s.key]}>
          <span aria-hidden className={progress[s.key] ? "text-green-700" : "text-slate-400"}>
            {progress[s.key] ? "\u2713" : "\u25CB"}
          </span>
          <Link href={s.href} className="text-indigo-700 underline">
            {s.label}
          </Link>
          <span className="sr-only">{progress[s.key] ? "(done)" : "(not done)"}</span>
        </li>
      ))}
    </ol>
  );
}
