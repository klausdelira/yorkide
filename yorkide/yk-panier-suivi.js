// YORKIDE — yk-panier-suivi.js : envoie le panier à la boutique et affiche
// les messages / remises destinés à CE client (Admin > Suivi des paniers).
(function () {
  "use strict";
  if (window.__ykCartSync || /\/admin/.test(location.pathname)) return;
  window.__ykCartSync = true;
  var L = window.localStorage, sb = window.YORKIDE_SUPABASE || {};
  if (!sb.url || !sb.anonKey) return;
  var busy = false;

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  function key() { var k = L.getItem("ykCartKey"); if (!k) { k = uuid(); L.setItem("ykCartKey", k); } return k; }

  function cart() {
    var l = [];
    try { l = JSON.parse(L.getItem("yorkideCart") || L.getItem("yorkide_cart") || "[]"); } catch (_) {}
    if (!Array.isArray(l)) return [];
    function cut(v, n) { return v == null ? "" : String(v).slice(0, n); }
    return l.slice(0, 80).map(function (i) {
      var o = { id: cut(i.id, 120), pid: cut(i.pid, 80), title: cut(i.title, 160), qty: Math.max(1, Number(i.qty) || 1),
        priceUsd: Number(i.priceUsd) || 0, priceHtg: Number(i.priceHtg) || 0, size: cut(i.size, 30), color: cut(i.color, 30), number: cut(i.number, 30),
        discount: cut(i.discount, 12), selected: i.selected !== false, category: cut(i.category, 60),
        img: /^https:/.test(i.img || "") || /^[\w.-]+$/.test(i.img || "") ? cut(i.img, 400) : "" };
      if (i.gift) o.gift = { mode: cut(i.gift.mode, 20), occasion: cut(i.gift.occasion, 60), pour: cut(i.gift.pour, 80), de: cut(i.gift.de, 80), message: cut(i.gift.message, 500) };
      return o;
    });
  }

  function call(name, args) {
    var A = window.YorkideAuth;
    var tok = A && A.enabled ? A.token() : Promise.resolve(null);
    return tok.then(function (t) {
      return fetch(sb.url + "/rest/v1/rpc/" + name, { method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: sb.anonKey, Authorization: "Bearer " + (t || sb.anonKey) }, body: JSON.stringify(args) });
    }).then(function (r) { return r.ok ? r.text().then(function (x) { return x ? JSON.parse(x) : true; }) : null; }).catch(function () { return null; });
  }

  function signature(items) {
    var logged = Boolean(window.YorkideAuth && window.YorkideAuth.isLoggedIn());
    return JSON.stringify([logged, Math.floor(Date.now() / 21600000), items]);
  }
  function sync() {
    if (busy) return;
    var items = cart(), sig = signature(items);
    if (sig === L.getItem("ykCartSent") || (!items.length && !L.getItem("ykCartSent"))) return;
    busy = true;
    call("yk_cart_save", { p_key: key(), p_items: items }).then(function (res) {
      if (res === "ok") L.setItem("ykCartSent", sig);
      else if (res === "other") L.removeItem("ykCartKey"); // autre compte sur ce téléphone : nouveau panier
    }).then(function () { busy = false; });
  }

  function show(m) {
    var box = document.createElement("div");
    box.id = "ykCartMsg";
    box.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px";
    var card = document.createElement("div");
    card.setAttribute("role", "dialog");
    card.style.cssText = "background:#fff;color:#111;max-width:340px;width:100%;border-radius:18px;padding:22px;text-align:center;font:15px/1.5 system-ui";
    function add(tag, text, css) { var e = document.createElement(tag); e.textContent = text; e.style.cssText = css || ""; card.appendChild(e); return e; }
    function button(text, css, fn) { var b = add("button", text, "display:block;width:100%;margin-top:10px;padding:13px;border-radius:30px;font-weight:800;cursor:pointer;" + css); b.type = "button"; b.onclick = fn; }
    function close() { box.remove(); call("yk_cart_seen", { p_key: key(), p_id: m.id }); }
    add("div", "🛒", "font-size:38px");
    add("h3", "Un message pour votre panier", "margin:6px 0");
    add("p", m.body, "white-space:pre-wrap;margin:0");
    if (m.coupon_code) {
      add("div", m.coupon_code, "margin-top:12px;padding:10px;border:2px dashed #b8860b;border-radius:12px;font-weight:900;letter-spacing:1px");
      button("Utiliser ma remise", "background:#09090b;color:#facc15;border:0", function () {
        L.setItem("yorkideAppliedCoupon", m.coupon_code);
        close();
        if (/panier\.html$/.test(location.pathname)) location.reload(); else location.href = "panier.html";
      });
    }
    button("Fermer", "background:#fff;color:#111;border:1px solid #ccc", close);
    box.appendChild(card);
    document.body.appendChild(box);
  }
  function inbox() {
    if (document.visibilityState !== "visible" || document.getElementById("ykCartMsg") || !L.getItem("ykCartKey") || /checkout\.html$/.test(location.pathname)) return;
    call("yk_cart_inbox", { p_key: key() }).then(function (l) { if (Array.isArray(l) && l[0] && !document.getElementById("ykCartMsg")) show(l[0]); });
  }

  function start() {
    sync(); setTimeout(inbox, 2500);
    setInterval(sync, 3000);
    setInterval(inbox, 60000);
    addEventListener("pagehide", sync);
  }
  if (document.readyState === "complete") start(); else addEventListener("load", start);
})();
