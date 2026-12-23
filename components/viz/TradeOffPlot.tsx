"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { HospitalMatch, NormalizedPolicy } from "@/lib/types";
import { inr } from "@/lib/format";

/**
 * The trade-off, on graph paper.
 *
 * The trade-off in a hospital choice is two-dimensional: how far you travel
 * against how much you end up paying. A ranked list flattens that into one
 * number. Plotting it puts the cheap-and-close corner on one screen, and what
 * it costs to leave it.
 *
 * Form: scatter. Network state is a STATE, so it wears the reserved status
 * trio, and never colour alone: each state also has its own shape and a
 * labelled entry in the key. The surface is always white bond, the one the
 * trio was validated on.
 *
 * The chart is drawn one unit to one pixel at whatever width it is given, so
 * its lettering stays readable on a phone. Pointing anywhere picks the nearest
 * mark and rules it off to both axes; the line underneath spells it out. The
 * ranked list below the chart is its table view.
 */

type Band = "good" | "warn" | "bad";
type Shape = "circle" | "square" | "triangle";

const BAND: Record<Band, { label: string; color: string; shape: Shape }> = {
  good: { label: "In network, cashless", color: "var(--viz-good)", shape: "circle" },
  warn: { label: "Reimbursed, you pay first", color: "var(--viz-warn)", shape: "square" },
  bad: { label: "Nothing payable here", color: "var(--viz-bad)", shape: "triangle" },
};

function bandFor(m: HospitalMatch, policy: NormalizedPolicy): Band {
  if (m.inNetwork && m.cashless) return "good";
  if (m.inNetwork || policy.reimbursement.outOfNetworkAllowed) return "warn";
  return "bad";
}

/** ₹0 / ₹48k / ₹1.5L: Indian grouping, short enough for an axis tick. */
function compactInr(n: number): string {
  if (n >= 100000) {
    const l = n / 100000;
    return `₹${l % 1 === 0 ? l.toFixed(0) : l.toFixed(1)}L`;
  }
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
}

/** Clean step at or above `max / count`. */
function stepFor(max: number, count: number): number {
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? mag * 10;
}
const range = (max: number, step: number) =>
  Array.from({ length: Math.floor(max / step + 0.001) + 1 }, (_, i) => +(i * step).toFixed(6));

const PAD = { top: 34, right: 14, bottom: 50, left: 56 };

