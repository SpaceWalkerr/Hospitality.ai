"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Sheet } from "./ui/Dialog";
import { Close } from "./ui/Icons";
import { Stamp, type Tone } from "./ui/Marks";
import type { Citation } from "@/lib/types";
import { reflow } from "@/lib/reflow";
import { useStore } from "@/lib/store";

/**
 * Citation surface.
 *
 * Every coverage claim in this app carries a slip of the insurer's own white
 * sheet. Pressing it brings out the original, in the insurer's typeface, with
 * the lines marked in highlighter and a stamp saying whether the quote was
 * found word for word: the difference between "the model says clause 1.4 says
 * this" and "clause 1.4 says this".
 */

type CitationCtx = { open: (c: Citation) => void };
const Ctx = createContext<CitationCtx | null>(null);

export function CitationProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState<Citation | null>(null);
  const open = useCallback((c: Citation) => setActive(c), []);
  const value = useMemo(() => ({ open }), [open]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <SourceDrawer citation={active} onClose={() => setActive(null)} />
    </Ctx.Provider>
  );
}

export function useCitation() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCitation must be used inside CitationProvider");
  return ctx;
}

const VERIFICATION_COPY: Record<
  NonNullable<Citation["verification"]>,
  { label: string; stamp: string; tone: Tone; detail: string }
> = {
  exact: {
    label: "Verified in source",
    stamp: "True copy",
    tone: "good",
    detail: "This wording was found verbatim in the document you provided.",
  },
  fuzzy: {
    label: "Close match",
    stamp: "Close match",
    tone: "watch",
    detail:
      "We located this passage, but the quote differs slightly from the document. Read the highlighted lines yourself before relying on it.",
  },
  unverified: {
    label: "Not found in source",
    stamp: "Not found",
    tone: "stop",
    detail:
      "We could not locate this quote in the document. Treat this claim as unreliable and confirm it with your insurer.",
  },
};

/**
 * How a clause is named on screen. Numbered clauses read "Clause 4.2";
 * named parts of the document ("Policy Schedule", "Certificate") read as
 * themselves: nobody would say "Clause Policy Schedule".
 */
export function clauseLabel(clause: string): string {
  const c = clause.trim();
  return /^\d/.test(c) ? `Clause ${c}` : c;
}

export function CitationChip({
  citation,
  label,
  className = "",
}: {
  citation: Citation | null;
  label?: string;
  className?: string;
}) {
  const { open } = useCitation();
  if (!citation) {
    return (
      <span
        className={`inline-flex min-h-8 items-center border-[1.5px] border-dashed border-rule-2 px-2 text-label font-semibold text-ink-2 ${className}`}
      >
        General guidance
      </span>
    );
  }

  const v = citation.verification ?? "unverified";

  return (
    <button
      type="button"
      onClick={() => open(citation)}
      aria-haspopup="dialog"
      className={`-my-1.5 inline-flex items-center gap-2 py-1.5 text-left ${className}`}
    >
      <span className="slip" data-sheet="white">
        {label ?? clauseLabel(citation.clause)}
        {v === "exact" && <span className="sr-only">, {VERIFICATION_COPY.exact.label}</span>}
      </span>
      {/* Anything short of word for word says so in the open, not on hover. */}
      {v !== "exact" && (
        <span className={`text-label font-bold ${v === "fuzzy" ? "text-watch" : "text-stop"}`}>
          {VERIFICATION_COPY[v].label}
        </span>
      )}
    </button>
  );
}

function SourceDrawer({
  citation,
  onClose,
}: {
  citation: Citation | null;
  onClose: () => void;
}) {
  const { session } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLElement>(null);
  // Keep the last citation while the sheet animates closed.
  const [shownCitation, setShownCitation] = useState<Citation | null>(citation);

  useEffect(() => {
    if (citation) setShownCitation(citation);
  }, [citation]);

  useEffect(() => {
    if (!citation) return;
    // Position the highlight directly rather than relying on scrollIntoView:
    // the sheet is still transitioning, and a smooth scroll started mid-
    // transition lands in the wrong place (or nowhere) often enough to matter.
    let frame = 0;
    const centre = () => {
      const box = scrollRef.current;
      const mark = markRef.current;
      if (!box || !mark) return false;
      box.scrollTop = Math.max(0, mark.offsetTop - box.clientHeight / 2);
      return true;
    };
    const t = setTimeout(() => {
      if (!centre()) frame = requestAnimationFrame(() => centre());
    }, 180);
    return () => {
      clearTimeout(t);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [citation]);

  const c = shownCitation;
  const doc = session.source?.text ?? "";
  const paragraphs = useMemo(() => reflow(doc), [doc]);
  const start = c?.resolvedLineStart ?? c?.lineStart ?? 0;
  const end = c?.resolvedLineEnd ?? c?.lineEnd ?? start;
  const v = c?.verification ?? "unverified";
  const meta = VERIFICATION_COPY[v];

  return (
    <Sheet open={!!citation} onClose={onClose} label={c ? `Source: ${clauseLabel(c.clause)}` : "Policy source"}>
      <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="min-w-0">
          <h2 className="print text-[34px] leading-none tracking-[-0.01em]">
            {c ? clauseLabel(c.clause) : ""}
          </h2>
          <p className="mt-2.5 text-sm text-ink-2">
            {session.source?.name ?? "Policy document"}, lines {start} to {end}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close source"
          className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center text-ink-2 hover:text-ink"
        >
          <Close className="size-5" />
        </button>
      </header>

      <div className="mx-5 mt-5 flex items-center gap-5 border-y-[1.5px] border-rule-2 py-4 sm:mx-8">
        <div className="min-w-0 flex-1">
          <p className={`text-base font-bold ${v === "exact" ? "text-good" : v === "fuzzy" ? "text-watch" : "text-stop"}`}>
            {meta.label}
          </p>
          <p className="mt-0.5 text-sm text-ink-2">{meta.detail}</p>
        </div>
        <span aria-hidden="true" className="shrink-0 pr-1">
          <Stamp key={citation ? "in" : "out"} tone={meta.tone} land double tilt={-7} className="text-[17px] [animation-delay:260ms]">
            {meta.stamp}
          </Stamp>
        </span>
      </div>

      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8"
        tabIndex={0}
        role="region"
        aria-label="Policy text"
      >
        <div className="print space-y-3.5 text-[17px] leading-[1.5]">
          {paragraphs.map((para) => {
            const first = para.lines[0].n;
            return (
              <div key={first} className="flex gap-3">
                <span
                  className="tnum w-7 shrink-0 pt-[3px] text-right font-sans text-[12px] text-ink-3 select-none"
                  aria-hidden="true"
                >
                  {first}
                </span>
                <p className={`min-w-0 flex-1 ${para.heading ? "font-bold" : ""}`}>
                  {para.lines.map(({ n, text }) => {
                    const hit = n >= start && n <= end;
                    return hit ? (
                      <mark key={n} ref={n === start ? markRef : undefined} className="marker">
                        {text.trim()}{" "}
                      </mark>
                    ) : (
                      <span key={n}>{text.trim()} </span>
                    );
                  })}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="border-t-[1.5px] border-rule-2 px-5 py-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-sm text-ink-2 sm:px-8">
        Highlighted lines are the passage this claim was drawn from. Coverage is
        decided by your insurer on the final bill, not by this summary.
      </footer>
    </Sheet>
  );
}
