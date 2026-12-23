/**
 * Draws the share image's lettering as outlines.
 *
 * The image renderer in next/og can't read woff2 or vary a font's width, and
 * the headline depends on both. So the words are drawn here, from the copy of
 * Anek that next/font has already fetched, and saved as path data.
 *
 *   npm run build && node scripts/og-lettering.mjs
 *
 * Only needed when the words or the typeface change.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const fontkit = require("next/dist/compiled/@next/font/dist/fontkit/index.js");
const create = fontkit.default ?? fontkit.create ?? fontkit;

const media = join(root, ".next/static/media");
const file = readdirSync(media)
  .filter((f) => f.endsWith(".woff2"))
  .find((f) => {
    const font = create(readFileSync(join(media, f)));
    return /^Anek Latin/.test(font.familyName) && font.variationAxes?.wdth && font.hasGlyphForCodePoint(65);
  });
if (!file) throw new Error("Anek Latin isn’t in .next/static/media. Build the site first.");
const data = readFileSync(join(media, file));
const plain = create(data);
plain.layout("A");

/**
 * Anek at one weight and width, laid out as one line. fontkit's getVariation
 * can't reopen a woff2, so the axes are set on a fresh copy, which spaces the
 * letters, and each letter's outline is moved by the font's own deltas here.
 */
function set(text, settings) {
  const font = create(data);
  font.variationCoords = font.fvar.axis.map((a) => settings[a.axisTag.trim()] ?? a.defaultValue);
  font._transformedGlyphs = plain._transformedGlyphs.slice();
  // Before the layout below, because fontkit keeps the first outline it draws.
  for (const id of new Set(plain.layout(text).glyphs.map((g) => g.id))) {
    const glyph = plain._transformedGlyphs[id];
    if (glyph.numberOfContours < 0) throw new Error(`"${text}" needs a composite glyph, which this can't vary`);
    if (!glyph.points?.length) continue;
    const Point = glyph.points[0].constructor;
    const points = glyph.points.map((p) => p.copy());
    // The four phantom points only carry spacing, which HVAR already supplies.
    const phantom = Array.from({ length: 4 }, () => new Point(false, true, 0, 0));
    font._variationProcessor.transformPoints(id, [...points, ...phantom]);
    font._transformedGlyphs[id] = { ...glyph, points };
  }
  const { glyphs, positions } = font.layout(text);
  return { glyphs, positions, unitsPerEm: font.unitsPerEm };
}

const round = (n) => String(Math.round(n * 10) / 10);

/** One line of type, its baseline on y = 0. */
function draw(text, size, { wght, wdth = 100, track = 0 }) {
  const { glyphs, positions, unitsPerEm } = set(text, { wght, wdth });
  const k = size / unitsPerEm;
  let x = 0;
  let d = "";
  glyphs.forEach((g, i) => {
    const p = positions[i];
    for (const { command, args } of g.path.commands) {
      const letter = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }[command];
      const at = args.map((v, n) => round(n % 2 ? -(v + p.yOffset) * k : (v + p.xOffset) * k + x));
      d += letter + at.join(" ");
    }
    x += p.xAdvance * k + track * size;
  });
  return { d, width: Math.round((x - track * size) * 10) / 10 };
}

/** The same line, its letters made narrower or wider until it fits. */
function fit(text, size, measure, opts) {
  let lo = 75;
  let hi = 125;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (draw(text, size, { ...opts, wdth: mid }).width > measure) hi = mid;
    else lo = mid;
  }
  return draw(text, size, { ...opts, wdth: lo });
}

const headline = { wght: 800, track: -0.032 };
const LETTERING = {
  name: draw("Hospitality", 42, { wght: 780, track: -0.03 }),
  line1: fit("Nobody should", 110, 704, headline),
  line2: fit("have to decode", 110, 704, headline),
  line3: fit("a policy at 3am.", 110, 704, headline),
  sub1: draw("Your health cover in plain language,", 33, { wght: 520 }),
  sub2: draw("every answer linked to its clause.", 33, { wght: 520 }),
  clause: draw("1.4", 40, { wght: 760, wdth: 80 }),
  stamp: draw("TRUE COPY", 46, { wght: 800, wdth: 86, track: 0.055 }),
};

const body = Object.entries(LETTERING)
  .map(([k, v]) => `  ${k}: {\n    width: ${v.width},\n    d: "${v.d}",\n  },`)
  .join("\n");
writeFileSync(
  join(root, "lib/ogLettering.ts"),
  `/**
 * The share image's words, as outlines of Anek Latin (Ek Type, SIL Open Font
 * License). Written by scripts/og-lettering.mjs; edit the words there.
 */
export const LETTERING = {
${body}
} as const;
`,
);
for (const [k, v] of Object.entries(LETTERING)) console.log(k.padEnd(7), String(v.width).padStart(7), `${v.d.length} chars`);
