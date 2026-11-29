// Mijoz ulanishi: holat serverdan keladi (yagona manba), harakatlar `seq` bilan yuboriladi, uzilsa qayta ulanadi (§6.3).
export interface WS { readyState?: number; send(s: string): void; close(): void; onopen: (() => void) | null; onclose: ((e?: { code?: number }) => void) | null; onmessage: ((e: { data: string }) => void) | null }
export type WSFactory = (url: string) => WS;

export interface PendingCardView { id: string; text: string; mode: string; effect: any; file: string }
export interface RoomView { idleAskUntil?: number | null; visibility?: "open" | "locked" | "hidden"; startMode?: "host" | "full" | "bots"; kind?: "standard" | "student" | "corporate"; autoStartAt?: number | null; seats?: number; turnSeconds?: number; timerTotal?: number | null; mode?: "standard" | "quick" | "rated" | "tutorial"; limit?: { leftMs: number; deadline: number | null } | null; calc?: { mode: "auto" | "manual"; due: string[]; ledger?: Record<string, { cash: number; passive: number; flow: number }>; stats: Record<string, { firstTry: number; retried: number }> }; closed?: string; marketCards?: Record<number, { text: string; effect: any }>; names?: Record<string, { name: string; color: number; level?: number; photo?: string; gender?: "m" | "f"; cos?: { pawn?: string; frame?: string; avatar?: string } }>; code: string; members: { userId: string; bot: boolean; online: boolean; left?: boolean; unreliable?: boolean; autopilot?: boolean }[]; state: any | null; seq: number; deadline: number | null; pendingCard: PendingCardView | null; recapCard?: { text: string; title?: string } | null; chatRestricted?: string[]; dreams?: { name: string; price: number; text?: string; sector?: string; horizon?: "Hozirgi" | "Istiqbol" }[]; hostId?: string; professions?: Record<string, string>; lastCard?: { text: string; effect: any; mode: string; file: string; deck?: string; title?: string } | null }
/** Chat xabari: erkin matn yoki tayyor ibora tartib raqami (matni `uz.chat.phrases`da). */
export interface ChatMsg { id: number; from: string; at: number; text?: string; phrase?: number }
/** `lost`: ulanish uzilgan (yoki ilovadan chiqib qaytilgan) va yangi holat hali kelmagan; `restoredAt`: oxirgi tiklanish vaqti («Aloqa tiklandi» xabari uchun). */
export interface LobbyRow { id: string; code?: string; host: string; mode: "standard" | "student" | "corporate"; turnSeconds: 0 | 60 | 120; seats: number; players: number; locked: boolean }
export interface PlayingRow { id: string; host: string; mode: "standard" | "student" | "corporate"; round: number; players: number }
/** Jonli ro'yxat: ochiq/qulfli kutayotgan xonalar, hozir o'ynalayotganlar, jami sonlar va onlayn soni (server har o'zgarishda yuboradi). */
export interface Lobbies { restricted?: boolean; rooms: LobbyRow[]; playing: PlayingRow[]; stats: { playing: { rooms: number; players: number }; waiting: { rooms: number; players: number } }; online: number }
export interface PaywallInfo { error: "room_limit" | "no_coupon"; detail: { quota: { day: number | null; week: number | null; month: number | null }; usage: { day: number; week: number; month: number; resets: { day: number; week: number; month: number } }; coupons: number; plan: "start" | "plus" | "premium" } }
export interface ConnState { gateN?: number; paywall?: PaywallInfo | null; lobbies?: Lobbies | null; status: "connecting" | "online" | "offline"; room: RoomView | null; error: string | null; chat: ChatMsg[]; voice: string[]; lost: boolean; restoredAt: number | null; calcFb: { error: string; n: number; detail?: any } | null }

const PING = JSON.stringify({ type: "ping" }), HB_MS = 10_000, HB_DEAD_MS = 25_000, CONNECT_TIMEOUT_MS = 10_000;
export class Connection {
  state: ConnState = { status: "connecting", room: null, error: null, chat: [], voice: [], lost: false, restoredAt: null, calcFb: null };
  private fbN = 0;
  private ws: WS | null = null;
  private listeners = new Set<(s: ConnState) => void>();
  private retry = 0;
  private rx = 0; private hb: any = null; private ct: any = null; // nazorat: oxirgi xabar vaqti, ping intervali, ulanish kutish taymeri
  private closed = false;
  private rejoinCode: string | null = null; private watching = false; // jonli ro'yxatga obuna: qayta ulanganda tiklanadi
  private lastAct: { action: Record<string, unknown>; retries: number } | null = null; // eski holat raqami (stale_seq) bo'lsa, yangi holat kelgach harakat 3 martagacha qayta yuboriladi
  private retryNext = false;
  /** Ovozli aloqa signali (SDP/ICE) kelganda chaqiriladi (VoiceEngine o'rnatadi). */
  voiceSignal: ((from: string, data: any) => void) | null = null;
  private expecting = false; // xonaga kirish so'ralganmi (chiqqandan keyingi tasodifiy 'state' xabari e'tiborga olinmaydi)

