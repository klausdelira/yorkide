// son d'alerte : chargé ici si la page ne l'a pas déjà
if (!window.ykSon && !document.querySelector('script[src="yk-son.js"]')) {
  document.head.appendChild(Object.assign(document.createElement("script"), { src: "yk-son.js" }));
}
// Administration Yorkide : barre du haut, menu déroulant, messages, accès serveur
(function () {
  "use strict";
  var sb = window.YORKIDE_SUPABASE || {};
  var page = location.pathname.split("/").pop() || "admin.html";
  var onDash = /^admin(\.html)?$/.test(page);
  var MENU = [
    ["tab-overview", "📈 Trafic et graphiques"],
    ["tab-orders", "🚚 Commandes"],
    ["admin-export.html", "⬇️ Exporter les ventes"],
    ["admin-clients.html", "🗂️ Fiches clients"],
    ["tab-products", "📦 Produits"],
    ["admin-restaurer.html", "♻️ Produits supprimés"],
    ["admin-modifier.html", "✏️ Modifier un produit"],
    ["admin-categories.html", "📂 Catégories"],
    ["tab-stock", "🗃️ Stock"],
    ["admin-videos.html", "🎬 Vidéos des produits"],
    ["admin-badges.html", "🆕 Nouveautés"],
    ["admin-offers.html", "🏷️ Offres spéciales"],
    ["admin-coupons-produit.html", "🎫 Coupons sur un produit"],
    ["tab-coupons", "🎟️ Codes coupon"],
    ["tab-popups", "🪧 Messages à l'écran"],
    ["admin-alerts.html", "🔔 Alertes clients"],
    ["admin-support.html", "💬 Support"],
    ["admin-nego.html", "🤝 Négociations"],
    ["tab-members", "👥 Membres et points"],
    ["tab-events", "🎉 Événements"],
    ["admin-studio.html", "🎨 Studio thèmes & infos"],
    ["admin-paniers.html", "🛒 Suivi des paniers"],
    ["tab-wheel", "🎁 Tirage du samedi"],
    ["admin-zones.html", "📍 Zones de livraison"],
    ["admin-taux.html", "💱 Taux du dollar"],
    ["admin-motdepasse.html", "🔑 Mot de passe admin"]
  ];
  function jwt() { return sessionStorage.getItem("yorkideAdminJwt"); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function refresh() {
    var r = sessionStorage.getItem("yorkideAdminRefresh");
    if (!r) return Promise.resolve(false);
    return fetch(sb.url + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: sb.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: r }) })
      .then(function (x) { return x.ok ? x.json() : null; })
      .then(function (d) {
        if (!d || !d.access_token) return false;
        sessionStorage.setItem("yorkideAdminJwt", d.access_token);
        sessionStorage.setItem("yorkideAdminRefresh", d.refresh_token);
        return true;
      }).catch(function () { return false; });
  }
  function request(path, opt, retried) {
    opt = opt || {};
    var headers = Object.assign({ apikey: sb.anonKey, Authorization: "Bearer " + (jwt() || sb.anonKey), "Content-Type": "application/json" }, opt.headers || {});
    return fetch(sb.url + path, Object.assign({}, opt, { headers: headers })).then(function (r) {
      if (r.status === 401 && !retried) return refresh().then(function (ok) { return ok ? request(path, opt, true) : r; });
      return r;
    });
  }
  // Appel REST : renvoie le JSON, ou lève une erreur lisible
  function api(path, opt) {
    return request("/rest/v1/" + path, opt).then(function (r) {
      return r.text().then(function (t) {
        var d = null; try { d = t ? JSON.parse(t) : null; } catch (_) {}
        if (r.ok) return d;
        throw new Error(r.status === 401 ? "Session expirée : reconnectez-vous sur la page Admin." : "Erreur " + r.status + (d && d.message ? " : " + d.message : ""));
      });
    });
  }
  function products() { return api("products?select=*&is_active=eq.true&order=listed_at.desc"); }
  // Liste de produits toujours à jour (au chargement, au retour sur la page, toutes les 30 s)
  function watchProducts(cb, onError) {
    var last = "";
    function run() {
      products().then(function (l) {
        var now = JSON.stringify(l);
        if (now !== last) { last = now; cb(l); }
      }).catch(onError || function () {});
    }
    run();
    addEventListener("focus", run);
    setInterval(run, 30000);
    return run;
  }
  function fillSelect(select, list) {
    var keep = select.value;
    select.textContent = "";
    if (!list.length) { var none = el("option", null, "Aucun produit en ligne"); none.value = ""; select.appendChild(none); }
    list.forEach(function (p) { var o = el("option", null, p.title); o.value = p.title; select.appendChild(o); });
    if (list.some(function (p) { return p.title === keep; })) select.value = keep;
  }
  // ---------- Envoi de fichiers (photos réduites avant envoi pour économiser la connexion) ----------
  function send(bucket, name, blob, type) {
    return request("/storage/v1/object/" + bucket + "/" + name, { method: "POST", headers: { "Content-Type": type }, body: blob }).then(function (r) {
      if (!r.ok) throw new Error("Envoi refusé (" + r.status + "). Avez-vous lancé mise-a-jour.sql ?");
      return sb.url + "/storage/v1/object/public/" + bucket + "/" + name;
    });
  }
  function shrink(file) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok(b) : ko(new Error("Photo illisible.")); }, "image/jpeg", 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error("Format de photo non pris en charge : utilisez JPG ou PNG.")); };
      img.src = url;
    });
  }
  function uploadImage(file) {
    return shrink(file).then(function (b) { return send("product-images", Date.now() + "-" + Math.random().toString(36).slice(2, 7) + ".jpg", b, "image/jpeg"); });
  }
  // Envoie les photos une par une, dans l'ordre choisi
  function uploadImages(files) {
    return Array.from(files).reduce(function (p, f) { return p.then(function (all) { return uploadImage(f).then(function (u) { all.push(u); return all; }); }); }, Promise.resolve([]));
  }
  window.YKA = { uploadImage: uploadImage, uploadImages: uploadImages, api: api, request: request, products: products, watchProducts: watchProducts, fillSelect: fillSelect, el: el, token: jwt };

  // ---------- Menu ----------
  var menu = el("nav", "yka-drop"), inbox = el("div", "yka-drop");
  menu.id = "ykaMenu";
  function toggle(box) { var open = !box.classList.contains("open"); menu.classList.remove("open"); inbox.classList.remove("open"); box.classList.toggle("open", open); }
  var title = "Administration";
  MENU.forEach(function (m) {
    var isTab = m[0].indexOf("tab-") === 0, item;
    if (isTab && onDash) {
      item = el("button", "yka-item tab-btn" + (m[0] === "tab-overview" ? " active" : ""), m[1]);
      item.type = "button"; item.dataset.tab = m[0];
      item.addEventListener("click", function () {
        window.switchAdminTab(m[0], item);
        history.replaceState(null, "", "#" + m[0]);
        menu.classList.remove("open"); setTitle(m[1]); scrollTo(0, 0);
      });
    } else {
      item = el("a", null, m[1]);
      item.href = isTab ? "admin.html#" + m[0] : m[0];
      if (m[0] === page) { item.className = "active"; title = m[1]; }
    }
    menu.appendChild(item);
  });
  var heading = el("h1", null, title);
  function setTitle(t) { heading.textContent = t; }

  function iconButton(text, label, onclick) {
    var b = el("button", "yka-icon", text); b.type = "button"; b.setAttribute("aria-label", label); b.onclick = onclick; return b;
  }
  var mail = iconButton("✉️", "Messages des clients", function () { toggle(inbox); if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); });
  var count = el("span", "yka-count"); count.style.display = "none"; mail.appendChild(count);

  function inboxRow(href, text, n) {
    var a = el("a", null, text); a.href = href; a.appendChild(el("span", null, n ? n + " à répondre" : "à jour")); inbox.appendChild(a);
  }
  function alertAdmin() {
    if (window.ykSon) window.ykSon();
    if (!("Notification" in window) || Notification.permission !== "granted" || !navigator.serviceWorker) return;
    navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; })
      .then(function (r) { r.showNotification("Yorkide", { body: "Nouveau message d'un client", icon: "icon-192.png", tag: "yk-admin-msg", renotify: true, vibrate: [200, 100, 200], data: { url: "admin-support.html" } }); })
      .catch(function () {});
  }
  function checkMessages() {
    if (!jwt()) return;
    api("yk_messages?select=user_id,channel,from_staff,created_at&order=created_at.desc&limit=500").then(function (rows) {
      var seen = {}, n = { support: 0, nego: 0 };
      rows.forEach(function (m) { var k = m.user_id + m.channel; if (seen[k]) return; seen[k] = 1; if (!m.from_staff) n[m.channel]++; });
      var total = n.support + n.nego;
      var newest = (rows.filter(function (m) { return !m.from_staff; })[0] || {}).created_at || "";
      var seenAt = sessionStorage.getItem("ykaSeenMsg");
      sessionStorage.setItem("ykaSeenMsg", newest || seenAt || "0");
      if (seenAt !== null && newest && (seenAt === "0" || new Date(newest) > new Date(seenAt))) alertAdmin();
      count.textContent = total; count.style.display = total ? "" : "none";
      inbox.textContent = "";
      inboxRow("admin-support.html", "💬 Support", n.support);
      inboxRow("admin-nego.html", "🤝 Négociations", n.nego);
    }).catch(function () {});
  }
  inboxRow("admin-support.html", "💬 Support", 0);
  inboxRow("admin-nego.html", "🤝 Négociations", 0);

  function mount() {
    var bar = el("header", "yka-bar");
    bar.append(heading, mail, iconButton("☰ Menu", "Ouvrir le menu", function () { toggle(menu); }));
    var shell = document.getElementById("adminShell");
    if (onDash && shell) {
      var old = shell.querySelector(".admin-topbar");
      var lock = old.querySelector(".lock-btn");
      var shop = el("a", null, "🏬 Voir la boutique"); shop.href = "index.html";
      var out = el("button", "yka-item", "🔒 Verrouiller"); out.type = "button"; out.onclick = function () { window.lockAdminPanel(); };
      menu.append(shop, out);
      old.style.display = "none"; if (lock) lock.tabIndex = -1;
      shell.prepend(bar, menu, inbox);
      var id = location.hash.slice(1);
      var start = id && menu.querySelector('[data-tab="' + id + '"]');
      if (start) {
        if (document.readyState === "complete") start.click();
        else addEventListener("load", function () { start.click(); });
      } else setTitle(MENU[0][1]);
    } else {
      var back = el("a", null, "🏠 Tableau de bord"); back.href = "admin.html"; menu.prepend(back);
      document.body.prepend(bar, menu, inbox);
      if (!jwt()) {
        var main = document.querySelector("main");
        if (main) main.innerHTML = '<div class="yka-card">Connectez-vous d\'abord sur la <a href="admin.html">page Admin</a>.</div>';
        var foot = document.querySelector("footer"); if (foot) foot.remove();
      }
    }
    checkMessages();
    setInterval(checkMessages, 20000);
  }
  mount();
})();
