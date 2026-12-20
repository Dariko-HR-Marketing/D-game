import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions, Animated, Easing, Image, AccessibilityInfo, Platform } from "react-native";
import { Logo } from "./Logo";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";
import { money } from "../format";
import { uz } from "../i18n/uz";
import { color, font, GREEN_TEXT, radius, space } from "../theme";
import { NewYearBadge, WinterBackdrop, WinterDivider, WinterHero } from "../seasonal/Winter";

const L = uz.landing;
const nb = (t: string) => t.replace(/ /g, " ");
const glass: any = Platform.OS === "web" ? { backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" } : {};

/** Ommaviy bosh sahifa (veb, kirmagan mehmonlar uchun), buyurtmachi namunasi bo'yicha (2026-11-29): tepada logotip, havolalar va «Kirish»; chapda katta sarlavha, izoh, «Sinab ko'rish» tugmasi; o'ngda surat (`public/art/hero.jpg`, chap cheti fonga singadi);
 *  pastda uch auditoriya (biznes egalari, boshqaruvchilar, shaxsiy moliya). Keng ekranda bitta ekran; telefonda aylantiriladi. Hamma havola va tugma kirishga olib boradi (alohida sahifalar hali yo'q: OPEN_QUESTIONS 262). */
export function Landing({ onStart }: { onStart: () => void }) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 900, short = height < 640;
  const [ok, setOk] = useState(true);
  const maxW = width >= 1700 ? 1600 : 1280, cw = Math.min(width, maxW) - 2 * space.lg, k = cw < 1100 ? 0.5 : 0.56, h1s = Math.round(Math.max(44, Math.min(76, cw * 0.047)));
  const imgH = wide ? Math.max(300, Math.min(height - 250, 900, (cw * k * 698) / 946)) : Math.round(Math.min(width, 560) * (698 / 946));
  const imgW = Math.round((imgH * 946) / 698);
  const fade: any = Platform.OS === "web" ? { WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 12%)", maskImage: "linear-gradient(to right, transparent 0%, #000 12%)" } : {};
  const fadeM: any = Platform.OS === "web" ? { WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 22%)", maskImage: "linear-gradient(to bottom, transparent 0%, #000 22%)" } : {};
  const Photo = ok && Platform.OS === "web" ? <Image source={{ uri: "/art/hero.jpg" }} resizeMode="cover" style={[{ width: imgW, height: imgH }, wide ? fade : fadeM] as any} onError={() => setOk(false)} accessibilityLabel={L.heroAlt} /> : null;
  const nav = (
    <View style={s.nav}>
      <Logo height={wide ? 46 : 38} />
      <View style={{ flex: 1 }} />
      {wide && L.nav.map((t) => <Pressable key={t} onPress={onStart} accessibilityRole="link" style={s.navLink}><Text style={s.navT}>{t}</Text></Pressable>)}
      <Pressable onPress={onStart} accessibilityRole="button" style={s.signIn} testID="landing-signin"><Text style={s.signInT}>{L.signIn}</Text></Pressable>
    </View>);
  const copy = (
    <View style={[s.copy, wide && { width: "44%" }]}>
      <Text style={[s.h1, wide && { fontSize: h1s, lineHeight: Math.round(h1s * 1.1) }, !wide && { fontSize: 34, lineHeight: 40 }]} aria-level={1} accessibilityRole="header">{L.heroH1}</Text>
      <Text style={[s.lead, wide && { fontSize: Math.round(h1s * 0.37), lineHeight: Math.round(h1s * 0.53), maxWidth: Math.round(h1s * 8) }, !wide && { fontSize: font.md, lineHeight: 24 }]}>{L.heroLead}</Text>
      <View style={s.ctaRow}>
        <Pressable onPress={onStart} accessibilityRole="button" style={s.cta} testID="landing-start"><Text style={s.ctaT}>{L.heroStart}</Text><Text style={s.ctaT}>→</Text></Pressable>
        <Pressable onPress={onStart} accessibilityRole="link" style={s.how}><Text style={s.howT}>{L.how}</Text></Pressable>
      </View>
      <NewYearBadge />
    </View>);
  const feats = (
    <View style={[s.feats, !wide && { flexDirection: "column" }]} role="list"><WinterDivider />{L.audiences.map(([t, d], i) => (
      <View key={t} style={[s.feat, wide && i > 0 && s.featSep, !wide && i > 0 && s.featSepH]} role="listitem">
        <View style={s.featIco} aria-hidden><Icon name={(["bank", "people", "banknote"] as IconName[])[i]} size={30} color={GREEN_TEXT} /></View>
        <View style={{ flex: 1 }}><Text style={s.featT}>{t}</Text><Text style={s.featD}>{d}</Text></View>
      </View>))}</View>);
  if (!wide) return (
    <View style={s.root}><WinterBackdrop /><ScrollView style={{ flex: 1 }} contentContainerStyle={s.mobile} testID="landing">
      <View style={{ gap: space.md, marginHorizontal: -space.lg, paddingHorizontal: space.lg, marginTop: -space.md, paddingTop: space.md }}><WinterHero compact />{nav}{copy}</View><View style={{ alignItems: "center", marginTop: space.md }}>{Photo}</View>{feats}
      <Text style={s.foot}>{L.footer}</Text>
    </ScrollView></View>);
  return (
    <View style={s.root} testID="landing">
      <WinterBackdrop />
      <View style={[s.inner, { maxWidth: maxW }]}>
        {nav}
        <View style={s.hero}>
          <WinterHero />
          {Photo && <View style={{ position: "absolute", right: 0, top: 0, bottom: 0, justifyContent: "center" }} aria-hidden>{Photo}</View>}
          <View style={{ flex: 1, justifyContent: "center" }}>{copy}</View>
        </View>
        {!short && feats}
        {height >= 760 && <Text style={s.foot}>{L.footer}</Text>}
      </View>
    </View>);
}

/** Vizual: surat (bo'lsa) yoki brend gradienti; ustida Karta → Qaror → Natija zanjiri va «Kichik aylanadan chiqish» paneli (animatsiyali). */
export function Visual({ width, compact }: { width: number; compact?: boolean }) {
  const [photo, setPhoto] = useState(Platform.OS === "web");
  const h = Math.round(width * (photo ? 698 / 946 : compact ? 0.8 : 0.82)); // surat bor: namuna suratining o'zi (ichida kartalari bor), ustiga qo'shimcha panel qo'yilmaydi
  const [still, setStill] = useState(false); const [step, setStep] = useState(0);
  const cash = useRef(new Animated.Value(0)).current, passive = useRef(new Animated.Value(0)).current;
  useEffect(() => { let on = true; AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (on) setStill(!!v); }).catch(() => {}); return () => { on = false; }; }, []);
  useEffect(() => {
    if (still) { cash.setValue(0.72); passive.setValue(0.48); setStep(1); return; }
    const run = (v: Animated.Value, to: number, delay: number) => Animated.loop(Animated.sequence([Animated.timing(v, { toValue: to, duration: 2600, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }), Animated.delay(1800), Animated.timing(v, { toValue: 0, duration: 500, useNativeDriver: false })]));
    const a = run(cash, 0.72, 300), b = run(passive, 0.48, 700); a.start(); b.start();
    const t = setInterval(() => setStep((x) => (x + 1) % 3), 1700);
    return () => { a.stop(); b.stop(); clearInterval(t); };
  }, [still, cash, passive]);
  const pw = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  const pad = compact ? 10 : 18;
  return (
    <View style={[s.vis, { width, height: h }]} testID="landing-visual" role="img" aria-label={L.artLabel}>
      <View style={s.visBg} aria-hidden />
      {photo && Platform.OS === "web" && <Image source={{ uri: "/art/hero.jpg" }} resizeMode="cover" style={StyleSheet.absoluteFill as any} onError={() => setPhoto(false)} />}
      {!photo && <View style={s.ring1} aria-hidden />}{!photo && <View style={s.ring2} aria-hidden />}
      {!photo && <View style={{ position: "absolute", right: width * 0.1, top: h * 0.2, opacity: 0.16 }} aria-hidden><Logo variant="mark" tone="dark" height={Math.round(width * 0.46)} label={false} /></View>}
      {!photo && <>
      {/* Vaziyat belgisi */}
      <View style={[s.glass, s.sit, { left: pad, top: pad }, glass]} aria-hidden><View style={s.sitIco}><Icon name="dice" size={compact ? 15 : 18} color="#fff" /></View><View><Text style={s.sitT}>{L.sitTitle}</Text><Text style={s.sitS}>{L.sitText}</Text></View></View>
      {/* Karta → Qaror → Natija */}
      {!compact && width >= 520 && <View style={[s.glass, s.stepper, { right: pad, top: pad }, glass]} aria-hidden>
        {L.steps.map((t, i) => (<React.Fragment key={t}>{i > 0 && <View style={[s.line, step >= i && { backgroundColor: color.green }]} />}<View style={s.stepItem}><View style={[s.node, step >= i && s.nodeOn]}>{step > i && <Text style={s.nodeTick}>✓</Text>}</View><Text style={[s.stepT, step === i && { color: color.navy, fontWeight: "800" }]}>{t}</Text></View></React.Fragment>))}
      </View>}
      {/* Kichik aylanadan chiqish */}
      <View style={[s.glass, s.panel, { left: pad, right: pad, bottom: pad, padding: compact ? 10 : 16 }, glass]} aria-hidden>
        <View style={{ flex: 1.2, gap: compact ? 8 : 12 }}>
          <Text style={s.panelH}>{L.exitTitle}</Text>
          <View style={{ gap: 4 }}><View style={s.row}><Text style={s.pl}>{L.goalCash.replace("{cash}", nb(money(1_000_000)))}</Text></View><View style={s.track}><Animated.View style={[s.fill, { width: pw(cash) }]} /></View></View>
          <View style={{ gap: 4 }}><View style={s.row}><Text style={s.pl}>{L.goalPassive.replace("{passive}", nb(money(25_000)))}</Text></View><View style={s.track}><Animated.View style={[s.fill, { width: pw(passive), backgroundColor: "#E0A21B" }]} /></View></View>
        </View>
        {!compact && <View style={s.chart}><Text style={s.panelH}>{L.cashflowTitle} <Text style={s.sample}>({L.sample})</Text></Text>{Platform.OS === "web" && <Image source={{ uri: "/art/cashflow.svg" }} style={{ width: "100%", height: 74 }} resizeMode="contain" accessibilityLabel={L.cashflowAlt} />}</View>}
      </View>
      </>}
    </View>);
}