  constructor(private url: string, private token: string, private make: WSFactory, private setTimer: (f: () => void, ms: number) => unknown = setTimeout) {}

  subscribe(f: (s: ConnState) => void) { this.listeners.add(f); f(this.state); return () => { this.listeners.delete(f); }; }
  private set(p: Partial<ConnState>) { this.state = { ...this.state, ...p }; for (const l of this.listeners) l(this.state); }

  connect() {
    this.closed = false;
    const ws = this.make(`${this.url}/ws?token=${encodeURIComponent(this.token)}`);
    this.ws = ws; this.armConnectTimeout(ws);
    ws.onopen = () => {
      this.clearConnectTimeout(); this.armWatch(ws);
      this.retry = 0; this.set({ status: "online", error: null });
      if (this.watching) this.send({ type: "lobbies", on: true });
      if (this.rejoinCode) { this.expecting = true; this.send({ type: "join", code: this.rejoinCode }); } // §6.3: qayta ulanganda holat tiklanadi
      else if (this.state.lost) this.set({ lost: false, restoredAt: Date.now() }); // xonada emas: kutiladigan holat yo'q
    };
    ws.onmessage = (e) => {
      this.rx = Date.now(); // har qanday xabar — ulanish tirik
      let m: any; try { m = JSON.parse(e.data); } catch { return; }
      if (m?.type === "pong") return; // proksi xato sahifasi va h.k. — e'tiborsiz
      if (m.type === "state") {
        if (!this.expecting && !this.state.room) return;
        this.rejoinCode = m.room.code; this.set({ room: m.room, error: null, ...(this.state.lost ? { lost: false, restoredAt: Date.now() } : {}) });
        // Eski holat tufayli rad etilgan harakat: yangi holat kelgach bir marta qayta yuboriladi (server navbat/qoidani baribir tekshiradi).
        if (this.retryNext && this.lastAct && this.lastAct.retries < 3) { this.retryNext = false; this.lastAct.retries++; this.send({ type: "act", seq: m.room.seq, action: this.lastAct.action }); }
      } else if (m.type === "lobbies") {
        this.set({ lobbies: { restricted: !!m.restricted, rooms: m.rooms ?? [], playing: m.playing ?? [], stats: m.stats, online: m.online ?? 0 } });
      } else if (m.type === "voice_state") {
        this.set({ voice: Array.isArray(m.members) ? (m.members as string[]) : [] });
      } else if (m.type === "voice_signal") {
        this.voiceSignal?.(String(m.from), m.data ?? {});
      } else if (m.type === "chat_log") {
        this.set({ chat: Array.isArray(m.msgs) ? (m.msgs as ChatMsg[]).slice(-100) : [] });
      } else if (m.type === "chat") {
        const msg = m.msg as ChatMsg; if (!msg || this.state.chat.some((x) => x.id === msg.id)) return;
        this.set({ chat: [...this.state.chat, msg].slice(-100) });
      } else if (m.type === "error") {
        if (typeof m.error === "string" && m.error.startsWith("calc_")) this.set({ calcFb: { error: m.error, n: ++this.fbN, detail: m.detail } }); // hisob javobi: shaklda ko'rsatiladi, umumiy xato emas
        else if (m.error === "stale_seq" && this.lastAct && this.lastAct.retries < 3) this.retryNext = true; // xatoni foydalanuvchiga ko'rsatmaymiz
        else if ((m.error === "room_limit" || m.error === "no_coupon") && m.detail) this.set({ paywall: { error: m.error, detail: m.detail } }); // limit tugadi: xato emas, paywall (kupon / Plus / Premium)
        else if (m.error === "subscription_required") this.set({ error: m.error, gateN: (this.state.gateN ?? 0) + 1 }); // obuna darvozasi: har urinishda qayta ochiladi
        else this.set({ error: m.error });
      }
    };
    ws.onclose = (e) => {
      this.clearConnectTimeout(); this.disarmWatch();
      if (e?.code === 4401) { this.closed = true; this.set({ status: "offline", error: "unauthorized" }); return; } // token eskirgan/yaroqsiz: qayta ulanish foydasiz, qayta kirish kerak
      this.set({ status: "offline", lost: true });
      if (this.closed) return;
      const delay = Math.min(10_000, 500 * 2 ** this.retry++);
      this.setTimer(() => this.connect(), delay);
    };
  }
  /** Nazorat: har 10 s ping; 25 s hech qanday xabar kelmasa ulanish «jim o'lgan» (tarmoq almashgan, uyqu) deb qayta ulanadi. Brauzer serverning ping kadrini ko'rsatmaydi, shuning uchun ilova darajasidagi ping kerak. */
  private armWatch(ws: WS) {
    this.disarmWatch(); this.rx = Date.now();
    const t: any = setInterval(() => {
      if (this.ws !== ws || this.closed) return;
      if (Date.now() - this.rx > HB_DEAD_MS) { this.resume(); return; }
      if (ws.readyState === undefined || ws.readyState === 1) { try { ws.send(PING); } catch { /* yopilgan: onclose qayta ulaydi */ } }
    }, HB_MS); t?.unref?.(); this.hb = t;
  }
  private disarmWatch() { if (this.hb) { clearInterval(this.hb); this.hb = null; } }
  /** Ulanish 10 s ichida ochilmasa (yomon tarmoq, jim bloklash) kutib o'tirmaymiz: yopib, qayta urinamiz. */
  private armConnectTimeout(ws: WS) {
    this.clearConnectTimeout();
    const t: any = setTimeout(() => { if (this.ws === ws && ws.readyState === 0) { try { ws.close(); } catch { /* */ } } }, CONNECT_TIMEOUT_MS); t?.unref?.(); this.ct = t;
  }
  private clearConnectTimeout() { if (this.ct) { clearTimeout(this.ct); this.ct = null; } }
  close() { this.closed = true; this.clearConnectTimeout(); this.disarmWatch(); this.ws?.close(); }
  /** Ilovadan/ustundan chiqib qaytildi (yoki tarmoq qaytdi): eski ulanish jim o'lgan bo'lishi mumkin — «Aloqa uzildi» ko'rsatib, yangi ulanish ochamiz va holatni qayta olamiz. */
  resume() {
    if (this.closed) return;
    this.set({ lost: true });
    this.clearConnectTimeout(); this.disarmWatch();
    const old = this.ws; if (old) { old.onopen = null; old.onmessage = null; old.onclose = null; try { old.close(); } catch { /* allaqachon yopiq */ } }
    this.retry = 0; this.connect();
  }
  /** Tarmoq uzildi (brauzer «offline» hodisasi): darrov xabar beramiz. */
  markLost() { if (!this.closed) this.set({ lost: true }); }
  /** Ulanish tayyor bo'lmasa yuborilmaydi (brauzer istisno otmasin); `false` — yuborilmadi. */
  send(o: unknown): boolean {
    const w = this.ws; if (!w || (w.readyState !== undefined && w.readyState !== 1)) { this.set({ error: "offline" }); return false; }
    try { w.send(JSON.stringify(o)); return true; } catch { this.set({ error: "offline" }); return false; }
  }

