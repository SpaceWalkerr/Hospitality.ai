"use client";

import { useRef, useState } from "react";
import { Consent } from "@/components/Consent";
import { Button, ErrorNote, PenTick, Segmented, TabPanel } from "@/components/ui";
import { ArrowRight, Upload } from "@/components/ui/Icons";
import { SAMPLE_POLICIES } from "@/lib/data/samplePolicies";
import { CONSENT_VERSION } from "@/lib/legal";
import { useStore } from "@/lib/store";

export type Tab = "sample" | "paste" | "upload";
export type Origin = "sample" | "paste" | "pdf";
export type Begin = (text: string, name: string, origin: Origin, sampleId?: string, consent?: string) => void;

const MIN_CHARS = 200;

/** Why you might pick each sample: the first-time visitor's missing context. */
const SAMPLE_HINT: Record<string, string> = {
  meridian: "Best first look",
  pmjay: "Government scheme",
  ridgeway: "Co-pay & deductible",
};

/** The next blank set in the book: white on top, the three copies under it. */
export function Start({ tab, setTab, begin }: { tab: Tab; setTab: (t: Tab) => void; begin: Begin }) {
  return (
    <section id="start" data-sheet="board" className="fleck scroll-mt-[var(--chrome-h)]">
      <div className="wrap grid gap-x-16 gap-y-12 py-20 lg:grid-cols-[5fr_7fr] lg:py-28 [&>*]:min-w-0">
        <div className="lg:sticky lg:top-[calc(var(--chrome-h)+40px)] lg:self-start">
          <h2 className="text-4xl">Read your cover before you’re at the desk.</h2>
          <p className="mt-6 max-w-[44ch] text-lg text-ink-2">
            Start with one of three sample policies: a family floater, a
            government scheme and an employer’s cover. Or bring your own. A
            schedule, a certificate of insurance or a scheme letter all work.
          </p>
          <p className="mt-5 max-w-[44ch] text-base text-ink-2">
            Never stored by Hospitality. Your session lives only in this browser
            tab, and you can delete it at any time.
          </p>
        </div>

        <div className="blank-set">
          <div data-sheet="white" className="relative shadow-[var(--drop)]">
            <Form tab={tab} setTab={setTab} begin={begin} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Form({ tab, setTab, begin }: { tab: Tab; setTab: (t: Tab) => void; begin: Begin }) {
  const { config } = useStore();
  const [pasted, setPasted] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const prefix = "start";

  const chars = pasted.trim().length;
  const pasteError =
    touched && chars > 0 && chars < MIN_CHARS
      ? `Paste at least ${MIN_CHARS} characters so there is something to read: ${MIN_CHARS - chars} to go.`
      : null;

  const onUpload = async (file: File) => {
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setError("That doesn’t look like a PDF. Choose a .pdf file, or paste the text instead.");
      return;
    }
    if (!agreed) {
      setError("Tick the box above to confirm you agree to how your document is used.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("consent", CONSENT_VERSION);
      const res = await fetch("/api/policy/extract", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "That file could not be read.");
      begin(data.text, data.name, "pdf", undefined, CONSENT_VERSION);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That file could not be read.");
      setBusy(false);
    }
  };

  return (
    <>
      <div className="border-b-[1.5px] border-ink px-2 py-3.5 sm:px-6">
        <Segmented
          as="tabs"
          idPrefix={prefix}
          className="max-sm:justify-between max-sm:gap-x-0 max-[380px]:[&_button]:text-sm"
          label="How to add your policy"
          value={tab}
          onChange={(t) => {
            setTab(t);
            setError(null);
          }}
          options={[
            ["sample", "Use a sample"],
            ["paste", "Paste text"],
            ["upload", "Upload PDF"],
          ]}
        />
      </div>

      <div className={tab === "sample" ? "" : "p-5 sm:p-8"}>
        {tab === "sample" && (
          <TabPanel id="sample" prefix={prefix}>
            <ul>
              {SAMPLE_POLICIES.map((s) => (
                <li key={s.id} className="border-b-[1.5px] border-rule-2 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => begin(s.text, s.label, "sample", s.id)}
                    className="tear-row group flex w-full items-stretch text-left"
                  >
                    <span className="min-w-0 flex-1 px-5 py-5 sm:px-8 sm:py-6">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1 sm:flex-nowrap">
                        <span className="text-xl font-extrabold tracking-[-0.015em]">{s.label}</span>
                        <span className="pen shrink-0 text-[21px]">{SAMPLE_HINT[s.id] ?? s.tag}</span>
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-ink-2">{s.insurer}</span>
                      <span className="mt-2.5 block max-w-[58ch] text-base text-ink-2">{s.blurb}</span>
                    </span>
                    <span className="tear-row-stub" aria-hidden="true">
                      <ArrowRight className="size-5" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </TabPanel>
        )}

        {tab === "paste" && (
          <TabPanel id="paste" prefix={prefix} className="space-y-5">
            <Consent id="consent-paste" checked={agreed} onChange={setAgreed} demo={config?.demo ?? true} />
            <div>
              <label htmlFor="paste-input" className="mb-2 block text-base font-bold">
                Policy text
              </label>
              <textarea
                id="paste-input"
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                onBlur={() => setTouched(true)}
                rows={9}
                aria-invalid={pasteError ? true : undefined}
                aria-describedby="paste-help"
                placeholder="Paste the text of your policy schedule, certificate of insurance, or entitlement letter…"
                className="field print resize-y text-[17px] leading-[1.5]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span id="paste-help" className={`text-sm ${pasteError ? "font-bold text-stop" : "font-medium text-ink-2"}`}>
                {pasteError ?? (
                  <>
                    <span className="tnum">{chars.toLocaleString()}</span> characters
                    {chars >= MIN_CHARS && (
                      <span className="ml-3 inline-flex items-center gap-1 font-bold text-good">
                        <PenTick on className="size-4 text-pen" />
                        <span>Ready</span>
                      </span>
                    )}
                  </>
                )}
              </span>
              <Button
                tear
                disabled={chars < MIN_CHARS || !agreed}
                title={!agreed ? "Tick the box above to continue" : undefined}
                onClick={() => begin(pasted, "Pasted policy text", "paste", undefined, CONSENT_VERSION)}
              >
                Read this policy
              </Button>
            </div>
          </TabPanel>
        )}

        {tab === "upload" && (
          <TabPanel id="upload" prefix={prefix} className="space-y-5">
            <Consent id="consent-upload" checked={agreed} onChange={setAgreed} demo={config?.demo ?? true} />
            <button
              type="button"
              disabled={busy || !agreed}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void onUpload(f);
              }}
              className={`flex w-full flex-col items-center gap-2.5 border-2 border-dashed px-4 py-12 text-center transition-colors disabled:cursor-not-allowed ${
                dragging ? "border-pen bg-sunk" : "border-rule-2 enabled:hover:border-ink enabled:hover:bg-sunk"
              }`}
            >
              {busy ? (
                <>
                  <span className="feeding h-3 w-44" aria-hidden="true" />
                  <span className="text-lg font-bold" role="status">
                    Reading the file…
                  </span>
                </>
              ) : (
                <>
                  <Upload className="size-8" />
                  <span className="text-lg font-bold">
                    {dragging ? "Drop it here" : "Choose a PDF or drag it here"}
                  </span>
                  <span className="text-sm text-ink-2">
                    {agreed
                      ? "Text-based PDFs up to 12 MB. Scanned images won’t read."
                      : "Tick the box above first."}
                  </span>
                </>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onUpload(f);
                e.target.value = "";
              }}
            />
          </TabPanel>
        )}

        {error && (
          <div className="mt-4">
            <ErrorNote message={error} />
          </div>
        )}

        {config?.demo && tab !== "sample" && (
          <p className="mt-5 border-t border-rule pt-4 text-sm font-medium text-watch">
            This is a preview: reading your own document is not switched on yet.
            You can try everything with the three sample policies.
          </p>
        )}
      </div>
    </>
  );
}
