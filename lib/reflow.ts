/**
 * Puts hard-wrapped policy text back into paragraphs for reading.
 *
 * Policy documents arrive as lines cut at a fixed width. Shown as they are,
 * every line wraps again on a phone and the page turns to confetti. This joins
 * lines that were only broken by the column width, and leaves every line that
 * was deliberately short (addresses, schedules, headings) alone.
 *
 * Line numbers survive, because citations point at them: nothing is reworded,
 * reordered or dropped.
 */

export type DocLine = { n: number; text: string };
export type DocParagraph = { lines: DocLine[]; heading: boolean };

/** Starts something new even when the line before it ran to full width. */
const STARTS_NEW =
  /^\s*(?:\d+(?:\.\d+)*[.)]?\s|[-•*–]\s|\(?[a-z0-9]{1,3}\)\s|(?:SECTION|ANNEXURE|CLAUSE|PART|SCHEDULE)\b|[A-Z][A-Z0-9 .,/&()-]{3,}:)/;

/** A heading: no lower case, and at least one word. */
const IS_HEADING = /^[^a-z]*[A-Z]{3}[^a-z]*$/;

export function reflow(raw: string): DocParagraph[] {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const lengths = lines
    .map((l) => l.trimEnd().length)
    .filter((n) => n > 20)
    .sort((a, b) => a - b);
  // The column the document was wrapped to: nearly every full line ends near it.
  const width = lengths.length ? lengths[Math.floor(lengths.length * 0.9)] : 0;
  const wrapped = width >= 45 && width <= 130;

  const out: DocParagraph[] = [];
  let open: DocParagraph | null = null;
  let previous = "";

  lines.forEach((text, i) => {
    const line = { n: i + 1, text };
    if (!text.trim()) {
      open = null;
      previous = "";
      return;
    }
    const continues =
      open !== null &&
      wrapped &&
      previous.trimEnd().length >= width * 0.72 &&
      !STARTS_NEW.test(text) &&
      !IS_HEADING.test(previous);
    if (continues && open) {
      (open as DocParagraph).lines.push(line);
    } else {
      open = { lines: [line], heading: IS_HEADING.test(text) };
      out.push(open);
    }
    previous = text;
  });
  return out;
}
