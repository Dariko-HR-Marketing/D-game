import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { autoProfiles, joinByCode, pickDream } from "./_seed";
import { buildApp } from "../src/app";
// Katta aylana taxtasi ko'rigi: har xil ekran o'lchamida (aralash: bitta kichik, bitta katta aylana o'yinchisi). `OUT=papka`.
// SMALL=1: ikkala o'yinchi kichik aylanada (kichik taxta ko'rigi)
const WEB = process.env.WEB ?? "http://localhost:8081", OUT = process.env.OUT ?? "/tmp/big"; process.env.CORS_ORIGINS = WEB; mkdirSync(OUT, { recursive: true });
const x = buildApp(); await x.app.listen({ port: 3000, host: "127.0.0.1" });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), args: ["--no-sandbox"] }); autoProfiles(x, b);
const onboard = async (p: any) => { const t = p.getByRole("button", { name: "O'tkazib yuborish" }); if (await t.count()) await t.click(); };
for (const [tag, w, h] of [["w1889", 1889, 842], ["w1440", 1440, 900], ["w1366", 1366, 768], ["w2560", 2560, 1080], ["w1024", 1024, 768]] as [string, number, number][]) {
  const mk = async (uid: string) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" }); await c.addInitScript((u) => { localStorage.setItem("tajriba24-dev-user", u); localStorage.setItem("tajriba24-tours-off", "1"); localStorage.setItem("tajriba24-roll-modal", "off"); }, uid); const p = await c.newPage(); await p.goto(WEB); return p; };
  const a = await mk("ba" + tag), c = await mk("bb" + tag);
  await a.getByRole("button", { name: /^Yangi o'yin/ }).waitFor({ timeout: 20000 }); await a.getByRole("button", { name: /^Yangi o'yin/ }).click(); await a.waitForSelector("[data-testid=lobby-code]");
  const code = (await a.locator("[aria-label^='Maydon kodi']").textContent())!.trim(); await joinByCode(c, code); await c.waitForSelector("text=Maydon egasi");
  await a.getByRole("button", { name: "O'yinni boshlash" }).click(); await a.waitForSelector("text=Orzuingizni tanlang"); await pickDream(a); await c.waitForSelector("text=Orzuingizni tanlang"); await pickDream(c);
  await a.waitForSelector("text=Naqd", { timeout: 60000 }); await onboard(a); await c.waitForSelector("text=Naqd", { timeout: 60000 });
  const room = x.rooms.rooms.get(code)!; const st = room.state as any;
  if (!process.env.SMALL) { st.players[0].circle = "big"; st.players[0].pos = 7; st.players[1].circle = "small"; st.players[1].pos = 5; } else { st.players[0].pos = 9; st.players[1].pos = 21; } (x.rooms as any).emit(room);
  await a.waitForTimeout(900); await a.screenshot({ path: `${OUT}/${tag}.png` });
  await c.close(); await a.close();
}
await b.close(); await x.app.close(); console.log("tayyor:", OUT);
