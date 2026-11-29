/* Tajriba24 PWA: service worker'ni ro'yxatdan o'tkazadi va «O'rnatish» taklifini (Android/Chrome) ushlab turadi.
 * Alohida fayl: sahifa CSP (script-src 'self') inline skriptga ruxsat bermaydi. */
(function () {
  var secure = location.protocol === "https:" || location.hostname === "localhost";
  if (secure && "serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); window.__t24Install = e; window.dispatchEvent(new Event("t24-install-ready")); });
  window.addEventListener("appinstalled", function () { window.__t24Install = null; window.dispatchEvent(new Event("t24-installed")); });
})();
