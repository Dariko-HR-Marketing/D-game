import { describe, it, expect } from "vitest";
import WebSocket from "ws";
import { buildApp } from "./app";

describe("mijoz nazorat pingi", () => {
  it("{type:ping} ga {type:pong} qaytadi (jim uzilgan ulanishni mijoz aniqlashi uchun)", async () => {
    const x = buildApp(); await x.app.listen({ port: 0 }); const port = (x.app.server.address() as any).port;
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?token=alice`); const msgs: any[] = []; ws.on("message", (d) => msgs.push(JSON.parse(d.toString())));
    await new Promise((r) => ws.on("open", r)); ws.send(JSON.stringify({ type: "ping" }));
    for (let i = 0; i < 300 && !msgs.some((m) => m.type === "pong"); i++) await new Promise((r) => setTimeout(r, 10));
    expect(msgs.some((m) => m.type === "pong")).toBe(true); expect(msgs.some((m) => m.type === "error")).toBe(false);
    ws.close(); await x.app.close();
  });
});
