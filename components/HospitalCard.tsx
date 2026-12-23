"use client";

import { CapMeter } from "./CapMeter";
import { SourceLabel } from "./SourceLabel";
import { Button, Disclosures, Leader, PenCross, PenRing, PenTick, Stamp, Tag, weigh } from "./ui";
import { inr } from "@/lib/format";
import { coPayIsConditional } from "@/lib/policyRules";
import type { CostEstimate, HospitalMatch, NormalizedPolicy, RoomFit, TradeOff } from "@/lib/types";

const TYPE_LABEL: Record<string, string> = {
  multi_specialty: "multi-speciality",
  super_specialty: "super-speciality",
  government: "government",
  trust: "trust-run",
};

/** What the policy does at this hospital. The first thing to know about it. */
export function NetworkTag({ match, policy }: { match: HospitalMatch; policy: NormalizedPolicy }) {
  if (match.inNetwork)
    return <Tag tone="good">{match.cashless ? "In network, cashless" : "In network"}</Tag>;
  return policy.reimbursement.outOfNetworkAllowed ? (
    <Tag tone="watch">Out of network</Tag>
  ) : (
    <Tag tone="stop">Not payable here</Tag>
  );
}

/**
 * What makes up the patient's share, line by line. The lines add up to
 * estimate.patientPays: everything the engine strikes off, plus whatever runs
 * past the sum insured.
 */
export function shareOf(e: CostEstimate): [string, number][] {
  const rows: [string, number][] = [
    ["Room above your limit", e.overCapRoomAmount],
    ["Consumables and non-medical items", e.nonPayableItems],
    ["Above the procedure sub-limit", e.subLimitShortfall],
    ["Proportionate deduction", e.proportionateShortfall],
    ["Co-payment", e.coPayAmount],
    ["Deductible", e.deductibleAmount],
    ["Out-of-network share", e.outOfNetworkShortfall],
  ];
  const beyond = e.patientPays - rows.reduce((sum, [, value]) => sum + value, 0);
  return [...rows, ["Beyond your sum insured", beyond] as [string, number]].filter(([, value]) => value > 0);
}

