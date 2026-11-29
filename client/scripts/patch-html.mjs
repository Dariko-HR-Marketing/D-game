// Veb eksportdan keyin index.html ni tuzatadi: til (uz — brauzer «tarjima qilinsinmi?» deb so'ramasin), mavzu rangi, tavsif,
// PWA (manifest, ikonka), yuklanish paytida bo'sh oq ekran o'rniga rangli fon va matn.
import { readFileSync, writeFileSync } from "node:fs";
import { seoHead } from "./seo.mjs";
const f = new URL("../dist/index.html", import.meta.url);
let h = readFileSync(f, "utf8");
const once = (a, b) => { if (!h.includes(a)) throw new Error("index.html shabloni o'zgargan: " + a); h = h.replace(a, b); };
once('<html lang="en">', '<html lang="uz" translate="no">');
once('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />\n    <meta name="theme-color" content="#08263E" />\n    <link rel="icon" type="image/x-icon" href="/favicon.ico" />\n    <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png" />\n    <link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16.png" />\n    <link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-180.png" />\n    <meta name="color-scheme" content="light" />\n    <meta name="google" content="notranslate" />\n    <meta name="description" content="Tajriba24 onlayn — moliyaviy savodxonlik, pul oqimi va passiv daromad yaratishni o\'rgatadigan stol o\'yinining onlayn versiyasi." />\n    <meta name="apple-mobile-web-app-capable" content="yes" />\n    <meta name="mobile-web-app-capable" content="yes" />\n    <meta name="apple-mobile-web-app-title" content="Tajriba24" />\n    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n    <meta name="format-detection" content="telephone=no" />\n    <link rel="manifest" href="/manifest.webmanifest" />\n    <link rel="apple-touch-icon" href="/icons/icon-180.png" />');
once("<title>Tajriba24</title>", "<title>Tajriba24 onlayn</title>");
// birinchi bo'yash: bundle yuklanguncha fon rangi (oq chaqnash yo'q) va oddiy yuklanish belgisi
once("body {\n        overflow: hidden;\n      }", "body {\n        overflow: hidden;\n        background: #F4F7F8;\n        overscroll-behavior: none;\n        -webkit-text-size-adjust: 100%;\n      }\n      #boot { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; font: 700 18px system-ui, sans-serif; color: #08263E; letter-spacing: 1px }\n      #root:not(:empty) + #boot { display: none }");
once('<div id="root"></div>', '<div id="root"></div>\n    <div id="boot" aria-hidden="true"><img src="/brand/Tajriba24_Asosiy_och.svg" alt="" width="220" height="64" style="width:220px;height:auto" /></div>');
// PWA: o'rnatish taklifi va service worker ro'yxati alohida fayl (CSP inline skriptga ruxsat bermaydi); xavfsiz chekkalar (notch/bosh chiziq) va ikki marta bosishda kattalashmaslik
once("</head>", '  <script src="/pwa.js" defer></script>\n  </head>');
once("overscroll-behavior: none;", "overscroll-behavior: none;\n        touch-action: manipulation;");
once("#boot {", "#root { padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; }\n      #boot {");
once("<noscript>\n      You need to enable JavaScript to run this app.\n    </noscript>", "<noscript>\n      O'yinni ishga tushirish uchun JavaScript yoqilgan bo'lishi kerak.\n    </noscript>");
// Open Graph / Twitter / canonical / JSON-LD (11-band): sayt manzili SITE_URL dan
once("</head>", "  " + seoHead(process.env.SITE_URL || "https://tajriba24.uz") + "\n  </head>");
writeFileSync(f, h);
// service worker: har eksportda yangi versiya raqami (eski keshlar activate'da o'chiriladi)
const sw = new URL("../dist/sw.js", import.meta.url); writeFileSync(sw, readFileSync(sw, "utf8").replace('"__BUILD__"', JSON.stringify(String(Date.now()))));
console.log("index.html tuzatildi");