  private lastCreate: any[] | null = null;
  clearPaywall() { this.set({ paywall: null }); }
  /** Limit tugagach bitta kupon bilan shu sozlamalarda qayta ochish. */
  createWithCoupon() { const a = this.lastCreate; if (a) { this.set({ paywall: null }); (this as any).create(...a, true); } }
  create(turnSeconds: 0 | 30 | 60 | 120 = 60, calc: "auto" | "manual" = "auto", players?: number, mode?: "standard" | "quick" | "rated" | "tutorial", opts?: { visibility: "open" | "locked" | "hidden"; start: "host" | "full" | "bots"; kind?: "standard" | "student" }, coupon?: boolean) { this.lastCreate = [turnSeconds, calc, players, mode, opts]; this.expecting = true; this.send({ type: "create", turnSeconds, calc, ...(players ? { players } : {}), ...(mode && mode !== "standard" ? { mode } : {}), ...(opts ? { visibility: opts.visibility, start: opts.start, ...(opts.kind ? { kind: opts.kind } : {}) } : {}), ...(coupon ? { coupon: true } : {}) }); }
  join(code: string) { this.expecting = true; this.send({ type: "join", code: code.trim().toUpperCase() }); }
  start(events = true) { this.send({ type: "start", events }); }
  /** «Davom etasizmi?» — ha (xona egasi): zal yopilmaydi. */
  stay() { this.send({ type: "stay" }); }
  /** Jonli «Ochiq o'yinlar» ro'yxatiga obuna bo'lish / chiqish. */
  watchLobbies(on: boolean) { if (this.watching === on) return; this.watching = on; if (!on) this.set({ lobbies: null }); this.send({ type: "lobbies", on }); }
  leave() { this.expecting = false; this.rejoinCode = null; this.send({ type: "leave" }); this.set({ room: null, chat: [], voice: [] }); }
  /** «Men qaytdim»: avtopilotni o'chiradi. */
  resumePlay() { this.send({ type: "resume" }); }
  /** «Vaqtincha chiqib turish»: avtopilot yoqiladi (bankrot tahlilidan keyin ham). */
  breakPlay() { this.send({ type: "break" }); }
  /** Chat: erkin matn yoki tayyor ibora (xona a'zolariga). */
  sendChat(m: { text: string } | { phrase: number }) { return this.send({ type: "chat", ...m }); }
  /** Harakat: mijoz ko'rgan oxirgi `seq` bilan (eski holatdagi harakat serverda rad etiladi). */
  act(action: Record<string, unknown>) { this.lastAct = { action, retries: 0 }; this.retryNext = false; this.send({ type: "act", seq: this.state.room?.seq ?? 0, action }); }
}
