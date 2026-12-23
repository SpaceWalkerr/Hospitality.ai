"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CitationChip } from "@/components/Citation";
import { ExpiredNotice } from "@/components/ExpiredNotice";
import { tearLeaf } from "@/components/PageTurn";
import { StageSpine } from "@/components/StageSpine";
import {
  Button,
  ButtonLink,
  DateStamp,
  EmptyState,
  ErrorNote,
  ErrorState,
  Leader,
  PenTick,
  StatusLine,
  StreamingProse,
  Tag,
  UnfilledLines,
} from "@/components/ui";
import type { Tone } from "@/components/ui";
import { getHospital } from "@/lib/data/hospitals";
import { inr } from "@/lib/format";
import { STAGES, STAGE_META } from "@/lib/journey";
import { STAGE_WORDS } from "@/lib/stageWords";
import { useNdjson, useStore } from "@/lib/store";
import type { CaseContext, GuidanceItem, JourneyStage, NormalizedPolicy } from "@/lib/types";

/**
 * The green sheet: what to do, and by when.
 *
 * A pad of four leaves, one per stage of the stay, titled in the three
 * languages a Karnataka hospital signs its corridors in. Moving on tears the
 * leaf off and the pad gets thinner. Each leaf is a list to tick through.
 */

export default function JourneyPage() {
  return (
    <AppShell sheet="green">
      <Journey />
    </AppShell>
  );
}

