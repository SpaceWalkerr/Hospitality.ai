/**
 * What a room over the limit does to a whole bill.
 *
 * The same arithmetic as estimateStay() in lib/services/matchingEngine.ts,
 * broken out line by line so the landing page can show each charge being cut.
 * Totals are rounded the way the engine rounds them, and the line-by-line
 * split always adds up to the engine's total: any odd rupee goes on the
 * largest charge.
 */

export type BillLine = {
  id: string;
  label: string;
  billed: number;
  /** "share" is cut in proportion when the room is over the limit. */
  rule: "share" | "never";
};

export type BillRow = {
  id: string;
  label: string;
  billed: number;
  pays: number;
  you: number;
};

export type RoomBill = {
  rows: BillRow[];
  billed: number;
  pays: number;
  you: number;
  over: boolean;
  /** Share of each associated charge the policy still pays, 0 to 1. */
  factor: number;
  /** Rent above the limit, for the whole stay. */
  roomDifference: number;
  /** Everything else that was cut because of the room. */
  shareCut: number;
};

export function roomBill({
  rate,
  cap,
  days,
  lines,
}: {
  rate: number;
  cap: number;
  days: number;
  lines: BillLine[];
}): RoomBill {
  const over = rate > cap;
  const factor = over ? cap / rate : 1;

  const room: BillRow = {
    id: "room",
    label: "Room",
    billed: rate * days,
    pays: Math.min(rate, cap) * days,
    you: Math.max(0, rate - cap) * days,
  };

  const shared = lines.filter((l) => l.rule === "share");
  const sharedBilled = shared.reduce((sum, l) => sum + l.billed, 0);
  const sharedPays = Math.round(sharedBilled * factor);

  const rows: BillRow[] = lines.map((l) => {
    const pays = l.rule === "share" ? Math.floor(l.billed * factor) : 0;
    return { id: l.id, label: l.label, billed: l.billed, pays, you: l.billed - pays };
  });
  const spare =
    sharedPays - rows.reduce((sum, r, i) => (lines[i].rule === "share" ? sum + r.pays : sum), 0);
  if (spare > 0 && shared.length) {
    const largest = shared.reduce((a, b) => (b.billed > a.billed ? b : a));
    const row = rows.find((r) => r.id === largest.id)!;
    row.pays += spare;
    row.you -= spare;
  }

  const all = [room, ...rows];
  const billed = all.reduce((sum, r) => sum + r.billed, 0);
  const pays = all.reduce((sum, r) => sum + r.pays, 0);
  return {
    rows: all,
    billed,
    pays,
    you: billed - pays,
    over,
    factor,
    roomDifference: room.you,
    shareCut: sharedBilled - sharedPays,
  };
}

/**
 * The bill shown on the landing page. Charges are authored for illustration;
 * they add up to the ₹2,45,000 angioplasty package at the sample's top-ranked
 * hospital, so at ₹4,900 a day this bill and that hospital's agree.
 */
export const SAMPLE_BILL = {
  cap: 5000,
  days: 4,
  lines: [
    { id: "surgeon", label: "Surgeon", billed: 92000, rule: "share" },
    { id: "theatre", label: "Operating theatre", billed: 58000, rule: "share" },
    { id: "tests", label: "Tests and scans", billed: 38200, rule: "share" },
    { id: "anaesthetist", label: "Anaesthetist", billed: 21000, rule: "share" },
    { id: "nursing", label: "Nursing", billed: 14000, rule: "share" },
    { id: "visits", label: "Doctor’s visits", billed: 12000, rule: "share" },
    { id: "consumables", label: "Gloves, masks, kits", billed: 9800, rule: "never" },
  ] satisfies BillLine[],
};
