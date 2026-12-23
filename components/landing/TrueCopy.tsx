"use client";

import { useMemo, useState } from "react";
import { Stamp, type Tone } from "@/components/ui";
import { indexDocument, verifyQuote, type Verified } from "@/lib/quoteCheck";
import { reflow } from "@/lib/reflow";
import { SAMPLE } from "./sample";

/**
 * Proof, in the reader's own hands.
 *
 * The left sheet is the sample document. The right one is a quote that claims
 * to come from it, and it can be edited. Every keystroke runs verifyQuote(),
 * the same function the server runs on every citation before it is shown.
 */

const HONEST = "For the Sum Insured stated in the Schedule this limit is Rs. 5,000 per day.";
const ALTERED = "For the Sum Insured stated in the Schedule this limit is Rs. 8,000 per day.";
const INVENTED = "The Company will pay for a private suite whenever a doctor asks for one.";

const RESULT: Record<Verified["verification"], { stamp: string; tone: Tone; text: string }> = {
  exact: {
    stamp: "True copy",
    tone: "good",
    text: "Found word for word. The answer is shown with its clause.",
  },
  fuzzy: {
    stamp: "Close match",
    tone: "watch",
    text: "Something here is not in the document. The answer is marked, and you are asked to read the lines yourself.",
  },
  unverified: {
    stamp: "Not found",
    tone: "stop",
    text: "Nothing in the document says this. The answer is marked as unreliable, never quietly dropped.",
  },
};

export function TrueCopy() {
  const [quote, setQuote] = useState(HONEST);
  const doc = useMemo(() => indexDocument(SAMPLE.text), []);
  const shown = useMemo(() => {
    const all = reflow(SAMPLE.text);
    const from = all.findIndex((p) => p.lines[0].text.startsWith("1.1 "));
    return all.slice(from, from + 4);
  }, []);
  const untouched = quote === HONEST;
  const v = verifyQuote(doc, quote);
  const r = RESULT[v.verification];
  const [start, end] = [v.resolvedLineStart ?? 0, v.resolvedLineEnd ?? -1];

  return (
    <section id="how-we-check" className="scroll-mt-[var(--chrome-h)]">
      <div className="grid lg:grid-cols-2">
        <div data-sheet="white" className="torn-top relative lg:order-1">
          <div className="half half-left">
            <h2 className="max-w-[13ch] text-4xl">Don’t take our word for it. Change one.</h2>
            <p className="mt-6 max-w-[46ch] text-lg text-ink-2">
              Every answer comes with a quote, and every quote is looked up in
              your document before you see it. This is that same check, running
              here on the sample policy.
            </p>
            <div className="print mt-10 space-y-4 text-[16.5px] leading-[1.5]" aria-label="From the sample policy" role="group">
              {shown.map((p, i) => (
                <p key={p.lines[0].n} className={i === 3 ? "max-lg:hidden" : undefined}>
                  {p.lines.map(({ n, text }) =>
                    n >= start && n <= end ? (
                      <mark key={n} className="marker">
                        {text.trim()}{" "}
                      </mark>
                    ) : (
                      <span key={n}>{text.trim()} </span>
                    ),
                  )}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div data-sheet="pink" className="torn-top relative lg:order-2">
          <div className="half half-right flex h-full flex-col">
            <label htmlFor="quote" className="text-2xl font-extrabold tracking-[-0.015em]">
              The quote behind an answer
            </label>
            <p className="mt-2 text-base text-ink-2">Edit it, or press one of these.</p>
            {/* The solid button is always the next thing worth pressing. */}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Try solid={untouched} onClick={() => setQuote(ALTERED)}>Make it ₹8,000</Try>
              <Try onClick={() => setQuote(INVENTED)}>Invent a clause</Try>
              <Try solid={!untouched} idle={untouched} onClick={() => setQuote(HONEST)}>Put it back</Try>
            </div>
            <div className="relative mt-5">
              <textarea
                id="quote"
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                rows={5}
                spellCheck={false}
                aria-describedby="quote-result"
                className="print block w-full resize-none border-[1.5px] border-ink bg-blank p-5 pb-14 text-[clamp(22px,2.1vw,29px)] leading-[1.28] text-ink"
              />
              {/* Stamped across the bottom edge of the quote, as a clerk would. */}
              <span className="pointer-events-none absolute right-3 -bottom-9 sm:right-6" aria-hidden="true">
                <Stamp key={v.verification} land double tone={r.tone} tilt={-6} className="text-[clamp(28px,3.4vw,48px)]">
                  {r.stamp}
                </Stamp>
              </span>
            </div>
            <p id="quote-result" role="status" className="mt-14 max-w-[44ch] flex-1 text-lg font-medium">
              <span className="sr-only">{r.stamp}. </span>
              {r.text}
            </p>
            <ul className="mt-10 border-t-[1.5px] border-rule-2 text-base">
              <li className="border-b border-rule py-3.5">
                <strong>The sums are worked out in code.</strong> Caps, co-pay
                and deductions are calculated. No AI model does arithmetic on
                your bill.
              </li>
              <li className="py-3.5">
                <strong>It stays out of medicine.</strong> It explains cover. It
                won’t judge how serious something is.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Try({
  solid = false,
  idle = false,
  onClick,
  children,
}: {
  solid?: boolean;
  /** Nothing to do yet. Stays focusable, so pressing it never drops the focus. */
  idle?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={idle ? undefined : onClick}
      aria-disabled={idle || undefined}
      className={`btn min-h-11 border-[1.5px] border-ink px-3.5 text-sm ${
        solid ? "bg-press text-press-fg" : idle ? "cursor-default opacity-45" : "hover:bg-sunk"
      }`}
    >
      {children}
    </button>
  );
}
