import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { autoProfiles, passGate } from "./_seed";
import { buildApp } from "../src/app";
// Aloqa uzilishi ko'rigi: server o'chadi -> «Aloqa uzildi» + (6 s dan keyin) «Qayta ulanish»/«Sahifani yangilash»; server qaytadi -> «Aloqa tiklandi». `OUT=papka`.
const WEB = process.env.WEB ?? "http://localhost:8081", OUT = process.env.OUT ?? "/tmp/conn"; process.env.CORS_ORIGINS = WEB; mkdirSync(OUT, { recursive: true });
let x = buildApp(); await x.app.listen({ port: 3000, host: "127.0.0.1" });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), args: ["--no-sandbox"] }); autoProfiles(x, b);
let failed = 0; const check = (ok: boolean, m: string) => { console.log(ok ? "OK   " : "XATO ", m); if (!ok) failed++; };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }); await c.addInitScript((u) => { localStorage.setItem("tajriba24-dev-user", u); localStorage.setItem("tajriba24-tours-off", "1"); }, "connuser");
const p = await c.newPage(); await p.goto(WEB); await passGate(p); await p.getByRole("button", { name: /^Yangi o'yin/ }).waitFor({ timeout: 20000 });
check((await p.getByTestId("conn-banner").count()) === 0, "ulanish bor: banner yo'q");
await x.app.close(); await p.getByTestId("conn-banner").waitFor({ timeout: 8000 }); check(true, "server o'chdi: «Aloqa uzildi» banneri chiqdi"); await p.screenshot({ path: `${OUT}/1-down.png` });
check((await p.getByTestId("conn-retry").count()) === 0, "dastlab tugmalar yo'q (qisqa uzilish)");
await p.waitForTimeout(7000); check((await p.getByTestId("conn-retry").count()) === 1 && (await p.getByTestId("conn-reload").count()) === 1, "6 s dan keyin «Qayta ulanish» va «Sahifani yangilash» tugmalari chiqdi"); await p.screenshot({ path: `${OUT}/2-buttons.png` });
x = buildApp(); await x.app.listen({ port: 3000, host: "127.0.0.1" }); autoProfiles(x, b);
await p.getByTestId("conn-retry").click().catch(() => {}); await p.waitForFunction(() => !document.querySelector("[data-testid=conn-retry]"), null, { timeout: 15000 }); check(true, "server qaytdi: qayta ulandi (tugmalar yo'qoldi)");
await p.waitForTimeout(3500); check((await p.getByTestId("conn-banner").count()) === 0, "«Aloqa tiklandi» ham yopildi");
await b.close(); await x.app.close(); console.log(failed ? `XATOLAR: ${failed}` : "ULANISH: hammasi o'tdi"); process.exit(failed ? 1 : 0);
