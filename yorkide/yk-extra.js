// son d'alerte : chargé ici si la page ne l'a pas déjà
if (!window.ykSon && !document.querySelector('script[src="yk-son.js"]')) {
  document.head.appendChild(Object.assign(document.createElement("script"), { src: "yk-son.js" }));
}
(function () {
  var cfg = window.YORKIDE_SUPABASE || {};
  if (!cfg.url) return;
  fetch(cfg.url + "/rest/v1/yk_offers?select=*&ends_at=gt." + new Date().toISOString(), { headers: { apikey: cfg.anonKey } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (list) {
      var coupons = document.getElementById("panelCoupons"), title = document.getElementById("prodTitle");
      var all = typeof YORKIDE_PRODUCTS !== "undefined" ? YORKIDE_PRODUCTS : [];
      var p = title && all.find(function (x) { return x.title === title.textContent.trim(); });
      list.forEach(function (o) {
        var t = o.target.toLowerCase();
        var match = p && [p.title, p.category, p.subCategory].some(function (v) { return String(v).toLowerCase() === t; });
        if (!coupons && !match) return;
        var d = document.createElement("div");
        d.className = "yk-offer";
        d.textContent = "-" + o.pct + "% sur " + o.target + " · appliqué automatiquement";
        if (coupons) coupons.appendChild(d); else title.after(d);
      });
    }).catch(function () {});
})();

// Alèt kliyan an parèt sou paj yo
(function () {
  var a = window.YorkideAuth, cfg = window.YORKIDE_SUPABASE || {};
  if (!a || !cfg.url || !a.isLoggedIn()) return;
  a.token().then(function (t) {
    return t && fetch(cfg.url + "/rest/v1/yk_notifications?select=id,body&order=id.desc&limit=3", { headers: a.headers(t) });
  }).then(function (r) { return r && r.ok ? r.json() : []; }).then(function (list) {
    var seen = Number(localStorage.getItem("ykSeenAlert")) || 0;
    var fresh = list.filter(function (n) { return n.id > seen; });
    if (!fresh.length) return;
    var box = document.createElement("div");
    box.className = "yk-offer";
    box.textContent = "🔔 " + fresh.map(function (n) { return n.body; }).join("  •  ") + "  ✕";
    box.onclick = function () { localStorage.setItem("ykSeenAlert", fresh[0].id); box.remove(); };
    var head = document.querySelector("header");
    if (head) head.after(box); else document.body.prepend(box);
  }).catch(function () {});
})();

// Badges « Nouveau », « Offre spéciale » et « Coupon » sur les produits
(function () {
  var cfg = window.YORKIDE_SUPABASE || {};
  if (!cfg.url) return;
  function get(q) {
    return fetch(cfg.url + "/rest/v1/" + q, { headers: { apikey: cfg.anonKey } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  Promise.all([get("yk_flags?select=product,is_new,pct"), get("yk_offers?select=target,pct&ends_at=gt." + new Date().toISOString())])
    .then(function (res) {
      var flags = res[0], offers = res[1];
      if (!flags.length && !offers.length) return;
      function low(v) { return String(v || "").trim().toLowerCase(); }
      function badgesFor(title) {
        var all = typeof YORKIDE_PRODUCTS !== "undefined" ? YORKIDE_PRODUCTS : [];
        var p = all.find(function (x) { return low(x.title) === low(title); }) || { title: title };
        var keys = [p.title, p.category, p.subCategory].map(low).filter(Boolean);
        var f = flags.find(function (x) { return low(x.product) === low(title); });
        var pct = 0;
        offers.forEach(function (o) { if (keys.indexOf(low(o.target)) >= 0) pct = Math.max(pct, o.pct); });
        var out = [];
        if (f && f.is_new) out.push(["new", "Nouveau"]);
        if (pct) out.push(["offer", "Offre spéciale -" + pct + "%"]);
        if (f && f.pct) out.push(["coupon", "Coupon -" + f.pct + "%"]);
        return out;
      }
      function mark() {
        document.querySelectorAll(".product-title, #prodTitle, .rec-title, .suggestion-title, .feed-product-title").forEach(function (el) {
          var title = el.textContent.trim();
          if (!title || el.dataset.ykBadged === title) return;
          el.dataset.ykBadged = title;
          var old = el.previousElementSibling;
          if (old && old.classList.contains("yk-badges")) old.remove();
          var list = badgesFor(title);
          if (!list.length) return;
          var row = document.createElement("div");
          row.className = "yk-badges";
          list.forEach(function (b) {
            var s = document.createElement("span");
            s.className = "yk-badge yk-badge-" + b[0];
            s.textContent = b[1];
            row.appendChild(s);
          });
          el.parentNode.insertBefore(row, el);
        });
      }
      mark();
      new MutationObserver(mark).observe(document.body, { childList: true, subtree: true });
    });
})();

// Bouton negosyasyon (Vous), klòch ak alèt sou telefòn pandan sit la louvri
(function () {
  var a = window.YorkideAuth, c = window.YORKIDE_SUPABASE || {};
  function logged() { return a && c.url && a.isLoggedIn(); }
  function call(path, opt) {
    return a.token().then(function (t) { return fetch(c.url + "/rest/v1/" + path, Object.assign({ headers: a.headers(t) }, opt)); })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); });
  }
  var nego = document.getElementById("ykNegoBtn");
  if (nego) {
    var open = false;
    var paint = function () { nego.querySelector("i").className = "fa-solid " + (open ? "fa-check" : "fa-lock"); };
    nego.onclick = function () {
      if (open) location.href = "negociation.html";
      else if (confirm("La négociation est verrouillée. Il faut une commande en gros validée pour la débloquer. Voir les produits ?")) location.href = "index.html";
    };
    if (logged()) call("rpc/yk_nego_open", { method: "POST" }).then(function (v) { open = v === true; paint(); }).catch(function () {});
  }
  var bell = document.getElementById("notifBellBtn");
  if (!bell) {
    // La cloche se place dans l'en-tête de la page (plus de bouton flottant)
    var host = document.querySelector(".topbar-inner, .top-right-icons, .profile-top-row, .top-bar");
    if (host) {
      bell = document.createElement("button");
      bell.type = "button"; bell.className = "yk-bell"; bell.textContent = "🔔"; bell.setAttribute("aria-label", "Activer les notifications");
      var before = host.querySelector(".share-cart-top-btn, .gear-icon-btn, .spacer");
      host.insertBefore(bell, before);
      if (before && before.classList.contains("spacer")) before.remove();
    }
  }
  if (bell) bell.addEventListener("click", function () {
    if (!("Notification" in window)) return alert("Ce navigateur ne prend pas en charge les notifications.");
    Notification.requestPermission().then(function (p) { if (p === "granted") check(); });
  });
  function check() {
    if (!logged()) return;
    call("yk_notifications?select=id,body&order=id.desc&limit=3").then(function (l) {
      var last = Number(localStorage.getItem("ykPushed")) || 0;
      if (!l.length || l[0].id <= last) return;
      localStorage.setItem("ykPushed", l[0].id);
      if (window.ykSon) window.ykSon();
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      l.filter(function (n) { return n.id > last; }).forEach(function (n) {
        var o = { body: n.body, icon: "icon-192.png", tag: "yk:" + n.body, vibrate: [200, 100, 200] };
        if (navigator.serviceWorker) navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; })
          .then(function (r) { r.showNotification("Yorkide", o); });
        else new Notification("Yorkide", o);
      });
    }).catch(function () {});
  }
  check(); setInterval(check, 30000);
})();

