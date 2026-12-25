// Coffret cadeau : ajoute les articles au panier normal (même checkout, même paiement)
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var all = typeof YORKIDE_PRODUCTS !== "undefined" ? YORKIDE_PRODUCTS : [];
  var isBox = function (p) { return /emballage/i.test(p.category || ""); };
  var stocked = all.filter(function (p) { return p.stockTracked === false || p.stock === undefined || Number(p.stock) > 0; });
  var htg = function (p) { return Math.round((Number(p.priceUsd) || 0) * 132); };
  var fmt = function (n) { return n.toLocaleString("fr-FR") + " HTG"; };
  var mode = "simple", chosen = {};
  var max = function () { return mode === "simple" ? 5 : 10; };

  function el(tag, text) { var e = document.createElement(tag); if (text) e.textContent = text; return e; }
  function pick(list, label) {
    if (!Array.isArray(list) || !list.length) return null;
    var s = el("select"); s.setAttribute("aria-label", label);
    list.forEach(function (v) { s.appendChild(el("option", typeof v === "string" ? v : v.name)); });
    return s;
  }

  function units() { return Object.keys(chosen).reduce(function (s, k) { return s + chosen[k].qty; }, 0); }
  // Même règle que la fiche produit et le serveur : dernier palier de gros atteint
  function unit(p, q) {
    var t = (p.wholesaleTiers || []).filter(function (x) { return q >= Number(x.minQty); }).pop();
    return Math.round(Number(t ? t.unitUsd : p.priceUsd) * 132);
  }

  stocked.filter(function (p) { return !isBox(p); }).forEach(function (p) {
    var row = el("div"), img = el("img"), mid = el("div"), step = el("div"), minus = el("button", "−"), n = el("b", "0"), plus = el("button", "+");
    row.className = "item"; step.className = "step"; img.src = p.img || "og-image.jpg"; img.alt = ""; img.loading = "lazy";
    var color = pick(p.colors, "Couleur"), size = pick(p.sizes, "Taille");
    mid.appendChild(el("div", p.title)); mid.appendChild(el("b", fmt(htg(p))));
    var opts = el("div"); if (color) opts.appendChild(color); if (size) opts.appendChild(size); mid.appendChild(opts);
    minus.type = plus.type = "button"; minus.setAttribute("aria-label", "Retirer un " + p.title); plus.setAttribute("aria-label", "Ajouter un " + p.title);
    function set(q) {
      n.textContent = q;
      if (q > 0) chosen[p.id] = { p: p, color: color, size: size, qty: q, set: set }; else delete chosen[p.id];
      update();
    }
    plus.onclick = function () {
      var q = chosen[p.id] ? chosen[p.id].qty : 0;
      if (units() >= max()) return alert("Maximum " + max() + " articles dans ce coffret.");
      if (p.stockTracked && q >= Number(p.stock)) return alert("Stock disponible : " + p.stock);
      set(q + 1);
    };
    minus.onclick = function () { if (chosen[p.id]) set(chosen[p.id].qty - 1); };
    step.appendChild(minus); step.appendChild(n); step.appendChild(plus);
    row.appendChild(img); row.appendChild(mid); row.appendChild(step); $("products").appendChild(row);
  });

  // Emballages : créés dans l’admin (catégorie « Emballage »). Sous-catégorie « Panier » = réservé au mode personnalisé
  var allBoxes = stocked.filter(isBox), boxes = [];
  function fillBoxes() {
    boxes = allBoxes.filter(function (b) { return mode === "personnalise" || !/panier/i.test(b.subCategory || ""); });
    $("box").textContent = "";
    boxes.forEach(function (b) { $("box").appendChild(el("option", b.title + " — " + fmt(htg(b)))); });
    if (!boxes.length) $("box").appendChild(el("option", "Aucun emballage disponible pour le moment"));
    update();
  }
  $("wrap").onchange = function () { $("box").hidden = $("wrap").value !== "avec"; update(); };
  $("box").onchange = update;
  function box() { return $("wrap").value === "avec" ? boxes[$("box").selectedIndex] : undefined; }

  function update() {
    var list = Object.keys(chosen), total = list.reduce(function (s, k) { var c = chosen[k]; return s + unit(c.p, c.qty) * c.qty; }, box() ? htg(box()) : 0);
    $("thumbs").textContent = "";
    list.map(function (k) { return chosen[k].p; }).concat(box() ? [box()] : []).forEach(function (p) {
      var q = chosen[p.id] ? chosen[p.id].qty : 1;
      if (q > 1) $("thumbs").appendChild(el("b", q + " ×"));
      var i = el("img"); i.src = p.img || "og-image.jpg"; i.alt = p.title; $("thumbs").appendChild(i);
    });
    if (!$("thumbs").children.length) $("thumbs").appendChild(el("span", "Votre coffret est vide : cochez un article."));
    var pour = $("pour").value.trim(), de = $("de").value.trim(), msg = $("msg").value.trim();
    $("card").textContent = [pour && "Pour " + pour, msg, de && "De " + de].filter(Boolean).join("\n");
    $("nb").textContent = units();
    $("count").textContent = units() + "/" + max(); $("total").textContent = fmt(total);
  }

  Array.prototype.forEach.call(document.querySelectorAll(".modes button"), function (b) {
    b.onclick = function () {
      mode = b.dataset.mode;
      $("compose").hidden = false;
      $("compose").scrollIntoView({ behavior: "smooth" });
      Array.prototype.forEach.call(b.parentNode.children, function (x) { x.className = x === b ? "on" : ""; });
      $("occBox").hidden = mode === "simple";
      Object.keys(chosen).forEach(function (k) { var c = chosen[k], over = units() - max(); if (over > 0) c.set(Math.max(0, c.qty - over)); });
      fillBoxes();
    };
  });

  ["pour", "de", "msg"].forEach(function (id) { $(id).oninput = update; });

  function send(url) {
    var list = Object.keys(chosen).map(function (k) { return chosen[k]; });
    if (!list.length) { $("compose").hidden = false; $("compose").scrollIntoView(); return alert("Choisissez au moins un article."); }
    if ($("wrap").value === "avec" && !box()) return alert("Aucun emballage disponible : choisissez « Sans emballage ».");
    if (box()) list.push({ p: box(), qty: 1 });
    var stamp = Date.now();
    var items = list.map(function (c, i) {
      var color = c.color ? c.color.value : "", size = c.size ? c.size.value : "";
      return { id: c.p.id + "-coffret-" + stamp + "-" + i, pid: c.p.id, title: ["🎁 " + c.p.title, color, size].filter(Boolean).join(" — "),
        color: color, size: size, priceUsd: Number(c.p.priceUsd), qty: c.qty, selected: true, tiers: c.p.wholesaleTiers || [], baseUsd: Number(c.p.priceUsd), img: c.p.img,
        category: c.p.category, url: "produit.html?id=" + encodeURIComponent(c.p.id) };
    });
    items[0].gift = { mode: mode, occasion: mode === "simple" ? "" : $("occasion").value, pour: $("pour").value.trim(), de: $("de").value.trim(), message: $("msg").value.trim() };
    var cart = [];
    try { cart = JSON.parse(localStorage.getItem("yorkideCart") || "[]") || []; } catch (e) {}
    // Le nouveau coffret remplace l’ancien (sinon les articles s’accumulent)
    cart = cart.filter(function (x) { return String(x.id).indexOf("-coffret-") < 0; });
    cart.forEach(function (x) { x.selected = false; }); // gardés dans le panier, non payés avec le coffret
    var json = JSON.stringify(items.concat(cart));
    localStorage.setItem("yorkideCart", json); localStorage.setItem("yorkide_cart", json);
    localStorage.removeItem("yorkidePendingCheckout");
    location.href = url;
  }
  $("go").onclick = function () { send("panier.html?coffret=1"); };
  $("add").onclick = function () { send("panier.html"); };
  fillBoxes();
})();
