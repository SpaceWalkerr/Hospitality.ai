"use client";

import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapMeter } from "@/components/CapMeter";
import { CitationChip } from "@/components/Citation";
import { ExpiredNotice, useEnded } from "@/components/ExpiredNotice";
import { SectionNav, StickyNext } from "@/components/PageNav";
import { tearLeaf } from "@/components/PageTurn";
import { RoomRange } from "@/components/RoomRange";
import {
  ButtonLink,
  DateStamp,
  ErrorState,
  Interrupted,
  PenCross,
  PenRing,
  PenTick,
  Stamp,
  StatusLine,
  StreamingProse,
  Tag,
  TickBox,
  UnfilledLines,
  weigh,
} from "@/components/ui";
import type { Tone } from "@/components/ui";
import { useNdjson, useStore } from "@/lib/store";
import { formatDate, inr } from "@/lib/format";
import type { Citation, Exclusion, NormalizedPolicy } from "@/lib/types";

/**
 * The pink sheet: what your policy means.
 *
 * It opens with one printed form, so each answer sits in a fixed place and a
 * box with nothing in it says so. Below that the paper changes with the kind
 * of answer: yellow for what it costs, green for what to do by when, white
 * for what the document leaves blank.
 */

export default function CoveragePage() {
  return (
    <AppShell sheet="pink">
      <Coverage />
    </AppShell>
  );
}

