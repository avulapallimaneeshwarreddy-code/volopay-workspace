import type { DeckOutline } from "@/contracts";

export function OutlinePreview({ outline }: { outline: DeckOutline }) {
  return (
    <div>
      <h3 className="text-base font-semibold">{outline.title}</h3>
      <ol className="mt-2 flex flex-col gap-3">
        {outline.slides.map((s, i) => (
          <li key={i} className="rounded-md border border-slate-200 p-3">
            <p className="font-medium">
              {i + 1}. {s.heading}
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-800">
              {s.bullets.map((b, j) => (
                <li key={j}>{b}</li>
              ))}
            </ul>
            {s.sources.length ? <p className="mt-1 text-xs text-slate-600">Sources: {s.sources.join("; ")}</p> : null}
            {s.gaps.length ? <p className="mt-1 text-xs text-amber-900">Gaps: {s.gaps.join("; ")}</p> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
