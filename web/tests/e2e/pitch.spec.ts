// Startup pitch site (pitch.html): images, interactive widgets, live demo, presenter mode, mobile layout.
import { expect, test } from "@playwright/test";
import { isolate, watchErrors } from "./helpers";

test("pitch site: images, city builder, calculator, live demo, presenter mode", async ({ page }) => {
  const errs = watchErrors(page);
  await isolate(page);
  await page.goto("./pitch.html");

  // All embedded images load cleanly (no broken screenshots or QR codes)
  const imgs = await page.locator("img").evaluateAll((els) =>
    els.map((img) => {
      const i = img as HTMLImageElement;
      i.loading = "eager";
      return i.getAttribute("src") ?? "";
    }),
  );
  expect(imgs.length).toBeGreaterThanOrEqual(10);
  await expect
    .poll(async () =>
      page.locator("img").evaluateAll((els) =>
        els.every((el) => {
          const i = el as HTMLImageElement;
          return i.complete && i.naturalWidth > 0;
        }),
      ),
    )
    .toBe(true);

  // No horizontal overflow on desktop
  const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflowDesktop).toBeLessThanOrEqual(2);

  // Interactive citizen guide stepper on #solution
  await page.click('.gw-tab[data-gstep="1"]');
  await expect(page.locator("#gw-stage h3")).toContainText("Точка на карте");

  // Interactive city builder switches cities across Russia
  await expect(page.locator("#cb-card h4")).toHaveText("Красноярск");
  await page.click('#cb-pills button[data-city="kazan"]');
  await expect(page.locator("#cb-card h4")).toHaveText("Казань");
  await expect(page.locator("#cb-card")).toContainText("ПФО");

  // Interactive revenue calculator presets and live recalculation
  await expect(page.locator("#arr")).toContainText("26,3 млн");
  await page.click('#presets button[data-preset="pilot"]');
  await expect(page.locator("#arr")).toContainText("2,0 млн");
  await page.click('#presets button[data-preset="sam10"]');
  await expect(page.locator("#arr")).toContainText("53,8 млн");

  // Live demo starts inside the phone frame without onboarding blocker
  await page.click("[data-act=demo]");
  await expect(page.locator("#demo-frame")).toBeVisible();
  await expect(page.locator(".demo-start")).toHaveCount(0);
  await page.click('.demo-tabs [data-demo="#/stats"]');
  await expect(page.locator('.demo-tabs [data-demo="#/stats"]')).toHaveClass(/on/);

  // Presenter mode: P to enter at current slide, Home -> slide 1, arrows, G grid jump, N notes, M 3/5 min timer, Esc exit
  await page.keyboard.press("p");
  await expect(page.locator("body")).toHaveClass(/present/);
  await page.keyboard.press("Home");
  await expect(page.locator("#pres-count")).toHaveText("1 / 14");

  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#pres-count")).toHaveText("2 / 14");

  await page.keyboard.press("n");
  await expect(page.locator("#pres-notes")).toBeVisible();

  await page.keyboard.press("m");
  await expect(page.locator("#pres-timer")).toHaveText("3:00");
  await expect(page.locator("#pres-mode")).toHaveText("3м");

  await page.keyboard.press("g");
  await expect(page.locator("#pres-grid")).toBeVisible();
  await page.click('#pres-grid-list button[data-jump="12"]');
  await expect(page.locator("#pres-grid")).toBeHidden();
  await expect(page.locator("#pres-count")).toHaveText("13 / 14");

  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveClass(/present/);
  expect(errs).toEqual([]);
});

test("pitch site: mobile viewport has no horizontal overflow", async ({ page }) => {
  const errs = watchErrors(page);
  await isolate(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./pitch.html");
  await expect(page.locator("h1.mega")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  expect(errs).toEqual([]);
});
