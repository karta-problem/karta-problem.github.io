import { describe, expect, it } from "vitest";
import { CALC_PRESETS, CITY_CONFIGS, FUNDS, money, revenue } from "../../src/pitch/model";

describe("pitch financial model and data", () => {
  it("computes ARR, infra cost, gross margin and 3-year city LTV", () => {
    const r = revenue({ cities: 12, check: 1320, uk: 300, ukp: 2900 });
    expect(r.arr).toBe(12 * 1_320_000 + 300 * 2_900 * 12); // 26 280 000 ₽
    expect(r.infra).toBe(12 * 60_000 + 300 * 1_000); // 1 020 000 ₽
    expect(r.margin).toBeGreaterThan(0.95);
    expect(r.ltvCity).toBe(3_960_000);
  });

  it("handles zero revenue safely without NaN", () => {
    const r = revenue({ cities: 0, check: 0, uk: 0, ukp: 0 });
    expect(r.arr).toBe(0);
    expect(r.margin).toBe(0);
  });

  it("formats ruble amounts cleanly across scales", () => {
    expect(money(1_050_000_000)).toContain("млрд");
    expect(money(26_280_000)).toContain("млн");
    expect(money(720_000)).toContain("тыс.");
  });

  it("grant fund breakdown sums to exactly 100%", () => {
    const total = FUNDS.reduce((sum, f) => sum + f.pct, 0);
    expect(total).toBe(100);
  });

  it("includes national city configs and monotonic scenario presets", () => {
    expect(CITY_CONFIGS.length).toBeGreaterThanOrEqual(6);
    expect(CITY_CONFIGS[0]?.id).toBe("krasnoyarsk");
    const arrs = CALC_PRESETS.map((p) => revenue(p.input).arr);
    for (let i = 1; i < arrs.length; i++) expect(arrs[i]!).toBeGreaterThan(arrs[i - 1]!);
  });

  it("every city config has unique id, PostGIS bbox coordinates and regional focus categories", () => {
    const ids = new Set(CITY_CONFIGS.map((c) => c.id));
    expect(ids.size).toBe(CITY_CONFIGS.length);
    for (const c of CITY_CONFIGS) {
      expect(c.districts).toBeGreaterThan(0);
      expect(c.focus.length).toBeGreaterThanOrEqual(4);
      expect(c.bbox).toMatch(/° N, .+° E$/);
    }
  });
});
