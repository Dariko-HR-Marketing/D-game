import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
const WEB = process.env.WEB ?? "http://localhost:8081", OUT = "/tmp/land";
import { mkdirSync } from "node:fs"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined, args: ["--no-sandbox"] });
for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1920, 1080], [2560, 1440], [844, 390]] as const) {
  const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" }); const p = await c.newPage(); await p.goto(WEB);
  await p.getByRole("button", { name: "Sinab ko'rish" }).first().waitFor({ timeout: 15000 }); await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/${w}x${h}.png` });
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log(w, h, "gorizontal:", ov); await c.close();
}
await b.close();
