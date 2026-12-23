/**
 * The marks people make on a form: a ballpoint ring, a tick, a cross, and
 * the rubber stamps an office adds. Each one is a state in this product, so
 * each always travels with words.
 */

export type Tone = "good" | "watch" | "stop" | "pen" | "neutral";

const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  watch: "text-watch",
  stop: "text-stop",
  pen: "text-pen",
  neutral: "text-ink-2",
};
const TONE_VAR: Record<Tone, string> = {
  good: "var(--good)",
  watch: "var(--watch)",
  stop: "var(--stop)",
  pen: "var(--pen)",
  neutral: "var(--ink-2)",
};

/**
 * A verdict. Rubber-stamped, slightly crooked, unevenly inked. Reserve it for
 * a decision or a checked fact; ordinary facts are a Tag.
 */
export function Stamp({
  tone = "stop",
  children,
  className = "text-sm",
  tilt = -4,
  double = false,
  land = false,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  tilt?: number;
  double?: boolean;
  /** Plays the stamp coming down. Key the element to replay it. */
  land?: boolean;
}) {
  return (
    <span
      className={`stamp ${land ? "animate-stamp" : ""} ${className}`}
      data-double={double || undefined}
      style={{ ["--tone" as string]: TONE_VAR[tone], ["--tilt" as string]: `${tilt}deg` }}
    >
      {children}
    </span>
  );
}

/** A dater: every deadline carries its count. */
export function DateStamp({
  count,
  unit,
  tone = "stop",
  tilt = -5,
  className = "",
}: {
  count: string;
  unit: string;
  tone?: Tone;
  tilt?: number;
  className?: string;
}) {
  return (
    <span
      className={`stamp text-center text-sm ${className}`}
      data-double
      style={{ ["--tone" as string]: TONE_VAR[tone], ["--tilt" as string]: `${tilt}deg` }}
    >
      <span className="block text-[2.75em] leading-[0.92] tracking-[-0.03em]">{count}</span>{" "}
      <span className="block">{unit}</span>
    </span>
  );
}

/** A small printed box: a plain fact about the thing it sits beside. */
export function Tag({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1.5 border-[1.5px] border-current px-1.5 text-label leading-none font-semibold whitespace-nowrap ${TONE_TEXT[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Drawn round the option a reader picks. Parent needs position:relative. */
export function PenRing({ tight = false }: { tight?: boolean }) {
  return (
    <svg className="pen-ring" data-tight={tight || undefined} viewBox="0 0 100 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path
        d="M30 5.5C12 7 2.5 13 2.6 21.2 2.8 31 22 37.4 51 37c28.5-.4 46.8-7.3 46.3-17.3C96.8 9.6 76 3 47 3.4 33 3.6 21.5 6 14.8 9.4"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** A pen tick. Drawn when data-on, or when an ancestor is pressed/checked. */
export function PenTick({ on, className = "size-5" }: { on?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`tick ${className}`}
      data-on={on === undefined ? undefined : on}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 13.2C6 14.6 7.6 16.8 9 20.2 11.6 12.4 15.5 6.8 21.8 2.6"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PenCross({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M4.5 4.2C9.5 8.6 14.6 14 19.6 20.4M19.8 3.8C14.8 8.4 9.4 14.2 4.6 20.6"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The box a tick goes in. */
export function TickBox({ on, className = "" }: { on: boolean; className?: string }) {
  return (
    <span className={`relative inline-block size-[18px] shrink-0 border-[1.5px] border-current ${className}`} aria-hidden="true">
      <PenTick on={on} className="absolute -top-[7px] -left-[1px] size-[25px] text-pen" />
    </span>
  );
}
