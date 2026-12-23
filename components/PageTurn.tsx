"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { flushSync } from "react-dom";

/**
 * Turning the page.
 *
 * Moving on tears the finished sheet off its binding and the next colour is
 * already underneath, so the reader feels one book rather than four screens.
 * It is built on the View Transitions API: the browser holds a picture of the
 * old sheet while the router commits the new one, and globals.css animates
 * the picture. Where the API is missing, or motion is reduced, or the tab is
 * hidden, this is an ordinary navigation.
 */

type Direction = "on" | "back";

/** Resolves the running transition once the new route has committed. */
let settle: (() => void) | null = null;

/** Longest the old sheet may be held waiting for the new one. */
const HOLD_MS = 450;

function canTurn() {
  return (
    typeof document.startViewTransition === "function" &&
    document.visibilityState === "visible" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function play(kind: Direction | "leaf" | "leaf-back", commit: () => void | Promise<void>) {
  const root = document.documentElement;
  root.dataset.turn = kind;
  const t = document.startViewTransition(commit);
  // A transition skipped by the browser rejects `ready`; nothing to do.
  t.ready.catch(() => {});
  t.finished.catch(() => {}).finally(() => {
    if (root.dataset.turn === kind) {
      delete root.dataset.turn;
      delete root.dataset.bare;
    }
  });
}

/** Returns a function that navigates by tearing the sheet off. */
export function usePageTurn() {
  const router = useRouter();
  return useCallback(
    (href: string, direction: Direction = "on") => {
      // A smooth scroll still running would carry on into the next sheet.
      window.scrollTo({ top: window.scrollY, behavior: "instant" });
      if (!canTurn()) {
        router.push(href);
        return;
      }
      play(
        direction,
        () =>
          new Promise<void>((resolve) => {
            const done = () => {
              clearTimeout(timer);
              settle = null;
              resolve();
            };
            const timer = setTimeout(done, HOLD_MS);
            settle = done;
            router.push(href);
          }),
      );
    },
    [router],
  );
}

/**
 * Tears one leaf (.leaf-top) off its pad instead of turning the whole page, or
 * lays it back. Only the leaf that moves carries the transition name: it then
 * leaves from, or arrives at, its own place, whatever the page scrolls to.
 */
export function tearLeaf(commit: () => void, direction: Direction = "on") {
  if (!canTurn()) {
    commit();
    return;
  }
  const root = document.documentElement;
  const away = direction === "on";
  if (!away) root.dataset.bare = "";
  play(away ? "leaf" : "leaf-back", () => {
    if (away) root.dataset.bare = "";
    else delete root.dataset.bare;
    flushSync(commit);
  });
}

/** Mounted once in the root layout. */
export function PageTurnListener() {
  const pathname = usePathname();
  useEffect(() => {
    settle?.();
  }, [pathname]);
  return null;
}
