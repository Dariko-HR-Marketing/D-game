import { describe, it, expect } from "vitest";
import { installMode, isIosSafari, DISMISS_MS } from "./installApp";
const base = { standalone: false, hasPrompt: false, iosSafari: false, dismissedAt: null, now: 1_000_000_000, narrow: true };
describe("telefonga o'rnatish taklifi", () => {
  it("Android/Chrome: taklif bor — «prompt»; iOS Safari — «ios»; boshqasida — yo'q", () => {
    expect(installMode({ ...base, hasPrompt: true })).toBe("prompt");
    expect(installMode({ ...base, iosSafari: true })).toBe("ios");
    expect(installMode(base)).toBeNull();
  });
  it("o'rnatilgan ilovada, katta ekranda va yaqinda yopilgan bo'lsa chiqmaydi; 7 kundan keyin qaytadi", () => {
    expect(installMode({ ...base, hasPrompt: true, standalone: true })).toBeNull();
    expect(installMode({ ...base, hasPrompt: true, narrow: false })).toBeNull();
    expect(installMode({ ...base, hasPrompt: true, dismissedAt: base.now - 1000 })).toBeNull();
    expect(installMode({ ...base, hasPrompt: true, dismissedAt: base.now - DISMISS_MS - 1 })).toBe("prompt");
  });
  it("iOS Safari aniqlanadi; Chrome/Instagram ichki brauzeri emas", () => {
    const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
    expect(isIosSafari(safari)).toBe(true);
    expect(isIosSafari(safari.replace("Version/17.0", "CriOS/120.0"))).toBe(false);
    expect(isIosSafari(safari + " Instagram 300.0")).toBe(false);
    expect(isIosSafari("Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36")).toBe(false);
  });
});