function Journey() {
  const router = useRouter();
  const { session, update, hydrated, config } = useStore();
  const { run, running, status, error } = useNdjson();
  const requested = useRef<string>("");
  const pad = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const fetchGuidance = useCallback(
    (stage: JourneyStage) => {
      if (!session.policy || !session.source) return;
      const chosenHospital = session.chosen
        ? getHospital(session.chosen.hospitalId)?.name
        : undefined;

      void run(
        "/api/journey/guidance",
        {
          policy: session.policy,
          documentText: session.source.text,
          stage,
          ctx: session.ctx,
          hospitalName: chosenHospital,
          roomCategory: session.chosen?.roomCategory,
        },
        {
          onEvent: (e) => {
            if (e.type === "guidance") {
              update((prev) => ({
                guidance: { ...prev.guidance, [stage]: e.guidance },
              }));
            }
          },
        },
      );
    },
    [run, session.policy, session.source, session.chosen, session.ctx, update],
  );

  useEffect(() => {
    if (!hydrated) return;
    if (!session.policy || !session.source) {
      router.replace("/");
      return;
    }
    const stage = session.stage;
    if (session.guidance[stage] || requested.current === stage) return;
    requested.current = stage;
    fetchGuidance(stage);
  }, [hydrated, session.policy, session.source, session.stage, session.guidance, router, fetchGuidance]);

  // Prerendered, so this is the first paint on a refresh: the real heading
  // over a blank leaf, a full screen tall, so nothing jumps when the session
  // has been read back.
  if (!hydrated || !session.policy) {
    return (
      <div className="wrap min-h-svh pt-8 pb-20 lg:pt-12 lg:pb-28" aria-busy="true">
        <Title />
        <div className="mt-9 grid gap-x-12 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_372px]">
          <div className="leaf mt-[72px] space-y-9 px-5 py-9 shadow-[var(--drop)] sm:px-8">
            <UnfilledLines lines={3} />
            <UnfilledLines lines={4} />
            <UnfilledLines lines={3} />
          </div>
        </div>
      </div>
    );
  }

  const stage = session.stage;
  const guidance = session.guidance[stage];
  const idx = STAGES.indexOf(stage);
  const last = idx === STAGES.length - 1;
  const words = STAGE_WORDS[stage];
  const clocks = clocksFor(stage, session.policy, session.ctx);

  const goTo = (next: JourneyStage) => {
    if (next === stage) return;
    requested.current = "";
    tearLeaf(
      () => {
        // The next leaf is read from its top, so go there if it has scrolled off.
        const top = pad.current?.getBoundingClientRect().top ?? 0;
        const chrome =
          parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--chrome-h")) || 94;
        if (top < chrome) {
          window.scrollTo({ top: window.scrollY + top - chrome - 16, behavior: "instant" });
        }
        update({
          stage: next,
          visited: session.visited.includes(next) ? session.visited : [...session.visited, next],
        });
      },
      STAGES.indexOf(next) > idx ? "on" : "back",
    );
    title.current?.focus({ preventScroll: true });
  };

  const toggle = (item: GuidanceItem) => {
    const key = `${stage}:${item.title}`;
    update((prev) => ({
      done: prev.done.includes(key) ? prev.done.filter((k) => k !== key) : [...prev.done, key],
    }));
  };

  return (
    <div className="wrap pt-8 pb-20 lg:pt-12 lg:pb-28">
      <Title />

      <ExpiredNotice className="mt-8">
        The steps below assume it’s still running. For a stay that began before it ended, ask
        which policy pays.
      </ExpiredNotice>

      <div className="mt-9 grid items-start gap-x-12 gap-y-14 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_372px]">
        <div ref={pad} className="min-w-0">
          <StageSpine stage={stage} visited={session.visited} onSelect={goTo} />

          <div className="relative isolate">
            {/* The leaves still to come, one fewer each time you move on. The
                first is full size: it shows while a leaf is laid back on it. */}
            {STAGES.slice(idx + 1).map((s, i) => (
              <div
                key={s}
                aria-hidden="true"
                className={`leaf absolute inset-x-0 bottom-0 border-b-[1.5px] border-rule-2 shadow-[var(--lift)] ${i ? "h-24" : "top-0"}`}
                style={{
                  transform: `translate(${(i + 1) * 2}px, ${(i + 1) * 8}px) rotate(${(i % 2 ? 1 : -1) * 0.18}deg)`,
                  zIndex: -i,
                }}
              />
            ))}

            <section
              aria-labelledby="stage-title"
              aria-busy={!guidance && !error}
              className="leaf leaf-top relative z-[1] shadow-[var(--drop)]"
            >
              {/* The printed head of the leaf, set like the sign over the door. */}
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1 bg-press px-5 pt-5 pb-4 text-press-fg sm:px-8">
                <p className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <span className="text-[clamp(34px,4.6vw,58px)] leading-[0.95] font-[780] tracking-[-0.03em]">
                    {words.en}
                  </span>
                  <span className="flex gap-x-5 text-[clamp(20px,2.3vw,30px)] leading-tight">
                    <span lang="kn">{words.kn}</span>
                    <span lang="hi">{words.hi}</span>
                  </span>
                </p>
                <p className="tnum pb-1 text-sm font-semibold">
                  Stage {idx + 1} of {STAGES.length}
                </p>
              </div>

              <div className="px-5 pt-7 pb-8 sm:px-8 lg:pt-9">
                <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
                  <div className="min-w-0 flex-1 basis-[300px]">
                    <h2
                      ref={title}
                      id="stage-title"
                      tabIndex={-1}
                      className={
                        guidance
                          ? "max-w-[24ch] text-[clamp(27px,2.9vw,40px)] leading-[1.05] outline-none"
                          : "sr-only"
                      }
                    >
                      {guidance ? guidance.headline : `Loading guidance for ${STAGE_META[stage].label}`}
                    </h2>
                    {!guidance && !error && <UnfilledLines lines={2} className="max-w-md" />}
                    <p className="mt-3.5 max-w-[56ch] text-base text-ink-2">{STAGE_META[stage].blurb}</p>
                    {running && (
                      <StatusLine status={status} waiting="Reading your policy for this stage" className="mt-4" />
                    )}
                  </div>
                  {clocks.length > 0 && (
                    <div className="flex flex-wrap gap-x-5 gap-y-4 pt-2">
                      {clocks.map((c, i) => (
                        <DateStamp key={c.unit} count={c.count} unit={c.unit} tilt={i % 2 ? 4 : -5} />
                      ))}
                    </div>
                  )}
                </div>

                {error && !guidance && (
                  <div className="mt-7">
                    <ErrorState
                      title="Guidance for this stage didn’t load"
                      message={error}
                      onRetry={() => fetchGuidance(stage)}
                    />
                  </div>
                )}

                <ul
                  className="mt-8 border-t-[1.5px] border-ink"
                  aria-label={`Guidance for ${STAGE_META[stage].label}`}
                >
                  {guidance
                    ? guidance.items.map((item) => (
                        <li key={`${stage}:${item.title}`} className="border-b border-rule-2">
                          <GuidanceRow
                            item={item}
                            done={session.done.includes(`${stage}:${item.title}`)}
                            onToggle={() => toggle(item)}
                          />
                        </li>
                      ))
                    : !error &&
                      [0, 1, 2, 3].map((i) => (
                        <li key={i} className="border-b border-rule-2 py-6 pl-14" aria-hidden="true">
                          <UnfilledLines lines={3} />
                        </li>
                      ))}
                </ul>

                {last && guidance && <Complete />}
              </div>

              <div className="perf mx-1" aria-hidden="true" />
              <nav
                aria-label="Move between stages"
                className="flex flex-col-reverse gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8"
              >
                {idx > 0 ? (
                  <Button variant="line" size="lg" onClick={() => goTo(STAGES[idx - 1])}>
                    Back to {STAGE_META[STAGES[idx - 1]].label.toLowerCase()}
                  </Button>
                ) : (
                  <span className="max-sm:hidden" />
                )}
                {!last ? (
                  <Button size="lg" tear onClick={() => goTo(STAGES[idx + 1])}>
                    Next: {STAGE_META[STAGES[idx + 1]].label}
                  </Button>
                ) : (
                  <ButtonLink href="/coverage" variant="press" size="lg">
                    Back to your coverage
                  </ButtonLink>
                )}
              </nav>
            </section>
          </div>
        </div>

        <aside
          className="grid gap-10 md:max-lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:self-stretch"
          aria-label="Your admission and questions"
        >
          <CaseSlip />
          {/* Stays beside the leaf, so a question can be asked while reading it. */}
          <div data-print="hide" className="lg:sticky lg:top-[calc(var(--chrome-h)+24px)] lg:self-start">
            <AskSlip stage={stage} demo={config?.demo ?? false} />
          </div>
        </aside>
      </div>
    </div>
  );
}

