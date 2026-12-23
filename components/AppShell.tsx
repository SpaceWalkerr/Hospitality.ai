"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Brand";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./ui/Toast";
import { Chevron } from "./ui/Icons";
import { PenTick } from "./ui/Marks";
import { useStore } from "@/lib/store";
import { DeleteDataButton, DeletedNotice } from "./DeleteData";

export type SheetColour = "white" | "pink" | "yellow" | "green";

/** The three screens of the flow, in order, and the paper each is printed on. */
const STEPS = [
  { href: "/coverage", label: "Coverage", long: "Your coverage", sheet: "pink" },
  { href: "/hospitals", label: "Hospitals", long: "Find a hospital", sheet: "yellow" },
  { href: "/journey", label: "Journey", long: "Your stay", sheet: "green" },
] as const;

function useStepState() {
  const { session } = useStore();
  const done = [!!session.policy, !!session.chosen, session.visited.length >= 4];
  return { enabled: !!session.policy, done };
}

/**
 * The bill book: cloth binding at the top, one sheet of paper in the middle,
 * the grey board at the back. `sheet` is the paper this screen is printed on.
 */
export function AppShell({
  children,
  sheet = "white",
}: {
  children: React.ReactNode;
  sheet?: SheetColour;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, reset, update, config } = useStore();
  const toast = useToast();
  const { enabled, done } = useStepState();
  const headerRef = useRef<HTMLElement>(null);

  // Publish the header's live height so sticky page elements can sit flush
  // under it: the disclosure strip wraps on phones, so it isn't a constant.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const set = () =>
      document.documentElement.style.setProperty("--chrome-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const startOver = () => {
    const snapshot = session;
    reset();
    router.push("/");
    toast({
      title: "Started over",
      description: "Your previous policy was cleared from this tab.",
      tone: "info",
      action: {
        label: "Undo",
        onClick: () => {
          update(snapshot);
          router.push("/coverage");
        },
      },
    });
  };

  return (
    <div className="relative flex min-h-dvh flex-col">
      <header
        ref={headerRef}
        data-sheet="tape"
        className="cloth sticky top-0 z-40 shadow-[0_7px_16px_-9px_rgb(10_11_43/0.75)] [view-transition-name:tape]"
      >
        <DisclosureStrip />
        <div className="wrap relative flex h-[var(--header-h)] items-center gap-3">
          <Link href="/" className="relative z-[1] shrink-0 py-2 text-ink" aria-label="Hospitality home">
            <Wordmark />
          </Link>

          {enabled && (
            <nav data-print="hide" aria-label="Steps" className="absolute inset-x-0 bottom-0 z-[1] hidden justify-center md:flex">
              <ol className="flex items-end gap-1.5">
                {STEPS.map((s, i) => {
                  const active = pathname.startsWith(s.href);
                  return (
                    <li key={s.href} className="flex">
                      <Link
                        href={s.href}
                        data-sheet={s.sheet}
                        aria-current={active ? "page" : undefined}
                        className={`tab rounded-t-[4px] px-5 pt-1 ${
                          active ? "h-[44px] font-extrabold" : "h-[32px] font-semibold hover:h-[37px]"
                        }`}
                      >
                        {done[i] && !active && <PenTick on className="-mt-1 -ml-1.5 size-[18px] text-pen" />}
                        {s.label}
                        {done[i] && !active && <span className="sr-only">(done)</span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}

          <div className="relative z-[1] ml-auto flex items-center gap-2 sm:gap-3">
            <ModeTag demo={config?.demo ?? true} model={config?.model ?? null} />
            <ThemeToggle />
            {session.policy && (
              <button
                type="button"
                onClick={startOver}
                className="btn hidden h-9 border-[1.5px] border-ink-3 px-3.5 text-sm text-ink hover:border-ink lg:inline-flex"
              >
                New policy
              </button>
            )}
          </div>
        </div>
        <div className="stitch absolute inset-x-0 bottom-[5px]" aria-hidden="true" />
      </header>
      <DeletedNotice />

      <main
        id="main"
        tabIndex={-1}
        data-sheet={sheet}
        className="relative flex flex-1 flex-col focus:outline-none"
      >
        {children}
      </main>

      <Footer onStartOver={session.policy ? startOver : undefined} />

      <MobileNav pathname={pathname} enabled={enabled} done={done} />
    </div>
  );
}

function ModeTag({ demo, model }: { demo: boolean; model: string | null }) {
  return (
    <span
      title={
        demo
          ? "Preview: answers come from prepared examples, not a live AI model."
          : `Live responses from ${model}.`
      }
      className="inline-flex h-7 items-center border-[1.5px] border-current px-2 pt-px text-label leading-none font-bold text-pen"
    >
      {demo ? "Demo" : "Live"}
      <span className="sr-only">{demo ? "mode: responses come from fixtures" : "mode"}</span>
    </span>
  );
}

/**
 * The persistent AI disclosure. Deliberately not dismissible. It is printed on
 * the binding above every sheet and opens into the full caveat on press. The
 * short line wraps rather than truncating: a caveat cut off mid-sentence is
 * not a caveat.
 */
function DisclosureStrip() {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-sunk">
      <div className="wrap">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="disclosure-detail"
          className="flex w-full items-center gap-3 py-[7px] text-left"
        >
          <span className="min-w-0 flex-1 text-label font-medium text-ink">
            AI-generated guidance, traced to your policy. Not a coverage guarantee.
          </span>
          <span data-print="hide" className="flex shrink-0 items-center gap-1 text-label font-bold text-pen">
            {open ? "Less" : "Details"}
            <Chevron className={`size-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
        <div
          id="disclosure-detail"
          className="grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[var(--ease-out)]"
          style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
          inert={!open}
        >
          <div className="overflow-hidden">
            <p className="max-w-[74ch] pb-4 text-sm text-ink-2">
              Hospitality reads your policy document and explains what it
              appears to say. It does not diagnose, does not recommend
              treatment, and cannot approve or reject a claim. Every coverage
              statement here links to the lines it came from, so you can check
              it yourself. The final decision rests with your insurer and
              the hospital, and you should confirm anything that affects money
              with them directly before you act on it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Footer({ onStartOver }: { onStartOver?: () => void }) {
  const { session } = useStore();
  return (
    <footer
      data-sheet="board"
      className="fleck relative pb-[calc(76px+env(safe-area-inset-bottom))] shadow-[inset_0_16px_20px_-16px_rgb(15_17_70/0.6)] md:pb-0"
    >
      <div className="wrap pt-14 pb-10">
        <div data-print="hide" className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1.5fr_1fr_1fr_1.15fr] lg:gap-x-10">
          <div className="col-span-2 lg:col-span-1">
            <Wordmark />
            <p className="mt-4 max-w-[34ch] text-base text-ink-2">
              Reads your health policy, shows you the clause behind every
              answer, and finds hospitals it actually fits.
            </p>
            <ThemeToggle className="mt-4 -ml-2" />
          </div>

          <FooterCol title="The app">
            {session.policy ? (
              STEPS.map((s) => (
                <FooterLink key={s.href} href={s.href}>
                  {s.long}
                </FooterLink>
              ))
            ) : (
              <FooterLink href="/#start">Start with a policy</FooterLink>
            )}
            {onStartOver && (
              <li>
                <button type="button" onClick={onStartOver} className={footerItem}>
                  Start over with a new policy
                </button>
              </li>
            )}
          </FooterCol>

          <FooterCol title="Trust">
            <FooterLink href="/#how-we-check">How we check every answer</FooterLink>
            <FooterLink href="/#boundaries">What it will never do</FooterLink>
            <FooterLink href="/#how-it-works">How it works</FooterLink>
          </FooterCol>

          <FooterCol title="Privacy">
            <li className="pb-1.5 text-sm text-ink-2">
              Never stored by Hospitality. Your session lives only in this
              browser tab.
            </li>
            <FooterLink href="/privacy">Privacy notice</FooterLink>
            <FooterLink href="/terms">Terms of use</FooterLink>
            <li>
              <DeleteDataButton className={footerItem} />
            </li>
          </FooterCol>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-x-10 gap-y-3 border-t-[1.5px] border-rule-2 pt-5 text-label text-ink-2 lg:flex-row">
          <p>
            Sample policies, hospitals, rates and people are synthetic. No real
            insurer, facility or person is depicted.
          </p>
          <p className="shrink-0">Built for the GE HealthCare Precision Care Challenge 2026</p>
        </div>
      </div>
    </footer>
  );
}

const footerItem =
  "inline-flex min-h-9 items-center text-left pointer-coarse:min-h-11 text-base font-medium text-ink decoration-rule-2 underline-offset-4 hover:underline";

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="last:max-lg:col-span-2">
      <h2 className="text-lg font-extrabold tracking-[-0.01em]">{title}</h2>
      <ul className="mt-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className={footerItem}>
        {children}
      </Link>
    </li>
  );
}

/** On phones the index tabs move to the bottom edge, under the thumb. */
function MobileNav({
  pathname,
  enabled,
  done,
}: {
  pathname: string;
  enabled: boolean;
  done: boolean[];
}) {
  if (pathname === "/" || !enabled) return null;

  return (
    <nav
      aria-label="Steps"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 [view-transition-name:tabs] md:hidden"
    >
      <div className="flex items-end gap-1 px-1.5">
        {STEPS.map((s, i) => {
          const active = pathname.startsWith(s.href);
          return (
            <Link
              key={s.href}
              href={s.href}
              data-sheet={s.sheet}
              aria-current={active ? "page" : undefined}
              className={`tab pointer-events-auto flex-1 rounded-t-[5px] border-x-[1.5px] border-t-[1.5px] border-ink pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_16px_-8px_rgb(10_11_43/0.55)] ${
                active
                  ? "h-[calc(62px+env(safe-area-inset-bottom))] text-base font-extrabold"
                  : "h-[calc(50px+env(safe-area-inset-bottom))] font-semibold"
              }`}
            >
              {done[i] && !active && <PenTick on className="-mt-1 size-[18px] text-pen" />}
              {s.label}
              {done[i] && !active && <span className="sr-only">(done)</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