// Abònman push (alèt menm lè sit la fèmen) ak bouton enstalasyon
(function () {
  var a = window.YorkideAuth, key = window.YORKIDE_PUSH && window.YORKIDE_PUSH.vapidPublicKey;
  function bytes(s) {
    var r = atob((s + "===".slice((s.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(r, function (ch) { return ch.charCodeAt(0); });
  }
  function subscribe() {
    if (!key || !a || !a.isLoggedIn() || !("PushManager" in window) || !("Notification" in window) || Notification.permission !== "granted") return;
    navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); });
    }).then(function (s) {
      return a.rpc("register_contact", { p_phone: "", p_name: null, p_sub: s.toJSON(), p_opt_in: true });
    }).then(function (r) { if (r && r.ok) localStorage.setItem("ykHasPush", "1"); }).catch(function () {});
  }
  var bell = document.getElementById("notifBellBtn") || document.querySelector(".yk-bell");
  if (bell) bell.addEventListener("click", function () {
    if ("Notification" in window) Notification.requestPermission().then(subscribe);
  });
  subscribe();
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    var b = document.createElement("button");
    b.className = "yk-nego"; b.textContent = "📲 Installer l’application Yorkide";
    b.onclick = function () { e.prompt(); b.remove(); };
    document.body.prepend(b);
  });
})();