function Title() {
  return (
    <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-[7fr_5fr]">
      <h1 className="max-w-[17ch] text-[clamp(35px,4.6vw,62px)] leading-[0.97]">
        Where you are, and what it costs to get it wrong
      </h1>
      <p className="max-w-[54ch] text-sm text-ink-2 sm:text-base lg:pb-1.5">
        Guidance changes at every stage of the stay. Anything read from your
        policy links to the clause it came from. The rest is marked as general
        guidance.
      </p>
    </div>
  );
}

/** The counts that matter at this stage, straight from the policy. */
function clocksFor(stage: JourneyStage, policy: NormalizedPolicy, ctx: CaseContext) {
  const pa = policy.preAuthorization;
  const out: { count: string; unit: string }[] = [];
  const add = (n: number | null, unit: string) => {
    if (n) out.push({ count: String(n), unit });
  };
  if (stage === "admission") {
    if (ctx.urgency === "emergency") add(pa.emergencyNoticeHours, "hours to tell them");
    else add(pa.plannedNoticeHours, "hours ahead");
  }
  if (stage === "investigation") add(policy.preHospitalizationDays, "days before");
  if (stage === "recovery") {
    add(policy.reimbursement.claimWindowDays, "days to claim");
    add(policy.postHospitalizationDays, "days after");
  }
  return out;
}

