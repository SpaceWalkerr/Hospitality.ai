import { expect, type Page } from "@playwright/test";
import { formatDate } from "../lib/format";
import { citeEnd, endedOn } from "../lib/policyPeriod";
import {
  clockAtEndOfCover,
  expectNoHorizontalOverflow,
  startWithHospital,
  startWithSample,
  test,
} from "./helpers";

/* ------------------------------------------------------------------ */
/* Reading the end date. Calling live cover expired is the worse       */
/* mistake, so anything unclear has to come back as "can't tell".      */
/* ------------------------------------------------------------------ */

test.describe("End date logic", () => {
  // Pure logic: no browser involved, so once is enough.
  test.skip(({ isMobile }) => isMobile, "runs on the desktop project only");

  test("however it's printed, the last day counts and the next one doesn't", () => {
    for (const printed of [
      "2027-03-13",
      "13/03/2027",
      "13.03.27",
      "13-Mar-2027",
      "13th March, 2027",
      "March 13, 2027",
      "midnight of 13 March 2027",
      "23:59 hrs on 13/03/2027",
      "Valid up to 13/03/2027 (11:59 pm)",
      "14/03/2026 to 13/03/2027",
      "14/03/2026 – 13/03/2027",
    ]) {
      expect.soft(endedOn(printed, Date.parse("2027-03-13T23:59:00+05:30")), printed).toBeNull();
      expect.soft(endedOn(printed, Date.parse("2027-03-14T00:01:00+05:30")), printed).toBe("2027-03-13");
    }
  });

  test("a date that isn't plain never counts as expired", () => {
    for (const printed of [
      null,
      "Until cancelled",
      "12 months from 14 March 2026",
      "Valid from 14/03/2026",
      "30 days after 13/03/2027",
      "31/06/2027",
      "03/13/2027",
      "14/03/2026 to 31/06/2027",
    ]) {
      expect.soft(endedOn(printed, Date.parse("2060-01-01")), String(printed)).toBeNull();
    }
  });

  test("the proof is the line that prints the day, and never the day it started", () => {
    const wrapped = "Policy No. 1\nFrom 14/03/2026 to midnight of 13 March\n2027\nSum insured";
    expect(citeEnd(wrapped, "2027-03-13", "2026-03-14")).toMatchObject({
      quote: "From 14/03/2026 to midnight of 13 March 2027",
      lineStart: 2,
      lineEnd: 3,
      verification: "exact",
    });
    expect(citeEnd(wrapped, "2025-01-31", null), "a date the document never prints").toBeNull();
    expect(citeEnd(wrapped, "2026-03-14", "14/03/2026"), "the day it started").toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* What the reader sees.                                               */
/* ------------------------------------------------------------------ */

const notice = (page: Page) =>
  page.getByRole("alert").filter({ has: page.getByRole("heading", { name: /^This cover/ }) });

test.describe("A policy that has run out", () => {
  // Read from abroad, where it is still the day before. India's date decides.
  test.use({ timezoneId: "America/Los_Angeles" });

  test("says nothing on the last day, and warns from the next", async ({ page }) => {
    await startWithSample(page);
    await clockAtEndOfCover(page, "before");
    await page.goto("/coverage");
    await expect(page.locator("#verdict").getByText("High confidence", { exact: true })).toBeVisible();
    await expect(notice(page)).toHaveCount(0);

    await clockAtEndOfCover(page, "after");
    await page.goto("/coverage");
    await expect(notice(page)).toBeVisible();
    await expect(page.locator("#verdict dl").getByText("Expired", { exact: true })).toBeVisible();
    // The doubt about the reading is still shown, just no longer the headline.
    await expect(page.locator("#verdict").getByText("High confidence", { exact: true })).toBeVisible();
  });

  test("every screen says so, and shows the line that proves it", async ({ page, isMobile }) => {
    // A laptop, where the stamp has no margin to spare on its right.
    if (!isMobile) await page.setViewportSize({ width: 1280, height: 800 });
    await startWithHospital(page);
    const day = formatDate(await clockAtEndOfCover(page, "after"), "long")!;

    for (const path of ["/journey", "/hospitals", "/coverage"]) {
      await page.goto(path);
      await expect(notice(page).getByRole("heading")).toHaveText(`This cover ended on ${day}.`);
      await expect(notice(page)).toContainText("ask your insurer before you rely on this");
      await expectNoHorizontalOverflow(page);
    }

    await notice(page).getByRole("button", { name: /^Policy period/ }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.locator("mark")).toContainText(day);
    await expect(sheet.getByText("Verified in source")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();

    await notice(page).getByRole("link", { name: "Read my renewed policy" }).click();
    await expect(page).toHaveURL(/\/#start$/);
  });

  test("the warning is on the printed page too", async ({ page }) => {
    await startWithSample(page);
    await clockAtEndOfCover(page, "after");
    await page.goto("/coverage");
    await page.emulateMedia({ media: "print" });
    await expect(notice(page).getByRole("heading")).toBeVisible();
    await expect(notice(page).getByRole("link")).toBeHidden();
  });

  test("a date the document doesn't print is put as a question", async ({ page }) => {
    await startWithSample(page);
    await clockAtEndOfCover(page, "before");
    // Off the coverage screen first, so nothing is still being saved.
    await page.goto("/privacy");
    await page.evaluate(() => {
      const key = "hospitality.session.v1";
      const session = JSON.parse(sessionStorage.getItem(key)!);
      session.policy.validTo = "2025-01-31";
      sessionStorage.setItem(key, JSON.stringify(session));
    });
    await page.goto("/coverage");

    await expect(notice(page).getByRole("heading")).toHaveText("This cover may have ended on 31 January 2025.");
    await expect(notice(page)).toContainText("couldn’t confirm that date in your document");
    await expect(notice(page).getByRole("button")).toHaveCount(0);
    await expect(page.getByText("Expired", { exact: true })).toHaveCount(0);
  });
});
