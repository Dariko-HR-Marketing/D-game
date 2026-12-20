import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { hasDom, h } from "../ui/svg";
import { useReducedMotion } from "../motion";
import { uz } from "../i18n/uz";
import { color, space } from "../theme";
import { msToNextHour, untilNewYear, winterPhase, winterTheme, type WinterPhase } from "./winterTheme";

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
export function Snowfall({ density = 1, ground = 0 }: { density?: number; ground?: number }) {
  const ref = useRef<any>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const cv = ref.current; const win: any = globalThis as any; if (!cv || !win.requestAnimationFrame) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let w = 0, hgt = 0, raf = 0, last = 0, slow = 0, frames = 0, still = reduced || weakDevice();
    type F = { x: number; y: number; r: number; v: number; ph: number; a: number; land: number };
    let flakes: F[] = [];
    const make = (y?: number): F => ({ x: Math.random() * w, y: y ?? Math.random() * hgt, r: 0.8 + Math.random() * 2.2, v: 12 + Math.random() * 26, ph: Math.random() * 6.28, a: 0.35 + Math.random() * 0.45, land: Math.random() * ground * 0.7 }); // land: parcha pastdagi qor qatlamiga tushib «yo'qoladi»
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
      for (const f of flakes) { f.y += f.v * dt; f.ph += dt * 0.6; f.x += Math.sin(f.ph) * 8 * dt; if (f.y > hgt - f.land) Object.assign(f, make(-4)); }
      draw(); raf = win.requestAnimationFrame(step);
    };
    const start = () => { win.cancelAnimationFrame(raf); last = 0; if (still) draw(); else raf = win.requestAnimationFrame(step); };
    const onVis = () => { if (win.document?.hidden) win.cancelAnimationFrame(raf); else start(); };
    size(); start();
    const ro = win.ResizeObserver ? new win.ResizeObserver(() => { size(); if (still) draw(); }) : null; ro?.observe(cv);
    win.document?.addEventListener("visibilitychange", onVis);
    return () => { win.cancelAnimationFrame(raf); ro?.disconnect(); win.document?.removeEventListener("visibilitychange", onVis); };
  }, [reduced, density, ground]);
  if (!hasDom) return null;
  return h("canvas", { ref, "aria-hidden": true, "data-testid": "winter-snow", style: { position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" } });
}

/** Ichki sahifalar foni: yuqorida juda yengil muzdek yorug'lik + siyrak qor. AppBackdrop dan keyin, kontentdan oldin qo'yiladi. */
export function WinterBackdrop() {
  const { width } = useWindowDimensions(); const ground = width < 700 ? 34 : 52;
  if (useWinterPhase() === "off" || !web) return null;
  return <View style={s.fill} pointerEvents="none" aria-hidden testID="winter-backdrop"><View style={[s.fill, { backgroundImage: "radial-gradient(70% 38% at 50% 0%, rgba(214,232,246,0.55), transparent 72%)" } as any]} /><SnowGround height={ground} /><Snowfall density={0.8} ground={ground} /></View>;
}

// Qor uyumi: yumshoq to'lqinli oq qatlam (SVG, kumush soya bilan).
const DRIFT = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 60' preserveAspectRatio='none'><path d='M0 30 C 120 10, 220 34, 340 22 S 560 6, 700 24 S 940 40, 1060 18 S 1180 22, 1200 26 V60 H0Z' fill='#D6E4EF'/><path d='M0 38 C 160 22, 260 44, 420 32 S 640 20, 780 36 S 1000 46, 1200 34 V60 H0Z' fill='#F3F8FC'/></svg>`);

/** Ekran pastida asta-sekin to'planadigan qor qatlami («yer oqarishi»): ~40 soniyada to'ladi; «harakatni kamaytirish»da darhol to'liq. */
function SnowGround({ height }: { height: number }) {
  const reduced = useReducedMotion(); const k = useRef(new Animated.Value(0.25)).current;
  useEffect(() => { if (reduced) { k.setValue(1); return; } const a = Animated.timing(k, { toValue: 1, duration: 40_000, easing: Easing.out(Easing.quad), useNativeDriver: false }); a.start(); return () => a.stop(); }, [reduced, k]);
  return <Animated.View style={[s.ground, { height: k.interpolate({ inputRange: [0, 1], outputRange: [0, height] }), backgroundImage: `url("${DRIFT}")` } as any]} />;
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

/**
 * Har soat boshida (Toshkent vaqti) 5 soniyalik «2027-yil kirib kelishiga N kun N soat N daqiqa qoldi» xabari — barcha sahifalarda, Yangi yilgacha.
 * Bosishlarni ushlamaydi (pointer-events: none), ekran o'qish dasturiga «polite» o'qiladi. Sinab ko'rish: manzilga `?yangiyil` qo'shing.
 */
export function NewYearToast() {
  const phase = useWinterPhase(); const reduced = useReducedMotion();
  const [shownAt, setShownAt] = useState<number | null>(() => { try { return /[?&]yangiyil\b/.test((globalThis as any).location?.search ?? "") ? Date.now() : null; } catch { return null; } });
  const v = useRef(new Animated.Value(0)).current, spin = useRef(new Animated.Value(0)).current;
  useEffect(() => { // keyingi soat boshiga taymer; har ko'rsatishdan keyin qayta qo'yiladi
    if (phase !== "countdown") return; let id: any;
    const arm = () => { id = setTimeout(() => { if (winterPhase(Date.now()) === "countdown") setShownAt(Date.now()); arm(); }, msToNextHour(Date.now()) + 500); };
    arm(); return () => clearTimeout(id);
  }, [phase]);
  useEffect(() => {
    if (shownAt === null) return; v.setValue(0); spin.setValue(0);
    const d = reduced ? 0 : 600;
    const a = Animated.sequence([Animated.timing(v, { toValue: 1, duration: d, easing: Easing.out(Easing.back(1.4)), useNativeDriver: !web }), Animated.delay(4800), Animated.timing(v, { toValue: 0, duration: d, easing: Easing.in(Easing.quad), useNativeDriver: !web })]);
    const b = reduced ? null : Animated.timing(spin, { toValue: 1, duration: 6000, easing: Easing.inOut(Easing.quad), useNativeDriver: !web });
    a.start(({ finished }) => { if (finished) setShownAt(null); }); b?.start();
    return () => { a.stop(); b?.stop(); };
  }, [shownAt, reduced, v, spin]);
  const left = shownAt !== null ? untilNewYear(shownAt) : null;
  if (!left) return null;
  const y = String(winterTheme.year);
  const body = `${left.d > 0 ? `${left.d} ${W.d} ` : ""}${left.h} ${W.h} ${left.m} ${W.m} ${W.left}`;
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "120deg"] });
  return (
    <View style={s.toastWrap} pointerEvents="none" testID="winter-toast">
      <Animated.View accessibilityLiveRegion="polite" role="status" aria-label={`${W.toastTitle.replace("{year}", y)} ${body}`}
        style={[s.toast, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
        <Animated.View style={[s.toastIco, { transform: [{ rotate: rot }] }]} aria-hidden><View style={[s.flake, { width: 30, height: 30, backgroundImage: `url("${FLAKE_W}")` } as any]} /></Animated.View>
        <View aria-hidden>
          <Text style={s.toastT}>{W.toastTitle.replace("{year}", y)}</Text>
          <Text style={s.toastB}>{body}</Text>
        </View>
        <View style={[s.spark, { right: 14, top: 10 }]} aria-hidden /><View style={[s.spark, { right: 30, bottom: 12, width: 3, height: 3 }]} aria-hidden />
      </Animated.View>
    </View>);
}
const FLAKE_W = FLAKE.replace(encodeURIComponent("#A9BED0"), encodeURIComponent("#E8F1F8"));

const s = StyleSheet.create({
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  flake: { position: "absolute", backgroundSize: "contain", backgroundRepeat: "no-repeat" } as any,
  divider: { position: "absolute", top: -1, left: 0, right: 0, height: 1 },
  badge: { flexDirection: "row", alignItems: "center", gap: space.sm, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.72)", borderWidth: 1, borderColor: "#D3E0EA" },
  ground: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat" } as any,
  toastWrap: { position: "absolute", top: 12, left: 0, right: 0, alignItems: "center", zIndex: 9999, paddingHorizontal: space.md },
  toast: { flexDirection: "row", alignItems: "center", gap: space.md, maxWidth: 440, paddingVertical: 12, paddingLeft: 14, paddingRight: 26, borderRadius: 18, backgroundColor: color.navy, borderWidth: 1, borderColor: "rgba(201,216,228,0.45)", ...(web ? ({ boxShadow: "0 14px 34px -12px rgba(8,38,62,0.55), 0 0 0 4px rgba(214,232,246,0.25)", backgroundImage: "linear-gradient(135deg, #0B2F4C 0%, #08263E 60%, #0D3A35 100%)" } as any) : {}) },
  toastIco: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  toastT: { color: "#F2D58A", fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
  toastB: { color: "#FFFFFF", fontSize: 17, fontWeight: "800", fontVariant: ["tabular-nums"] },
  spark: { position: "absolute", width: 4, height: 4, borderRadius: 2, backgroundColor: "#F2D58A", opacity: 0.8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#D9A93B" },
  badgeT: { color: color.text2, fontSize: 13, fontWeight: "600", fontVariant: ["tabular-nums"] },
});
