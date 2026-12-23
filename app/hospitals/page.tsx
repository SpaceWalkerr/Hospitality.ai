"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ExpiredNotice } from "@/components/ExpiredNotice";
import { HospitalCard, NetworkTag, TradeOffs, shareOf } from "@/components/HospitalCard";
import { TradeOffPlot } from "@/components/viz/TradeOffPlot";
import { IllustrativeNotice, SourceLabel } from "@/components/SourceLabel";
import {
  Button,
  ButtonLink,
  Chip,
  EmptyState,
  ErrorState,
  Interrupted,
  Leader,
  Meter,
  PenTick,
  Segmented,
  Select,
  Stamp,
  StatusLine,
  StreamingProse,
  Tag,
  UnfilledLines,
  useToast,
  weigh,
} from "@/components/ui";
import { Chevron } from "@/components/ui/Icons";
import { CONDITION_PRESETS, LOCALITIES } from "@/lib/data/hospitals";
import { inr } from "@/lib/format";
import { coPayIsConditional } from "@/lib/policyRules";
import { useNdjson, useStore } from "@/lib/store";
import type { CaseContext, HospitalMatch, NormalizedPolicy } from "@/lib/types";

/**
 * The yellow sheet: what it costs.
 *
 * Every hospital is an estimate bill from the same pad, numbered in red in
 * the order it ranks. The first is written out in full; the rest are drawn to
 * one scale so they can be compared by eye.
 */

type Sort = "match" | "cost" | "distance";
type Filters = {
  networkOnly: boolean;
  cashless: boolean;
  roomWithinLimit: boolean;
  emergency: boolean;
};
const NO_FILTERS: Filters = {
  networkOnly: false,
  cashless: false,
  roomWithinLimit: false,
  emergency: false,
};
type Status = { label: string; step: number; of: number } | null;

export default function HospitalsPage() {
  return (
    <AppShell sheet="yellow">
      <Hospitals />
    </AppShell>
  );
}

