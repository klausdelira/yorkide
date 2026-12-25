// Coffret cadeau : ajoute les articles au panier normal (même checkout, même paiement)
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var all = typeof YORKIDE_PRODUCTS !== "undefined" ? YORKIDE_PRODUCTS : [];
  var isBox = function (p) { return p.category === "Emballage"; };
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

  stocked.filter(function (p) { return !isBox(p); }).forEach(function (p) {
    var row = el("div"), img = el("img"), mid = el("div"), check = el("input");
    row.className = "item"; img.src = p.img || "og-image.jpg"; img.alt = ""; img.loading = "lazy";
    var color = pick(p.colors, "Couleur"), size = pick(p.sizes, "Taille");
    mid.appendChild(el("div", p.title)); mid.appendChild(el("b", fmt(htg(p))));
    var opts = el("div"); if (color) opts.appendChild(color); if (size) opts.appendChild(size); mid.appendChild(opts);
    check.type = "checkbox"; check.setAttribute("aria-label", "Ajouter " + p.title);
    check.onchange = function () {
      if (check.checked && Object.keys(chosen).length >= max()) { check.checked = false; return alert("Maximum " + max() + " articles dans ce coffret."); }
      if (check.checked) chosen[p.id] = { p: p, color: color, size: size, check: check }; else delete chosen[p.id];
      update();
    };
    row.appendChild(img); row.appendChild(mid); row.appendChild(check); $("products").appendChild(row);
  });

  var boxes = stocked.filter(isBox);
  $("box").appendChild(el("option", "Sans boîte"));
  boxes.forEach(function (b) { $("box").appendChild(el("option", b.title + " — " + fmt(htg(b)))); });
  $("box").onchange = update;
  function box() { return boxes[$("box").selectedIndex - 1]; }

  function update() {
    var list = Object.keys(chosen), total = list.reduce(function (s, k) { return s + htg(chosen[k].p); }, box() ? htg(box()) : 0);
    $("thumbs").textContent = "";
    list.map(function (k) { return chosen[k].p; }).concat(box() ? [box()] : []).forEach(function (p) {
      var i = el("img"); i.src = p.img || "og-image.jpg"; i.alt = p.title; $("thumbs").appendChild(i);
    });
    if (!$("thumbs").children.length) $("thumbs").appendChild(el("span", "Votre coffret est vide : cochez un article."));
    var pour = $("pour").value.trim(), de = $("de").value.trim(), msg = $("msg").value.trim();
    $("card").textContent = [pour && "Pour " + pour, msg, de && "De " + de].filter(Boolean).join("\n");
    $("nb").textContent = list.length;
    $("count").textContent = list.length + "/" + max(); $("total").textContent = fmt(total);
  }

  Array.prototype.forEach.call(document.querySelectorAll(".modes button"), function (b) {
    b.onclick = function () {
      mode = b.dataset.mode;
      $("compose").hidden = false;
      $("compose").scrollIntoView({ behavior: "smooth" });
      Array.prototype.forEach.call(b.parentNode.children, function (x) { x.className = x === b ? "on" : ""; });
      $("occBox").hidden = mode === "simple";
      Object.keys(chosen).slice(max()).forEach(function (k) { chosen[k].check.checked = false; delete chosen[k]; });
      update();
    };
  });

  ["pour", "de", "msg"].forEach(function (id) { $(id).oninput = update; });

  function send(url) {
    var list = Object.keys(chosen).map(function (k) { return chosen[k]; });
    if (!list.length) { $("compose").hidden = false; $("compose").scrollIntoView(); return alert("Choisissez au moins un article."); }
    if (box()) list.push({ p: box() });
    var stamp = Date.now();
    var items = list.map(function (c, i) {
      var color = c.color ? c.color.value : "", size = c.size ? c.size.value : "";
      return { id: c.p.id + "-coffret-" + stamp + "-" + i, pid: c.p.id, title: ["🎁 " + c.p.title, color, size].filter(Boolean).join(" — "),
        color: color, size: size, priceUsd: Number(c.p.priceUsd), qty: 1, selected: true, img: c.p.img,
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
  update();
})();