const s = StyleSheet.create({
  mobile: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md, maxWidth: 620, width: "100%", alignSelf: "center" },
  navLink: { paddingHorizontal: space.lg, paddingVertical: 10 }, navT: { color: color.navy, fontSize: font.lg, fontWeight: "500" },
  signIn: { marginLeft: space.md, paddingHorizontal: 30, paddingVertical: 11, borderRadius: 10, borderWidth: 2, borderColor: GREEN_TEXT, backgroundColor: "rgba(255,255,255,0.6)" }, signInT: { color: GREEN_TEXT, fontWeight: "800", fontSize: font.md },
  hero: { flex: 1, flexDirection: "row", minHeight: 300 },
  h1: { color: "#07162B", fontSize: 60, lineHeight: 66, fontWeight: "800", letterSpacing: -1.2 },
  ctaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.xl, marginTop: space.sm },
  cta: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 36, paddingVertical: 16, borderRadius: 10, backgroundColor: color.green }, ctaT: { color: "#fff", fontWeight: "800", fontSize: font.lg },
  how: { paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: GREEN_TEXT }, howT: { color: color.navy, fontWeight: "600", fontSize: font.lg },
  featSepH: { borderTopWidth: 1, borderTopColor: "#E6E2D8" },
  root: { flex: 1, backgroundColor: "#FCF8F4" }, blob: { position: "absolute", borderRadius: 999, opacity: 0.85 },
  inner: { flex: 1, width: "100%", maxWidth: 1280, alignSelf: "center", paddingHorizontal: space.lg, paddingVertical: space.md },
  nav: { flexDirection: "row", alignItems: "center" }, brand: { flexDirection: "row", alignItems: "center", gap: space.sm },
  main: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg },
  copy: { alignItems: "flex-start", gap: space.lg },
  eyebrow: { color: GREEN_TEXT, fontWeight: "800", fontSize: font.sm, letterSpacing: 1.4, textTransform: "uppercase" },
  lead: { color: "#4A5568", fontSize: 22, lineHeight: 32, maxWidth: 470 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, justifyContent: "center" },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.85)", borderWidth: 1, borderColor: color.line }, chipT: { color: color.navy, fontWeight: "700", fontSize: font.sm },
  feats: { flexDirection: "row", paddingVertical: space.lg, borderTopWidth: 1, borderTopColor: "#E6E2D8" },
  feat: { flex: 1, flexDirection: "row", gap: space.md, alignItems: "center", paddingHorizontal: space.lg }, featSep: { borderLeftWidth: 1, borderLeftColor: "#E6E2D8" },
  featIco: { width: 56, height: 56, borderRadius: 14, backgroundColor: "transparent", alignItems: "center", justifyContent: "center" }, featT: { color: color.navy, fontSize: font.lg, fontWeight: "800" }, featD: { color: color.text2, fontSize: font.sm, lineHeight: 19 },
  foot: { color: color.text2, fontSize: 12, textAlign: "center", paddingTop: space.xs },
  vis: { borderRadius: 32, overflow: "hidden", backgroundColor: "#0B3A2B", ...(Platform.OS === "web" ? ({ boxShadow: "0 30px 60px -24px rgba(8,38,62,0.45)" } as any) : {}) },
  visBg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, ...(Platform.OS === "web" ? ({ backgroundImage: "linear-gradient(135deg,#0B3A2B 0%,#08263E 62%,#0E5A41 100%)" } as any) : { backgroundColor: "#08263E" }) },
  ring1: { position: "absolute", width: "78%", aspectRatio: 1, borderRadius: 999, borderWidth: 2, borderColor: "rgba(255,255,255,0.10)", right: "-18%", top: "-22%" },
  ring2: { position: "absolute", width: "52%", aspectRatio: 1, borderRadius: 999, borderWidth: 2, borderColor: "rgba(242,178,51,0.30)", right: "-4%", top: "-6%" },
  glass: { position: "absolute", backgroundColor: "rgba(255,255,255,0.86)", borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,255,255,0.7)" },
  sit: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, paddingHorizontal: 12 }, sitIco: { width: 30, height: 30, borderRadius: 10, backgroundColor: color.green, alignItems: "center", justifyContent: "center" },
  sitT: { color: color.navy, fontWeight: "800", fontSize: font.sm }, sitS: { color: color.text2, fontSize: 12 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 14 }, stepItem: { alignItems: "center", gap: 4, minWidth: 48 },
  node: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: "#9FB0BF", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }, nodeOn: { borderColor: color.green, backgroundColor: "#CFF5E3" }, nodeTick: { color: color.green, fontSize: 11, fontWeight: "900", lineHeight: 13 },
  line: { width: 26, height: 3, borderRadius: 2, backgroundColor: "#D3DCE3", marginBottom: 16 }, stepT: { color: color.text2, fontSize: 12, fontWeight: "700" },
  panel: { flexDirection: "row", gap: space.lg, alignItems: "stretch", borderRadius: 22 }, panelH: { color: color.navy, fontWeight: "800", fontSize: font.sm }, sample: { color: color.text2, fontWeight: "600", fontSize: 12 },
  row: { flexDirection: "row", justifyContent: "space-between" }, pl: { color: color.text2, fontSize: 12, fontWeight: "700" },
  track: { height: 8, borderRadius: 4, backgroundColor: "#DCE5E0", overflow: "hidden" }, fill: { height: 8, borderRadius: 4, backgroundColor: color.green },
  chart: { flex: 1, gap: 2, borderLeftWidth: 1, borderLeftColor: "#E0E6E3", paddingLeft: space.md },
});
