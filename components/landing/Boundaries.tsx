import { PenCross, PenTick } from "@/components/ui";

const DOES = [
  "Explain what your policy document appears to say",
  "Show the exact lines behind every statement",
  "Compare hospitals on coverage, cost and distance",
  "Warn you about deadlines and caps before they bite",
];
const DOES_NOT = [
  "Diagnose anything or judge how serious a situation is",
  "Recommend a treatment, a procedure or a doctor",
  "Approve, reject or guarantee any claim",
  "Replace confirming the specifics with your insurer",
];

/** A declaration, filled in and signed off in ballpoint. */
export function Boundaries() {
  return (
    <section id="boundaries" data-sheet="white" className="torn-top scroll-mt-[var(--chrome-h)]">
      <div className="wrap py-20 lg:py-28">
        <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h2 className="text-4xl">What this is, and what it is not.</h2>
          <p className="max-w-[48ch] text-lg text-ink-2">
            The boundary matters more here than in most software, so it is
            written down as a declaration.
          </p>
        </div>
        <div className="ruled mt-12 md:grid-cols-2">
          <List title="It does" items={DOES} ok />
          <List title="It does not" items={DOES_NOT} />
        </div>
      </div>
    </section>
  );
}

function List({ title, items, ok = false }: { title: string; items: string[]; ok?: boolean }) {
  return (
    <div className="px-5 py-7 sm:px-8 sm:py-9">
      <h3 className="text-2xl">{title}</h3>
      <ul className="mt-5">
        {items.map((t) => (
          <li key={t} className="flex items-start gap-4 border-t border-rule py-3.5 text-lg leading-[1.4]">
            <span className="relative mt-[3px] block size-5 shrink-0 border-[1.5px] border-ink" aria-hidden="true">
              {ok ? (
                <PenTick on className="absolute -top-[9px] -left-px size-[30px] text-pen" />
              ) : (
                <PenCross className="absolute -top-[4px] -left-[4px] size-[25px] text-stop" />
              )}
            </span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
