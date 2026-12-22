// YORKIDE — enstalasyon aplikasyon (PWA) + done Google pou paj pwodui
(function () {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  var admin = /\/admin[^\/]*$/.test(location.pathname), ask = null;
  var app = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  function button() {
    if (app || document.getElementById("ykInstall")) return;
    var b = document.createElement("button");
    b.id = "ykInstall"; b.type = "button";
    b.textContent = admin ? "Installer l’admin" : "Installer l’application";
    b.style.cssText = "position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9999;padding:10px 16px;border:0;border-radius:24px;background:#0e5a73;color:#fff;font:600 14px sans-serif";
    b.onclick = function () {
      if (!ask) return alert("Sur iPhone : Safari > Partager > « Sur l’écran d’accueil ».");
      ask.prompt(); ask = null; b.remove();
    };
    document.body.appendChild(b);
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); ask = e; button(); });
  if (ios) button();

  if (!/produit\.html$/.test(location.pathname) || typeof YORKIDE_PRODUCTS === "undefined") return;
  var id = new URLSearchParams(location.search).get("id");
  var p = YORKIDE_PRODUCTS.find(function (x) { return String(x.id) === id; });
  if (!p) return;
  var url = location.origin + location.pathname + "?id=" + encodeURIComponent(p.id);
  function set(sel, val) { var m = document.querySelector(sel); if (m) m.setAttribute("content", val); }
  document.title = p.title + " — Yorkide Haïti";
  set('meta[name="description"]', p.desc || p.title);
  set('meta[property="og:title"]', document.title);
  set('meta[property="og:description"]', p.desc || p.title);
  set('meta[property="og:image"]', new URL(p.img, location.href).href);
  var c = document.createElement("link"); c.rel = "canonical"; c.href = url; document.head.appendChild(c);
  var s = document.createElement("script"); s.type = "application/ld+json";
  s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p.title,
    description: p.desc, image: [new URL(p.img, location.href).href],
    offers: { "@type": "Offer", url: url, priceCurrency: "HTG", price: Math.round(p.priceUsd * (window.YORKIDE_RATE || 132)),
      availability: "https://schema.org/" + (p.stockTracked && p.stock <= 0 ? "OutOfStock" : "InStock") } });
  document.head.appendChild(s);
})();
