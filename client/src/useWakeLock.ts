import { useEffect } from "react";
/** O'yin davomida telefon ekrani o'chmasin (Screen Wake Lock API; qo'llab-quvvatlanmasa jim o'tkazib yuboriladi). Sahifa yashirinsa qo'yib yuboriladi, qaytsa qayta so'raladi. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    const nav: any = (globalThis as any).navigator, doc: any = (globalThis as any).document;
    if (!on || !nav?.wakeLock?.request || !doc) return;
    let lock: any = null, dead = false;
    const take = async () => { try { if (!dead && doc.visibilityState === "visible") lock = await nav.wakeLock.request("screen"); } catch { /* ruxsat yo'q yoki quvvat tejash rejimi */ } };
    const vis = () => { if (doc.visibilityState === "visible" && (!lock || lock.released)) void take(); };
    void take(); doc.addEventListener("visibilitychange", vis);
    return () => { dead = true; doc.removeEventListener("visibilitychange", vis); try { void lock?.release?.(); } catch { /* */ } };
  }, [on]);
}