const KIND: Record<GuidanceItem["kind"], { label: string; tone: Tone }> = {
  action: { label: "Do this now", tone: "neutral" },
  cost: { label: "Costs money", tone: "watch" },
  watch: { label: "Careful here", tone: "stop" },
  document: { label: "Keep this", tone: "good" },
};

function GuidanceRow({
  item,
  done,
  onToggle,
}: {
  item: GuidanceItem;
  done: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const k = KIND[item.kind];
  return (
    <article aria-labelledby={id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-5 sm:gap-x-4 sm:py-6">
      {/* The box is 28px; the label round it makes the target 44px. */}
      <label className="relative -mt-2 -ml-2 grid size-11 cursor-pointer place-items-center self-start">
        <input type="checkbox" checked={done} onChange={onToggle} className="peer sr-only" />
        <span className="sr-only">Done: {item.title}</span>
        <span
          className="size-7 border-[1.5px] border-ink peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-3 peer-focus-visible:outline-pen"
          aria-hidden="true"
        />
        <PenTick on={done} className="pointer-events-none absolute top-0 left-1 size-11 text-pen" />
      </label>
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-2">
          <h3 id={id} className={`min-w-0 flex-1 basis-[16ch] text-xl ${done ? "text-ink-2" : ""}`}>
            {item.title}
          </h3>
          {item.kind === "action" ? (
            <span className="inline-flex min-h-6 items-center bg-press px-2 text-label leading-none font-bold whitespace-nowrap text-press-fg">
              {k.label}
            </span>
          ) : (
            <Tag tone={k.tone}>{k.label}</Tag>
          )}
        </div>
        <p className="mt-2 max-w-[64ch] text-base text-ink-2">{item.detail}</p>
        <div className="mt-3">
          <CitationChip citation={item.citation} />
        </div>
      </div>
    </article>
  );
}

function Complete() {
  return (
    <div className="mt-8 flex items-start gap-4 sm:gap-5">
      <PenTick on className="-mt-1 size-12 shrink-0 text-pen sm:size-14" />
      <div>
        <h2 className="text-2xl">You’ve been through all four stages</h2>
        <p className="mt-2 max-w-[58ch] text-base text-ink-2">
          Keep your discharge summary, final bill and every receipt together:
          the claim window starts at discharge. You can go back to any stage
          above at any time.
        </p>
      </div>
    </div>
  );
}

/* ---------------- a yellow slip: where, and what it costs ---------------- */

function CaseSlip() {
  const { session } = useStore();
  const hospital = session.chosen ? getHospital(session.chosen.hospitalId) : null;

  if (!hospital) {
    return (
      <div data-sheet="yellow" className="p-6 shadow-[var(--lift)]">
        <EmptyState
          compact
          as="h2"
          title="No hospital chosen yet"
          body="Guidance gets sharper once we know where you’re being admitted, because room rates and network status change what matters at each stage."
          action={
            <ButtonLink href="/hospitals" size="sm">
              Pick a hospital
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const room = hospital.rooms.find((r) => r.category === session.chosen?.roomCategory);
  const estimate = session.matches.find((m) => m.hospital.id === hospital.id)?.estimate;
  const days = session.ctx.expectedDays;

  return (
    <section data-sheet="yellow" className="px-6 pt-5 pb-6 shadow-[var(--lift)]" aria-labelledby="admission-title">
      <div className="flex items-center justify-between gap-3">
        <p className="text-base font-bold">Your admission</p>
        <ButtonLink href="/hospitals" variant="text" size="sm" className="-mr-4">
          Change
        </ButtonLink>
      </div>
      <h2 id="admission-title" className="mt-1 text-2xl">
        {hospital.name}
      </h2>
      <p className="mt-2 text-base text-ink-2">
        {hospital.area}, {hospital.city}
        <a
          href={`tel:${hospital.phone.replace(/\s/g, "")}`}
          className="tnum mt-0.5 flex min-h-11 w-fit items-center font-bold text-ink underline decoration-rule-2 hover:decoration-ink"
        >
          {hospital.phone}
        </a>
      </p>

      <ul className="tnum mt-3 border-t-[1.5px] border-ink pt-2.5 text-base">
        <Leader as="li" term="Room" className="py-0.5">
          <strong>{session.chosen?.roomCategory ?? "Not chosen"}</strong>
        </Leader>
        {room && (
          <Leader as="li" term="Rate" className="py-0.5">
            <strong>{inr(room.ratePerDay)}</strong> a day
          </Leader>
        )}
        <Leader as="li" term="Expected stay" className="py-0.5">
          <strong>
            {days} {days === 1 ? "day" : "days"}
          </strong>
        </Leader>
        {estimate && (
          <Leader as="li" term="You’d pay, estimated" className="mt-1.5 border-t border-rule-2 pt-2.5 font-bold">
            <span className="figure text-xl">{inr(estimate.patientPays)}</span>
          </Leader>
        )}
      </ul>

      {(hospital.accreditation.length > 0 || hospital.emergency24x7) && (
        <div className="mt-5 flex flex-wrap gap-1.5">
          {hospital.accreditation.map((a) => (
            <Tag key={a}>{a}</Tag>
          ))}
          {hospital.emergency24x7 && <Tag>24×7 emergency</Tag>}
        </div>
      )}
    </section>
  );
}

/* ---------------- a pink slip: what the policy means ---------------- */

const SUGGESTIONS = [
  "Is a private room worth it here?",
  "What happens if the bill goes over the approval?",
  "Which items will I have to pay in cash?",
];

function AskSlip({ stage, demo }: { stage: JourneyStage; demo: boolean }) {
  const { session } = useStore();
  const { run, running, error } = useNdjson();
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState("");

  const ask = (q: string) => {
    if (!q.trim() || !session.source) return;
    setAsked(q.trim());
    setAnswer("");
    void run(
      "/api/journey/ask",
      { documentText: session.source.text, stage, question: q },
      { onDelta: setAnswer },
    );
  };

  return (
    <section data-sheet="pink" className="px-6 pt-5 pb-7 shadow-[var(--lift)]" aria-labelledby="ask-title">
      <h2 id="ask-title" className="text-2xl">
        Ask about your cover
      </h2>
      <p className="mt-2 text-sm text-ink-2">
        Answered only from your policy document. Clinical questions are for
        your treating team, not for this.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="mt-4 flex gap-2"
      >
        <label htmlFor="ask-input" className="sr-only">
          Your question about your policy
        </label>
        <input
          id="ask-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Is the implant covered?"
          className="field min-w-0 flex-1"
          autoComplete="off"
        />
        <Button type="submit" loading={running} disabled={!question.trim()}>
          Ask
        </Button>
      </form>

      {!asked && (
        <ul className="mt-5 border-t border-rule-2" aria-label="Questions to try">
          {SUGGESTIONS.map((s) => (
            <li key={s} className="border-b border-rule-2">
              <button
                type="button"
                onClick={() => {
                  setQuestion(s);
                  ask(s);
                }}
                className="min-h-12 w-full py-2.5 text-left text-base leading-snug font-semibold decoration-rule-2 underline-offset-4 hover:underline"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}

      {asked && (
        <div className="mt-5 border-t-[1.5px] border-ink pt-4">
          <p className="text-sm text-ink-2">
            You asked: <strong className="text-ink">{asked}</strong>
          </p>
          <div className="mt-3">
            {error ? (
              <div className="space-y-3">
                <ErrorNote message={error} />
                <Button variant="line" size="sm" onClick={() => ask(asked)}>
                  Try again
                </Button>
              </div>
            ) : (
              <StreamingProse text={answer} streaming={running} size="sm" />
            )}
          </div>
          {!running && answer && (
            <p className="mt-4 border-t border-rule-2 pt-3 text-sm text-ink-2">
              {demo ? "Demo Mode response." : "Generated by Claude."} Confirm
              anything that affects money with your insurer before acting on it.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
