/**
 * Qishki / Yangi yil bezagi — YAGONA boshqaruv nuqtasi (2026-12-20, buyurtmachi).
 * Vaqtlar Asia/Tashkent (UTC+5, yozgi vaqt yo'q) bo'yicha. Muddat tugagach bezak o'zi o'chadi va sayt odatiy ko'rinishga qaytadi.
 * O'chirish: `enabled: false`. Butunlay olib tashlash: `src/seasonal/` papkasi va `WinterBackdrop`/`Winter*` chaqiriqlari (App.tsx, Landing.tsx), `uz.winter`.
 */
export const winterTheme = {
  enabled: true,
  startAt: "2026-12-20T00:00:00+05:00",
  endAt: "2027-01-15T00:00:00+05:00",
  newYearAt: "2027-01-01T00:00:00+05:00",
  year: 2027,
};
export type WinterConfig = typeof winterTheme;

/** off — bezak yo'q; countdown — Yangi yilgacha; celebrate — Yangi yil kirdi, «muborak» xabari. */
export type WinterPhase = "off" | "countdown" | "celebrate";

export function winterPhase(now: number, cfg: WinterConfig = winterTheme): WinterPhase {
  if (!cfg.enabled || now < Date.parse(cfg.startAt) || now >= Date.parse(cfg.endAt)) return "off";
  return now < Date.parse(cfg.newYearAt) ? "countdown" : "celebrate";
}

/** Yangi yilgacha qolgan butun kun/soat/daqiqa (daqiqa yuqoriga yaxlitlanadi: «0 daqiqa» faqat yil kirganda). */
export function untilNewYear(now: number, cfg: WinterConfig = winterTheme): { d: number; h: number; m: number } | null {
  const left = Date.parse(cfg.newYearAt) - now;
  if (left <= 0) return null;
  const mins = Math.ceil(left / 60_000);
  return { d: Math.floor(mins / 1440), h: Math.floor((mins % 1440) / 60), m: mins % 60 };
}

/** Keyingi soat boshigacha ms (Toshkent UTC+5 — butun soat, shuning uchun soat boshi UTC bilan bir xil). */
export const msToNextHour = (now: number) => 3_600_000 - (now % 3_600_000);
