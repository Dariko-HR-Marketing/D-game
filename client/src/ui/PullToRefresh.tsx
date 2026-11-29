import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { uz } from "../i18n/uz";
import { color, font, radius, shadow, space } from "../theme";

const START_ZONE = 150, TRIGGER = 110;
/** Pastga tortib yangilash (telefon veb/ilova, sensorli ekran). Faqat ekranning tepa qismidan boshlangan tortish hisobga olinadi va yo'l ustidagi hamma aylantiriladigan joy eng tepada bo'lishi kerak:
 *  o'yin taxtasi, ro'yxatlar va matn kiritish bilan to'qnashmaydi. `onRefresh` — yumshoq yangilash (xonada qayta ulanish) yoki sahifani qayta yuklash. Veb'dan boshqa joyda hech narsa qilmaydi. */
export function PullToRefresh({ onRefresh }: { onRefresh: () => void }) {
  const [pull, setPull] = useState(0); const [busy, setBusy] = useState(false); const st = useRef<{ y: number; on: boolean }>({ y: 0, on: false }); const cb = useRef(onRefresh); cb.current = onRefresh;
  useEffect(() => {
    const d: any = (globalThis as any).document; if (!d?.addEventListener || !("ontouchstart" in (globalThis as any))) return;
    const atTop = (el: any): boolean => { for (let n = el; n && n !== d.body && n !== d.documentElement; n = n.parentElement) { if (n.scrollTop > 0) return false; } return true; };
    const isField = (el: any) => !!el?.closest?.("input,textarea,[contenteditable=true]");
    const start = (e: any) => { const t = e.touches?.[0]; st.current = { y: t?.clientY ?? 0, on: !!t && e.touches.length === 1 && t.clientY <= START_ZONE && atTop(e.target) && !isField(e.target) }; };
    const move = (e: any) => { if (!st.current.on) return; const t = e.touches?.[0]; if (!t) return; const dy = t.clientY - st.current.y; if (dy <= 0) { setPull(0); return; } setPull(Math.min(dy, 160)); };
    const end = () => { if (!st.current.on) return; st.current.on = false; setPull((p) => { if (p >= TRIGGER) { setBusy(true); setTimeout(() => { cb.current(); setTimeout(() => setBusy(false), 1200); }, 150); } return 0; }); };
    d.addEventListener("touchstart", start, { passive: true }); d.addEventListener("touchmove", move, { passive: true }); d.addEventListener("touchend", end, { passive: true }); d.addEventListener("touchcancel", end, { passive: true });
    return () => { d.removeEventListener("touchstart", start); d.removeEventListener("touchmove", move); d.removeEventListener("touchend", end); d.removeEventListener("touchcancel", end); };
  }, []);
  if (!pull && !busy) return null;
  const ready = pull >= TRIGGER;
  return (
    <View pointerEvents="none" style={[s.wrap, { transform: [{ translateY: busy ? 8 : Math.min(pull, 90) - 36 }] }]} role="status" accessibilityLiveRegion="polite" testID="pull-refresh">
      <View style={[s.pill, (ready || busy) && s.ready]}><Text style={[s.t, (ready || busy) && { color: "#fff" }]}>{busy ? uz.conn.refreshing : ready ? uz.conn.pullGo : uz.conn.pullHint}</Text></View>
    </View>);
}
const s = StyleSheet.create({
  wrap: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center", zIndex: 96 },
  pill: { paddingHorizontal: space.lg, minHeight: 36, borderRadius: radius.pill, backgroundColor: color.white, justifyContent: "center", ...shadow }, ready: { backgroundColor: color.green },
  t: { color: color.navy, fontWeight: "800", fontSize: font.sm },
});
