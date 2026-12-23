"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { PageCurl, Palette, Vec } from "./curl";
import { clause } from "./sample";

/**
 * The first sheet.
 *
 * The insurer's original lies over the reader's own copy, with each clause
 * directly above the answer it becomes. Scrolling, dragging or pressing the
 * button lifts it. The page is complete without any of that: headline, actions
 * and answers are plain HTML in reading order, and the original is an ordinary
 * element that WebGL takes over only once it can draw it better.
 */

/** Each row pairs an answer with the clauses printed on top of it. */
const ROWS: { cite: string; also: string[]; answer: React.ReactNode }[] = [
  {
    cite: "1.2",
    also: ["1.3"],
    answer: (
      <>
        Your room is covered up to <b>₹5,000 a day.</b>
      </>
    ),
  },
  {
    cite: "1.4",
    also: ["1.5", "1.6"],
    answer: (
      <>
        Go over that, and they cut <b>the surgeon, the theatre and the nursing</b> too.
      </>
    ),
  },
  {
    cite: "5.3",
    also: ["5.4", "5.5", "5.6"],
    answer: (
      <>
        Rushed in? Tell them within <b>24 hours.</b>
      </>
    ),
  },
];

/** Where the corner rests, measured from the corner it was lifted from. The
    flat version in landing.css folds along the same crease. */
const REST = { desk: { x: 262, y: -292 }, phone: { x: 150, y: 116 } };

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Give a little past the limit, then hold. */
const strain = (over: number, room = 44) => (over * room * 0.55) / (room + 0.55 * over);

/**
 * Scroll to progress, with near-stops where an answer has just come clear.
 * Each stop is a bump in how much scrolling a step of progress costs; the
 * table is the running total, read backwards.
 */
function dwell(stops: number[], width = 0.055, weight = 2.2) {
  const N = 240;
  const total: number[] = [0];
  for (let i = 1; i <= N; i++) {
    const e = (i - 0.5) / N;
    const cost = stops.reduce((sum, c) => sum + weight * Math.exp(-(((e - c) / width) ** 2)), 1);
    total.push(total[i - 1] + cost);
  }
  return (s: number) => {
    const want = clamp(s) * total[N];
    let lo = 0;
    let hi = N;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (total[mid] <= want) lo = mid;
      else hi = mid;
    }
    return (lo + (want - total[lo]) / (total[hi] - total[lo] || 1)) / N;
  };
}
const easeDesk = dwell([0.33, 0.66]);
const easePhone = dwell([0.3, 0.6, 0.9]);

