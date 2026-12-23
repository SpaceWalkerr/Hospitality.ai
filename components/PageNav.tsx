"use client";

import { useEffect, useRef, useState } from "react";

/**
 * In-page section navigation for long screens. Sticks under the header,
 * scrolls horizontally on phones, and highlights the section in view.
 */
export function SectionNav({
  sections,
  label = "On this page",
  className = "",
}: {
  sections: { id: string; label: string }[];
  label?: string;
  className?: string;
}) {
  const [active, setActive] = useState(sections[0]?.id);
  const listRef = useRef<HTMLUListElement>(null);
  // While a nav jump is in flight, scroll-spy stands down so the chosen
  // chip doesn't flicker through every section the page scrolls past.
  const jumping = useRef(false);
  const key = sections.map((s) => s.id).join("|");

  // Active = the last section whose top has passed under the sticky chrome.
  // Deterministic on every scroll position, including jumps and the very end
  // of the page, which an IntersectionObserver band gets wrong.
  useEffect(() => {
    // Seven getBoundingClientRect calls per scroll event is cheap enough that
    // throttling buys nothing, and an rAF throttle stalls in background tabs.
    const measure = () => {
      if (jumping.current) return;
      const chrome = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--chrome-h"),
      ) || 94;
      // A section counts as current once its top passes this line: just under the
      // sticky chrome, or 35% down the viewport, whichever is lower.
      const line = Math.max(chrome + 80, window.innerHeight * 0.35);
      let current = sections[0]?.id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = sections[sections.length - 1]?.id;
      setActive(current);
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Keep the active chip visible in the horizontal scroller.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    const list = listRef.current;
    if (!el || !list) return;
    const left = el.offsetLeft - list.clientWidth / 2 + el.clientWidth / 2;
    list.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  /**
   * Jump to a section. Content above can still be growing (the brief streams
   * in), which would leave a native anchor jump short of its target, so the
   * position is re-checked once scrolling settles and corrected if it drifted.
   */
  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    history.replaceState(null, "", `#${id}`);
    setActive(id);
    jumping.current = true;

    const offset = () =>
      (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--chrome-h")) || 94) + 64;
    const go = (behavior: ScrollBehavior) =>
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset(), behavior });

    go("smooth");
    let settled = 0;
    const settle = () => {
      window.removeEventListener("scrollend", settle);
      clearTimeout(settled);
      if (Math.abs(el.getBoundingClientRect().top - offset()) > 8) go("instant");
      el.focus({ preventScroll: true });
      requestAnimationFrame(() => (jumping.current = false));
      window.setTimeout(() => (jumping.current = false), 120);
    };
    window.addEventListener("scrollend", settle);
    // Fallback for browsers without scrollend.
    settled = window.setTimeout(settle, 1200);
  };

  return (
    <nav
      data-print="hide"
      aria-label={label}
      className={`sticky top-[var(--chrome-h)] z-30 border-y-[1.5px] border-rule-2 bg-paper ${className}`}
    >
      <ul ref={listRef} className="wrap no-scrollbar relative flex overflow-x-auto [&>li:first-child]:-ml-3 md:max-lg:[&>li:first-child]:-ml-2.5">
        {sections.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                data-id={s.id}
                onClick={(e) => jump(e, s.id)}
                aria-current={on ? "location" : undefined}
                className={`relative inline-flex min-h-12 items-center px-3 text-sm whitespace-nowrap md:max-lg:px-2.5 no-underline transition-colors ${
                  on ? "font-extrabold text-ink" : "font-medium text-ink-2 hover:text-ink"
                }`}
              >
                <span className="grid">
                  <span className="col-start-1 row-start-1">{s.label}</span>
                  <span className="invisible col-start-1 row-start-1 font-extrabold" aria-hidden="true">
                    {s.label}
                  </span>
                </span>
                {on && <span className="absolute inset-x-3 bottom-0 h-[4px] bg-ink md:max-lg:inset-x-2.5" aria-hidden="true" />}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * A bar that carries the screen's next step once the reader has scrolled
 * past the top. It hides again once `hideWhen` (usually the in-page CTA at
 * the bottom) has been reached, so the same action is never shown twice.
 */
export function StickyNext({
  showAfter,
  hideWhen,
  children,
}: {
  showAfter: string;
  hideWhen?: string;
  children: React.ReactNode;
}) {
  const [past, setPast] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const start = document.getElementById(showAfter);
    const end = hideWhen ? document.getElementById(hideWhen) : null;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === start) setPast(!e.isIntersecting && e.boundingClientRect.top < 0);
        if (e.target === end) setAtEnd(e.isIntersecting || e.boundingClientRect.top < 0);
      }
    });
    if (start) io.observe(start);
    if (end) io.observe(end);
    return () => io.disconnect();
  }, [showAfter, hideWhen]);

  const shown = past && !atEnd;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[calc(74px+env(safe-area-inset-bottom))] z-30 px-3 transition-[opacity,transform] duration-[260ms] ease-[var(--ease-out)] md:bottom-6 ${
        shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
      }`}
      inert={!shown}
    >
      <div
        data-sheet="white"
        className="pointer-events-auto mx-auto flex max-w-2xl items-center justify-between gap-4 py-2.5 pr-2.5 pl-5 shadow-[var(--drop)]"
      >
        {children}
      </div>
    </div>
  );
}