/** For and against, marked up the way you would on paper. */
export function TradeOffs({
  items,
  className = "",
  keepOnPhones = 99,
}: {
  items: TradeOff[];
  className?: string;
  /** How many to print on a phone, where the rest repeat what is above. */
  keepOnPhones?: number;
}) {
  return (
    <ul className={className}>
      {items.map((t, i) => (
        <li key={i} className={`flex items-start gap-3 text-base ${i >= keepOnPhones ? "max-md:hidden" : ""}`}>
          {t.kind === "plus" ? (
            <PenTick on className="mt-0.5 size-5 shrink-0 text-good" />
          ) : (
            <PenCross className="mt-0.5 size-5 shrink-0 text-stop" />
          )}
          <span>
            <span className="sr-only">{t.kind === "plus" ? "Advantage: " : "Trade-off: "}</span>
            {t.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * One hospital, as an estimate bill, built around the number people decide
 * on: what they would pay. It is set heavier the larger a share of the bill
 * it is, and every bill is drawn to the same scale, so a glance down the list
 * compares them. The rest of the working sits one level down.
 */
export function HospitalCard({
  match,
  rank,
  policy,
  chosen,
  onChoose,
  largestBill,
}: {
  match: HospitalMatch;
  rank: number;
  policy: NormalizedPolicy;
  chosen: boolean;
  onChoose: () => void;
  /** The biggest bill in the list: the full width of every bar. */
  largestBill: number;
}) {
  const { hospital: h, estimate, bestRoom } = match;
  const cap =
    bestRoom && ["ICU", "HDU"].includes(bestRoom.room.category)
      ? policy.roomEligibility.resolvedIcuDailyCap
      : policy.roomEligibility.resolvedDailyCap;
  const total = estimate ? estimate.policyPays + estimate.patientPays : 0;
  const titleId = `hospital-${h.id}`;
  const refused = !match.inNetwork && !policy.reimbursement.outOfNetworkAllowed;

  return (
    <article
      aria-labelledby={titleId}
      className={`-mx-5 px-5 pt-9 pb-6 sm:-mx-8 sm:px-8 lg:pt-11 lg:pb-8 print:pt-6 print:pb-2 ${chosen ? "leaf" : ""}`}
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-6 lg:grid-cols-[84px_minmax(0,1fr)_320px] lg:gap-x-8">
        {/* Numbered in red, as every bill in the book is. */}
        <p className="self-start text-stop" aria-label={`Rank ${rank}`}>
          <span
            data-on={chosen}
            className="figure relative inline-block text-[34px] leading-none font-[750] [font-stretch:80%] lg:text-[50px]"
          >
            {String(rank).padStart(2, "0")}
            <PenRing />
          </span>
        </p>

        <div className="min-w-0">
          <h3 id={titleId} className="text-[clamp(23px,2.5vw,33px)] leading-[1.06] font-[760] tracking-[-0.02em]">
            {h.name}
          </h3>
          <p className="tnum mt-2 text-base text-ink-2">
            {h.area}, {match.distanceKm} km, {TYPE_LABEL[h.type]}
            {h.rating != null && (
              <>
                , rated {h.rating.toFixed(1)}
                <span aria-hidden="true">/5</span>
                <span className="sr-only"> out of 5</span>
              </>
            )}
          </p>
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            <NetworkTag match={match} policy={policy} />
            {match.specialtyMatch && <Tag>Treats this</Tag>}
            {h.emergency24x7 && <Tag>24×7 emergency</Tag>}
            {h.accreditation[0] && <Tag>{h.accreditation[0]}</Tag>}
            {h.schemes.includes("PM-JAY") && <Tag>PM-JAY</Tag>}
            <SourceLabel source={h.source} />
          </div>
        </div>

        <div className="col-span-2 flex items-end justify-between gap-5 lg:col-span-1 lg:flex-col lg:items-end lg:justify-start lg:gap-4 lg:text-right">
          {estimate && (
            <div className="min-w-0">
              <p className="label">You’d pay</p>
              <p
                className="figure mt-1 text-[clamp(35px,3.7vw,52px)] leading-[0.88] tracking-[-0.03em]"
                style={weigh(total ? (estimate.patientPays / total) * 1.4 : 0)}
              >
                {inr(estimate.patientPays)}
              </p>
            </div>
          )}
          <Button
            variant={chosen ? "press" : "line"}
            aria-pressed={chosen}
            onClick={onChoose}
            className="shrink-0"
          >
            {chosen && <PenTick on className="size-5" />}
            {chosen ? "Selected" : "Choose"}
            <span className="sr-only"> {h.name}</span>
          </Button>
        </div>
      </div>

      <div className="mt-7 grid gap-x-16 gap-y-7 lg:grid-cols-2 lg:pl-[116px] print:mt-4 print:grid-cols-2 print:gap-x-8 [&>*]:min-w-0">
        {estimate && (
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <h4 className="text-base font-bold">Estimated {estimate.days}-day bill</h4>
              <span className="figure text-base">{inr(total)}</span>
            </div>
            <BillBar estimate={estimate} total={total} largest={largestBill} />
            <div className="mt-2.5 flex items-start justify-between gap-3 sm:gap-6">
              <p>
                <span className="flex items-center gap-2 text-sm font-medium text-ink-2">
                  <span className="size-3 border border-ink bg-viz-good" aria-hidden="true" /> Policy pays
                </span>
                <span className="figure text-xl">{inr(estimate.policyPays)}</span>
              </p>
              {refused && (
                <Stamp double tone="stop" tilt={-5} className="mt-1.5 text-sm sm:text-lg">
                  Not payable
                </Stamp>
              )}
              <p className="text-right">
                <span className="flex items-center justify-end gap-2 text-sm font-medium text-ink-2">
                  <span className="hatch size-3 border border-ink bg-viz-bad" aria-hidden="true" /> You pay
                </span>
                <span className="figure text-xl">{inr(estimate.patientPays)}</span>
              </p>
            </div>
          </div>
        )}

        <div>
          {bestRoom ? (
            <BestRoom fit={bestRoom} cap={cap} refused={refused} />
          ) : (
            <p className="text-base text-ink-2">No room categories listed for this facility.</p>
          )}
        </div>
      </div>

      <div className="relative mt-7 lg:pl-[116px] print:mt-4">
        <TradeOffs
          items={[...match.tradeOffs].sort((a, b) => Number(a.kind === "plus") - Number(b.kind === "plus"))}
          keepOnPhones={Math.max(2, match.tradeOffs.filter((t) => t.kind !== "plus").length)}
          className="grid gap-x-16 gap-y-2.5 lg:grid-cols-2 print:grid-cols-2 print:gap-x-8 print:gap-y-1.5"
        />
        <Disclosures
          className="mt-4"
          items={[
            ...(estimate
              ? [{ label: "Your share", content: <Breakdown estimate={estimate} policy={policy} /> }]
              : []),
            { label: "All rooms", content: <RoomTable match={match} /> },
            { label: "Why this rank", content: <Scoring match={match} /> },
          ]}
        />
      </div>
    </article>
  );
}

/**
 * The room the estimate is priced on. The bar only appears where there is a
 * limit in rupees to measure against, at a hospital the policy will pay.
 */
function BestRoom({ fit, cap, refused }: { fit: RoomFit; cap: number | null; refused: boolean }) {
  const { room, status } = fit;
  const measured = cap != null && !refused;
  return (
    <>
      {measured ? (
        <CapMeter rate={room.ratePerDay} cap={cap} label={`Best room for your cover: ${room.category}`} />
      ) : (
        <Leader as="p" term={`${refused ? "Room in this estimate" : "Best room for your cover"}: ${room.category}`} className="text-sm font-bold">
          <span className="figure text-base">
            {inr(room.ratePerDay)}
            <span className="font-medium text-ink-2">/day</span>
          </span>
        </Leader>
      )}
      {refused ? (
        <p className="mt-2 text-base font-medium text-stop">
          This hospital isn’t covered, so you would pay the full rate.
        </p>
      ) : (
        // Inside a stated limit the bar has already said it.
        (status !== "covered" || !measured) && (
          <p
            className={`mt-2.5 text-base font-medium ${
              status === "covered" ? "text-good" : status === "partial" ? "text-watch" : "text-stop"
            }`}
          >
            {fit.note}
          </p>
        )
      )}
      <p className="tnum mt-1.5 text-sm text-ink-2">
        {room.bedsAvailable > 0 ? `${room.bedsAvailable} beds free right now` : "No beds free in this category"}
        {room.amenities.length > 0 && `, ${room.amenities.slice(0, 2).join(", ")}`}
      </p>
    </>
  );
}

/** Part to whole, with every hospital's bar drawn to one scale. */
function BillBar({ estimate, total, largest }: { estimate: CostEstimate; total: number; largest: number }) {
  const pays = total ? (estimate.policyPays / total) * 100 : 0;
  return (
    <div className="border-b-2 border-dotted border-rule-2">
      <div
        data-sheet="white"
        className="flex h-8 gap-[2px] border-[1.5px] border-ink transition-[width] duration-500 ease-[var(--ease-out)]"
        style={{ width: `${Math.max(8, (total / largest) * 100)}%` }}
        role="img"
        aria-label={`Policy pays ${inr(estimate.policyPays)}, you pay ${inr(estimate.patientPays)}`}
      >
        {pays > 0 && <div className="bg-viz-good" style={{ width: `${pays}%` }} />}
        {pays < 99.9 && <div className="hatch min-w-[3px] flex-1 bg-viz-bad" />}
      </div>
    </div>
  );
}

function Breakdown({ estimate, policy }: { estimate: CostEstimate; policy: NormalizedPolicy }) {
  return (
    <div className="max-w-xl pt-2 pb-4">
      <dl className="border-t-[1.5px] border-ink text-base">
        {shareOf(estimate).map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 border-b border-rule py-2">
            <dt>{label}</dt>
            <dd className="figure">{inr(value)}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-b-[1.5px] border-ink py-2 font-bold">
          <dt>Your share</dt>
          <dd className="figure">{inr(estimate.patientPays)}</dd>
        </div>
      </dl>
      {policy.coPay && coPayIsConditional(policy.coPay.appliesTo) && (
        <p className="mt-3 text-sm text-ink-2">
          A {policy.coPay.percent}% co-payment applies to {policy.coPay.appliesTo.toLowerCase()}. It
          is left out of this estimate because the document makes it conditional. Add it if it
          applies to this patient.
        </p>
      )}
      {estimate.exceedsSumInsured && (
        <p className="mt-3 text-sm font-semibold text-stop">
          The admissible amount runs past your sum insured. The excess is on you.
        </p>
      )}
    </div>
  );
}

function RoomTable({ match }: { match: HospitalMatch }) {
  return (
    <div className="scroll-x max-w-2xl pt-2 pb-4" tabIndex={0} role="group" aria-label="All room categories">
      <table className="tnum w-full min-w-[430px] border-t-[1.5px] border-ink text-left text-sm">
        <thead>
          <tr className="border-b border-rule-2">
            <th scope="col" className="py-2 pr-4 font-bold">Category</th>
            <th scope="col" className="py-2 pr-4 text-right font-bold">Rate/day</th>
            <th scope="col" className="py-2 pr-4 font-bold">Under your cover</th>
            <th scope="col" className="py-2 text-right font-bold">Beds</th>
          </tr>
        </thead>
        <tbody>
          {match.roomFits.map((f) => (
            <tr key={f.room.category} className="border-b border-rule">
              <th scope="row" className="py-2 pr-4 font-semibold">{f.room.category}</th>
              <td className="py-2 pr-4 text-right">{inr(f.room.ratePerDay)}</td>
              <td
                className={`py-2 pr-4 font-semibold ${
                  f.status === "covered" ? "text-good" : f.status === "partial" ? "text-watch" : "text-stop"
                }`}
              >
                {f.status === "covered"
                  ? "Fully covered"
                  : f.status === "partial"
                    ? `You add ${inr(f.patientPaysPerDay)}/day`
                    : "Not covered"}
              </td>
              <td className="py-2 text-right">{f.room.bedsAvailable}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Scoring({ match }: { match: HospitalMatch }) {
  return (
    <div className="max-w-xl pt-2 pb-4">
      <ul className="border-t-[1.5px] border-ink text-base">
        {match.scoreBreakdown.map((b, i) => (
          <li key={i} className="flex items-baseline justify-between gap-4 border-b border-rule py-1.5">
            <span>{b.label}</span>
            <span className={`figure ${b.points > 0 ? "text-good" : b.points < 0 ? "text-stop" : "text-ink-2"}`}>
              {b.points > 0 ? "+" : ""}
              {b.points}
            </span>
          </li>
        ))}
        <li className="flex items-baseline justify-between gap-4 border-b-[1.5px] border-ink py-2 font-bold">
          <span>Total</span>
          <span className="figure">{match.score}</span>
        </li>
      </ul>
      <p className="mt-3 text-sm text-ink-2">
        Scoring is a fixed formula over your policy terms, distance and hospital data, not a model
        judgement. It weighs coverage and cost, never clinical quality.
      </p>
    </div>
  );
}
