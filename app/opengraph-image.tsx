import { ImageResponse } from "next/og";
import { LETTERING } from "@/lib/ogLettering";

/** The link preview shown when the site is shared: the open bill book. */
export const alt = "Hospitality: nobody should have to decode a policy at 3am. Your health cover in plain language, every answer linked to its clause.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#14165c";
const TAPE = "#17196b";
const RED = "#a60c26";

/** Lines of the insurer's print: [y, width]. The marked ones are highlighted. */
const PRINT: [number, number, boolean?][] = [
  [88, 262],
  [112, 292],
  [136, 210],
  [178, 292, true],
  [202, 276, true],
  [226, 168, true],
  [268, 292],
  [292, 244],
  [316, 292],
  [340, 262],
  [364, 292],
  [388, 120],
  [430, 292],
  [454, 270],
  [478, 292],
];

export default function OpengraphImage() {
  const L = LETTERING;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: "#ffbdd0" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630">
          {/* The sheets beneath, then the original on top. */}
          <g transform="translate(842 146) rotate(9)">
            <rect x="8" y="10" width="420" height="620" fill="#0f1146" opacity="0.13" />
            <rect width="420" height="620" fill="#b0ebc4" />
          </g>
          <g transform="translate(834 150) rotate(5)">
            <rect x="8" y="10" width="420" height="620" fill="#0f1146" opacity="0.13" />
            <rect width="420" height="620" fill="#ffe76b" />
          </g>
          <g transform="translate(826 156) rotate(1.4)">
            <rect x="8" y="10" width="420" height="620" fill="#0f1146" opacity="0.15" />
            <rect width="420" height="620" fill="#fcfcff" />
            <path d={L.clause.d} transform="translate(30 208)" fill={RED} />
            {PRINT.map(([y, w, marked]) =>
              marked ? <rect key={`m${y}`} x="90" y={y - 9} width={w + 14} height="25" fill="#ffe45c" /> : null,
            )}
            {PRINT.map(([y, w]) => (
              <rect key={y} x="97" y={y} width={w} height="7" fill="#404c83" />
            ))}
            <g transform="translate(64 372) rotate(-8)">
              <rect width="306" height="82" rx="4" fill="#fcfcff" stroke={RED} strokeWidth="5" />
              <rect x="7" y="7" width="292" height="68" rx="2" fill="none" stroke={RED} strokeWidth="1.8" />
              <path d={L.stamp.d} transform={`translate(${(306 - L.stamp.width) / 2} 57)`} fill={RED} />
            </g>
          </g>

          {/* The binding every sheet hangs from. */}
          <rect y="96" width="1200" height="7" fill="#0f1146" opacity="0.16" />
          <rect width="1200" height="96" fill={TAPE} />
          {Array.from({ length: 48 }, (_, i) => (
            <rect key={i} x={i * 26} y="82" width="17" height="3" fill="#a5b0d8" />
          ))}
          <g transform="translate(64 19) scale(1.36)" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="square">
            <path d="M3.8 29V16a12.2 12.2 0 0 1 24.4 0v13" />
            <path d="M11.4 29v-7.6a4.6 4.6 0 0 1 9.2 0V29" />
            <circle cx="16" cy="12" r="2.4" fill="#fff" stroke="none" />
          </g>
          <path d={L.name.d} transform="translate(122 58)" fill="#fff" />

          <path d={L.line1.d} transform="translate(64 246)" fill={INK} />
          <path d={L.line2.d} transform="translate(64 344)" fill={INK} />
          <path d={L.line3.d} transform="translate(64 442)" fill={INK} />
          <path d={L.sub1.d} transform="translate(66 526)" fill="#262868" />
          <path d={L.sub2.d} transform="translate(66 570)" fill="#262868" />
        </svg>
      </div>
    ),
    size,
  );
}
