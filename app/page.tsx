"use client";

import { useCallback, useState } from "react";
import "./landing.css";
import { AppShell } from "@/components/AppShell";
import { usePageTurn } from "@/components/PageTurn";
import { ButtonLink } from "@/components/ui";
import { BillToy } from "@/components/landing/BillToy";
import { Boundaries } from "@/components/landing/Boundaries";
import { Deadlines } from "@/components/landing/Deadlines";
import { Hero } from "@/components/landing/Hero";
import { Start, type Begin, type Tab } from "@/components/landing/Start";
import { TrueCopy } from "@/components/landing/TrueCopy";
import { SAMPLE } from "@/components/landing/sample";
import { useStore } from "@/lib/store";

/** Starts a fresh session from a document and turns to the coverage sheet. */
function useBegin(): Begin {
  const turn = usePageTurn();
  const { update } = useStore();
  return useCallback(
    (text, name, origin, sampleId, consent) => {
      update({
        source: { text, name, origin },
        sampleId: sampleId ?? null,
        consent: consent ?? null,
        policy: null,
        points: [],
        brief: "",
        matches: [],
        comparison: "",
        guidance: {},
        visited: ["admission"],
        done: [],
        stage: "admission",
        chosen: null,
      });
      turn("/coverage");
    },
    [turn, update],
  );
}

export default function Landing() {
  const begin = useBegin();
  const [tab, setTab] = useState<Tab>("sample");
  const [going, setGoing] = useState(false);

  const openOwn = () => {
    setTab("paste");
    document.getElementById("start")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <AppShell sheet="pink">
      <Resume />
      <Hero
        going={going}
        onSample={() => {
          setGoing(true);
          begin(SAMPLE.text, SAMPLE.label, "sample", SAMPLE.id);
        }}
        onOwn={openOwn}
      />
      <div id="how-it-works" className="scroll-mt-[var(--chrome-h)]">
        <BillToy />
        <Deadlines />
      </div>
      <TrueCopy />
      <Boundaries />
      <Start tab={tab} setTab={setTab} begin={begin} />
    </AppShell>
  );
}

/** A slip clipped to the top of the book for someone coming back. */
function Resume() {
  const { session, hydrated } = useStore();
  if (!hydrated || !session.policy) return null;
  const next = session.chosen ? "/journey" : "/hospitals";
  return (
    <div data-sheet="white" className="relative z-[5] shadow-[var(--lift)]">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <p className="text-base">
          <strong>Welcome back.</strong>{" "}
          <span className="text-ink-2">You were reading {session.policy.planName}.</span>
        </p>
        <ButtonLink href={next} size="sm" tear>
          Pick up where you left off
        </ButtonLink>
      </div>
    </div>
  );
}
