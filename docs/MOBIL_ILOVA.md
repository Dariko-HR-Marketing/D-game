# Mobil ilova (vaqtincha): telefonga o'rnatiladigan veb-ilova (PWA)

Native iOS/Android ilova (App Store / Google Play) chiqquncha o'yinchilar `tajriba24.uz` ni **telefonga ilova sifatida o'rnatib** o'ynaydi: bosh ekranda belgi, manzil qatorisiz to'liq ekran, tez ochilish. Alohida do'kon yoki to'lov kerak emas.

## O'yinchi uchun (nusxa ko'chirib yuboriladigan qo'llanma)

**Android (Chrome):**
1. `tajriba24.uz` ni oching.
2. Pastda chiqqan «Tajriba24 ni telefoningizga o'rnating» oynasidagi **«O'rnatish»** ni bosing.
3. Oyna chiqmasa: Chrome menyusi (⋮) → **«Ilovani o'rnatish»** (yoki «Bosh ekranga qo'shish»).

**iPhone / iPad (faqat Safari):**
1. `tajriba24.uz` ni **Safari** da oching (Chrome yoki Instagram ichki brauzerida o'rnatib bo'lmaydi).
2. Pastdagi **«Ulashish»** tugmasini (kvadratdan chiqqan strelka) bosing.
3. **«Bosh ekranga qo'shish»** → yuqori o'ngda **«Qo'shish»**.

O'rnatilgach belgi bosh ekranda turadi va ilova to'liq ekranda ochiladi.

## Nima qo'shildi (texnik)
| Imkoniyat | Qayerda |
|---|---|
| Manifest: nom, to'liq ekran (`standalone`), ranglar, maskable ikonkalar (192/512) | `client/public/manifest.webmanifest`, `client/public/icons/` |
| Service worker: ilova sifatida o'rnatish, internet yo'qolganda tushunarli sahifa | `client/public/sw.js`, `client/public/offline.html` |
| Ro'yxatdan o'tkazish va o'rnatish taklifini ushlash (CSP inline skriptni taqiqlagani uchun alohida fayl) | `client/public/pwa.js` |
| O'rnatish banneri: Android — bir bosishda; iOS — qadamlar; 7 kun yopiq turadi; o'rnatilgan ilovada chiqmaydi | `client/src/ui/InstallBanner.tsx`, `client/src/installApp.ts` |
| Ekran o'chmasligi (o'yin davomida) | `client/src/useWakeLock.ts` |
| iOS to'liq ekran, status bar, notch uchun xavfsiz chekkalar, ikki marta bosishda kattalashmaslik | `client/scripts/patch-html.mjs` |
| `sw.js`, `pwa.js`, `offline.html` doim yangi olinadi (kesh yo'q) | `deploy/vps/Caddyfile` |

## Xavfsizlik va ishonchlilik
- Service worker faqat o'z domenimizdagi **GET** so'rovlariga qaraydi; API (boshqa domen), WebSocket va POST so'rovlariga tegmaydi.
- Sahifa (HTML) har doim tarmoqdan olinadi: eski versiya qolib ketmaydi. Keshda faqat oflayn sahifa va ikonka turadi.
- Har deploy'da `sw.js` yangi versiya raqami oladi, eski keshlar o'zi o'chadi.
- O'yin natijasi baribir serverda hisoblanadi: oflayn rejimda o'ynab bo'lmaydi (shu sahifada aytilgan).

## Cheklovlar (halol)
- iOS'da bildirishnoma (push) va fonda ishlash cheklangan; Android'da keyin qo'shish mumkin.
- Ilova do'konlarida (App Store / Google Play) ko'rinmaydi: bu keyingi bosqich (Expo build, `client/app.json` tayyor). Do'kon to'lovi (SPEC §2.9) faqat native ilovada kerak bo'ladi.
- Mobil ovoz (WebRTC) PWA ichida brauzer qoidalari bilan ishlaydi (mikrofon ruxsati kerak).

## Tekshirish
```bash
curl -sI https://tajriba24.uz/sw.js | grep -i cache-control
curl -s https://tajriba24.uz/manifest.webmanifest | head -5
```
Chrome → DevTools → Application → Manifest / Service Workers bo'limida xato bo'lmasligi kerak.
