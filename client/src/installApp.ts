/** Telefonga o'rnatish (PWA) mantig'i: toza funksiyalar (test qilinadi). Brauzer API'lari `InstallBanner`da. */
export type InstallMode = "prompt" | "ios" | null;
export const DISMISS_MS = 7 * 24 * 3600 * 1000;
/** iPhone/iPad Safari (Chrome/Firefox iOS'da o'rnatish faqat Safari orqali): `beforeinstallprompt` yo'q, qo'lda «Bosh ekranga qo'shish» kerak. */
export const isIosSafari = (ua: string, maxTouch = 0): boolean => {
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouch > 1); // iPadOS o'zini Mac deb tanishtiradi
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|Telegram/.test(ua);
};
/** Taklif qaysi ko'rinishda chiqadi: Android/Chrome — «O'rnatish» tugmasi; iOS Safari — qo'llanma; o'rnatilgan yoki yaqinda yopilgan bo'lsa — hech narsa. */
export function installMode(i: { standalone: boolean; hasPrompt: boolean; iosSafari: boolean; dismissedAt: number | null; now: number; narrow: boolean }): InstallMode {
  if (i.standalone || !i.narrow) return null; // ilova ichida yoki katta ekranda (kompyuter) taklif yo'q
  if (i.dismissedAt !== null && i.now - i.dismissedAt < DISMISS_MS) return null;
  if (i.hasPrompt) return "prompt";
  return i.iosSafari ? "ios" : null;
}
