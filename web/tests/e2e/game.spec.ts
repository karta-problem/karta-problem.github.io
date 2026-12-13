// Reworked civic patrol, city-defect bonuses, partner perks, 3 urban simulators, privacy blur & Before/After slider.
import { expect, test } from "@playwright/test";
import { dailyQuests, dayKey } from "../../src/game/game";
import { fixture, isolate, skipOnboarding, watchErrors } from "./helpers";

test.beforeEach(async ({ page }) => {
  // Pin daytime clock so tests are 100% deterministic at any hour of the day.
  await page.clock.setFixedTime(new Date("2026-11-19T12:00:00+07:00"));
  await isolate(page);
  await page.goto("./");
  await skipOnboarding(page);
  await page.reload();
  await expect.poll(() => page.evaluate(() => (window as any).KGP.S.complaints.length)).toBeGreaterThan(10);
});

test("bonuses tab: rank card, city-defect rules, daily quests, 3 urban simulators and perks", async ({ page }) => {
  const errs = watchErrors(page);
  await page.click(".bottom-nav [data-go=quests]");
  await expect(page.locator(".lvl-card")).toContainText("УРОВЕНЬ");
  await expect(page.locator(".bonus-rule")).toHaveCount(6);
  await expect(page.locator(".quest")).toHaveCount(3);
  await expect(page.locator(".game-tile")).toHaveCount(3);
  await expect(page.locator(".perk-card")).toHaveCount(5);
  await expect(page.locator(".eggs .egg")).toHaveCount(6);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kgp.game") as string).streak.days)).toBe(1);
  expect(errs).toEqual([]);
});

test("a daily quest completes from a real action and pays points on claim", async ({ page }) => {
  const day = new Date("2026-11-19T12:00:00+07:00");
  while (!dailyQuests(dayKey(day)).some((q) => q.id === "d-weather")) day.setDate(day.getDate() + 1);
  await page.clock.setFixedTime(day);
  await page.reload();
  await page.click(".weather-chip");
  await page.click("[data-act=back]");
  await page.click(".bottom-nav [data-go=quests]");
  const weather = page.locator(".quest", { hasText: "Синоптик" });
  await expect(weather.locator("[data-act=claim]")).toBeVisible();
  const before = Number(await page.locator("#coins").innerText());
  await weather.locator("[data-act=claim]").click();
  await expect(page.locator("#coins")).toHaveText(String(before + 10));
  await expect(page.locator(".quest.claimed", { hasText: "Синоптик" })).toHaveCount(1);
});

test("reworked urban scanner & cases blitz pay points and save personal records", async ({ page }) => {
  const errs = watchErrors(page);
  await page.click(".bottom-nav [data-go=quests]");

  // 1. Urban Street Scanner: find all 6 defects on the SVG panorama
  await page.click("[data-act=play][data-id=scanner]");
  await page.click("[data-g=start]");
  for (const def of ["icicles", "lamp", "stop", "trash", "pothole", "manhole"]) {
    await page.locator(`#scan-svg [data-def="${def}"]`).click({ force: true });
  }
  await expect(page.locator(".game-score-big")).toBeVisible();
  await expect(page.locator(".game-card")).toContainText("Начислено +");
  await page.click("[data-g=exit]");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kgp.game") as string).best.scanner)).toBeGreaterThan(50);

  // 2. Inspector Cases Blitz: answer all 7 real civic & legal scenarios
  await page.click("[data-act=play][data-id=cases]");
  await page.click("[data-g=start]");
  for (let i = 0; i < 7; i++) {
    await page.locator('.quiz-opt[data-ok="true"]').click();
    await page.clock.fastForward(1400);
  }
  await expect(page.locator(".game-score-big")).toHaveText("7");
  await expect(page.locator(".game-card")).toContainText("+21 Б");
  await page.click("[data-g=exit]");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kgp.game") as string).best.cases)).toBe(7);
  expect(errs).toEqual([]);
});

test("explorer finding, partner coupon redemption and Konami geometry style", async ({ page }) => {
  const errs = watchErrors(page);
  await page.click(".bottom-nav [data-go=list]");
  await page.fill("#search", "енисей");
  await expect(page.locator(".fx-over.wave")).toBeVisible();
  await page.locator(".fx-over.wave").click();

  // Grant enough points to redeem a coffee partner coupon and verify coupon list
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("kgp.game") || "{}");
    raw.coins = 200;
    localStorage.setItem("kgp.game", JSON.stringify(raw));
  });
  await page.reload();
  await page.click(".bottom-nav [data-go=quests]");
  await expect(page.locator(".egg.found")).toHaveCount(1);

  const coffee = page.locator(".perk-card", { hasText: "Кофе с собой" });
  await coffee.locator("[data-act=redeem]").click();
  await expect(page.locator(".coupon-row")).toHaveCount(1);
  await expect(page.locator(".coupon-row code")).toContainText("KRSK-CAFE-");

  // Konami unlocks geometry style
  for (const k of ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]) {
    await page.keyboard.press(k);
  }
  await expect(page.locator(".toast")).toContainText("Геометрия");
  const px = page.locator(".shop-item", { hasText: "Геометрия" });
  await px.locator("[data-act=equip]").click();
  expect(await page.evaluate(() => document.documentElement.dataset.skin)).toBe("pixel");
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
