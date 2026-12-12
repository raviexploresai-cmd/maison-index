import { Fragment, type ReactNode } from "react";

export interface AnswerSource {
  id: string;
  title: string;
  url: string;
  publisher?: string;
}

/** Minimal, safe renderer for assistant answers: headings, bullets, bold, [S#] citations, interpretation lines. */
export function RichAnswer({ text, sources, anchor }: { text: string; sources: AnswerSource[]; anchor: string }) {
  const num = (id: string) => sources.findIndex((s) => s.id === id) + 1;
  const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*]+\*\*|\[S\d+\])/g).map((part, i) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
      const m = part.match(/^\[(S\d+)\]$/);
      if (m) {
        const n = num(m[1]);
        return n ? (
          <sup key={i} className="ml-0.5 text-[0.65rem] text-bronze">
            <a href={`#${anchor}-${m[1]}`}>{n}</a>
          </sup>
        ) : null;
      }
      return <Fragment key={i}>{part}</Fragment>;
    });
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-4 text-[0.95rem] leading-[1.75] text-charcoal">
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (!lines.length) return null;
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l)))
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*[-*•]\s+/, ""))}</li>
              ))}
            </ul>
          );
        return (
          <Fragment key={i}>
            {lines.map((l, j) => {
              if (/^#{1,3}\s/.test(l)) return <h3 key={j} className="pt-2 font-serif text-2xl text-ink">{l.replace(/^#{1,3}\s/, "")}</h3>;
              if (/^\s*[-*•]\s+/.test(l)) return <p key={j} className="pl-4">• {inline(l.replace(/^\s*[-*•]\s+/, ""))}</p>;
              if (/^interpretation:/i.test(l.trim()))
                return (
                  <p key={j} className="border-l-2 border-analysis/50 pl-4 text-analysis">
                    <span className="label mr-2 text-analysis">Interpretation</span>
                    {inline(l.trim().replace(/^interpretation:\s*/i, ""))}
                  </p>
                );
              return <p key={j}>{inline(l)}</p>;
            })}
          </Fragment>
        );
      })}
      {sources.length > 0 && (
        <ol className="mt-6 space-y-1 border-t border-stone/70 pt-4 text-[0.78rem]">
          {sources.map((s, i) => (
            <li key={s.id} id={`${anchor}-${s.id}`} className="flex gap-2">
              <span className="text-taupe">{i + 1}.</span>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline">
                {s.title}
              </a>
              {s.publisher && <span className="text-greige">· {s.publisher}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
