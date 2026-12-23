"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Close } from "./Icons";
import { PenTick } from "./Marks";

/**
 * Toasts: a slip of paper confirming that an action landed.
 *
 * One polite live region, newest at the bottom, at most three on screen.
 * An action (usually "Undo") extends the timeout so there is time to reach
 * it. Never used for anything the reader must not miss — those are inline.
 */

type Tone = "success" | "info" | "error";
type ToastInput = {
  title: string;
  description?: string;
  tone?: Tone;
  action?: { label: string; onClick: () => void };
  duration?: number;
};
type ToastItem = ToastInput & { id: number };

const Ctx = createContext<((t: ToastInput) => void) | null>(null);

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((xs) => xs.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (t: ToastInput) => {
      const id = ++seq.current;
      setItems((xs) => [...xs.slice(-2), { ...t, id }]);
      const ms = t.duration ?? (t.action ? 7000 : 3800);
      timers.current.set(id, setTimeout(() => dismiss(id), ms));
    },
    [dismiss],
  );

  const value = useMemo(() => push, [push]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 md:right-6 md:bottom-6 md:left-auto md:items-end md:px-0"
      >
        {items.map((t) => (
          <Toast key={t.id} item={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </Ctx.Provider>
  );
}

function Toast({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const tone = item.tone ?? "success";
  return (
    <div
      data-sheet="white"
      className="animate-slip pointer-events-auto flex w-full max-w-md items-start gap-3 py-3.5 pr-2 pl-4 shadow-[var(--drop)] md:w-[400px]"
    >
      {tone === "success" && <PenTick on className="-mt-1 size-6 shrink-0 text-pen" />}
      <div className="min-w-0 flex-1">
        <p className={`text-base font-bold ${tone === "error" ? "text-stop" : ""}`}>{item.title}</p>
        {item.description && <p className="mt-0.5 text-sm text-ink-2">{item.description}</p>}
      </div>
      {item.action && (
        <button
          type="button"
          onClick={() => {
            item.action!.onClick();
            onClose();
          }}
          className="min-h-10 shrink-0 px-2 pointer-coarse:min-h-11 text-sm font-bold text-ink underline decoration-rule-2 hover:decoration-ink"
        >
          {item.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="flex size-10 shrink-0 pointer-coarse:size-11 items-center justify-center text-ink-2 hover:text-ink"
      >
        <Close className="size-4" />
      </button>
    </div>
  );
}
