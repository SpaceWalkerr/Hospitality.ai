"use client";

import { useState } from "react";
import { RoomRange } from "@/components/RoomRange";
import { PenRing, Stamp, weigh } from "@/components/ui";
import { SAMPLE_BILL, roomBill } from "@/lib/bill";
import { inr } from "@/lib/format";

/**
 * The yellow sheet: what a room really costs.
 *
 * One control drives the whole bill. Past the policy's limit every charge the
 * clause names is struck through and rewritten, which is the thing the clause
 * does and the thing nobody expects when they pick a nicer room.
 */

/** Rates of actual rooms in the bundled hospital list. */
const PICKS = [
  { label: "Twin sharing", rate: 3600 },
  { label: "Single private", rate: 4900 },
  { label: "Single private, dearer hospital", rate: 11500 },
  { label: "Deluxe", rate: 17000 },
];

export function BillToy() {
  const [rate, setRate] = useState(11500);
  const { cap, days } = SAMPLE_BILL;
  const bill = roomBill({ rate, ...SAMPLE_BILL });
  const share = bill.you / bill.billed;

  return (
    <section data-sheet="yellow" className="torn-top">
      <div className="wrap grid gap-x-16 gap-y-12 py-20 lg:grid-cols-[5fr_7fr] lg:py-28 [&>*]:min-w-0">
        <div>
          <h2 className="text-4xl">One room over the limit cuts the whole bill.</h2>
          <p className="mt-6 max-w-[46ch] text-lg text-ink-2">
            This sample policy pays up to {inr(cap)} a day for a room. Take a
            dearer one and it pays the same smaller share of the surgeon, the
            theatre, the nursing and the tests. The policy calls it
            proportionate deduction.
          </p>
          <span className="slip mt-5" data-sheet="white">
            Clause 1.4
          </span>

          <div className="mt-10">
            <RoomRange
              value={rate}
              onChange={setRate}
              cap={cap}
              min={1500}
              max={20000}
              outcome={`You pay ${inr(bill.you)} of ${inr(bill.billed)}`}
            />

            <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-1.5 px-1">
              {PICKS.map((p) => {
                const on = p.rate === rate;
                return (
                  <li key={p.rate}>
                    <button
                      type="button"
                      aria-pressed={on}
                      data-on={on}
                      onClick={() => setRate(p.rate)}
                      className={`relative min-h-11 px-1.5 text-left text-sm ${on ? "font-bold" : "font-medium text-ink-2 hover:text-ink"}`}
                    >
                      {p.label} <span className="tnum">{inr(p.rate)}</span>
                      <PenRing />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="relative self-start">
          <div className="absolute -top-3 right-1 z-[2] sm:-top-7 sm:right-6" role="status">
            <Stamp
              key={String(bill.over)}
              land
              double
              tone={bill.over ? "stop" : "good"}
              tilt={bill.over ? 6 : -5}
              className="text-xl sm:text-2xl"
            >
              {bill.over ? "Over limit" : "Within limit"}
            </Stamp>
          </div>

          <table className="bill w-full border-collapse" data-over={bill.over}>
            <caption className="pb-4 text-left text-lg leading-snug font-bold">
              {/* Leaves the corner free for the stamp. */}
              <span className="block max-w-[52%] sm:max-w-none lg:max-w-[16rem] xl:max-w-none">
                {days} days, one stent, room at {inr(rate)} a day
              </span>
            </caption>
            <thead>
              <tr>
                <th scope="col" className="text-left">Charge</th>
                <th scope="col">Billed</th>
                <th scope="col">Policy pays</th>
                <th scope="col">You pay</th>
              </tr>
            </thead>
            <tbody>
              {bill.rows.map((r, i) => {
                const cut = r.you > 0;
                return (
                  <tr key={r.id} data-cut={cut} style={{ ["--i" as string]: i }}>
                    <th scope="row">{r.label}</th>
                    <td>
                      <span className="struck">{inr(r.billed)}</span>
                    </td>
                    <td>{inr(r.pays)}</td>
                    <td className="you" style={weigh(cut ? 0.25 + (0.75 * r.you) / r.billed : 0)}>
                      {inr(r.you)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <p className="text-lg font-bold">
              You pay
              <span className="block text-base font-medium text-ink-2">of {inr(bill.billed)}</span>
            </p>
            <p
              className="figure text-[clamp(44px,6.6vw,88px)] leading-[0.84] tracking-[-0.035em]"
              style={weigh(share * 1.5)}
            >
              {inr(bill.you)}
            </p>
          </div>

          <p className="mt-6 max-w-[58ch] text-base text-ink-2">
            {bill.over ? (
              <>
                The room itself is {inr(bill.roomDifference)} over the limit for {days} days.
                Because of it, another <strong className="text-ink">{inr(bill.shareCut)}</strong> is
                cut from everything else.
              </>
            ) : (
              <>
                Inside the limit, only the gloves, masks and kits are left for
                you. This policy never pays for those.
              </>
            )}
          </p>
          <p className="mt-2 max-w-[58ch] text-sm text-ink-2">
            An illustrative bill on the bundled sample policy. Your own numbers
            come from your own document.
          </p>
        </div>
      </div>
    </section>
  );
}