function Hospitals() {
  const router = useRouter();
  const { session, update, hydrated } = useStore();
  const { run, running, status, error } = useNdjson();
  const toast = useToast();
  const lastKey = useRef<string>("");

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [sort, setSort] = useState<Sort>("match");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  /** The last ranking, kept on screen while a changed case is worked out. */
  const [held, setHeld] = useState<HospitalMatch[]>([]);

  const ctxKey = JSON.stringify(session.ctx);

  const match = useCallback(() => {
    if (!session.policy) return;
    void run(
      "/api/hospitals/match",
      { policy: session.policy, ctx: session.ctx },
      {
        onEvent: (e) => {
          if (e.type === "matches") update({ matches: e.matches });
        },
        onDelta: (full) => update({ comparison: full }),
      },
    );
  }, [run, session.policy, session.ctx, update]);

  useEffect(() => {
    if (!hydrated) return;
    if (!session.policy) {
      router.replace("/");
      return;
    }
    if (lastKey.current === ctxKey) return;
    // First load ranks at once. Later case edits wait for the input to settle:
    // dragging the stay slider would otherwise send one ranking (and one
    // model narration) per tick.
    const first = lastKey.current === "";
    const t = window.setTimeout(
      () => {
        lastKey.current = ctxKey;
        match();
      },
      first ? 0 : 350,
    );
    return () => window.clearTimeout(t);
  }, [hydrated, session.policy, ctxKey, router, match]);

  // While a changed case is being worked out the store holds no ranking. The
  // previous one stays on screen, dimmed and inert, so the page does not
  // collapse under someone dragging a slider. It is never shown after an error:
  // those figures belong to a different case.
  const stale = !session.matches.length && held.length > 0 && !error;
  const matches = stale ? held : session.matches;

  const choose = useCallback(
    (hospitalId: string, announce = true) => {
      const m = session.matches.find((x) => x.hospital.id === hospitalId);
      if (!m) return;
      const already = session.chosen?.hospitalId === hospitalId;
      update({
        chosen: {
          hospitalId,
          roomCategory: m.bestRoom?.room.category ?? "General Ward",
        },
        guidance: {},
      });
      if (announce && !already) {
        toast({
          title: `${m.hospital.name} selected`,
          description: "Journey guidance will use its room rates and network status.",
        });
      }
    },
    [session.matches, session.chosen, update, toast],
  );

  const showCard = useCallback((hospitalId: string) => {
    cardRefs.current[hospitalId]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  /** A point on the plot is the same thing as a bill in the list. */
  const focusHospital = useCallback(
    (hospitalId: string) => {
      choose(hospitalId, false);
      if (cardRefs.current[hospitalId]) {
        showCard(hospitalId);
        return;
      }
      // Filtered out of the list: bring it back, then go to it.
      setFilters(NO_FILTERS);
      requestAnimationFrame(() => requestAnimationFrame(() => showCard(hospitalId)));
    },
    [choose, showCard],
  );

  const visible = useMemo(() => {
    let list = [...matches];
    if (filters.networkOnly) list = list.filter((m) => m.inNetwork);
    if (filters.cashless) list = list.filter((m) => m.cashless);
    if (filters.roomWithinLimit) list = list.filter((m) => m.bestRoom?.status === "covered");
    if (filters.emergency) list = list.filter((m) => m.hospital.emergency24x7);

    if (sort === "cost")
      list.sort((a, b) => (a.estimate?.patientPays ?? 0) - (b.estimate?.patientPays ?? 0));
    if (sort === "distance") list.sort((a, b) => a.distanceKm - b.distanceKm);
    return list;
  }, [matches, filters, sort]);

  // A new order starts at its first line. Without this, tapping "Nearest" from
  // halfway down a phone leaves the reader looking at the fourth nearest.
  const listRef = useRef<HTMLOListElement | null>(null);
  const order = `${sort}|${Object.values(filters).join()}`;
  const lastOrder = useRef(order);
  useLayoutEffect(() => {
    if (lastOrder.current === order) return;
    lastOrder.current = order;
    const bar = document.getElementById("results");
    if (!bar || !listRef.current) return;
    const above = bar.getBoundingClientRect().bottom - listRef.current.getBoundingClientRect().top;
    if (above > 0) window.scrollBy({ top: -above, behavior: "instant" });
  }, [order]);

  const largestBill = useMemo(
    () => Math.max(1, ...matches.map((m) => (m.estimate ? m.estimate.policyPays + m.estimate.patientPays : 0))),
    [matches],
  );

  // Prerendered, so this is the first paint on a refresh. It is the real
  // heading over a blank form, a full screen tall, so nothing jumps when the
  // session has been read back.
  if (!hydrated || !session.policy) {
    return (
      <div className="wrap min-h-svh pt-8 pb-16 lg:pt-12 lg:pb-24" aria-busy="true">
        <Title>Ranked by coverage, cost and distance against your policy.</Title>
        <div className="mt-7 mb-14 h-[94px] border-[1.5px] border-rule-2 md:h-[180px] lg:mt-9 xl:h-[91px] lg:mb-[72px]" aria-hidden="true" />
        <BlankBill status={null} />
      </div>
    );
  }

  const policy = session.policy;
  const top = matches[0];
  const anyFilter = Object.values(filters).some(Boolean);
  const chosenMatch = session.matches.find((m) => m.hospital.id === session.chosen?.hospitalId);

  const toggle = (k: keyof Filters) => setFilters((f) => ({ ...f, [k]: !f[k] }));
  const count = (pred: (m: HospitalMatch) => boolean) => matches.filter(pred).length;
  const settling = `transition-opacity duration-200 ${stale ? "opacity-45" : ""}`;

  return (
    <>
      <div className="wrap pt-8 pb-16 lg:pt-12 lg:pb-24">
        <Title>
          Ranked by coverage, cost and distance against{" "}
          <strong className="text-ink">
            {policy.insurer}, {inr(policy.sumInsured.amount)} cover
          </strong>
          .<span className="max-sm:hidden"> What you’d pay is shown on each one.</span>
        </Title>

        <ExpiredNotice className="mt-8">
          The costs below are worked out as if it were still running.
        </ExpiredNotice>

        <CaseBar
          ctx={session.ctx}
          onChange={(next) => {
            if (session.matches.length) setHeld(session.matches);
            update({ ctx: next, matches: [], comparison: "" });
          }}
        />

        <div className="mt-5">
          <IllustrativeNotice show={matches.some((m) => m.hospital.source.kind === "illustrative")} />
        </div>

        {error && !session.matches.length ? (
          <div className="mt-8">
            <ErrorState
              title="We couldn’t rank hospitals"
              message={error}
              onRetry={() => {
                lastKey.current = ctxKey;
                match();
              }}
            />
          </div>
        ) : (
          <div id="top-match" className="mt-9 lg:mt-12" aria-busy={!top || stale} inert={stale}>
            {top ? (
              <TopMatch
                match={top}
                policy={policy}
                condition={session.ctx.condition}
                chosen={session.chosen?.hospitalId === top.hospital.id}
                status={stale ? (status ?? { label: "Working it out again", step: 1, of: 2 }) : null}
                dim={settling}
                onChoose={() => choose(top.hospital.id)}
                onDetails={() => showCard(top.hospital.id)}
                total={matches.length}
              />
            ) : (
              <BlankBill status={status} />
            )}
          </div>
        )}
      </div>

      {matches.length > 0 && (
        <section data-sheet="white" className="torn-top" aria-labelledby="plot-title" inert={stale}>
          <div
            className={`wrap grid gap-x-16 gap-y-14 py-16 lg:grid-cols-[7fr_4fr] lg:py-24 [&>*]:min-w-0 ${settling}`}
          >
            <div>
              <h2 id="plot-title" className="text-4xl">
                The shape of the choice
              </h2>
              <p className="mt-4 mb-7 max-w-[54ch] text-lg text-ink-2">
                How far you travel against what you end up paying. Closer and
                cheaper is the bottom left corner.
              </p>
              <TradeOffPlot
                matches={matches}
                policy={policy}
                selectedId={session.chosen?.hospitalId ?? null}
                onSelect={focusHospital}
              />
            </div>
            <PolicyLimits policy={policy} matches={matches} />
          </div>
        </section>
      )}

      {(running || session.comparison || (error && matches.length > 0)) && (
        <section data-sheet="pink" className="torn-top" aria-labelledby="narration-title">
          <div className="wrap grid gap-x-16 gap-y-7 py-16 lg:grid-cols-[4fr_8fr] lg:py-24 [&>*]:min-w-0">
            <div>
              <h2 id="narration-title" className="text-4xl">
                Reading the ranking
              </h2>
              {running && <StatusLine status={status} className="mt-5" />}
            </div>
            <div>
              <StreamingProse
                text={session.comparison}
                streaming={running}
                className="max-w-[62ch] [&>p:first-child]:text-xl [&>p:first-child]:leading-[1.38] [&>p:first-child]:font-semibold"
              />
              {error && !running && (
                <Interrupted message={error} kept="The ranking and its figures arrived in full." onRetry={match} />
              )}
              <p className="mt-7 max-w-[70ch] border-t border-rule-2 pt-4 text-sm text-ink-2">
                Cost and coverage only. This is not a comparison of clinical
                quality, and empanelment changes. Confirm with the hospital’s
                insurance desk before admission.
              </p>
            </div>
          </div>
        </section>
      )}

      {matches.length > 0 && (
        <section data-sheet="yellow" className="torn-top" aria-labelledby="results-title">
          <div className="wrap pt-16 pb-8 lg:pt-24">
            <h2 id="results-title" className="text-4xl">
              All {matches.length} hospitals
            </h2>
            <p className="mt-4 max-w-[58ch] text-lg text-ink-2">
              One bill each, in ranked order. The bars share one scale, so a
              longer bar is a bigger bill, and the hatched end is yours.
            </p>
          </div>

          {/* Filters and sort stay in reach while the list goes by. Side by side
              they need 1040px, so they share a row only from 72rem. */}
          <div
            id="results"
            data-print="hide"
            className="sticky top-[var(--chrome-h)] z-20 border-y-[1.5px] border-ink bg-paper"
          >
            <div className="wrap flex flex-col min-[72rem]:min-h-14 min-[72rem]:flex-row min-[72rem]:items-center min-[72rem]:justify-between min-[72rem]:gap-8 [&>*]:min-w-0">
              <div
                className="no-scrollbar -mx-5 flex items-center gap-5 overflow-x-auto px-5 sm:mx-0 sm:px-0"
                role="group"
                aria-label="Filters"
              >
                <Chip active={filters.networkOnly} onClick={() => toggle("networkOnly")} count={count((m) => m.inNetwork)}>
                  In network
                </Chip>
                <Chip active={filters.cashless} onClick={() => toggle("cashless")} count={count((m) => m.cashless)}>
                  Cashless
                </Chip>
                <Chip
                  active={filters.roomWithinLimit}
                  onClick={() => toggle("roomWithinLimit")}
                  count={count((m) => m.bestRoom?.status === "covered")}
                >
                  Room within limit
                </Chip>
                <Chip active={filters.emergency} onClick={() => toggle("emergency")} count={count((m) => m.hospital.emergency24x7)}>
                  24×7 emergency
                </Chip>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-rule min-[72rem]:border-t-0">
                <p className="tnum shrink-0 text-sm whitespace-nowrap text-ink-2" aria-live="polite">
                  <strong className="text-ink">{visible.length}</strong> of {matches.length}
                  <span className="sr-only"> hospitals shown</span>
                </p>
                <Segmented
                  label="Sort hospitals"
                  size="sm"
                  value={sort}
                  onChange={setSort}
                  options={[
                    ["match", "Best match"],
                    ["cost", "Lowest cost"],
                    ["distance", "Nearest"],
                  ]}
                />
              </div>
            </div>
          </div>

          <div className={`wrap pb-20 lg:pb-28 ${settling}`} inert={stale}>
            <ol ref={listRef} aria-label="Ranked hospitals">
              {visible.map((m, i) => (
                <li key={m.hospital.id}>
                  {i > 0 && <div className="perf" aria-hidden="true" />}
                  <div
                    ref={(el) => {
                      cardRefs.current[m.hospital.id] = el;
                    }}
                    className="scroll-mt-14"
                  >
                    <HospitalCard
                      match={m}
                      rank={i + 1}
                      policy={policy}
                      chosen={session.chosen?.hospitalId === m.hospital.id}
                      onChoose={() => choose(m.hospital.id)}
                      largestBill={largestBill}
                    />
                  </div>
                </li>
              ))}
            </ol>

            {!visible.length && (
              <div className="pt-10">
                <EmptyState
                  title="No hospitals match every filter"
                  body="Each filter removes options. The number beside it is how many hospitals pass. Try turning one off."
                  action={
                    <Button variant="line" onClick={() => setFilters(NO_FILTERS)}>
                      Clear all filters
                    </Button>
                  }
                />
              </div>
            )}

            {anyFilter && visible.length > 0 && (
              <div className="border-t-[1.5px] border-ink pt-6">
                <Button variant="line" onClick={() => setFilters(NO_FILTERS)}>
                  Clear filters to see all {matches.length}
                </Button>
              </div>
            )}
          </div>
        </section>
      )}

      {chosenMatch && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(74px+env(safe-area-inset-bottom))] z-30 px-3 md:bottom-6">
          <div
            data-sheet="white"
            className="animate-slip pointer-events-auto mx-auto flex max-w-2xl items-center justify-between gap-4 py-2.5 pr-2.5 pl-4 shadow-[var(--drop)]"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-sm">
              <PenTick on className="size-5 shrink-0 text-pen" />
              <span className="truncate font-bold">{chosenMatch.hospital.name}</span>
            </span>
            <ButtonLink href="/journey" size="sm" tear className="shrink-0">
              Plan the stay
            </ButtonLink>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- number one, written out in full ---------------- */

function TopMatch({
  match: m,
  policy,
  condition,
  chosen,
  status,
  dim,
  total,
  onChoose,
  onDetails,
}: {
  match: HospitalMatch;
  policy: NormalizedPolicy;
  condition: string;
  chosen: boolean;
  status: Status;
  dim: string;
  total: number;
  onChoose: () => void;
  onDetails: () => void;
}) {
  const plus = m.tradeOffs.filter((t) => t.kind === "plus").slice(0, 3);
  const minus = m.tradeOffs.find((t) => t.kind !== "plus");
  const e = m.estimate;

  return (
    <section aria-labelledby="top-match-title" className="leaf relative shadow-[var(--drop)]">
      {status && <StatusLine status={status} className="absolute top-3 left-5 z-[1] sm:left-8" />}
      <Stamp
        double
        land
        tone="good"
        tilt={4}
        className="absolute -top-4 right-3 z-[1] text-sm sm:-top-5 sm:right-8 sm:text-lg"
      >
        Top match for your cover
      </Stamp>

      <div className={`grid gap-x-14 gap-y-9 px-5 pt-11 pb-7 sm:px-8 sm:pt-12 lg:grid-cols-[1fr_minmax(0,440px)] lg:grid-rows-[auto_1fr] lg:px-10 lg:pb-10 [&>*]:min-w-0 ${dim}`}>
        <div>
          <div className="flex gap-4 sm:gap-7">
            <p
              className="figure text-[46px] leading-[0.82] font-[760] text-stop [font-stretch:78%] sm:text-[84px]"
              aria-label="Rank 1"
            >
              01
            </p>
            <div className="min-w-0">
              <h2 id="top-match-title" className="text-[clamp(28px,3.4vw,46px)] leading-[1]">
                {m.hospital.name}
              </h2>
              <p className="tnum mt-2.5 text-base text-ink-2">
                {m.hospital.area}, {m.distanceKm} km away
                {m.bestRoom && <>, {m.bestRoom.room.category}</>}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-1.5">
            <NetworkTag match={m} policy={policy} />
            {m.specialtyMatch && <Tag>Treats this</Tag>}
            {m.hospital.emergency24x7 && <Tag>24×7 emergency</Tag>}
            <SourceLabel source={m.hospital.source} />
          </div>
        </div>

        {e && m.bestRoom && (
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <ul className="tnum border-t-[1.5px] border-ink pt-3 text-base">
              <Leader as="li" term={`Room, ${e.days} ${e.days === 1 ? "day" : "days"} at ${inr(m.bestRoom.room.ratePerDay)}`}>
                {inr(e.roomTotal)}
              </Leader>
              <Leader as="li" term={condition} className="mt-1.5">
                {inr(e.associatedTotal)}
              </Leader>
              <Leader as="li" term="Whole bill" className="mt-3 border-t border-rule-2 pt-3 font-bold">
                {inr(e.roomTotal + e.associatedTotal)}
              </Leader>
              <Leader as="li" term="Your policy pays" className="mt-1.5 font-bold text-good">
                {inr(e.policyPays)}
              </Leader>
            </ul>
            <div className="mt-3 border-t-[1.5px] border-ink pt-3.5">
              <p className="text-lg font-bold">You’d pay, estimated</p>
              <p
                className="figure mt-2 text-[clamp(64px,7.4vw,112px)] leading-[0.8] tracking-[-0.04em]"
                style={weigh((e.patientPays / Math.max(1, e.policyPays + e.patientPays)) * 1.4)}
              >
                {inr(e.patientPays)}
              </p>
              <ul className="tnum mt-5 text-sm text-ink-2">
                {shareOf(e).map(([label, value]) => (
                  <Leader as="li" key={label} term={label}>
                    {inr(value)}
                  </Leader>
                ))}
              </ul>
            </div>
          </div>
        )}

        <TradeOffs items={minus ? [...plus.slice(0, 2), minus] : plus} className="max-w-[52ch] space-y-2.5" />
      </div>

      <div className="perf mx-1" aria-hidden="true" />
      <div className="flex flex-col gap-x-3 gap-y-2.5 px-5 py-5 whitespace-nowrap max-[349px]:whitespace-normal sm:flex-row sm:flex-wrap sm:items-center sm:px-8 lg:px-10">
        <Button onClick={onChoose} size="lg" variant={chosen ? "line" : "press"} aria-pressed={chosen}>
          {chosen && <PenTick on className="size-5 text-pen" />}
          {chosen ? "Selected" : "Choose this hospital"}
        </Button>
        <Button onClick={onDetails} size="lg" variant="line">
          See its rooms and scoring
        </Button>
        <a
          href="#results-title"
          className="self-center px-2 py-2 text-base font-bold underline pointer-coarse:py-3 decoration-rule-2 hover:decoration-ink sm:ml-auto"
        >
          All {total} hospitals
        </a>
      </div>
    </section>
  );
}

function Title({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-[7fr_5fr]">
      <h1 className="max-w-[17ch] text-[clamp(35px,4.6vw,62px)] leading-[0.97]">
        Hospitals your policy actually fits
      </h1>
      <p className="max-w-[56ch] text-sm text-ink-2 sm:text-base lg:pb-1.5">{children}</p>
    </div>
  );
}

/** The same form before anything is written on it. */
function BlankBill({ status }: { status: Status }) {
  return (
    <div className="leaf px-5 py-9 shadow-[var(--drop)] sm:px-8 lg:px-10 lg:py-12">
      <StatusLine status={status} waiting="Ranking hospitals for your cover" className="min-h-6" />
      <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-[1fr_minmax(0,440px)]">
        <UnfilledLines lines={4} />
        <UnfilledLines lines={5} />
      </div>
    </div>
  );
}

/* ---------------- case inputs ---------------- */

function CaseBar({
  ctx,
  onChange,
}: {
  ctx: CaseContext;
  onChange: (next: CaseContext) => void;
}) {
  const [open, setOpen] = useState(false);
  const preset =
    CONDITION_PRESETS.find((p) => p.procedure === ctx.condition) ?? CONDITION_PRESETS[0];
  const locality = LOCALITIES.find((l) => l.id === ctx.localityId);
  const days = `${ctx.expectedDays} ${ctx.expectedDays === 1 ? "day" : "days"}`;
  const cell = "px-4 pt-3 pb-1.5 sm:px-5";

  return (
    <div className="mt-7 lg:mt-9">
      {/* Phones: the form folded to one line. It opens on demand. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="case-form"
        className={`flex w-full items-center gap-4 border-[1.5px] border-rule-2 px-4 py-3 text-left md:hidden ${
          open ? "border-b-0" : ""
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="sr-only">Your case: </span>
          <span className="block text-base leading-snug font-bold">{preset.label}</span>
          <span className="tnum block text-sm text-ink-2">
            From {locality?.label}, {days}, {ctx.urgency === "emergency" ? "emergency" : "planned"}
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold underline decoration-rule-2">
          {open ? "Done" : "Change"}
          <Chevron className={`size-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      <div
        id="case-form"
        className={`ruled md:grid-cols-[1.2fr_1fr] xl:grid-cols-[1.45fr_1fr_1fr_1.1fr] ${open ? "" : "max-md:hidden"}`}
      >
        <div className={cell}>
          <label htmlFor="case-reason" className="label">
            Reason for admission
          </label>
          <Select
            bare
            id="case-reason"
            value={preset.id}
            onChange={(e) => {
              const p = CONDITION_PRESETS.find((x) => x.id === e.target.value)!;
              onChange({
                ...ctx,
                condition: p.procedure,
                expectedDays: p.days,
                urgency: p.urgency,
                procedureCost: p.fallbackCost,
              });
            }}
          >
            {CONDITION_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>

        <div className={cell}>
          <label htmlFor="case-from" className="label">
            Starting from
          </label>
          <Select
            bare
            id="case-from"
            value={ctx.localityId}
            onChange={(e) => onChange({ ...ctx, localityId: e.target.value })}
          >
            {LOCALITIES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}, Bengaluru
              </option>
            ))}
          </Select>
        </div>

        <div className={cell}>
          <label htmlFor="case-days" className="label">
            Expected stay
          </label>
          <div className="flex items-center gap-4">
            <input
              id="case-days"
              type="range"
              min={1}
              max={14}
              value={ctx.expectedDays}
              aria-valuetext={days}
              onChange={(e) => onChange({ ...ctx, expectedDays: Number(e.target.value) })}
              className="range min-w-0 flex-1"
            />
            <span className="figure w-[4.2rem] shrink-0 text-lg">{days}</span>
          </div>
        </div>

        <div className={cell}>
          <span className="label" aria-hidden="true">
            Urgency
          </span>
          <Segmented
            label="Urgency"
            value={ctx.urgency}
            onChange={(u) => onChange({ ...ctx, urgency: u })}
            className="-ml-2"
            options={[
              ["emergency", "Emergency"],
              ["planned", "Planned"],
            ]}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------------- what the policy allows ---------------- */

function PolicyLimits({
  policy,
  matches,
}: {
  policy: NormalizedPolicy;
  matches: HospitalMatch[];
}) {
  const re = policy.roomEligibility;
  const inNetwork = matches.filter((m) => m.inNetwork).length;
  const covered = matches.filter((m) => m.bestRoom?.status === "covered").length;
  const cheapest = matches.reduce<HospitalMatch | null>(
    (best, m) =>
      m.estimate && (!best?.estimate || m.estimate.patientPays < best.estimate.patientPays)
        ? m
        : best,
    null,
  );

  const rows: [string, string][] = [
    [
      "Room limit",
      re.resolvedDailyCap ? `${inr(re.resolvedDailyCap)} a day` : `${re.eligibleCategory} entitlement`,
    ],
    ["Proportionate deduction", re.proportionateDeduction ? "Applies" : "Waived"],
    [
      "Outside the network",
      policy.reimbursement.outOfNetworkAllowed
        ? `${policy.reimbursement.payablePercent ?? 100}% reimbursed`
        : "Nothing payable",
    ],
    ...(policy.coPay
      ? ([
          [
            "Co-payment",
            coPayIsConditional(policy.coPay.appliesTo)
              ? `${policy.coPay.percent}%, conditional`
              : `${policy.coPay.percent}% on every claim`,
          ],
        ] as [string, string][])
      : []),
    ["Hospitals in network", `${inNetwork} of ${matches.length}`],
    ["With a room inside your limit", `${covered} of ${matches.length}`],
  ];

  return (
    <section aria-labelledby="constraints-title" className="lg:pt-3">
      <h2 id="constraints-title" className="text-2xl">
        What your policy allows
      </h2>
      <ul className="tnum mt-5 border-t-[1.5px] border-ink pt-2 text-base">
        {rows.map(([term, value]) => (
          <Leader as="li" key={term} term={term} className="py-1.5">
            <strong>{value}</strong>
          </Leader>
        ))}
      </ul>

      {cheapest?.estimate && (
        <div className="mt-7 border-t-[1.5px] border-ink pt-5">
          <h3 className="mb-3 text-lg">Best case against your cover</h3>
          <Meter
            value={cheapest.estimate.policyPays}
            max={policy.sumInsured.amount}
            tone={cheapest.estimate.policyPays / policy.sumInsured.amount > 0.85 ? "warn" : "good"}
            leftLabel={`${inr(cheapest.estimate.policyPays)} of your cover used`}
            rightLabel={inr(policy.sumInsured.amount)}
          />
          <p className="mt-3 text-sm text-ink-2">
            At {cheapest.hospital.name}, the option that leaves least with you
            ({inr(cheapest.estimate.patientPays)}). Whatever the policy bears
            here comes off the same annual pot.
          </p>
        </div>
      )}
    </section>
  );
}
