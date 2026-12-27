// v2 citizen guide (#/guide), streamlined civic contributions & perks, UX fixes, Before/After slider & privacy blur.
import { expect, test } from "@playwright/test";
import { fixture, isolate, skipOnboarding, watchErrors } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-19T12:00:00+07:00"));
  await isolate(page);
  await page.goto("./");
  await skipOnboarding(page);
  await page.reload();
  await expect.poll(() => page.evaluate(() => (window as any).KGP.S.complaints.length)).toBeGreaterThan(10);
});

test("guide tab (#/guide): 4 citizen steps, 6 status lifecycle rows, SLA table and FAQ", async ({ page }) => {
  const errs = watchErrors(page);
  await page.click(".bottom-nav [data-go=guide]");
  await expect(page.locator(".guide-hero")).toContainText("Как сообщить о проблеме");
  await expect(page.locator(".guide-step")).toHaveCount(4);
  await expect(page.locator(".gl-row")).toHaveCount(6);
  await expect(page.locator(".guide-qa")).toHaveCount(5);
  await page.click(".guide-hero [data-act=services]");
  await expect(page.locator(".modal .svc-card").first()).toBeVisible();
  await page.click("[data-act=closemodal]");
  expect(errs).toEqual([]);
});

test("v2 UX fixes: clean search without egg hijack, filter reset chip, center-city FAB and detail utilities", async ({ page }) => {
  const errs = watchErrors(page);
  // Center Krasnoyarsk FAB exists and works
  await expect(page.locator("#hud [data-act=centercity]")).toBeVisible();
  await page.click("#hud [data-act=centercity]");
  await expect(page.locator(".toast")).toContainText("Красноярске");

  // Search does not hijack real words with Easter egg overlays; reset chip clears filters
  await page.click(".bottom-nav [data-go=list]");
  await page.fill("#search", "енисей");
  await expect(page.locator(".fx-over.wave")).toHaveCount(0);
  await expect(page.locator("#list-results [data-act=resetfilters]").first()).toBeVisible();
  await page.locator("#list-results [data-act=resetfilters]").first().click();
  await expect(page.locator("#search")).toHaveValue("");

  // Open complaint detail: Yandex Maps + Copy coords exist, and disabled "Не решено" is hidden
  await page.evaluate(() => (window as any).KGP.openDetail("demo-10"));
  await expect(page.locator('.map-tools a[href*="yandex.ru/maps"]')).toBeVisible();
  await expect(page.locator("[data-act=copycoords]")).toBeVisible();
  await expect(page.locator("[data-act=notfixed]")).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("streamlined civic contribution & perks screen reachable from profile + coupon redemption", async ({ page }) => {
  const errs = watchErrors(page);
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("kgp.game") || "{}");
    raw.coins = 200;
    localStorage.setItem("kgp.game", JSON.stringify(raw));
  });
  await page.reload();
  await page.click(".bottom-nav [data-go=profile]");
  await page.click("#panel [data-go=quests]");
  await expect(page.locator(".lvl-card")).toContainText("СТАТУС");
  await expect(page.locator(".bonus-rule")).toHaveCount(6);
  await expect(page.locator(".perk-card")).toHaveCount(5);
  // Arcade clutter removed
  await expect(page.locator(".game-tile")).toHaveCount(0);
  await expect(page.locator(".shop-item")).toHaveCount(0);

  const coffee = page.locator(".perk-card", { hasText: "Кофе с собой" });
  await coffee.locator("[data-act=redeem]").click();
  await expect(page.locator(".coupon-row")).toHaveCount(1);
  await expect(page.locator(".coupon-row code")).toContainText("KRSK-CAFE-");
  expect(errs).toEqual([]);
});

test("new civic features: Before/After slider, poster modal, privacy blur brush and defect bonus receipt", async ({ page }) => {
  const errs = watchErrors(page);

  // 1. Before/After comparison slider on resolved demo complaint + poster modal
  await page.evaluate(() => (window as any).KGP.openDetail("demo-5"));
  await expect(page.locator(".ba-wrap")).toBeVisible();
  await page.locator(".ba-range").fill("75");
  await page.locator(".ba-range").dispatchEvent("input");
  expect(await page.locator(".ba-wrap").evaluate((el) => el.style.getPropertyValue("--ba"))).toBe("75%");
  await page.click("[data-act=poster]");
  await expect(page.locator(".poster-preview img")).toBeVisible();
  await page.click("[data-act=closemodal]");

  // 2. Privacy blur editor on photo step + itemized defect bonus receipt on submit
  await page.evaluate(() => (window as any).KGP.openLogin());
  await page.click("[data-act=demologin]");
  await page.fill("#nick", "инспектор_1");
  await page.check("#pd-consent");
  await page.click("[data-act=dologin]");
  await page.click(".bottom-nav [data-go=create]");
  await page.setInputFiles("#photo-input", fixture("photo.png"));
  await expect(page.locator("[data-blurphoto='0']")).toBeVisible();
  await page.click("[data-blurphoto='0']");
  await expect(page.locator("#blur-cv")).toBeVisible();
  await page.click("#blur-save");
  await expect(page.locator(".geo-tag")).toContainText("Лица и номера скрыты");

  // Complete wizard to confirm bonus receipt appears
  await page.click("[data-act=next]");
  await page.waitForFunction(() => (window as any).KGP.placeMap());
  await page.evaluate(() => (window as any).KGP.placeMap().setView([56.05, 92.95], 17));
  await expect(page.locator("[data-act=next]")).toBeEnabled({ timeout: 15_000 });
  await page.click("[data-act=next]");
  await page.click("[data-pickcat=ice]");
  await page.click("[data-act=next]");
  await page.fill("#f-title", "Опасные сосульки над подъездом");
  await page.fill("#f-desc", "Крупные сосульки прямо над входом в подъезд, просим убрать.");
  await page.click("[data-act=next]");
  await page.click("[data-act=next]");
  await expect(page.locator(".bonus-receipt")).toBeVisible();
  await expect(page.locator(".bonus-receipt")).toContainText("Защита приватности");
  expect(errs).toEqual([]);
});
