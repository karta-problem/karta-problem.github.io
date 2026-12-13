// Takes fresh app & B2G admin screenshots for the pitch site (web/public/pitch/*.png) from the demo build.
// Usage (from web/): node scripts/pitch-shots.mjs   — needs network for the vector map tiles.
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { build, preview } from "vite";
import { chromium, devices } from "@playwright/test";

const outDir = "dist-pitch-shots";
process.env.VITE_SUPABASE_URL = "";
process.env.VITE_SUPABASE_ANON_KEY = "";
mkdirSync("public/pitch", { recursive: true });
await build({ logLevel: "warn", build: { outDir, sourcemap: false } });
const server = await preview({ build: { outDir }, preview: { port: 4179, strictPort: true, host: "127.0.0.1" } });
const base = "http://127.0.0.1:4179/";

const browser = await chromium.launch({ channel: process.env.CI ? undefined : "msedge" });

try {
  // 1. Mobile citizen app screenshots
  const ctx = await browser.newContext({
    ...devices["Pixel 7"],
    deviceScaleFactor: 2,
    locale: "ru-RU",
    timezoneId: "Asia/Krasnoyarsk",
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  const K = (fn) => page.evaluate(`(() => ${fn})()`);
  const clearOverlays = (p) =>
    p.evaluate(() => {
      for (const id of ["toast-root", "fx-root"]) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = "";
      }
    });
  const shot = async (name, waitMs = 1000) => {
    await page.waitForTimeout(waitMs);
    await clearOverlays(page);
    await page.screenshot({ path: `public/pitch/${name}.png` });
    copyFileSync(`public/pitch/${name}.png`, `${outDir}/pitch/${name}.png`);
    console.log("saved", name);
  };

  await page.goto(base);
  await page.evaluate(() => localStorage.setItem("kgp.onboarded", "true"));
  await page.reload();
  await page.waitForFunction(() => window.KGP?.S?.complaints?.length > 5, null, { timeout: 30000 });
  await K("KGP.closeOverlay()");
  await page.waitForTimeout(5000); // vector tiles
  await shot("m-map", 500);

  const id = await K("KGP.S.complaints.find(c => c.photos?.length)?.id ?? KGP.S.complaints[0].id");
  await K(`KGP.openDetail(${JSON.stringify(id)})`);
  await shot("m-detail");

  await K("KGP.go('stats')");
  await shot("m-stats", 1200);

  await K("KGP.go('weather')");
  await shot("m-weather", 2500);

  // Demo login so Quests & Create show the active logged-in citizen experience
  await K("KGP.openLogin()");
  await page.click("[data-act=demologin]");
  await page.fill("#nick", "красноярец");
  await page.check("#pd-consent");
  await page.click("[data-act=dologin]");
  await page.waitForTimeout(900);

  await K("KGP.go('quests')");
  await shot("m-quests", 900);

  await K("KGP.go('create')");
  await page.waitForTimeout(600);
  // Use the built-in clean category demo illustration instead of a test fixture
  const demoPhotoBtn = page.locator("[data-act=demophoto]");
  if ((await demoPhotoBtn.count()) > 0) await demoPhotoBtn.click();
  await shot("m-create", 700);
  await ctx.close();

  // 2. Desktop B2G Moderator & Analytics dashboard screenshot (#/admin)
  const adminCtx = await browser.newContext({
    viewport: { width: 1280, height: 760 },
    deviceScaleFactor: 1.5,
    locale: "ru-RU",
    timezoneId: "Asia/Krasnoyarsk",
    serviceWorkers: "block",
  });
  const adminPage = await adminCtx.newPage();
  await adminPage.goto(base);
  await adminPage.evaluate(() => {
    localStorage.setItem("kgp.onboarded", "true");
    localStorage.setItem("kgp.local.signedIn", "true");
    localStorage.setItem("kgp.local.user", JSON.stringify({ nick: "мэрия_красноярск", since: Date.now() }));
    localStorage.setItem("kgp.moderator", "true");
  });
  await adminPage.goto(base + "#/admin");
  await adminPage.reload();
  await adminPage.waitForSelector(".adm-head h1", { timeout: 20000 });
  await adminPage.click("[data-admtab=analytics]");
  await adminPage.waitForTimeout(2500);
  await clearOverlays(adminPage);
  await adminPage.screenshot({ path: "public/pitch/d-admin.png" });
  copyFileSync("public/pitch/d-admin.png", `${outDir}/pitch/d-admin.png`);
  console.log("saved d-admin");
  await adminCtx.close();

  // 3. OpenGraph social preview (taken AFTER all pitch/*.png are synced into outDir)
  const ogCtx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const og = await ogCtx.newPage();
  await og.goto(base + "pitch.html?present#cover");
  await og.waitForTimeout(1600);
  // Hide the presenter chrome for a clean social share card
  await og.evaluate(() => {
    const ui = document.getElementById("pres-ui");
    if (ui) ui.style.display = "none";
  });
  await og.screenshot({ path: "public/pitch/og.png" });
  console.log("saved og");
  await ogCtx.close();
} finally {
  await browser.close();
  server.httpServer.close();
  rmSync(outDir, { recursive: true, force: true });
}
process.exit(0);
