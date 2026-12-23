import Link from "next/link";
import { AppShell } from "./AppShell";
import { Stamp } from "./ui/Marks";
import { LEGAL_UPDATED } from "@/lib/legal";

/**
 * Layout for the privacy notice and terms.
 *
 * Both are drafts until a lawyer has reviewed them, and the page says so at the
 * top, with a stamp, rather than in small print: a reader deciding whether to
 * upload a health document deserves to know how settled these promises are.
 *
 * Sections are numbered because the text refers to them by number.
 */
export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: React.ReactNode;
  sections: { id: string; heading: string; body: React.ReactNode }[];
}) {
  return (
    <AppShell sheet="white">
      <article className="wrap grid gap-x-16 pt-12 pb-24 lg:grid-cols-[minmax(0,1fr)_300px] lg:pt-16">
        <header className="max-w-[68ch]">
          <h1 className="text-4xl">{title}</h1>
          <p className="mt-3 text-base text-ink-2">Last updated {LEGAL_UPDATED}</p>

          <div role="note" className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 border-y-[1.5px] border-rule-2 py-5">
            <p className="min-w-0 flex-1 basis-[36ch] text-base text-ink-2">
              <strong className="text-ink">Draft, under legal review.</strong>{" "}
              This describes how Hospitality works today, accurately, but it has
              not yet been reviewed by a lawyer and may change before launch.
            </p>
            <span aria-hidden="true">
              <Stamp tone="stop" double className="text-xl" tilt={-6}>
                Draft
              </Stamp>
            </span>
          </div>

          <div className="mt-8 text-lg leading-[1.6]">{intro}</div>
        </header>

        <nav
          aria-label="On this page"
          className="mt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:pt-3"
        >
          <div className="lg:sticky lg:top-[calc(var(--chrome-h)+28px)]">
            <h2 className="text-lg">On this page</h2>
            <ol className="mt-3 border-t-[1.5px] border-rule-2">
              {sections.map((s, i) => (
                <li key={s.id} className="border-b border-rule">
                  <a href={`#${s.id}`} className="flex min-h-11 items-center gap-3 py-1.5 text-sm font-medium no-underline hover:underline">
                    <span className="tnum w-5 shrink-0 font-bold text-stop">{i + 1}</span>
                    {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="max-w-[68ch]">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="mt-14 scroll-mt-[calc(var(--chrome-h)+28px)]">
              <h2 className="flex gap-3.5 text-2xl">
                <span className="tnum text-stop">{i + 1}</span>
                <span>{s.heading}</span>
              </h2>
              <div className="legal-prose mt-4 space-y-4 text-base leading-[1.65] text-ink-2">{s.body}</div>
            </section>
          ))}

          <p className="mt-16 flex flex-wrap gap-x-5 gap-y-1 border-t-[1.5px] border-rule-2 pt-6 text-base">
            <span className="text-ink-2">See also:</span>
            <Link href="/privacy" className="font-semibold underline decoration-rule-2 hover:decoration-ink">Privacy notice</Link>
            <Link href="/terms" className="font-semibold underline decoration-rule-2 hover:decoration-ink">Terms of use</Link>
            <Link href="/#boundaries" className="font-semibold underline decoration-rule-2 hover:decoration-ink">What Hospitality will never do</Link>
          </p>
        </div>
      </article>
    </AppShell>
  );
}
