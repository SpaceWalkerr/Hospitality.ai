/**
 * Citation verification.
 *
 * The model is asked for a verbatim quote plus line numbers. We do not trust
 * either: every citation is re-checked against the source document on the
 * server, and the result is stamped onto the citation so the UI can visibly
 * distinguish a verified clause from one we could not locate.
 *
 * It is plain text handling with no secrets in it, so it sits outside
 * lib/services. The landing page runs this same code on a quote you can edit.
 */

export type LineIndexedDoc = {
  raw: string;
  lines: string[];
  /** Whitespace/punctuation-normalized document text. */
  norm: string;
  /** norm[i] came from this 1-indexed source line. */
  lineOf: Int32Array;
};

function normalizeChar(ch: string): string {
  switch (ch) {
    case "‘":
    case "’":
      return "'";
    case "“":
    case "”":
      return '"';
    case "–":
    case "—":
    case "−":
      return "-";
    case " ":
      return " ";
    default:
      return ch;
  }
}

/** Builds the normalized text plus a char→line map used for locating quotes. */
export function indexDocument(raw: string): LineIndexedDoc {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  let norm = "";
  const lineOf: number[] = [];
  let lastWasSpace = true;

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    for (const rawCh of line) {
      const ch = normalizeChar(rawCh).toLowerCase();
      if (/\s/.test(ch)) {
        if (!lastWasSpace) {
          norm += " ";
          lineOf.push(lineNo);
          lastWasSpace = true;
        }
        continue;
      }
      norm += ch;
      lineOf.push(lineNo);
      lastWasSpace = false;
    }
    // Treat a newline as a space so quotes may span wrapped lines.
    if (!lastWasSpace) {
      norm += " ";
      lineOf.push(lineNo);
      lastWasSpace = true;
    }
  });

  return { raw, lines, norm, lineOf: Int32Array.from(lineOf) };
}

function normalizeQuote(q: string): string {
  let out = "";
  let lastWasSpace = true;
  for (const rawCh of q) {
    const ch = normalizeChar(rawCh).toLowerCase();
    if (/\s/.test(ch)) {
      if (!lastWasSpace) {
        out += " ";
        lastWasSpace = true;
      }
      continue;
    }
    out += ch;
    lastWasSpace = false;
  }
  return out.trim();
}

function tokens(s: string): string[] {
  return s.split(/[^a-z0-9%₹.]+/i).filter((t) => t.length > 2);
}

/** Jaccard similarity over word tokens — cheap and good enough for a re-check. */
function similarity(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  let hit = 0;
  const seen = new Set<string>();
  for (const t of a) {
    if (seen.has(t)) continue;
    seen.add(t);
    if (setB.has(t)) hit++;
  }
  return hit / Math.max(seen.size, 1);
}

export type Verified = {
  verification: "exact" | "fuzzy" | "unverified";
  resolvedLineStart?: number;
  resolvedLineEnd?: number;
};

/**
 * Locate a quote in the source document.
 *
 * Tries a verbatim (normalized) substring match first. Failing that, slides a
 * window of lines sized to the quote and keeps the best token-overlap match
 * above a confidence floor. Anything below the floor is reported as
 * unverified rather than silently accepted.
 */
export function verifyQuote(doc: LineIndexedDoc, quote: string): Verified {
  const q = normalizeQuote(quote);
  if (q.length < 8) return { verification: "unverified" };

  const at = doc.norm.indexOf(q);
  if (at >= 0) {
    return {
      verification: "exact",
      resolvedLineStart: doc.lineOf[at],
      resolvedLineEnd: doc.lineOf[Math.min(at + q.length - 1, doc.lineOf.length - 1)],
    };
  }

  // Fuzzy: slide a line window and score token overlap.
  const qTokens = tokens(q);
  const approxLines = Math.max(1, Math.ceil(q.length / 68));
  const windowSize = Math.min(doc.lines.length, approxLines + 2);

  let best = { score: 0, start: 0, end: 0 };
  for (let i = 0; i + 1 <= doc.lines.length; i++) {
    const end = Math.min(doc.lines.length, i + windowSize);
    const chunk = normalizeQuote(doc.lines.slice(i, end).join(" "));
    const score = similarity(qTokens, tokens(chunk));
    if (score > best.score) best = { score, start: i + 1, end };
    if (score === 1) break;
  }

  if (best.score >= 0.62) {
    return {
      verification: "fuzzy",
      resolvedLineStart: best.start,
      resolvedLineEnd: best.end,
    };
  }
  return { verification: "unverified" };
}
