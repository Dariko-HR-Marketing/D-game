import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { Icon } from "./Icon";
import { uz } from "../i18n/uz";
import { color, font, radius, shadow, space } from "../theme";
import { installMode, isIosSafari, type InstallMode } from "../installApp";

const KEY = "tajriba24-install-dismissed";
const read = (): number | null => { try { const v = (globalThis as any).localStorage?.getItem(KEY); return v ? Number(v) : null; } catch { return null; } };
const standalone = (): boolean => { const g: any = globalThis; try { return !!g.matchMedia?.("(display-mode: standalone)")?.matches || g.navigator?.standalone === true; } catch { return false; } };

/** Telefonga o'rnatish taklifi (vaqtincha «ilova»: PWA). Android/Chrome — bir bosishda o'rnatish; iOS Safari — «Bosh ekranga qo'shish» qadamlari.
 *  Faqat telefon kengligida, o'rnatilmagan bo'lsa va 7 kun ichida yopilmagan bo'lsa chiqadi. Tepada (sarlavha ostida) turadi: pastdagi asosiy tugmalarni to'smaydi. */
export function InstallBanner({ top = 64 }: { top?: number }) {
  const { width } = useWindowDimensions(); const [, tick] = useState(0); const [dismissed, setDismissed] = useState<number | null>(read()); const [steps, setSteps] = useState(false);
  useEffect(() => { const g: any = globalThis; const h = () => tick((n) => n + 1); g.addEventListener?.("t24-install-ready", h); g.addEventListener?.("t24-installed", h); return () => { g.removeEventListener?.("t24-install-ready", h); g.removeEventListener?.("t24-installed", h); }; }, []);
  const g: any = globalThis; const evt = g.__t24Install;
  const mode: InstallMode = installMode({ standalone: standalone(), hasPrompt: !!evt, iosSafari: isIosSafari(g.navigator?.userAgent ?? "", g.navigator?.maxTouchPoints ?? 0), dismissedAt: dismissed, now: Date.now(), narrow: width < 900 });
  if (!mode) return null;
  const close = () => { const t = Date.now(); try { g.localStorage?.setItem(KEY, String(t)); } catch { /* */ } setDismissed(t); };
  const install = async () => { try { await evt.prompt(); const r = await evt.userChoice; if (r?.outcome === "accepted") g.__t24Install = null; else close(); } catch { close(); } tick((n) => n + 1); };
  return (
    <View style={[s.wrap, { top }]} role="region" aria-label={uz.install.title} testID="install-banner">
      <View style={s.card}>
        <View style={s.top}>
          <View style={s.ico} aria-hidden><Icon name="home" size={20} color="#fff" /></View>
          <View style={{ flex: 1, minWidth: 0 }}><Text style={s.t} numberOfLines={1}>{uz.install.title}</Text><Text style={s.d} numberOfLines={mode === "ios" ? 2 : 1}>{mode === "ios" ? uz.install.iosLead : uz.install.lead}</Text></View>
          {mode === "prompt" && <Pressable accessibilityRole="button" onPress={install} style={s.cta} testID="install-go"><Text style={s.ctaT}>{uz.install.cta}</Text></Pressable>}
          <Pressable accessibilityRole="button" accessibilityLabel={uz.install.close} onPress={close} style={s.x} testID="install-close"><Text style={s.xT} aria-hidden>✕</Text></Pressable>
        </View>
        {mode === "ios" && !steps && <Pressable accessibilityRole="button" onPress={() => setSteps(true)} style={s.cta} testID="install-how"><Text style={s.ctaT}>{uz.install.how}</Text></Pressable>}
        {mode === "ios" && steps && <View style={s.steps} accessibilityLiveRegion="polite">{uz.install.iosSteps.map((t, i) => <Text key={i} style={s.step}><Text style={s.stepN}>{i + 1}. </Text>{t}</Text>)}</View>}
      </View>
    </View>);
}
const s = StyleSheet.create({
  wrap: { position: "absolute", left: space.md, right: space.md, zIndex: 30, alignItems: "center" },
  card: { width: "100%", maxWidth: 520, backgroundColor: color.navy, borderRadius: radius.lg, padding: space.md, gap: space.sm, ...shadow },
  top: { flexDirection: "row", alignItems: "center", gap: space.md }, ico: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.green, alignItems: "center", justifyContent: "center" },
  t: { color: "#fff", fontWeight: "800", fontSize: font.md }, d: { color: "#C9D6E0", fontSize: font.sm, lineHeight: 18, marginTop: 1 },
  x: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" }, xT: { color: "#C9D6E0", fontSize: 18 },
  cta: { minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: color.green, alignItems: "center", justifyContent: "center" }, ctaT: { color: "#fff", fontWeight: "800", fontSize: font.md },
  steps: { gap: 6, paddingTop: 2 }, step: { color: "#fff", fontSize: font.sm, lineHeight: 20 }, stepN: { color: "#7FE0B4", fontWeight: "800" },
});