function Coverage() {
  const router = useRouter();
  const { session, update, hydrated, config } = useStore();
  const { run, running, status, error } = useNdjson();
  const started = useRef(false);

  const parse = useCallback(() => {
    if (!session.source) return;
    const sampleId = session.sampleId ?? undefined;
    void run(
      "/api/policy/parse",
      sampleId
        ? { sampleId }
        : { text: session.source.text, name: session.source.name, consent: session.consent },
      {
        onEvent: (e) => {
          // The insurer's sheet comes off, and this is what was under it.
          if (e.type === "policy") tearLeaf(() => update({ policy: e.policy }));
          if (e.type === "points") update({ points: e.points });
        },
        onDelta: (full) => update({ brief: full }),
      },
    );
  }, [run, session.consent, session.sampleId, session.source, update]);

  useEffect(() => {
    if (!hydrated) return;
    if (!session.source) {
      router.replace("/");
      return;
    }
    if (session.policy || started.current) return;
    started.current = true;
    parse();
  }, [hydrated, session.source, session.policy, router, parse]);

  if (!hydrated || (!session.policy && !error)) {
    return <ParsingPanel status={status} text={session.source?.text ?? ""} />;
  }

  if (error && !session.policy) {
    return (
      <div className="wrap max-w-3xl py-14 lg:py-20">
        <ErrorState
          title="We couldn’t read this policy"
          message={error}
          onRetry={parse}
          secondary={
            <ButtonLink href="/#start" variant="line">
              Choose a different policy
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const policy = session.policy!;

  const sections = [
    { id: "summary", label: "Summary" },
    { id: "room", label: "Room" },
    { id: "costs", label: "What you pay" },
    policy.subLimits.length ? { id: "sublimits", label: "Sub-limits" } : null,
    { id: "deadlines", label: "Deadlines" },
    policy.exclusions.length ? { id: "exclusions", label: "Not covered" } : null,
    policy.networkHospitals.length ? { id: "network", label: "Network" } : null,
    policy.gaps.length ? { id: "gaps", label: "Unknowns" } : null,
  ].filter((s): s is { id: string; label: string } => !!s);

  return (
    <>
      <Verdict policy={policy} demo={config?.demo ?? false} />

      <SectionNav sections={sections} label="Coverage sections" />

      <section id="summary" tabIndex={-1} className="focus:outline-none">
        <div className="wrap grid gap-x-16 gap-y-12 py-14 lg:grid-cols-[7fr_5fr] lg:py-20 [&>*]:min-w-0">
          <Brief
            brief={session.brief}
            streaming={running}
            status={status}
            demo={config?.demo ?? false}
            error={error}
            onRetry={parse}
          />
          <SummaryPoints points={session.points} loading={running && !session.points.length} />
        </div>
      </section>

      <div data-sheet="yellow" className="torn-top">
        <RoomSection policy={policy} />
        <CostSection policy={policy} />
        <SubLimitSection policy={policy} />
      </div>

      <DeadlineSection policy={policy} />

      {(policy.exclusions.length > 0 || policy.networkHospitals.length > 0) && (
        <div data-sheet="pink" className="torn-top">
          <ExclusionSection policy={policy} />
          <NetworkSection policy={policy} />
        </div>
      )}

      <GapSection policy={policy} />
      <NextStep />

      <StickyNext showAfter="verdict" hideWhen="next-step">
        <span className="min-w-0 text-sm leading-tight text-balance">
          Next: <strong>find hospitals this cover fits</strong>
        </span>
        <ButtonLink href="/hospitals" size="sm" tear className="shrink-0">
          Find hospitals
        </ButtonLink>
      </StickyNext>
    </>
  );
}

/* ---------------- the form ---------------- */

const KIND_LABEL = {
  government: "Government scheme",
  private: "Private retail",
  employer: "Employer group",
  topup: "Top-up cover",
} as const;

function Verdict({ policy, demo }: { policy: NormalizedPolicy; demo: boolean }) {
  const re = policy.roomEligibility;
  const pd = re.proportionateDeduction;
  const cap = re.resolvedDailyCap;
  const r = policy.reimbursement;
  const ended = useEnded();
  // One text node, so it reads and is found as one phrase.
  const confidence = `${policy.confidence.charAt(0).toUpperCase()}${policy.confidence.slice(1)} confidence`;

  return (
    <section id="verdict" aria-labelledby="policy-title" className="wrap pt-8 pb-10 lg:pt-12 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0">
          <h1 id="policy-title" className="max-w-[20ch] text-[clamp(34px,4.3vw,58px)] leading-[0.98]">
            {/* Keeps a dash in the name off the start of a line. */}
            {policy.planName.replace(/ ([–—-]) /g, "\u00a0$1 ")}
          </h1>
          <p className="mt-3 text-lg font-semibold text-ink-2">{policy.insurer}</p>
        </div>
        {/* A page has one headline stamp, and Expired outranks this one. */}
        {ended ? (
          <Tag tone={policy.confidence === "high" ? "neutral" : "watch"}>{confidence}</Tag>
        ) : (
          <Stamp double tone={policy.confidence === "high" ? "good" : "watch"} tilt={-5} className="mb-1 text-lg">
            {confidence}
          </Stamp>
        )}
      </div>

      <ExpiredNotice className="mt-8">
        This page explains the policy as if it were still running.
      </ExpiredNotice>

      <dl className="ruled mt-8 grid-cols-2 lg:grid-cols-4">
        <Box label="Holder">{policy.policyHolder}</Box>
        <Box label="Policy number">
          {/* On a narrow phone it breaks after a slash, never inside a number. */}
          {policy.policyNumber &&
            policy.policyNumber.split(/(?<=[/-])/).map((part, i) => (
              <Fragment key={i}>
                {i > 0 && <wbr />}
                {part}
              </Fragment>
            ))}
        </Box>
        <Box label="Valid to">
          {policy.validTo && (
            <>
              {formatDate(policy.validTo)}
              {ended && (
                <span className={`block text-sm ${ended.proof ? "text-stop" : "text-watch"}`}>
                  {ended.proof ? "Expired" : "Check this date"}
                </span>
              )}
            </>
          )}
        </Box>
        <Box label="Kind of cover">
          {KIND_LABEL[policy.kind]}
          {policy.schemes.length > 0 && (
            <span className="block text-sm font-medium text-ink-2">{policy.schemes.join(", ")}</span>
          )}
        </Box>

        <div className="@container col-span-2 flex flex-col p-5 sm:p-7">
          <dt className="label">Sum insured</dt>
          <dd className="figure mt-3 text-[min(16.4cqi,104px)] leading-[0.86] font-[800] tracking-[-0.035em] [font-stretch:125%]">
            {inr(policy.sumInsured.amount)}
          </dd>
          <dd className="mt-4 max-w-[46ch] text-base text-ink-2">{policy.sumInsured.basis}</dd>
          <dd className="mt-auto pt-4">
            <CitationChip citation={policy.sumInsured.citation} />
          </dd>
        </div>

        {/* The one sentence that matters most at the admission desk. */}
        <div data-sheet="yellow" className="col-span-2 flex flex-col gap-y-4 p-5 sm:p-7">
          <dt className={`text-[clamp(31px,3.9vw,50px)] leading-[0.98] font-[780] tracking-[-0.025em] ${pd ? "text-stop" : "text-good"}`}>
            {pd ? "Watch the room rate." : "A better room won’t shrink the rest."}
          </dt>
          <dd className="max-w-[46ch] text-lg">
            {pd
              ? "Taking a room above your limit reduces what the policy pays on every other charge, not just the room."
              : "Proportionate deduction is waived: above the room limit you pay only the room difference."}
          </dd>
          {cap != null && (
            <dd className="mt-auto border-t border-rule-2 pt-4 text-base font-bold">
              {pd
                ? `At ${inr(cap * 2)} a day, it pays half.`
                : `At ${inr(cap * 2)} a day, ${inr(cap)} a day is yours to pay.`}
            </dd>
          )}
        </div>

        <Limit
          label="Room limit / day"
          value={re.resolvedDailyCap ? inr(re.resolvedDailyCap) : re.eligibleCategory}
          sub={
            re.capMode === "percent_of_sum_insured_per_day"
              ? `${re.capValue}% of sum insured, per day`
              : re.capMode === "category_capped"
                ? "Entitlement is by ward category"
                : "Flat daily limit"
          }
          citation={re.citation}
          ringed
        />
        <Limit
          label="ICU limit / day"
          value={re.resolvedIcuDailyCap ? inr(re.resolvedIcuDailyCap) : "Included"}
          sub={re.resolvedIcuDailyCap ? "ICU, CCU and HDU beds" : "No separate ICU cap stated"}
        />
        <Limit
          label="Co-payment"
          value={policy.coPay ? `${policy.coPay.percent}%` : "None"}
          sub={policy.coPay ? policy.coPay.appliesTo : "No patient share on admissible claims"}
          citation={policy.coPay?.citation}
        />
        <Limit
          label="Outside the network"
          value={r.outOfNetworkAllowed ? `${r.payablePercent ?? 100}% back` : "Not payable"}
          sub={
            r.claimWindowDays
              ? `Claim within ${r.claimWindowDays} days of discharge`
              : "No reimbursement route"
          }
          citation={r.citation}
          tone={r.outOfNetworkAllowed ? undefined : "stop"}
        />
      </dl>

      {demo && (
        <p className="mt-4 max-w-[92ch] text-sm text-ink-2">
          Demo Mode: this extraction is a stored fixture rather than a live
          model call. Its citations are verified against the source document by
          the same routine used on live output.
        </p>
      )}
    </section>
  );
}

/** A box of the form. Left empty by the document, it says so. */
function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3 sm:px-5">
      <dt className="label">{label}</dt>
      <dd className="mt-0.5 text-base leading-snug font-bold break-words">
        {children || <span className="font-medium text-ink-2">Not stated</span>}
      </dd>
    </div>
  );
}

function Limit({
  label,
  value,
  sub,
  citation,
  tone,
  ringed = false,
}: {
  label: string;
  value: string;
  sub: string;
  citation?: Citation;
  tone?: Tone;
  /** Circled in ballpoint: the number to carry in your head. */
  ringed?: boolean;
}) {
  return (
    <div className="flex flex-col p-4 sm:p-5">
      <dt className="label">{label}</dt>
      <dd className="mt-3">
        <span
          data-on={ringed}
          className={`figure relative inline-block text-[clamp(25px,2.7vw,36px)] leading-none font-[780] ${
            tone === "stop" ? "text-stop" : ""
          }`}
        >
          {value}
          {ringed && <PenRing />}
        </span>
      </dd>
      <dd className="mt-3 text-sm text-ink-2">{sub}</dd>
      {citation && (
        <dd className="mt-auto pt-4">
          <CitationChip citation={citation} />
        </dd>
      )}
    </div>
  );
}

/* ---------------- summary ---------------- */

function Brief({
  brief,
  streaming,
  status,
  demo,
  error,
  onRetry,
}: {
  brief: string;
  streaming: boolean;
  status: { label: string; step: number; of: number } | null;
  demo: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">In plain language</h2>
        {streaming && <StatusLine status={status} />}
      </div>
      <StreamingProse
        text={brief}
        streaming={streaming}
        className="mt-6 max-w-[60ch] [&>p:first-child]:text-xl [&>p:first-child]:leading-[1.38] [&>p:first-child]:font-semibold"
      />
      {error && !streaming && (
        <Interrupted message={error} kept="The limits, costs and clauses on this page arrived in full." onRetry={onRetry} />
      )}
      <p className="mt-7 max-w-[68ch] text-sm text-ink-2">
        Written by {demo ? "a stored fixture" : "Claude"} from the clauses in
        your document. It is a reading of your document, not a decision on your
        claim. Confirm anything that affects money with your insurer or TPA.
      </p>
    </div>
  );
}

const POINT_META: Record<"good" | "watch" | "limit", { tone: Tone; label: string }> = {
  good: { tone: "good", label: "Works for you" },
  watch: { tone: "watch", label: "Watch this" },
  limit: { tone: "stop", label: "Hard limit" },
};

function SummaryPoints({
  points,
  loading,
}: {
  points: { heading: string; body: string; tone: "good" | "watch" | "limit" }[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="space-y-9 border-t-[1.5px] border-ink pt-5">
        {[0, 1, 2].map((i) => (
          <UnfilledLines key={i} lines={3} />
        ))}
      </div>
    );
  }
  if (!points.length) return null;

  return (
    <ul className="border-t-[1.5px] border-ink">
      {points.map((p, i) => {
        const m = POINT_META[p.tone];
        return (
          <li key={i} className="border-b border-rule-2 py-5">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <h3 className="min-w-0 flex-1 basis-[14ch] text-xl">{p.heading}</h3>
              <Tag tone={m.tone}>{m.label}</Tag>
            </div>
            <p className="mt-2 text-base text-ink-2">{p.body}</p>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------- yellow: what it costs ---------------- */

const SECTION = "wrap grid gap-x-16 gap-y-8 lg:grid-cols-[5fr_7fr] [&>*]:min-w-0";

function RoomSection({ policy }: { policy: NormalizedPolicy }) {
  const re = policy.roomEligibility;
  const cap = re.resolvedDailyCap;
  const pd = re.proportionateDeduction;

  return (
    <section id="room" tabIndex={-1} className="focus:outline-none">
      <div className={`${SECTION} pt-16 pb-14 lg:gap-y-12 lg:pt-24 lg:pb-20`}>
        <div>
          {/* Breaks between phrases, never inside one. */}
          <h2 className="text-4xl [&>span]:inline-block">
            <span>Your room:</span>{" "}
            <span>
              {re.eligibleCategory}
              {cap != null && ","}
            </span>{" "}
            {cap != null && <span>up to {inr(cap)} a day</span>}
          </h2>
          <p className="mt-6 max-w-[48ch] text-lg text-ink-2">{re.notes}</p>
          <div className="mt-5">
            <CitationChip citation={re.citation} />
          </div>
        </div>

        <div>
          <h3 className="text-2xl">
            {pd ? "Go over it, and every other charge is cut too" : "Go over it, and nothing else is cut"}
          </h3>
          <p className="mt-3 max-w-[62ch] text-base text-ink-2">
            {pd
              ? "Proportionate deduction applies to this policy. In a dearer room it pays a reduced share of every associated charge (surgeon, theatre, nursing, consultant visits) in the same ratio."
              : "Proportionate deduction is waived under this policy. In a dearer room you pay the room difference, and surgeon, theatre and nursing charges are assessed on their own terms."}
          </p>
          {cap != null && <RoomDial cap={cap} shrinks={pd} />}
        </div>
      </div>
    </section>
  );
}

/** Try a room rate against this policy's own limit. */
function RoomDial({ cap, shrinks }: { cap: number; shrinks: boolean }) {
  const [rate, setRate] = useState(() => Math.round((cap * 2) / 100) * 100);
  const max = Math.max(20000, Math.ceil((cap * 4) / 1000) * 1000);
  const over = rate > cap;
  const pays = over && shrinks ? Math.round((cap / rate) * 100) : 100;
  const you = 100 - pays;

  return (
    <div className="mt-9">
      <RoomRange
        label="Try a room rate, per day"
        value={rate}
        onChange={setRate}
        cap={cap}
        min={1000}
        max={max}
        outcome={
          shrinks
            ? `The policy pays ₹${pays} of every ₹100, you pay ₹${you}`
            : over
              ? `You pay the difference, ${inr(rate - cap)} a day`
              : "Nothing extra to pay for the room"
        }
      />

      {shrinks ? (
        <div className="mt-7">
          <div className="flex items-end justify-between gap-6">
            <p>
              <span className="block text-base font-bold">Policy pays</span>
              <span className="figure block text-3xl">₹{pays}</span>
            </p>
            <p className="text-right">
              <span className="block text-base font-bold">You pay</span>
              <span className="figure block text-[clamp(44px,6vw,76px)] leading-[0.88]" style={weigh(you / 60)}>
                ₹{you}
              </span>
            </p>
          </div>
          <div data-sheet="white" className="relative mt-3 h-11 overflow-hidden border-[1.5px] border-ink" aria-hidden="true">
            <div className="absolute inset-0 origin-left bg-viz-good" style={{ transform: `scaleX(${pays / 100})` }} />
            <div
              className="absolute inset-0 origin-right bg-viz-bad"
              style={{
                clipPath: `inset(0 0 0 calc(${pays}% + 2px))`,
                backgroundImage:
                  "repeating-linear-gradient(115deg, rgb(255 255 255 / .3) 0 3px, transparent 3px 8px)",
              }}
            />
          </div>
          <p className="mt-3 max-w-[60ch] text-base text-ink-2">
            of every ₹100 billed for the room, surgeon, theatre, nursing and
            consultant visits. Co-pay and items never covered come on top.
          </p>
        </div>
      ) : (
        <div className="mt-7">
          <CapMeter rate={rate} cap={cap} label="Room against your limit" />
          <p className="mt-4 max-w-[60ch] text-base text-ink-2">
            {over ? (
              <>
                You pay the difference, <strong className="text-ink">{inr(rate - cap)} a day</strong>. The
                rest of the bill is worked out as if you had stayed inside the limit.
              </>
            ) : (
              "Inside the limit there is no room difference to pay."
            )}
          </p>
        </div>
      )}
    </div>
  );
}

function CostSection({ policy }: { policy: NormalizedPolicy }) {
  const items = [
    {
      label: "Deductible",
      value: policy.deductible ? inr(policy.deductible.amount) : "None",
      detail: policy.deductible
        ? policy.deductible.appliesTo
        : "Nothing comes off before the policy starts paying.",
      citation: policy.deductible?.citation ?? null,
    },
    {
      label: "Co-payment",
      value: policy.coPay ? `${policy.coPay.percent}%` : "None",
      detail: policy.coPay
        ? policy.coPay.appliesTo
        : "The policy takes no fixed share off an admissible claim.",
      citation: policy.coPay?.citation ?? null,
    },
  ];

  return (
    <section id="costs" tabIndex={-1} className="focus:outline-none">
      <div className={`${SECTION} py-14 lg:py-16`}>
        <div>
          <h2 className="text-3xl">What you will bear yourself</h2>
          <p className="mt-3 max-w-[44ch] text-base text-ink-2">
            Taken off before the policy pays anything.
          </p>
        </div>
        <dl className="border-t-[1.5px] border-ink">
          {items.map((it) => (
            <div key={it.label} className="border-b border-rule-2 py-5">
              <dt className="flex items-baseline justify-between gap-6">
                <span className="text-xl font-extrabold tracking-[-0.012em]">{it.label}</span>
                <span className="figure text-2xl">{it.value}</span>
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
                <span className="max-w-[48ch] text-base text-ink-2">{it.detail}</span>
                {it.citation && <CitationChip citation={it.citation} />}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function SubLimitSection({ policy }: { policy: NormalizedPolicy }) {
  if (!policy.subLimits.length) return null;
  return (
    <section id="sublimits" tabIndex={-1} className="focus:outline-none">
      <div className={`${SECTION} pt-14 pb-20 lg:pt-16 lg:pb-28`}>
        <div>
          <h2 className="text-3xl">Sub-limits</h2>
          <p className="mt-3 max-w-[44ch] text-base text-ink-2">
            Benefits with their own ceiling. These bite even when the sum
            insured is untouched.
          </p>
        </div>
        <ul className="border-t-[1.5px] border-ink">
          {policy.subLimits.map((s, i) => (
            <li
              key={i}
              className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-0.5 border-b border-rule-2 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <span className="text-lg leading-snug font-bold">{s.item}</span>
              <span className="tnum row-start-2 text-base md:row-start-1 md:col-start-2">{s.limit}</span>
              <span className="row-span-2 md:row-span-1 md:col-start-3">
                <CitationChip citation={s.citation} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- green: what to do, and by when ---------------- */

function DeadlineSection({ policy }: { policy: NormalizedPolicy }) {
  const pa = policy.preAuthorization;
  const r = policy.reimbursement;

  const clocks: {
    title: string;
    stamps: { count: string; unit: string }[];
    refused?: string;
    text: string;
    citation?: Citation;
  }[] = [
    ...(policy.preHospitalizationDays
      ? [
          {
            title: "Before you go in",
            stamps: [{ count: String(policy.preHospitalizationDays), unit: "days before" }],
            text: `Costs from the ${policy.preHospitalizationDays} days before admission can form part of the same claim.`,
          },
        ]
      : []),
    {
      title: "Getting approval",
      stamps: [
        ...(pa.plannedNoticeHours ? [{ count: String(pa.plannedNoticeHours), unit: "hours, planned" }] : []),
        ...(pa.emergencyNoticeHours
          ? [{ count: String(pa.emergencyNoticeHours), unit: "hours, emergency" }]
          : []),
      ],
      text: pa.notes,
      citation: pa.citation,
    },
    {
      title: "Claiming it back",
      stamps: r.claimWindowDays ? [{ count: String(r.claimWindowDays), unit: "days to claim" }] : [],
      refused: r.outOfNetworkAllowed ? undefined : "Not payable",
      text: r.notes,
      citation: r.citation,
    },
    ...(policy.postHospitalizationDays
      ? [
          {
            title: "After you’re home",
            stamps: [{ count: String(policy.postHospitalizationDays), unit: "days after" }],
            text: `Costs from the ${policy.postHospitalizationDays} days after discharge can form part of the same claim.`,
          },
        ]
      : []),
  ];

  return (
    <section id="deadlines" tabIndex={-1} data-sheet="green" className="torn-top focus:outline-none">
      <div className="wrap py-16 lg:py-24">
        <h2 className="text-4xl">What to do, and by when</h2>
        <ol className="coupons mt-10" style={{ ["--n" as string]: clocks.length }}>
          {clocks.map((c) => (
            <li key={c.title} className="coupon flex flex-col">
              <h3 className="text-2xl">{c.title}</h3>
              <div className="mt-6 flex flex-wrap items-start gap-x-5 gap-y-4">
                {c.stamps.map((s, i) => (
                  <DateStamp key={s.unit} count={s.count} unit={s.unit} tilt={i % 2 ? 4 : -5} />
                ))}
                {c.refused && (
                  <Stamp double tone="stop" className="text-xl">
                    {c.refused}
                  </Stamp>
                )}
              </div>
              <p className="mt-6 text-base">{c.text}</p>
              {c.citation && (
                <div className="mt-auto pt-5">
                  <CitationChip citation={c.citation} />
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- pink again: what is left out ---------------- */

/** "36" months of waiting is easier to grasp as 3 years. */
function waitCount(months: number) {
  if (months < 12) return { count: String(months), unit: months === 1 ? "month" : "months" };
  const years = Math.round(months / 12);
  return { count: String(years), unit: years === 1 ? "year" : "years" };
}

function ExclusionSection({ policy }: { policy: NormalizedPolicy }) {
  const waits = policy.exclusions.filter((e) => e.kind === "waiting_period");
  const never = policy.exclusions.filter((e) => e.kind === "permanent");
  if (!policy.exclusions.length) return null;

  return (
    <section id="exclusions" tabIndex={-1} className="focus:outline-none">
      <div className="wrap pt-16 pb-14 lg:pt-24 lg:pb-16">
        <h2 className="text-4xl">Exclusions and waiting periods</h2>
        <div className={`mt-10 grid gap-x-16 gap-y-12 ${waits.length && never.length ? "lg:grid-cols-2" : ""}`}>
          {waits.length > 0 && (
            <ExclusionColumn title="Waiting periods" caption="Covered eventually, but not yet." items={waits} />
          )}
          {never.length > 0 && (
            <ExclusionColumn title="Permanent exclusions" caption="Never payable under this policy." items={never} />
          )}
        </div>
      </div>
    </section>
  );
}

function ExclusionColumn({
  title,
  caption,
  items,
}: {
  title: string;
  caption: string;
  items: Exclusion[];
}) {
  return (
    <div className="min-w-0">
      <h3 className="text-2xl">{title}</h3>
      <p className="mt-1 text-base text-ink-2">{caption}</p>
      <ul className="mt-5 border-t-[1.5px] border-ink">
        {items.map((e, i) => (
          <li key={i} className="flex items-start gap-5 border-b border-rule-2 py-5 sm:gap-7">
            {e.kind === "waiting_period" ? (
              <span className="flex w-[84px] shrink-0 justify-center pt-1">
                {e.waitingMonths != null ? (
                  <DateStamp {...waitCount(e.waitingMonths)} tone="watch" tilt={i % 2 ? 4 : -5} />
                ) : (
                  <Stamp tone="watch">Wait</Stamp>
                )}
              </span>
            ) : (
              <PenCross className="mt-0.5 size-8 shrink-0 text-stop" />
            )}
            <div className="min-w-0">
              <h4 className="text-lg leading-snug font-bold">{e.item}</h4>
              <p className="mt-1 mb-3 text-base text-ink-2">{e.detail}</p>
              <CitationChip citation={e.citation} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NetworkSection({ policy }: { policy: NormalizedPolicy }) {
  if (!policy.networkHospitals.length) return null;
  return (
    <section id="network" tabIndex={-1} className="focus:outline-none">
      <div className="wrap pt-14 pb-20 lg:pt-16 lg:pb-28">
        <h2 className="max-w-[20ch] text-3xl">Network hospitals named in the document</h2>
        <p className="mt-3 max-w-[62ch] text-base text-ink-2">
          Empanelment changes without notice. Treat this as a starting point
          and confirm before admission.
        </p>
        <ul className="mt-8 grid border-t-[1.5px] border-ink md:grid-cols-2 md:gap-x-16">
          {policy.networkHospitals.map((h, i) => (
            <li key={i} className="flex items-center gap-4 border-b border-rule-2 py-3.5">
              <TickBox on={h.cashless} />
              <span className="min-w-0 flex-1 text-base leading-snug font-bold">
                {h.name} <span className="font-medium text-ink-2">{h.city}</span>
              </span>
              <span className={`shrink-0 text-sm font-semibold ${h.cashless ? "text-good" : "text-watch"}`}>
                {h.cashless ? "Cashless" : "Reimbursement"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- white: what was never written ---------------- */

function GapSection({ policy }: { policy: NormalizedPolicy }) {
  const n = policy.gaps.length;
  if (!n) return null;
  return (
    <section id="gaps" tabIndex={-1} data-sheet="white" className="torn-top focus:outline-none">
      <div className={`${SECTION} py-16 lg:py-24`}>
        <div>
          <h2 className="text-4xl">What this document doesn’t say</h2>
          <p className="mt-5 max-w-[44ch] text-lg text-ink-2">
            {n} question{n === 1 ? "" : "s"} the document leaves open. Nothing
            has been guessed to fill them. Ask your insurer or TPA.
          </p>
          <Stamp double tone="stop" tilt={-6} className="mt-8 ml-1 text-2xl">
            Not stated
          </Stamp>
        </div>
        <ol className="border-t-[1.5px] border-ink">
          {policy.gaps.map((g, i) => (
            <li key={i} className="border-b border-rule-2 pt-5 pb-6">
              <p className="text-lg leading-snug font-semibold">{g}</p>
              {/* Room for the answer, once someone has given it. */}
              <span className="mt-9 block border-b-2 border-dotted border-rule-2" aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function NextStep() {
  return (
    <section id="next-step" data-sheet="yellow" className="torn-top">
      <div className="wrap flex flex-col gap-x-16 gap-y-8 py-16 lg:flex-row lg:items-end lg:justify-between lg:py-24">
        <div>
          <h2 className="max-w-[17ch] text-4xl">Now find a hospital this cover actually fits</h2>
          <p className="mt-5 max-w-[56ch] text-lg text-ink-2">
            We cross-reference these terms against room rates and empanelment,
            and show what each option leaves you paying.
          </p>
        </div>
        <ButtonLink href="/hospitals" size="lg" tear className="shrink-0 self-stretch sm:self-start lg:mb-2 lg:self-auto">
          Find hospitals
        </ButtonLink>
      </div>
    </section>
  );
}

/* ---------------- while it is being read ---------------- */

const PARSE_STEPS = [
  "Reading the document",
  "Extracting clauses",
  "Verifying citations against source",
  "Writing your summary",
];

function ParsingPanel({
  status,
  text,
}: {
  status: { label: string; step: number; of: number } | null;
  text: string;
}) {
  const current = status?.step ?? 1;
  const lines = useMemo(
    () => text.split("\n").map((l) => l.trim()).filter((l) => l.length > 3).slice(0, 24),
    [text],
  );

  return (
    <div className="wrap grid flex-1 gap-x-16 gap-y-12 py-10 lg:grid-cols-[6fr_6fr] lg:py-16">
      <div role="status" aria-live="polite" className="min-w-0">
        <h1 className="text-4xl">Reading your policy</h1>
        <p className="mt-5 max-w-[46ch] text-lg text-ink-2">
          Extracting the clauses that decide what you pay, then checking every
          quote back against the document itself.
        </p>
        <ol className="mt-9 border-t-[1.5px] border-ink">
          {PARSE_STEPS.map((label, i) => {
            const n = i + 1;
            const state = n < current ? "done" : n === current ? "active" : "todo";
            return (
              <li key={label} className="flex min-h-14 items-center gap-4 border-b border-rule-2">
                <span className="relative block size-5 shrink-0 border-[1.5px] border-ink" aria-hidden="true">
                  <PenTick on={state === "done"} className="absolute -top-[9px] -left-px size-[30px] text-pen" />
                </span>
                <span
                  className={`flex-1 text-lg leading-snug ${
                    state === "active" ? "font-extrabold" : state === "done" ? "font-semibold" : "text-ink-2"
                  }`}
                >
                  {label}
                  {state === "done" && <span className="sr-only"> (done)</span>}
                </span>
                {state === "active" && <span className="feeding h-3 w-14" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </div>

      {/* The first lines of the reader's own document. */}
      <div
        data-sheet="white"
        aria-hidden="true"
        className="print relative max-h-[420px] overflow-hidden px-6 py-7 text-[15px] leading-[1.7] leaf-top shadow-[var(--drop)] sm:px-9 sm:py-9 lg:max-h-[600px]"
      >
        {lines.length ? (
          lines.map((l, i) => (
            <p key={i} className="truncate">
              <span className="reading" style={{ ["--i" as string]: i }}>
                {l}
              </span>
            </p>
          ))
        ) : (
          <UnfilledLines lines={12} />
        )}
      </div>
    </div>
  );
}
