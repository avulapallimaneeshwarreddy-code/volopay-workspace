import type { DeckOutline } from "@/contracts";

export function OutlinePreview({ outline }: { outline: DeckOutline }) {
  return (
    <div>
      <h3 className="text-lg font-semibold tracking-tight text-ink">{outline.title}</h3>
      <ol className="mt-4 flex flex-col gap-3">
        {outline.slides.map((s, i) => (
          <li key={i} className="rounded-2xl border border-hairline p-4">
            <p className="font-medium">
              {i + 1}. {s.heading}
            </p>
            <ul className="list-disc pl-5 text-sm text-foreground">
              {s.bullets.map((b, j) => (
                <li key={j}>{b}</li>
              ))}
            </ul>
            {s.sources.length ? <p className="mt-1 text-xs text-muted">Sources: {s.sources.join("; ")}</p> : null}
            {s.gaps.length ? <p className="mt-1 text-xs text-amber-900">Gaps: {s.gaps.join("; ")}</p> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
