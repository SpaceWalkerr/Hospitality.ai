"use client";

import { useEffect, useRef, useState } from "react";
import { Close } from "./Icons";

/**
 * Modal surfaces: a centred Modal and a responsive Sheet (slides up on
 * phones, in from the right from 640px). `sheet` picks which paper it is: the
 * insurer's original is white, our own slips take the colour of the page.
 *
 * Both handle the parts that are easy to forget: focus moves into the dialog
 * on open, Tab is trapped inside it, Escape closes it, focus returns to
 * whatever opened it, and the page behind stops scrolling. They stay mounted
 * through the exit transition so closing animates too.
 */

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function useDialog(open: boolean, onClose: () => void) {
  const panel = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), 380);
    return () => clearTimeout(t);
  }, [open]);

  // Runs once the panel is actually in the DOM: on first open the dialog
  // mounts one render after `open` flips, so keying on `open` alone would
  // look for focus targets that don't exist yet.
  useEffect(() => {
    if (!open || !mounted) return;
    const opener = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => {
      const first = panel.current?.querySelector<HTMLElement>("[data-autofocus]") ??
        panel.current?.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? panel.current)?.focus({ preventScroll: true });
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const nodes = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (n) => n.offsetParent !== null,
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, mounted]);

  return { panel, mounted };
}

function Backdrop({ shown, onClick }: { shown: boolean; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      aria-hidden="true"
      className="absolute inset-0 bg-[#0a0b2b]/55 transition-opacity duration-200"
      style={{ opacity: shown ? 1 : 0 }}
    />
  );
}

export function Sheet({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
}) {
  const { panel, mounted } = useDialog(open, onClose);
  const [shown, setShown] = useState(false);

  // One frame at the closed position before sliding in, so opening animates.
  useEffect(() => {
    if (!mounted) return;
    const r = requestAnimationFrame(() => setShown(open));
    return () => cancelAnimationFrame(r);
  }, [open, mounted]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50" style={{ pointerEvents: open ? "auto" : "none" }}>
      <Backdrop shown={shown} onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-sheet="white"
        className={`absolute right-0 bottom-0 flex max-h-[90dvh] w-full flex-col shadow-[var(--drop)] transition-transform duration-[380ms] ease-[var(--ease-drawer)] focus:outline-none sm:top-0 sm:h-full sm:max-h-none sm:w-[min(620px,92vw)] ${
          shown ? "translate-x-0 translate-y-0" : "translate-y-[102%] sm:translate-x-[102%] sm:translate-y-0"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { panel, mounted } = useDialog(open, onClose);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    const r = requestAnimationFrame(() => setShown(open));
    return () => cancelAnimationFrame(r);
  }, [open, mounted]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6" style={{ pointerEvents: open ? "auto" : "none" }}>
      <Backdrop shown={shown} onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        data-sheet="white"
        className={`relative w-full max-w-lg p-6 shadow-[var(--drop)] transition-[opacity,transform] duration-[260ms] ease-[var(--ease-out)] focus:outline-none sm:p-8 ${
          shown ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-[0.97] opacity-0"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="modal-title" className="text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center text-ink-2 hover:text-ink"
          >
            <Close className="size-5" />
          </button>
        </div>
        {description && <p className="mt-3 text-base text-ink-2">{description}</p>}
        {children && <div className="mt-4">{children}</div>}
        {footer && <div className="mt-7 flex flex-wrap justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
}
