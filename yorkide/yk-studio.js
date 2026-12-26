// YORKIDE — yk-studio.js : applique les réglages publiés depuis Admin > Studio
// (infos du site, thèmes, fond, décor). Aperçu : ajoutez ?ykapercu=1 à l'adresse.
(function () {
  "use strict";
  if (window.__ykStudio || /\/admin/.test(location.pathname)) return;
  window.__ykStudio = true;
  var deco = document.createElement("script"); deco.src = "yk-event-svgs.js"; document.head.appendChild(deco);
  var L = window.localStorage, sb = window.YORKIDE_SUPABASE || {};
  var preview = /[?&]ykapercu=1/.test(location.search);
  var originals = []; // textes remplacés

  function read(k) { try { return JSON.parse(L.getItem(k) || "null"); } catch (_) { return null; } }
  var data = read(preview ? "ykStudioDraft" : "ykStudio") || {};

  function color(c) { return /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : ""; }
  function url(u) { u = String(u || ""); return /^https:\/\/[^\s"'()\\]+$/i.test(u) || /^[\w.-]+\.(png|jpe?g|webp|svg|gif)$/i.test(u) ? u : ""; }

  function haitiMonthDay() {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Port-au-Prince", month: "2-digit", day: "2-digit" }).format(new Date()).slice(-5); }
    catch (_) { return new Date().toISOString().slice(5, 10); }
  }
  function inSeason(t) {
    if (!t.from || !t.to) return false;
    var d = haitiMonthDay();
    return t.from <= t.to ? d >= t.from && d <= t.to : d >= t.from || d <= t.to; // ex : 12-15 -> 01-06
  }
  function byId(id) { return (data.themes || []).filter(function (t) { return t.id === id; })[0]; }
  function eventTheme() {
    var YE = window.YorkideEvents;
    if (!YE) return null;
    var ev = YE.activeEvents().filter(function (e) { return e.theme && e.theme.studio; })[0];
    return ev ? byId(ev.theme.studio) || null : null;
  }
  // Priorité : aperçu > thème d'un événement en cours > thème forcé > thème de saison
  function currentTheme() {
    if (preview && data.previewTheme) return byId(data.previewTheme) || null;
    return eventTheme() || byId(data.forced) || (data.themes || []).filter(function (t) { return t.auto !== false && inSeason(t); })[0] || null;
  }

  var shown = "";
  function applyTheme() {
    if (!document.body) return;
    var t = currentTheme(), sig = JSON.stringify(t || null);
    if (sig === shown) return;
    shown = sig;
    ["ykStudioCss", "ykStudioDeco"].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    if (!t) return;
    var css = "", accent = color(t.accent), bg = "";
    if (url(t.bgImage)) bg = "url('" + url(t.bgImage) + "') center/cover fixed";
    else if (color(t.bg1) && color(t.bg2)) bg = "linear-gradient(160deg," + t.bg1 + "," + t.bg2 + ") fixed";
    else if (color(t.bg1)) bg = t.bg1;
    if (bg) css += "html body{background:" + bg + "!important}";
    if (accent) css += ":root{--yk-event-accent:" + accent + ";--sun:" + accent + "}.bottom-nav .nav-item.active{color:" + accent + "!important}.top-header{border-bottom:4px solid " + accent + "!important}";
    css += "#ykStudioDeco{position:fixed;inset:0;pointer-events:none;z-index:49;overflow:hidden}#ykStudioDeco span{position:absolute;font-size:22px}" +
      "@keyframes ykSFall{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(110vh) rotate(360deg)}}" +
      "@keyframes ykSFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-18px)}}" +
      "@media (prefers-reduced-motion:reduce){#ykStudioDeco span{animation:none!important}}";
    var st = document.createElement("style"); st.id = "ykStudioCss"; st.textContent = css; document.head.appendChild(st);

    var icons = String(t.icons || "").trim().split(/\s+/).filter(Boolean);
    if (!icons.length || t.anim === "none") return;
    var box = document.createElement("div"); box.id = "ykStudioDeco"; box.setAttribute("aria-hidden", "true");
    var n = Math.max(1, Math.min(30, Number(t.count) || 10));
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.textContent = icons[i % icons.length];
      s.style.left = ((i * 97 / n) + Math.random() * 4) + "%";
      if (t.anim === "fixed") s.style.top = (Math.random() < .5 ? Math.random() * 6 : 88 + Math.random() * 5) + "%";
      else if (t.anim === "float") { s.style.top = (10 + Math.random() * 75) + "%"; s.style.animation = "ykSFloat " + (3 + Math.random() * 3) + "s ease-in-out infinite"; s.style.opacity = ".6"; }
      else { s.style.top = "0"; s.style.animation = "ykSFall " + (7 + Math.random() * 8) + "s linear " + (-Math.random() * 12) + "s infinite"; s.style.opacity = ".85"; }
      box.appendChild(s);
    }
    document.body.appendChild(box);
    var old = document.getElementById("ykEventDeco"); if (old) old.style.display = "none"; // évite deux pluies d'emojis
  }

  // ---------- Informations du site ----------
  var done = new WeakMap();
  function pairs() {
    var i = data.info || {}, list = [];
    (data.replace || []).forEach(function (r) { if (r && r.from) list.push([String(r.from), String(r.to || "")]); });
    var d = String(i.whatsapp || "").replace(/\D/g, "");
    if (d.length === 11) list.push(["+509 3937 1903", "+" + d.slice(0, 3) + " " + d.slice(3, 7) + " " + d.slice(7)]);
    return list;
  }
  function replaceTexts(root) {
    var list = pairs(); if (!list.length) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) || done.get(n) === n.nodeValue) continue;
      var v = n.nodeValue;
      list.forEach(function (p) { if (v.indexOf(p[0]) >= 0) v = v.split(p[0]).join(p[1]); });
      if (v !== n.nodeValue) { originals.push(n); n.nodeValue = v; }
      done.set(n, v);
    }
  }
  function setText(sel, v) { if (v) document.querySelectorAll(sel).forEach(function (e) { if (e.textContent !== v) e.textContent = v; }); }
  function applyInfo() {
    if (!document.body) return;
    var i = data.info || {};
    setText(".brand-text strong", i.brand);
    setText(".brand-text small", i.slogan);
    if (i.trust) document.querySelectorAll(".trust-note").forEach(function (e) {
      if (e.textContent.trim() !== i.trust) { var ic = e.querySelector("i"); e.textContent = " " + i.trust; if (ic) e.prepend(ic); }
    });
    var search = document.getElementById("searchInput"); if (search && i.search) search.placeholder = i.search;
    if (url(i.logo)) document.querySelectorAll(".brand-logo-round").forEach(function (e) { if (e.getAttribute("src") !== i.logo) e.src = i.logo; });
    var d = String(i.whatsapp || "").replace(/\D/g, "");
    if (d.length >= 10) document.querySelectorAll('a[href*="wa.me/50939371903"]').forEach(function (a) { a.href = a.href.replace("50939371903", d); });

    var bar = document.getElementById("ykStudioBar");
    if (i.announce && !bar) {
      bar = document.createElement("div"); bar.id = "ykStudioBar";
      bar.style.cssText = "background:#111;color:#fff;text-align:center;padding:9px 12px;font:700 13px system-ui";
      bar.textContent = i.announce; document.body.prepend(bar);
    }
    var nav = document.querySelector("footer.bottom-nav");
    var contact = [["📍", i.address], ["🕒", i.hours], ["✉️", i.email], ["ℹ️", i.about]].filter(function (x) { return x[1]; });
    if (nav && (contact.length || url(i.facebook) || url(i.instagram)) && !document.getElementById("ykStudioContact")) {
      var c = document.createElement("div"); c.id = "ykStudioContact";
      c.style.cssText = "margin:14px 12px 90px;padding:14px;border-radius:14px;background:#fff;color:#27254a;font:13px/1.7 system-ui;text-align:center";
      contact.forEach(function (x) { var p = document.createElement("div"); p.textContent = x[0] + " " + x[1]; c.appendChild(p); });
      [["Facebook", i.facebook], ["Instagram", i.instagram]].forEach(function (x) {
        if (!url(x[1])) return;
        var a = document.createElement("a"); a.href = x[1]; a.textContent = x[0]; a.target = "_blank"; a.rel = "noopener"; a.style.margin = "0 8px"; c.appendChild(a);
      });
      nav.before(c);
    }
    replaceTexts(document.body);
  }

  var timer = 0;
  function run() { applyInfo(); applyTheme(); }
  function start() {
    run();
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(run, 150); }).observe(document.body, { childList: true, subtree: true });
    setInterval(applyTheme, 20000);
    if (preview) {
      var tag = document.createElement("div");
      tag.textContent = "👁️ APERÇU — non publié";
      tag.style.cssText = "position:fixed;top:0;right:0;z-index:100000;background:#c62828;color:#fff;padding:4px 10px;font:700 12px system-ui;border-radius:0 0 0 10px";
      document.body.appendChild(tag);
      return;
    }
    if (!sb.url || !sb.anonKey) return;
    fetch(sb.url + "/rest/v1/yk_studio?id=eq.published&select=data", { cache: "no-store", headers: { apikey: sb.anonKey } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        if (!rows || !rows[0]) return;
        var next = JSON.stringify(rows[0].data);
        if (next === L.getItem("ykStudio")) return;
        L.setItem("ykStudio", next);
        // Un réglage a changé : un rechargement unique l'applique proprement
        if (sessionStorage.getItem("ykStudioReload") !== next) { sessionStorage.setItem("ykStudioReload", next); location.reload(); }
      }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
