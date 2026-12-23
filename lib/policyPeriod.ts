import type { Citation } from "./types";

/**
 * Has this policy run out?
 *
 * Worked out in code, because the model that reads the document doesn't know
 * today's date. Of the two mistakes, telling a family with cover that they
 * have none is the worse. So a policy counts as ended only from the day after
 * its last one, by India's clock, and only when the end date can be read
 * without guessing. Runs in the browser.
 */

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = `(${MONTHS.join("|")})[a-z]*`;

/** How policies here print a date, and the order of its parts. Digits alone are always day first. */
const FORMS: [form: RegExp, order: string][] = [
  // 2027-03-13
  [/(?<!\d)(\d{4})-(\d\d)-(\d\d)(?!\d)/g, "ymd"],
  // 13/03/2027, 13.03.27
  [/(?<!\d)(\d\d?)\s?[/.-]\s?(\d\d?)\s?[/.-]\s?(\d{4}|\d\d)(?!\d)/g, "dmy"],
  // 13 March 2027, 13th March, 2027, 13-Mar-27
  [new RegExp(`(?<!\\d)(\\d\\d?)(?:st|nd|rd|th)?[\\s.-]*${MONTH}[\\s.,-]*(\\d{4}|\\d\\d)(?!\\d)`, "g"), "dmy"],
  // March 13, 2027
  [new RegExp(`\\b${MONTH}[\\s.]+(\\d\\d?)(?:st|nd|rd|th)?[\\s,]+(\\d{4})(?!\\d)`, "g"), "mdy"],
];

/** What can stand beside an end date without changing which day it is. */
const BESIDE =
  /\b(?:valid|expir(?:y|es)|date|to|up ?to|till|until|on|of|the|midnight|(?:\d\d?:\d\d|\d{4}|\d\d) ?(?:hrs|hours|am|pm|midnight|noon)|\d\d?:\d\d)\b|[\s.,;:()/–—-]/g;

/** The dates in a piece of text, as YYYY-MM-DD, and the words left around them. */
function readDates(text: string): { dates: string[]; rest: string } {
  const dates: string[] = [];
  let rest = text.toLowerCase();
  for (const [form, order] of FORMS) {
    rest = rest.replace(form, (printed: string, ...parts: string[]) => {
      const [y, m, d] = ["y", "m", "d"].map((part) => parts[order.indexOf(part)]);
      const month = MONTHS.indexOf(m) + 1 || Number(m);
      const day = `${y.padStart(4, "20")}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`;
      // 31 June, or a 13th month, is not a day to act on.
      const real = new Date(`${day}T00:00:00Z`);
      if (Number.isNaN(real.getTime()) || !real.toISOString().startsWith(day)) return printed;
      dates.push(day);
      return " ";
    });
  }
  return { dates, rest };
}

/**
 * The dates a field gives, in order, or none if they aren't plain: "12 months
 * from 14 March 2026" has a date in it, but it isn't the end.
 */
function plainDates(printed: string | null): string[] {
  const { dates, rest } = readDates(printed ?? "");
  return rest.replace(BESIDE, "") ? [] : dates.sort();
}

/** The policy's last day, once it has gone by. Null while cover runs, or if that can't be told. */
export function endedOn(validTo: string | null, now = Date.now()): string | null {
  const last = plainDates(validTo).at(-1);
  const todayInIndia = new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
  return last && last < todayInIndia ? last : null;
}

/**
 * The line of the document that prints the policy's last day, or null if none
 * does. Null too if that day isn't after the first one: the start of a policy
 * is printed as plainly as its end, and one was taken for the other.
 */
export function citeEnd(source: string, day: string, validFrom: string | null): Citation | null {
  const [start] = plainDates(validFrom);
  if (start && day <= start) return null;

  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  // Line by line, then in pairs, for a date the page width cut in two.
  for (const span of [1, 2]) {
    const text = (i: number) => lines.slice(i, i + span).join(" ");
    const at = lines.findIndex((_, i) => readDates(text(i)).dates.includes(day));
    if (at >= 0) {
      return {
        clause: "Policy period",
        quote: text(at).trim(),
        lineStart: at + 1,
        lineEnd: at + span,
        verification: "exact",
      };
    }
  }
  return null;
}
