import React from "react";
import { StyleSheet, View } from "react-native";
import { color } from "../theme";

/** Ilova foni (2026-11-29, buyurtmachi: «fonda rasm bo'lmasin, o'yinga xalaqit qiladi»): rasmsiz, juda yumshoq pastel-yashil gradient (buyurtmachi namunasi ranglari). Hech qanday rasm, shakl yoki naqsh yo'q; eng to'q joyi ham #E9F2EE — asosiy matn (#4A5B6C) kontrasti ≥ 5.6 (WCAG AA ≥ 4.5). Bosilmaydi va ekran o'qish dasturiga ko'rinmaydi. */
const BG = "linear-gradient(180deg, #F6FAF8 0%, #EEF5F1 55%, #E9F2EE 100%)";

export function AppBackdrop() {
  return <View style={s.fill} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" testID="app-backdrop"><View style={[s.fill, { backgroundImage: BG } as any]} /></View>;
}
const s = StyleSheet.create({ fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color.bg } });
