# Joylashtirish (deploy)

**Yo'l bitta:** o'z VPS'ingizda `deploy/vps/` (Docker Compose). Qaysi server olish, o'rnatish tartibi, zaxira va muammolar — **[`docs/SERVER.md`](SERVER.md)**.

## Arxitektura
- **Server** — Fastify + WebSocket (Docker, `Dockerfile`). Doimiy ishlaydigan jarayon kerak (taymerlar va xonalar xotirada): serverless va umumiy hosting mos emas.
- **PostgreSQL 16** — o'yin jurnali, snapshotlar, admin ma'lumotlari. Migratsiyalar server ishga tushganda o'zi bajariladi (`server/migrations`).
- **Veb mijoz** (Expo web) va **admin panel** (Vite) — `deploy/vps/Dockerfile.web` quradi, Caddy tarqatadi.
- **Caddy** — HTTPS (Let's Encrypt) va WebSocket (wss) proksisi.

## Server muhit o'zgaruvchilari
| O'zgaruvchi | Vazifa |
|---|---|
| `NODE_ENV` | `staging` (production haqiqiy autentifikatsiyasiz ataylab ishga tushmaydi) |
| `DATABASE_URL` | PostgreSQL ulanishi (compose o'zi beradi) |
| `CORS_ORIGINS` | mijoz va admin originlari (compose `APP_DOMAIN`/`ADMIN_DOMAIN` dan o'zi tuzadi) |
| `ADMIN_BOOTSTRAP_LOGIN`, `ADMIN_BOOTSTRAP_PASSWORD` | birinchi administrator (faqat hisoblar bo'sh bo'lganda); keyin olib tashlang |
| `ADMIN_REQUIRE_2FA` | `1` — 2FA majburiy (standart) |
| `ADMIN_TOKENS` | eski statik tokenlar (JSON); bo'sh qoldiring — 2FA/qulf ostida emas |
| `BACKUP_MARKER` | ixtiyoriy: zaxira oxirida yangilanadigan fayl (panelda ko'rsatiladi) |
| `METRICS_TOKEN` | `/metrics` uchun (bo'sh bo'lsa o'chirilgan) |
| `LOG_LEVEL`, `ROOM_IDLE_MINUTES`, `ROOM_IDLE_STARTED_HOURS`, `WS_CONNECT_RATE`, `WS_CONNECT_BURST`, `WS_PING_MS` | ixtiyoriy sozlamalar |

Konteyner sog'liq tekshiruvi: `GET /ready` (200 = server va baza ishlayapti).

## Ommaviy ishga tushirishdan oldin (to'siqlar)
1. Haqiqiy kirish: SMS / Google / Apple (`Authenticate` interfeysi tayyor; xizmat va kalitlar kerak).
2. Mustaqil xavfsizlik sinovi, yuridik masalalar (16 yosh, ma'lumot joylashuvi, o'chirish).
3. Prototipning qolgan ekranlari, karta rasmlari, ochiq qoidalar (`docs/OPEN_QUESTIONS.md`).
4. Monitoring: `docs/ops/alerts.yml`, `docs/ops/RUNBOOK.md`.

## Do'kon, ta'lim va turnirlar (qo'shimcha sozlamalar)

- `PUBLIC_URL` — ota-ona SMS havolalari uchun asosiy manzil (masalan `https://tajriba24.example`).
- `PAYMENT_WEBHOOK_SECRET` — `/pay/confirm` imzosi (HMAC-SHA256, sarlavha `x-signature`). Bo'sh bo'lsa marshrut yopiq.
- To'lov provayderi ulanmaguncha xaridlar `payments_unavailable` qaytaradi — bu kutilgan holat.
- Narxlar va bepul tarif chegaralari admin panelda «Do'kon va Plus» bo'limida kiritiladi; bo'sh narx = sotuv yopiq.
- Migratsiya `005_docs.sql` avtomatik qo'llanadi.

## Admin birinchi marta

1. `.env` ga `ADMIN_BOOTSTRAP_LOGIN` va `ADMIN_BOOTSTRAP_PASSWORD` yozing, `docker compose up -d`.
2. `https://admin.<domen>` da kiring → parolni almashtiring → 2FA ni sozlang.
3. «Admin hisoblari»da jamoa uchun shaxsiy hisoblar yarating; bootstrap o'zgaruvchilarini `.env` dan olib tashlang. Batafsil: [ADMIN.md](ADMIN.md).

## Kontent (kartalar, orzular) va deploy
Kontent (`content/data/*.json`) kod bilan yetkaziladi, lekin server uni **PostgreSQL dagi versiyalardan** o'qiydi: baza bo'sh bo'lmasa paket faqat birinchi ishga tushishda ishlatilardi, shuning uchun deploy'dan keyin ham eski kartalar turardi. Endi har ishga tushishda paket bazadagi faol versiya bilan solishtiriladi (`ContentRegistry.syncPackage`):
- Farq bo'lsa **yangi versiya** («Paket yangilandi (xesh)») yaratiladi va faollashadi; o'yinlar o'zlari boshlangan versiyada davom etadi, faqat yangi o'yinlar yangi kartalarni oladi.
- Faol versiya **admin tahriri** bo'lsa avtomatik almashtirilmaydi (jurnalda ogohlantirish); admin `POST /admin/content/sync-package` (ruxsat `content.publish`) paketni majburan faollashtiradi (admin tahrirlari almashtiriladi, eski versiyalar saqlanadi).
- O'chirish: `CONTENT_SYNC=off`.
Tekshirish: admin → kontent versiyalari ro'yxatida eng oxirgi versiya «Paket yangilandi» va faol bo'lishi kerak.

## Ovozli aloqa (WebRTC): STUN/TURN
**Tez yoqish (tavsiya):** serverda `cd /opt/tajriba24/deploy/vps && bash enable-turn.sh` — skript sirni yaratadi (ko'rsatmaydi), IP va domenni `.env` ga yozadi, `ufw` bo'lsa portlarni ochadi, coturn va serverni ishga tushiradi va tekshiradi. VPS provayderi paneldagi devorda ham 3478 (udp+tcp) va 49152–49452 (udp) ochilishi kerak. Keyin admin → Tizim sahifasida «TURN yoqilgan» chiqadi.

Audio o'yinchilar o'rtasida **to'g'ridan-to'g'ri** (P2P) o'tadi; server faqat signal uzatadi va audioni saqlamaydi. Ko'p tarmoqlarda to'g'ridan-to'g'ri ulanish ishlaydi, lekin ba'zilarida (korporativ tarmoq, simmetrik NAT, ba'zi mobil operatorlar) **TURN** kerak bo'ladi — aks holda «ulanmadi» deb ko'rinadi.
1. `deploy/vps/.env` da `ICE_SERVERS` (JSON massiv) bering. Bo'sh bo'lsa ommaviy STUN (`stun.l.google.com`) ishlatiladi — u faqat manzilni aniqlaydi (IP shu xizmatga ko'rinadi).
2. **TURN (coturn) shu repoda tayyor** (`deploy/vps/docker-compose.yml`, profil `turn`; hujjat bilan tekshirilgan sozlama, lekin haqiqiy tarmoqda qo'lda sinash kerak): `.env` ga `TURN_SECRET` (uzun sir), `TURN_REALM`, `TURN_EXTERNAL_IP` (serverning ochiq IP si) va `TURN_URLS` (masalan `turn:turn.tajriba24.uz:3478?transport=udp,turn:turn.tajriba24.uz:3478?transport=tcp`) yozing; xavfsizlik devorida `3478/udp+tcp` va `49152–49452/udp` oching; `docker compose --profile turn up -d turn` va serverni qayta ishga tushiring.
3. **Vaqtinchalik hisob (REST/HMAC):** server har foydalanuvchiga `/voice/config` da 1 soatlik (`TURN_TTL_S`) login/parol beradi; doimiy parol mijozga chiqmaydi. coturn ichki tarmoqqa (127.x, 10.x, 192.168.x va h.k.) relay qilishni taqiqlaydi. TURN trafigi sarflanadi (audio ~ 30–50 kb/s bitta ulanishga) — kuzatib boring. `ICE_SERVERS` hamon STUN yoki tashqi TURN uchun ishlaydi (TURN_* bilan birga qo'shiladi).
4. Tekshirish: ikki turli tarmoqdan (masalan, Wi-Fi va mobil internet) o'yinga kirib, chatdagi «Ovozga qo'shilish» ni bosing; ikkala tomonda «ulangan» ko'rinishi kerak.
Native ilovalar (iOS/Android) uchun ovoz keyingi bosqich: `react-native-webrtc` va Expo dev client kerak; hozir ovoz veb-versiyada (telefon brauzerida ham ishlaydi).

## Obuna darvozasi (majburiy obuna) sozlamasi
Maxfiy kalitlar **repoga va GitHub'ga yozilmaydi**: ular faqat serverdagi `deploy/vps/.env` faylida turadi (GitHub Secrets faqat serverga ulanish uchun, ilova kalitlari uchun emas). Telegram uchun:
```
GATE_TG_BOT_TOKEN=<BotFather tokeni>
GATE_TG_BOT_USERNAME=Tajriba24_bot
GATE_TG_CHANNEL=@tajriba24_uz
GATE_TG_WEBHOOK_SECRET=<openssl rand -hex 24 natijasi>
```
`GATE_PUBLIC_API_URL` o'zi `https://$API_DOMAIN` bo'ladi. Guruh majburiy bo'lishi uchun `GATE_TG_GROUP=@guruh` yoziladi va bot guruhda administrator bo'ladi; tavsiyaviy bo'lsa bo'sh qoladi. Facebook sahifasi: `GATE_FB_URL`. **Batafsil va aniq buyruqlar: [OVOZ_VA_SOZLAMALAR.md](OVOZ_VA_SOZLAMALAR.md).** Yulduzcha XP: `SOCIAL_STAR_XP`. Oferta roziligi: `OFFER_VERSION` (bo'sh = o'chiq; yurist tasdiqlagach yoziladi). O'zgartirgach: `docker compose up -d server`. Holat: admin panel → «Obuna darvozasi».

Guruh **tavsiyaviy** (majburiy emas) bo'lsa faqat havola beriladi, `GATE_TG_GROUP` yozilmaydi:
```
GATE_TG_GROUP_URL=https://t.me/tajriba24_group
```
Hamma obuna Telegram botda bitta panelda (kanal, tavsiya guruhi; Instagram/YouTube yoqilsa ular ham). `GATE_PUBLIC_API_URL` o'zgargan yoki bot yangi bo'lsa, server qayta ishga tushganda webhook o'zi qayta ulanadi (`message` va `callback_query`).


## Deploy'dan keyin sayt tashqaridan ochilmasa (ufw + Docker)
Belgi: serverning o'zida `curl` ishlaydi (`api/ready` 200), lekin telefon va kompyuterdan sayt ochilmaydi; `tcpdump -ni any 'tcp port 443 and not net 127.0.0.0/8 and not net 172.16.0.0/12'` tashqi `Flags [S]` paketlarni ko'rsatadi, javob (`Out`) yo'q.

Sabab (2026-11-29 voqeasi): `ufw` ning Docker integratsiyasi `DOCKER-USER` zanjirida `172.16.0.0/12` ga yangi ulanishlarni rad etadi (`ufw-docker-logging-deny`). Tashqi so'rov DNAT'dan keyin konteyner manziliga (`172.18.0.x`) boradi va, agar unga `ufw route` ruxsati bo'lmasa, tashlanadi. Avval konteyner IP'siga bog'langan qoidalar (`allow vps-web-1 443/tcp`) bor edi; deploy konteynerni qayta yaratganda IP o'zgardi va ruxsat yaroqsiz bo'lib qoldi.

Tekshirish: `iptables -L ufw-docker-logging-deny -v -n` (DROP hisoblagichi saytga kirishda o'sadimi).
Doimiy tuzatish (IP'ga bog'liq emas):
```bash
ufw route allow proto tcp from any to any port 80
ufw route allow proto tcp from any to any port 443
ufw route allow proto udp from any to any port 443
```
Eski IP'li `ufw route` qoidalarini `ufw status numbered` dan topib `ufw delete N` bilan o'chirish mumkin. Deploy skripti (`.github/workflows/deploy.yml`) `/ready` ni tashqi manzildan tekshiradi; qizil chiqsa, avval shu bo'limga qarang.
