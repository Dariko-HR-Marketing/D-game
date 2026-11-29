import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { uz } from "../i18n/uz";
import { color, font, HEADER_H, radius, space, tone, surface } from "../theme";
import type { ConnState } from "../net/connection";

const RESTORED_MS = 2600, MIN_DOWN_MS = 1200;
/** Aloqa holati: uzilgan/ilovadan qaytilgan paytda «Aloqa uzildi. Qayta ulanmoqda…», holat qaytgach qisqa «Aloqa tiklandi». Ekranning tepasida, hamma sahifada bir xil. */
export function ConnBanner({ st, onRetry, onReload }: { st: Pick<ConnState, "status" | "lost" | "restoredAt">; onRetry?: () => void; onReload?: () => void }) {
  const down = st.lost || st.status === "offline";
  const [phase, setPhase] = useState<"none" | "down" | "ok">(down ? "down" : "none"); const since = useRef(down ? Date.now() : 0);
  useEffect(() => {
    if (down) { if (phase !== "down") { since.current = Date.now(); setPhase("down"); } return; }
    if (phase !== "down") return;
    // Qisqa uzilish ham ko'rinsin (yaltirab o'tib ketmasin): «uzildi» kamida MIN_DOWN_MS turadi, so'ng «tiklandi»
    const h = setTimeout(() => setPhase("ok"), Math.max(0, MIN_DOWN_MS - (Date.now() - since.current))); return () => clearTimeout(h);
  }, [down, phase]);
  useEffect(() => { if (phase !== "ok") return; const h = setTimeout(() => setPhase("none"), RESTORED_MS); return () => clearTimeout(h); }, [phase]);
  const [slow, setSlow] = useState(false); // uzilish uzoq cho'zilsa (6 s) qo'lda «Qayta ulanish» / «Sahifani yangilash» tugmalari chiqadi
  useEffect(() => { if (phase !== "down") { setSlow(false); return; } const h = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(h); }, [phase]);
  if (phase === "none") return null;
  const bad = phase === "down";
  return (
    <View pointerEvents="box-none" style={s.wrap} testID="conn-banner">
      <View style={[s.pill, bad ? s.down : s.ok]} role={bad ? "alert" : "status"} accessibilityLiveRegion={bad ? "assertive" : "polite"}>
        <View style={[s.dot, { backgroundColor: bad ? tone.bad : tone.good }]} aria-hidden />
        <Text style={[s.t, { color: bad ? tone.bad : tone.good }]}>{bad ? uz.conn.lost : uz.conn.restored}</Text>
        {bad && slow && !!onRetry && <Pressable accessibilityRole="button" onPress={onRetry} style={s.btn} testID="conn-retry"><Text style={s.btnT}>{uz.conn.retry}</Text></Pressable>}
        {bad && slow && !!onReload && <Pressable accessibilityRole="button" onPress={onReload} style={[s.btn, s.btnOn]} testID="conn-reload"><Text style={[s.btnT, { color: "#fff" }]}>{uz.conn.reload}</Text></Pressable>}
      </View>
    </View>);
}
const s = StyleSheet.create({
  wrap: { position: "absolute", top: 4, left: space.md, right: space.md, alignItems: "center", zIndex: 95, minHeight: HEADER_H - 8, justifyContent: "center" },
  pill: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: space.sm, paddingVertical: 4, paddingHorizontal: space.lg, minHeight: 40, borderRadius: radius.pill, borderWidth: 2, maxWidth: 560, shadowColor: "#08263E", shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  down: { backgroundColor: surface.bad, borderColor: tone.bad }, ok: { backgroundColor: surface.good, borderColor: tone.good },
  dot: { width: 10, height: 10, borderRadius: 5 }, btn: { minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, borderColor: tone.bad, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }, btnOn: { backgroundColor: tone.bad }, btnT: { color: tone.bad, fontWeight: "800", fontSize: font.sm }, t: { fontSize: font.md, fontWeight: "800" },
});
void color;
