import { SAMPLE_POLICIES } from "@/lib/data/samplePolicies";
import { reflow } from "@/lib/reflow";

/** The bundled sample every figure on the landing page is taken from. */
export const SAMPLE = SAMPLE_POLICIES[0];

const paragraphs = reflow(SAMPLE.text);

/**
 * The wording of one numbered clause, straight from the sample document, so
 * the page can never quote a policy that says something else.
 */
export function clause(number: string): { number: string; text: string } {
  const p = paragraphs.find((x) => x.lines[0].text.trimStart().startsWith(`${number} `));
  if (!p) throw new Error(`The sample policy has no clause ${number}`);
  const whole = p.lines.map((l) => l.text.trim()).join(" ");
  return { number, text: whole.slice(number.length).trim() };
}
