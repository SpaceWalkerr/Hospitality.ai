"use client";

import Link from "next/link";
import { AI_PROVIDER } from "@/lib/legal";
import { PenTick } from "./ui/Marks";

/**
 * Consent before anyone's own document is read.
 *
 * India's Digital Personal Data Protection Act asks for consent that is
 * informed and given by a clear affirmative act, so this is an unticked box
 * that says plainly where the text goes — including that, in Live mode, it
 * leaves our servers for an AI provider. The server refuses to read a
 * document without it (see lib/legal.ts), so the box cannot be skipped.
 *
 * Draft wording: to be confirmed by a lawyer before launch.
 */
export function Consent({
  checked,
  onChange,
  demo,
  id = "consent",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  demo: boolean;
  id?: string;
}) {
  return (
    <div className="border-[1.5px] border-rule-2 p-4">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3.5">
        <span className="relative mt-0.5 block size-6 shrink-0">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="peer absolute inset-0 z-[1] size-6 cursor-pointer appearance-none border-[1.5px] border-ink bg-blank"
          />
          <PenTick className="pointer-events-none absolute -top-[9px] -left-[1px] z-[2] size-[34px] text-pen" />
        </span>
        <span className="text-sm text-ink-2">
          I agree that Hospitality may read this document to explain my cover.{" "}
          {demo
            ? "In this preview it is not sent to any AI service."
            : `To read it, the text is sent to our AI provider, ${AI_PROVIDER}.`}{" "}
          Hospitality does not store it, and it is cleared when I close this tab.
          I am the policyholder, or helping them with their permission, and I am
          18 or older.
        </span>
      </label>
      <p className="mt-2 pl-[38px] text-sm font-semibold">
        <Link href="/privacy" className="underline decoration-rule-2 hover:decoration-ink">
          Privacy notice
        </Link>
        <span className="px-2 text-ink-3" aria-hidden="true">/</span>
        <Link href="/terms" className="underline decoration-rule-2 hover:decoration-ink">
          Terms of use
        </Link>
      </p>
    </div>
  );
}