export function TradeOffPlot({
  matches,
  policy,
  selectedId,
  onSelect,
}: {
  matches: HospitalMatch[];
  policy: NormalizedPolicy;
  selectedId?: string | null;
  onSelect?: (hospitalId: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const points = useMemo(
    () =>
      matches
        .filter((m) => m.estimate)
        .map((m) => ({
          id: m.hospital.id,
          name: m.hospital.name,
          area: m.hospital.area,
          x: m.distanceKm,
          y: m.estimate!.patientPays,
          room: m.bestRoom?.room.category ?? null,
          band: bandFor(m, policy),
          rank: matches.indexOf(m) + 1,
        })),
    [matches, policy],
  );

  if (!points.length) return null;

  const W = width || 720;
  const H = Math.round(Math.min(470, Math.max(350, W * 0.6)));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const xMax = Math.max(2, ...points.map((p) => p.x)) * 1.08;
  const yMax = Math.max(1, ...points.map((p) => p.y)) * 1.08;
  const xStep = stepFor(xMax, W < 520 ? 4 : 7);
  const yStep = stepFor(yMax, 5);
  const sx = (v: number) => PAD.left + (v / xMax) * plotW;
  const sy = (v: number) => PAD.top + plotH - (v / yMax) * plotH;
  const bottom = PAD.top + plotH;

  // Nothing pointed at: read off the one you chose, else the cheapest.
  const best = points.reduce((a, b) => (b.y < a.y ? b : a), points[0]);
  const chosen = points.find((p) => p.id === selectedId);
  const read = points.find((p) => p.id === active) ?? chosen ?? best;
  const bandsPresent = (["good", "warn", "bad"] as Band[]).filter((b) => points.some((p) => p.band === b));

  const nearest = (e: React.PointerEvent | React.MouseEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const k = W / r.width;
    const x = (e.clientX - r.left) * k;
    const y = (e.clientY - r.top) * k;
    let hit: string | null = null;
    let least = 44;
    for (const p of points) {
      const d = Math.hypot(sx(p.x) - x, sy(p.y) - y);
      if (d < least) {
        least = d;
        hit = p.id;
      }
    }
    return hit;
  };

  return (
    <figure className="m-0">
      <figcaption className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-1.5">
        {bandsPresent.map((b) => (
          <span key={b} className="inline-flex items-center gap-2 text-sm font-medium">
            <svg viewBox="0 0 18 18" className="size-[18px]" aria-hidden="true">
              <Mark shape={BAND[b].shape} x={9} y={9} color={BAND[b].color} />
            </svg>
            {BAND[b].label}
          </span>
        ))}
      </figcaption>

      <div ref={box}>
        <svg
          ref={svg}
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full touch-manipulation select-none"
          role="group"
          aria-roledescription="scatter plot"
          aria-label={`Distance against what you pay, for ${points.length} hospitals. Lowest cost: ${best.name} at ${inr(best.y)} and ${best.x} kilometres.`}
          onPointerMove={(e) => setActive(nearest(e))}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setActive(null);
          }}
          onClick={(e) => {
            const id = nearest(e);
            if (!id) return;
            // A mouse has already been shown the reading; a finger has not, so
            // its first tap reads and the button below moves on.
            if (matchMedia("(hover: hover)").matches) onSelect?.(id);
            else setActive(id);
          }}
        >
          {/* Graph paper: five fine squares to every printed one. */}
          <g stroke="var(--rule)" strokeWidth="1" shapeRendering="crispEdges">
            {range(xMax, xStep / 5).map((t) => (
              <line key={`mx${t}`} x1={sx(t)} x2={sx(t)} y1={PAD.top} y2={bottom} opacity="0.28" />
            ))}
            {range(yMax, yStep / 5).map((t) => (
              <line key={`my${t}`} x1={PAD.left} x2={W - PAD.right} y1={sy(t)} y2={sy(t)} opacity="0.28" />
            ))}
            {range(xMax, xStep).map((t) => (
              <line key={`x${t}`} x1={sx(t)} x2={sx(t)} y1={PAD.top} y2={bottom} opacity="0.8" />
            ))}
            {range(yMax, yStep).map((t) => (
              <line key={`y${t}`} x1={PAD.left} x2={W - PAD.right} y1={sy(t)} y2={sy(t)} opacity="0.8" />
            ))}
          </g>
          <path d={`M${PAD.left} ${PAD.top}V${bottom}H${W - PAD.right}`} fill="none" stroke="var(--ink)" strokeWidth="2" />

          <g className="tnum" fontSize="13" fontWeight="560" fill="var(--ink-2)">
            {range(yMax, yStep).map((t) => (
              <text key={t} x={PAD.left - 9} y={sy(t)} textAnchor="end" dominantBaseline="middle">
                {compactInr(t)}
              </text>
            ))}
            {range(xMax, xStep).map((t) => (
              <text key={t} x={sx(t)} y={bottom + 19} textAnchor="middle">
                {t}
              </text>
            ))}
          </g>
          <g fontSize="14" fontWeight="700" fill="var(--ink)">
            <text x={0} y={16}>
              You pay
            </text>
            <text x={W - PAD.right} y={H - 6} textAnchor="end">
              Distance from you, km
            </text>
          </g>

          {/* Ruled off to both axes, the way you read a graph by hand. */}
          <path
            d={`M${PAD.left} ${sy(read.y)}H${sx(read.x)}V${bottom}`}
            fill="none"
            stroke="var(--pen)"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          {points.map((p) => (
            <Mark
              key={p.id}
              shape={BAND[p.band].shape}
              x={sx(p.x)}
              y={sy(p.y)}
              color={BAND[p.band].color}
              big={p.id === read.id}
            />
          ))}
          {chosen && (
            <ellipse
              cx={sx(chosen.x)}
              cy={sy(chosen.y)}
              rx="18"
              ry="15"
              transform={`rotate(-14 ${sx(chosen.x)} ${sy(chosen.y)})`}
              fill="none"
              stroke="var(--pen)"
              strokeWidth="2.5"
            />
          )}

          {/* One stop per hospital for the keyboard and for screen readers. */}
          {points.map((p) => (
            <circle
              key={p.id}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r="14"
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${p.name}, ${p.area}. ${inr(p.y)} out of pocket, ${p.x} km away. ${BAND[p.band].label}.`}
              className="cursor-pointer"
              onFocus={() => setActive(p.id)}
              onBlur={() => setActive((a) => (a === p.id ? null : a))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect?.(p.id);
                }
              }}
            />
          ))}
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y-[1.5px] border-ink py-4">
        <div className="min-w-0 flex-1 basis-[260px]">
          <p className="text-lg leading-snug font-bold">
            {read.name}
            {read.id === best.id && <span className="font-medium text-ink-2">, least to pay</span>}
          </p>
          <p className="tnum mt-0.5 text-base text-ink-2">
            <strong className="text-ink">{inr(read.y)}</strong> to pay, {read.x} km away, ranked {read.rank}
            {read.room && `, ${read.room}`}
          </p>
        </div>
        <Button variant="line" size="sm" onClick={() => onSelect?.(read.id)}>
          Choose it and see the bill
        </Button>
      </div>
    </figure>
  );
}

/** Composite encoding: shape carries the state alongside hue. */
function Mark({
  shape,
  x,
  y,
  color,
  big = false,
}: {
  shape: Shape;
  x: number;
  y: number;
  color: string;
  big?: boolean;
}) {
  const s = big ? 8.5 : 6.5;
  // A 2px ring in the paper's colour keeps overlapping marks apart.
  const common = { fill: color, stroke: "var(--paper)", strokeWidth: 2 };
  if (shape === "circle") return <circle cx={x} cy={y} r={s} {...common} />;
  if (shape === "square")
    return <rect x={x - s + 0.6} y={y - s + 0.6} width={s * 2 - 1.2} height={s * 2 - 1.2} {...common} />;
  const h = s * 1.2;
  return <polygon points={`${x},${y - h} ${x + h},${y + h * 0.78} ${x - h},${y + h * 0.78}`} {...common} />;
}
