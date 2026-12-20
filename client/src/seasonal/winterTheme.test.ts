import { describe, it, expect } from "vitest";
import { winterPhase, untilNewYear, winterTheme, msToNextHour } from "./winterTheme";

const t = (iso: string) => Date.parse(iso);
describe("Qishki bezak: sana bo'yicha yoqish/o'chirish (Asia/Tashkent)", () => {
  it("boshlanishdan oldin va tugagach — o'chiq", () => {
    expect(winterPhase(t("2026-12-19T23:59:59+05:00"))).toBe("off");
    expect(winterPhase(t("2026-12-20T00:00:00+05:00"))).toBe("countdown");
    expect(winterPhase(t("2027-01-14T23:59:59+05:00"))).toBe("celebrate");
    expect(winterPhase(t("2027-01-15T00:00:00+05:00"))).toBe("off");
  });
  it("Yangi yil Toshkent vaqti bilan 00:00 da kiradi (UTC bo'yicha 31-dekabr 19:00)", () => {
    expect(winterPhase(t("2026-12-31T18:59:59Z"))).toBe("countdown");
    expect(winterPhase(t("2026-12-31T19:00:00Z"))).toBe("celebrate");
  });
  it("enabled: false — har qanday sanada o'chiq", () => {
    expect(winterPhase(t("2026-12-25T12:00:00+05:00"), { ...winterTheme, enabled: false })).toBe("off");
  });
  it("qolgan vaqt", () => {
    expect(untilNewYear(t("2026-12-20T08:30:00+05:00"))).toEqual({ d: 11, h: 15, m: 30 });
    expect(untilNewYear(t("2026-12-31T23:59:30+05:00"))).toEqual({ d: 0, h: 0, m: 1 });
    expect(untilNewYear(t("2027-01-01T00:00:00+05:00"))).toBeNull();
  });
});

describe("Soatlik xabar", () => {
  it("keyingi soat boshi (Toshkent vaqti)", () => {
    expect(msToNextHour(t("2026-12-20T08:59:30+05:00"))).toBe(30_000);
    expect(msToNextHour(t("2026-12-20T09:00:00+05:00"))).toBe(3_600_000);
    expect(new Date(t("2026-12-20T08:20:00+05:00") + msToNextHour(t("2026-12-20T08:20:00+05:00"))).toISOString()).toBe("2026-12-20T04:00:00.000Z");
  });
});
