import { test as base, expect, type Page } from "@playwright/test";

/**
 * Every test gets its own client address. The API is rate limited per client
 * (middleware.ts), and a parallel suite all arriving from 127.0.0.1 would
 * share one budget and trip it — which is the limiter working, not a bug.
 * The rate-limit spec exercises the limits deliberately.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({ extraHTTPHeaders }, use, testInfo) => {
    const seed = `${testInfo.testId}:${testInfo.repeatEachIndex}:${testInfo.retry}`;
    let h = 0;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const ip = `10.${(h >>> 16) & 255}.${(h >>> 8) & 255}.${h & 255}`;
    await use({ ...extraHTTPHeaders, "x-forwarded-for": ip });
  },
});

export const PLAN = /Sampoorna Suraksha/;

/**
 * Starts a session the way a first-time visitor does: the hero's primary
 * button, which opens the Meridian sample and lands on the coverage screen.
 * Session state lives in sessionStorage, so later page.goto calls in the same
 * test keep it.
 */
export async function startWithSample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /See it read a real policy/ }).first().click();
  await expect(page).toHaveURL(/\/coverage$/);
  await expect(page.getByRole("heading", { level: 1, name: PLAN })).toBeVisible();
}

/** Starts a session and chooses the top-ranked hospital. */
export async function startWithHospital(page: Page) {
  await startWithSample(page);
  await page.goto("/hospitals");
  const top = page.locator("#top-match");
  await expect(top.getByRole("heading", { level: 2 })).toBeVisible();
  await top.getByRole("button", { name: "Choose this hospital" }).click();
  await expect(top.getByRole("button", { name: "Selected" })).toBeVisible();
}

/**
 * Stops the browser's clock half an hour before or after the policy runs out:
 * midnight in India at the end of its last day. The day comes from the open
 * session, so moving the samples' dates on needs no change here. Load a page
 * afterwards to see it at that time.
 */
export async function clockAtEndOfCover(page: Page, side: "before" | "after"): Promise<string> {
  const lastDay: string = await page.evaluate(
    () => JSON.parse(sessionStorage.getItem("hospitality.session.v1")!).policy.validTo,
  );
  const midnight = Date.parse(`${lastDay}T24:00:00+05:30`);
  await page.clock.setFixedTime(midnight + (side === "after" ? 30 : -30) * 60_000);
  return lastDay;
}

/**
 * Fails if the page scrolls sideways — the most common mobile layout bug.
 * Measured with every stamp held at the start of its landing, when it's
 * largest: a page that only overflows for a moment still flashes a scroll bar.
 */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    const stamps = [...document.querySelectorAll<HTMLElement>(".animate-stamp")];
    for (const stamp of stamps) {
      stamp.style.animation = "stamp 1s both paused";
      // The browser picks up a landing that has already played where it left off.
      for (const landing of stamp.getAnimations()) landing.currentTime = 0;
    }
    const over = root.scrollWidth - root.clientWidth;
    for (const stamp of stamps) {
      stamp.style.animation = "";
      for (const landing of stamp.getAnimations()) landing.finish();
    }
    return over;
  });
  expect(overflow, "page should not scroll horizontally").toBeLessThanOrEqual(0);
}
