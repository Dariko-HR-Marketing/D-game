import React, { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { hasDom, h } from "../ui/svg";
import { useReducedMotion } from "../motion";
import { uz } from "../i18n/uz";
import { color, space } from "../theme";
import { untilNewYear, winterPhase, winterTheme, type WinterPhase } from "./winterTheme";

const W = uz.winter;
const web = Platform.OS === "web";

/** Joriy bosqich; har daqiqada qayta tekshiriladi — muddat tugasa bezak sahifani yangilamasdan o'chadi. */
export function useWinterPhase(): WinterPhase {
  const [p, setP] = useState<WinterPhase>(() => winterPhase(Date.now()));
  useEffect(() => { if (!winterTheme.enabled) return; const id = setInterval(() => setP(winterPhase(Date.now())), 60_000); return () => clearInterval(id); }, []);
  return p;
}

/** Zaif qurilma yoki trafik tejash: qor harakatlanmaydi (statik bezak qoladi). */
function weakDevice(): boolean {
  try { const n: any = (globalThis as any).navigator ?? {}; return (n.hardwareConcurrency ?? 8) <= 2 || (n.deviceMemory ?? 8) <= 2 || !!n.connection?.saveData; } catch { return false; }
}

/**
 * Siyrak qor (faqat veb, bitta <canvas>). Joylashuvi: kontent ORTIDA (ota ichida birinchi bola) — matn, tugma, forma, modal va menyular ustiga chiqmaydi;
 * bosishlarni ushlamaydi, ekran o'qish dasturiga ko'rinmaydi. «Harakatni kamaytirish», zaif qurilma yoki sekin kadrlar — bitta statik kadr. Fon tab'da to'xtaydi.
 */
export function Snowfall({ density = 1 }: { density?: number }) {
  const ref = useRef<any>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const cv = ref.current; const win: any = globalThis as any; if (!cv || !win.requestAnimationFrame) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let w = 0, hgt = 0, raf = 0, last = 0, slow = 0, frames = 0, still = reduced || weakDevice();
    type F = { x: number; y: number; r: number; v: number; ph: number; a: number };
    let flakes: F[] = [];
    const make = (y?: number): F => ({ x: Math.random() * w, y: y ?? Math.random() * hgt, r: 0.8 + Math.random() * 2.2, v: 12 + Math.random() * 26, ph: Math.random() * 6.28, a: 0.35 + Math.random() * 0.45 });
    const size = () => {
      const dpr = Math.min(2, win.devicePixelRatio || 1); w = cv.clientWidth; hgt = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#9DB8CE"; // muzdek kumush-ko'k: och fonda ko'rinadi, matndan ancha och (o'lcham o'zgarsa kontekst tiklanadi)
      const n = Math.round((w < 700 ? 12 : w < 1100 ? 22 : 34) * density * (still ? 0.7 : 1)); // telefonda kamroq
      flakes = Array.from({ length: n }, () => make());
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, hgt);
      for (const f of flakes) { ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill(); }
    };
    const step = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      if (dt > 0.034) slow++; if (++frames === 90 && slow > 45) { still = true; draw(); return; } // kadrlar sekin — animatsiya o'chadi
      for (const f of flakes) { f.y += f.v * dt; f.ph += dt * 0.6; f.x += Math.sin(f.ph) * 8 * dt; if (f.y > hgt + 4) Object.assign(f, make(-4)); }
      draw(); raf = win.requestAnimationFrame(step);
    };
    const start = () => { win.cancelAnimationFrame(raf); last = 0; if (still) draw(); else raf = win.requestAnimationFrame(step); };
    const onVis = () => { if (win.document?.hidden) win.cancelAnimationFrame(raf); else start(); };
    size(); start();
    const ro = win.ResizeObserver ? new win.ResizeObserver(() => { size(); if (still) draw(); }) : null; ro?.observe(cv);
    win.document?.addEventListener("visibilitychange", onVis);
    return () => { win.cancelAnimationFrame(raf); ro?.disconnect(); win.document?.removeEventListener("visibilitychange", onVis); };
  }, [reduced, density]);
  if (!hasDom) return null;
  return h("canvas", { ref, "aria-hidden": true, "data-testid": "winter-snow", style: { position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" } });
}

/** Ichki sahifalar foni: yuqorida juda yengil muzdek yorug'lik + siyrak qor. AppBackdrop dan keyin, kontentdan oldin qo'yiladi. */
export function WinterBackdrop() {
  if (useWinterPhase() === "off" || !web) return null;
  return <View style={s.fill} pointerEvents="none" aria-hidden testID="winter-backdrop"><View style={[s.fill, { backgroundImage: "radial-gradient(70% 38% at 50% 0%, rgba(214,232,246,0.55), transparent 72%)" } as any]} /><Snowfall density={0.8} /></View>;
}

// Ingichka chiziqli qor parchasi (kumush, dekorativ): 6 nur, har birida kichik shoxchalar.
const FLAKE = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-50 -50 100 100'><g stroke='#A9BED0' stroke-width='1.6' stroke-linecap='round' fill='none'>${[0, 60, 120, 180, 240, 300].map((a) => `<g transform='rotate(${a})'><path d='M0 0V-44M0 -26l-9 -9M0 -26l9 -9M0 -12l-6 -6M0 -12l6 -6'/></g>`).join("")}</g></svg>`);

/** Hero bezagi (Landing): muzdek yorug'lik, ikki nafis qor parchasi, juda oz iliq oltin; qor siyrak. Kontent ortida, bosilmaydi. */
export function WinterHero({ compact }: { compact?: boolean }) {
  if (useWinterPhase() === "off" || !web) return null;
  return (
    <View style={s.fill} pointerEvents="none" aria-hidden testID="winter-hero">
      <View style={[s.fill, { backgroundImage: "radial-gradient(55% 60% at 18% 38%, rgba(220,235,247,0.85), transparent 70%), radial-gradient(30% 30% at 62% 8%, rgba(242,178,51,0.07), transparent 70%)" } as any]} />
      {compact ? <View style={[s.flake, { width: 64, height: 64, right: "4%", bottom: "30%", opacity: 0.4, backgroundImage: `url("${FLAKE}")` } as any]} />
        : <><View style={[s.flake, { width: 120, height: 120, left: "40%", top: "6%", opacity: 0.45, backgroundImage: `url("${FLAKE}")` } as any]} />
          <View style={[s.flake, { width: 54, height: 54, left: "3%", bottom: "8%", opacity: 0.35, backgroundImage: `url("${FLAKE}")` } as any]} /></>}
      <Snowfall />
    </View>);
}

/** Bo'lim ajratkichi: kumush chiziq, o'rtasida ozgina oltin. Mavjud chegara ustida turadi. */
export function WinterDivider() {
  if (useWinterPhase() === "off" || !web) return null;
  return <View pointerEvents="none" aria-hidden style={[s.divider, { backgroundImage: "linear-gradient(90deg, transparent, #C6D6E3 20%, #E3C27A 50%, #C6D6E3 80%, transparent)" } as any]} />;
}

/** «2027-yilgacha» — kichik, ikkinchi darajali (tugma emas). Yangi yil kirgach «2027-yil muborak!». */
export function NewYearBadge() {
  const phase = useWinterPhase();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (phase !== "countdown") return; const id = setInterval(() => setNow(Date.now()), 10_000); return () => clearInterval(id); }, [phase]);
  if (phase === "off") return null;
  const left = phase === "countdown" ? untilNewYear(now) : null;
  const y = String(winterTheme.year);
  const text = left ? `${W.until.replace("{year}", y)} · ${left.d > 0 ? `${left.d} ${W.d} ` : ""}${left.h} ${W.h} ${left.m} ${W.m}` : W.happy.replace("{year}", y);
  return (
    <View style={s.badge} testID="winter-countdown" accessibilityLabel={left ? `${W.label}: ${text}` : text}>
      <View style={s.dot} aria-hidden /><Text style={s.badgeT}>{text}</Text>
    </View>);
}

const s = StyleSheet.create({
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  flake: { position: "absolute", backgroundSize: "contain", backgroundRepeat: "no-repeat" } as any,
  divider: { position: "absolute", top: -1, left: 0, right: 0, height: 1 },
  badge: { flexDirection: "row", alignItems: "center", gap: space.sm, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.72)", borderWidth: 1, borderColor: "#D3E0EA" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#D9A93B" },
  badgeT: { color: color.text2, fontSize: 13, fontWeight: "600", fontVariant: ["tabular-nums"] },
});
