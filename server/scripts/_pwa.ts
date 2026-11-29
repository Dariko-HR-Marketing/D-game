import { existsSync, mkdirSync } from "node:fs";
import { execSync, spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { autoProfiles, passGate } from "./_seed";
import { buildApp } from "../src/app";
// PWA tekshiruvi: manifest va ikonkalar, service worker, oflayn sahifa, o'rnatish banneri. `OUT=papka`; oldindan client export:web va `cd client/dist && python3 -m http.server 8081`.
const WEB = process.env.WEB ?? "http://localhost:8081", OUT = process.env.OUT ?? "/tmp/pwa"; process.env.CORS_ORIGINS = WEB; mkdirSync(OUT, { recursive: true });
const x = buildApp(); await x.app.listen({ port: 3000, host: "127.0.0.1" });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined), args: ["--no-sandbox"] }); autoProfiles(x, b);
let failed = 0; const check = (ok: boolean, m: string) => { console.log(ok ? "OK   " : "XATO ", m); if (!ok) failed++; };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "allow" }); await c.addInitScript((u) => { localStorage.setItem("tajriba24-dev-user", u); localStorage.setItem("tajriba24-tours-off", "1"); }, "pwauser");
const p = await c.newPage(); const errs: string[] = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
await p.goto(WEB); await passGate(p); await p.getByRole("button", { name: /^Yangi o'yin/ }).waitFor({ timeout: 20000 });
const man: any = await p.evaluate(`(async () => { const j = await (await fetch("/manifest.webmanifest")).json(); const st = []; for (const i of j.icons) st.push(i.src + ":" + (await fetch(i.src)).status + ":" + i.purpose); return { j, st }; })()`);
check(man.j.display === "standalone" && !!man.j.id, `manifest: ${man.j.name}, ${man.j.display}`); check(man.st.every((s: string) => s.includes(":200:")), `ikonkalar 200: ${man.st.length} ta`); check(man.st.some((s: string) => s.endsWith("maskable")), "maskable ikonka bor");
const sw = await p.evaluate(`(async () => { try { const r = await navigator.serviceWorker.ready; return !!r.active; } catch (e) { return false; } })()`); check(sw, "service worker faol");
const keys: string[] = await p.evaluate(`caches.keys()`); check(keys.some((k: string) => k.startsWith("t24-shell-")) && !keys.some((k: string) => k.includes("__BUILD__")), `keshlar: ${keys.join(",")}`);
const off = await p.evaluate(`(async () => { const r = await caches.match("/offline.html"); return r ? (await r.text()).includes("Internet aloqasi yo'q") : false; })()`); check(off, "oflayn sahifa keshda");
// haqiqiy oflayn: statik serverni to'xtatamiz (Playwright setOffline service worker so'rovlariga ta'sir qilmaydi)
execSync("pkill -f '[h]ttp.server 8081' || true"); await p.waitForTimeout(400); await p.goto(WEB, { waitUntil: "load" }).catch(() => {}); await p.waitForTimeout(600);
const html = await p.content(); check(html.includes("Internet aloqasi yo'q"), "server o'chiq: oflayn sahifa ko'rinadi"); if (!html.includes("Internet aloqasi")) console.log("   sahifa:", html.replace(/\s+/g, " ").slice(0, 200));
spawn("python3", ["-m", "http.server", "8081"], { cwd: new URL("../../client/dist", import.meta.url).pathname, detached: true, stdio: "ignore" }).unref(); await p.waitForTimeout(1200);
await p.goto(WEB); await p.getByRole("button", { name: /^Yangi o'yin/ }).waitFor({ timeout: 20000 });
check((await p.getByTestId("install-banner").count()) === 0, "taklif hodisasi yo'q: banner yo'q");
await p.evaluate(`window.__t24Install = { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "dismissed" }) }; window.dispatchEvent(new Event("t24-install-ready"));`);
await p.getByTestId("install-banner").waitFor({ timeout: 4000 }); await p.screenshot({ path: `${OUT}/banner.png` }); check(true, "Android: «O'rnatish» banneri chiqdi");
await p.getByTestId("install-close").click(); await p.waitForTimeout(300); check((await p.getByTestId("install-banner").count()) === 0, "yopildi (7 kun eslab qoladi)");
check(errs.length === 0, `sahifa xatolari: ${errs.length}`); if (errs.length) console.log(errs);
await b.close(); await x.app.close(); console.log(failed ? `XATOLAR: ${failed}` : "PWA: hammasi o'tdi"); process.exit(failed ? 1 : 0);
