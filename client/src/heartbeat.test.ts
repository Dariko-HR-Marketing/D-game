import { describe, it, expect, vi, afterEach } from "vitest";
import { Connection, WS } from "./net/connection";

class FakeWS implements WS {
  static all: FakeWS[] = []; sent: string[] = []; readyState = 0;
  onopen: any = null; onclose: any = null; onmessage: any = null;
  constructor(public url: string) { FakeWS.all.push(this); }
  send(s: string) { this.sent.push(s); } close() { this.readyState = 3; this.onclose?.(); }
  open() { this.readyState = 1; this.onopen?.(); }
}
afterEach(() => { vi.useRealTimers(); });
describe("ulanish nazorati (jim uzilgan ulanish)", () => {
  it("har 10 s ping yuboradi; javob (pong) kelsa ulanish saqlanadi", () => {
    vi.useFakeTimers(); FakeWS.all = []; const c = new Connection("ws://x", "t", (u) => new FakeWS(u), () => 0); c.connect(); const w = FakeWS.all[0]; w.open();
    vi.advanceTimersByTime(10_000); expect(w.sent.filter((s) => s.includes('"ping"')).length).toBe(1);
    w.onmessage({ data: JSON.stringify({ type: "pong" }) }); vi.advanceTimersByTime(20_000); w.onmessage({ data: JSON.stringify({ type: "pong" }) }); vi.advanceTimersByTime(10_000);
    expect(FakeWS.all.length).toBe(1); expect(c.state.lost).toBeFalsy(); expect(c.state.error).toBeNull();
    c.close();
  });
  it("25 s hech qanday xabar kelmasa ulanish jim o'lgan deb qayta ulanadi (aloqa uzildi ko'rsatiladi)", () => {
    vi.useFakeTimers(); FakeWS.all = []; const c = new Connection("ws://x", "t", (u) => new FakeWS(u), () => 0); c.connect(); FakeWS.all[0].open();
    vi.advanceTimersByTime(40_000); expect(FakeWS.all.length).toBeGreaterThan(1); expect(c.state.lost).toBe(true);
    FakeWS.all[FakeWS.all.length - 1].open(); expect(c.state.lost).toBe(false); c.close();
  });
  it("10 s ichida ochilmagan ulanish yopiladi (qayta urinish onclose orqali)", () => {
    vi.useFakeTimers(); FakeWS.all = []; const timers: (() => void)[] = []; const c = new Connection("ws://x", "t", (u) => new FakeWS(u), (f) => { timers.push(f); return 0; }); c.connect();
    vi.advanceTimersByTime(10_001); expect(FakeWS.all[0].readyState).toBe(3); expect(timers.length).toBe(1); // qayta ulanish rejalashtirildi
    c.close();
  });
});
