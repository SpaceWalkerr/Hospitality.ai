import { STAGE_WORDS } from "@/lib/stageWords";
import { DateStamp } from "@/components/ui";

/**
 * The green sheet: four coupons, one per stage of a hospital stay, each with
 * the clock that matters at that stage. Counts come from the sample policy.
 */
const COUPONS = [
  {
    stage: "admission",
    stamps: [
      { count: "48", unit: "hours before" },
      { count: "24", unit: "hours after" },
    ],
    text: "Planned? The request has to reach them two days ahead. Rushed in? Tell them within a day, or you may have to pay first and claim it back.",
    cite: "Clauses 5.2 and 5.3",
  },
  {
    stage: "investigation",
    stamps: [{ count: "60", unit: "days before" }],
    text: "Tests from the 60 days before admission can join the claim, once the claim itself is admitted. Keep every bill and report.",
    cite: "Clause 1.5",
  },
  {
    stage: "procedure",
    stamps: [{ count: "₹2 lakh", unit: "a joint" }],
    text: "Some operations carry a ceiling of their own. A new knee or hip stops at ₹2,00,000, and the implant is inside that figure.",
    cite: "Clause 2.4",
  },
  {
    stage: "recovery",
    stamps: [{ count: "30", unit: "days after" }],
    text: "If you paid the hospital yourself, the papers must be in within 30 days of discharge.",
    cite: "Clause 5.5",
  },
] as const;

export function Deadlines() {
  return (
    <section data-sheet="green" className="torn-top">
      <div className="wrap py-20 lg:py-28">
        <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[7fr_5fr]">
          <h2 className="max-w-[15ch] text-4xl">Some of these clocks start before you arrive.</h2>
          <p className="max-w-[48ch] text-lg text-ink-2">
            At each stage of the stay, Hospitality tells you the deadlines and
            limits in your policy while you can still act on them. These are
            from the sample.
          </p>
        </div>

        <ol className="coupons mt-14">
          {COUPONS.map((c) => {
            const w = STAGE_WORDS[c.stage];
            return (
              <li key={c.stage} className="coupon">
                <h3 className="text-2xl">{w.en}</h3>
                <p className="mt-1.5 text-lg leading-snug font-semibold text-ink-2">
                  <span lang="kn">{w.kn}</span>
                  <span className="px-2" aria-hidden="true">/</span>
                  <span lang="hi">{w.hi}</span>
                </p>
                <div className="mt-7 flex min-h-[104px] flex-wrap items-start gap-x-5 gap-y-4">
                  {c.stamps.map((s, i) => (
                    <DateStamp key={s.unit} count={s.count} unit={s.unit} tilt={i % 2 ? 4 : -5} />
                  ))}
                </div>
                <p className="mt-6 text-base text-ink">{c.text}</p>
                <span className="slip mt-5" data-sheet="white">
                  {c.cite}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