export function Hero({
  onSample,
  going,
  onOwn,
}: {
  onSample: () => void;
  going: boolean;
  onOwn: () => void;
}) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const curl = useRef<PageCurl | null>(null);

  /** Set by the button or a drag; scrolling is in charge while it is null. */
  const manual = useRef<boolean | null>(null);
  const [up, setUp] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const refresh = useRef<(fast?: boolean) => void>(() => {});

  const setManual = useCallback((v: boolean | null) => {
    manual.current = v;
    refresh.current();
  }, []);

  useEffect(() => {
    const els = { track: track.current!, stage: stage.current!, side: side.current!, face: face.current! };
    const wide = matchMedia("(min-width: 1024px)");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let hint = 0;
    let gone = false;

    const progress = () => {
      const vh = window.innerHeight;
      if (wide.matches) {
        const top = parseFloat(getComputedStyle(els.stage).top) || 0;
        const room = els.track.offsetHeight - els.stage.offsetHeight;
        return room > 0 ? clamp((top - els.track.getBoundingClientRect().top) / room) : 0;
      }
      const top = els.side.getBoundingClientRect().top;
      const from = Math.min(top + window.scrollY, vh * 0.8);
      return clamp((from - top) / (from - vh * 0.16));
    };

    /** Where the corner belongs at a given progress, 0 resting to 1 lifted. */
    const pose = (s: number): Vec => {
      const w = els.face.offsetWidth;
      const h = els.face.offsetHeight;
      if (wide.matches) {
        const e = easeDesk(s);
        return {
          x: mix(REST.desk.x, 0, e) + Math.sin(Math.PI * e) * w * 0.34 + hint * 22,
          y: mix(REST.desk.y, -2 * h - 60, e) - hint * 26,
        };
      }
      const e = easePhone(s);
      const reach = 2 * (w * 0.3 + h * 0.954) + 90;
      return {
        x: mix(REST.phone.x, reach * 0.3, e),
        y: mix(REST.phone.y, reach * 0.954, e),
      };
    };

    const update = (fast = false) => {
      const s = progress();
      const lifted = manual.current ?? s > 0.45;
      setUp(lifted);
      const c = curl.current;
      if (!c) return;
      if (manual.current !== null) c.moveTo(pose(manual.current ? 1 : 0), 0.75);
      else c.moveTo(pose(s), fast ? 0.16 : 0.5);
    };
    refresh.current = update;

    const onScroll = () => update(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    update();

    // Once the reader has moved on, the sheet is back under scroll's control.
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) curl.current?.resume();
      else {
        manual.current = null;
        curl.current?.pause();
      }
    });
    watch.observe(els.stage);

    const cleanups: (() => void)[] = [
      () => window.removeEventListener("scroll", onScroll),
      () => watch.disconnect(),
    ];

    const start = async () => {
      // High-contrast mode picks its own colours; a drawn sheet can't follow them.
      if (still.matches || matchMedia("(forced-colors: active)").matches || !canvas.current) return;
      const { PageCurl, printSheet, readColour } = await import("./curl");
      if (gone || !canvas.current) return;

      const palette = (): Palette => {
        const cs = getComputedStyle(els.face);
        const night = document.documentElement.dataset.theme === "dark";
        return {
          paper: readColour(cs.backgroundColor),
          carbon: readColour(cs.getPropertyValue("--carbon")),
          lit: readColour(cs.getPropertyValue("--carbon-lit")),
          shadow: night ? [0.05, 0, 0.04] : [0.3, 0.02, 0.2],
          night,
        };
      };

      const cv = canvas.current;
      const c = PageCurl.create(cv, palette());
      if (!c) return;
      curl.current = c;

      let first = true;
      const lay = () => {
        const st = els.stage.getBoundingClientRect();
        const fc = els.face.getBoundingClientRect();
        // On a phone only the sheet's own stretch of the page needs covering,
        // plus room above for the corner to stand up in.
        const top = wide.matches ? 0 : Math.max(0, fc.top - st.top - 150);
        const height = wide.matches ? st.height : st.height - top;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (st.width * height * dpr * dpr > 5_200_000) dpr = Math.sqrt(5_200_000 / (st.width * height));
        cv.style.top = `${top}px`;
        cv.style.height = `${height}px`;
        const at = c.offset;
        c.layout(
          { w: st.width, h: height, dpr },
          { x: fc.left - st.left, y: fc.top - st.top - top, w: fc.width, h: fc.height },
          wide.matches ? "bl" : "tl",
          wide.matches ? 78 : 44,
        );
        c.print(printSheet(els.face, dpr), palette());
        if (first) c.jump(pose(progress()));
        else c.jump(at);
        update();
        if (first) {
          first = false;
          c.onDraw = () => {
            c.onDraw = null;
            setDrawn(true);
            // A draught gets under the corner: it is loose, and it moves.
            if (progress() < 0.02) c.nudge(wide.matches ? { x: 620, y: -760 } : { x: 420, y: 360 });
          };
        }
      };
      lay();

      let queued = 0;
      const relay = () => {
        cancelAnimationFrame(queued);
        queued = requestAnimationFrame(lay);
      };
      const size = new ResizeObserver(relay);
      size.observe(els.stage);
      size.observe(els.face);
      const theme = new MutationObserver(relay);
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      /* ---- taking hold of it ---- */
      let grab: { id: number; from: Vec; at: Vec; live: boolean; trail: { t: number; p: Vec }[] } | null = null;
      const target = els.side;
      const limit = (o: Vec): Vec => {
        if (!wide.matches) return { x: Math.max(0, o.x), y: Math.max(0, o.y) };
        const h = els.face.offsetHeight;
        const x = Math.max(0, o.x);
        const y = Math.min(0, o.y);
        // It is still bound along the top, so the corner cannot go further
        // from the binding than the sheet is long.
        const d = Math.hypot(x, h + y);
        if (d <= h) return { x, y };
        const k = (h + strain(d - h)) / d;
        return { x: x * k, y: (h + y) * k - h };
      };
      const down = (e: PointerEvent) => {
        if (e.button !== 0 || grab || !(e.target as Element).closest("[data-grab]")) return;
        grab = { id: e.pointerId, from: { x: e.clientX, y: e.clientY }, at: c.offset, live: false, trail: [] };
      };
      const move = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return;
        const d = { x: e.clientX - grab.from.x, y: e.clientY - grab.from.y };
        if (!grab.live) {
          if (Math.hypot(d.x, d.y) < 5) return;
          grab.live = true;
          target.setPointerCapture(e.pointerId);
          target.dataset.held = "true";
          c.hold();
        }
        const p = limit({ x: grab.at.x + d.x, y: grab.at.y + d.y });
        c.drag(p);
        grab.trail.push({ t: e.timeStamp, p });
        while (grab.trail.length > 2 && e.timeStamp - grab.trail[0].t > 90) grab.trail.shift();
      };
      const end = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return;
        const { live, trail } = grab;
        grab = null;
        delete target.dataset.held;
        if (!live) return;
        const a = trail[0];
        const b = trail[trail.length - 1];
        const dt = a && b ? (b.t - a.t) / 1000 : 0;
        const v = dt > 0.008 ? { x: (b.p.x - a.p.x) / dt, y: (b.p.y - a.p.y) / dt } : { x: 0, y: 0 };
        // Judge by where the throw would land, not where the hand let go.
        const land = { x: c.offset.x + v.x * 0.22, y: c.offset.y + v.y * 0.22 };
        const full = pose(1);
        const gone = Math.hypot(land.x, land.y) > Math.hypot(full.x, full.y) * 0.4;
        c.release(v);
        setManual(gone ? true : progress() > 0.45 ? false : null);
      };
      const enter = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || manual.current !== null) return;
        hint = 1;
        update();
      };
      const leave = () => {
        if (!hint) return;
        hint = 0;
        if (!grab) update();
      };
      target.addEventListener("pointerdown", down);
      target.addEventListener("pointermove", move);
      target.addEventListener("pointerup", end);
      target.addEventListener("pointercancel", end);
      target.addEventListener("pointerenter", enter);
      target.addEventListener("pointerleave", leave);

      const lost = (e: Event) => {
        e.preventDefault();
        setDrawn(false);
        curl.current = null;
      };
      cv.addEventListener("webglcontextlost", lost);

      cleanups.push(() => {
        cv.removeEventListener("webglcontextlost", lost);
        cancelAnimationFrame(queued);
        size.disconnect();
        theme.disconnect();
        target.removeEventListener("pointerdown", down);
        target.removeEventListener("pointermove", move);
        target.removeEventListener("pointerup", end);
        target.removeEventListener("pointercancel", end);
        target.removeEventListener("pointerenter", enter);
        target.removeEventListener("pointerleave", leave);
        c.pause();
        curl.current = null;
      });
    };
    void start();

    return () => {
      gone = true;
      cleanups.forEach((f) => f());
    };
  }, [setManual]);

  return (
    <section ref={track} data-sheet="pink" className="hero">
      <div ref={stage} className="hero-stage" data-drawn={drawn}>
        <div className="hero-head">
          {/* Real spaces between the lines: this is one sentence. */}
          <h1 className="hero-title">
            <span>Nobody should</span> <span>have to decode</span> <span>a policy at 3am.</span>
          </h1>
          <p className="mt-6 max-w-[50ch] text-lg text-ink-2 lg:mt-7">
            Hospitality reads your health cover, answers the questions that come
            up at admission in plain language, and shows you the exact line
            every answer came from.
          </p>
          <div className="hero-ask mt-7 flex flex-col gap-3 whitespace-nowrap sm:flex-row sm:flex-wrap sm:items-center">
            <Button tear size="lg" loading={going} onClick={onSample}>
              See it read a real policy
            </Button>
            <Button size="lg" variant="line" onClick={onOwn}>
              Use my own policy
            </Button>
          </div>
          <p className="mt-4 text-sm text-ink-2">
            No sign-up, and nothing is stored. The sample policy is made up.
          </p>
        </div>

        <ul className="hero-key" aria-label="What each paper means">
          {(
            [
              ["white", "Their words"],
              ["pink", "What they mean"],
              ["yellow", "What it costs"],
              ["green", "What to do"],
            ] as const
          ).map(([sheet, text]) => (
            <li key={sheet} className="flex items-center gap-2.5">
              <span data-sheet={sheet} className="block h-6 w-[18px] border-[1.5px] border-ink" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>

        <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />

        <div ref={side} className="hero-side" data-up={up}>
          <ul className="hero-rows hero-answers">
            {ROWS.map((r) => (
              <li key={r.cite}>
                <p>{r.answer}</p>
                <span className="slip mt-3" data-sheet="white">
                  Clause {r.cite}
                </span>
              </li>
            ))}
          </ul>

          <div ref={face} data-sheet="white" data-grab className="hero-face print" aria-hidden="true">
            <p className="hero-running">Sampoorna Suraksha, Family Floater Health Insurance Policy</p>
            <div className="hero-rows">
              {ROWS.map((r) => (
                <div key={r.cite} data-clip>
                  {[r.cite, ...r.also].map((n) => {
                    const c = clause(n);
                    return (
                      <p key={n}>
                        <b>{c.number}</b> {c.text}
                      </p>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <Flap />

          <button
            type="button"
            className="hero-lift btn bg-press px-4 text-sm text-press-fg"
            onClick={() => setManual(!up)}
          >
            {up ? "Put the fine print back" : "Lift the fine print"}
          </button>
        </div>
      </div>
      <noscript>
        <style>{`.hero-face,.hero-flap,.hero-lift{display:none!important}`}</style>
      </noscript>
    </section>
  );
}

/** The turned-over corner, for when WebGL is not drawing it. */
function Flap() {
  return (
    <>
      <svg className="hero-flap hero-flap-desk" viewBox="0 0 294 293" aria-hidden="true">
        <defs>
          <linearGradient id="flap-desk" gradientUnits="userSpaceOnUse" x1="131" y1="147" x2="262" y2="1">
            <stop offset="0" stopColor="#0d0f55" />
            <stop offset="0.16" stopColor="#8ea0ff" />
            <stop offset="0.34" stopColor="#2a30b4" />
            <stop offset="1" stopColor="#20259a" />
          </linearGradient>
        </defs>
        <path d="M294 293 0 29 262 1Z" fill="url(#flap-desk)" />
      </svg>
      <svg className="hero-flap hero-flap-phone" viewBox="0 0 150 155" aria-hidden="true">
        <defs>
          <linearGradient id="flap-phone" gradientUnits="userSpaceOnUse" x1="75" y1="58" x2="150" y2="116">
            <stop offset="0" stopColor="#0d0f55" />
            <stop offset="0.18" stopColor="#8ea0ff" />
            <stop offset="0.36" stopColor="#2a30b4" />
            <stop offset="1" stopColor="#20259a" />
          </linearGradient>
        </defs>
        <path d="M120 0 0 155 150 116Z" fill="url(#flap-phone)" />
      </svg>
    </>
  );
}
