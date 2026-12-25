// Lyen: partaje.html?p=id~kantite~koulè~tay  (yon "p" pou chak pwodui). Pri yo soti nan katalòg la, pa nan lyen an.
(function () {
  var items = new URLSearchParams(location.search).getAll("p").slice(0, 50).map(function (s) {
    var a = s.split("~");
    var p = YORKIDE_PRODUCTS.find(function (x) { return String(x.id) === a[0]; });
    return p && { p: p, qty: Math.min(99, Math.max(1, parseInt(a[1], 10) || 1)), color: a[2] || "", size: a[3] || "" };
  }).filter(Boolean);
  var list = document.getElementById("list"), all = document.getElementById("all");
  function el(tag, text) { var e = document.createElement(tag); if (text) e.textContent = text; return e; }
  items.forEach(function (i) {
    var a = el("a"), img = el("img"), d = el("div");
    a.className = "it";
    a.href = "produit.html?id=" + encodeURIComponent(i.p.id) + "&color=" + encodeURIComponent(i.color) + "&size=" + encodeURIComponent(i.size);
    img.src = i.p.img; img.alt = i.p.title;
    d.append(el("div", i.p.title), el("small", [i.color, i.size, "x" + i.qty].filter(Boolean).join(", ")),
      el("b", Math.round(i.p.priceUsd * (window.YORKIDE_RATE || 132)).toLocaleString("fr-FR") + " HTG"));
    a.append(img, d); list.appendChild(a);
  });
  if (!items.length) { list.textContent = "Ces produits ne sont plus disponibles."; all.hidden = true; }
  all.onclick = function () {
    var cart = JSON.parse(localStorage.getItem("yorkideCart") || "[]");
    items.forEach(function (i) {
      var id = [i.p.id, i.color, i.size, "partaje"].join("-");
      if (cart.some(function (c) { return c.id === id; })) return;
      cart.unshift({ id: id, pid: i.p.id, color: i.color, size: i.size, qty: i.qty, selected: true,
        title: [i.p.title, i.color, i.size].filter(Boolean).join(" - "), priceUsd: i.p.priceUsd,
        img: i.p.img, url: "produit.html?id=" + encodeURIComponent(i.p.id) });
    });
    localStorage.setItem("yorkideCart", JSON.stringify(cart));
    localStorage.setItem("yorkide_cart", JSON.stringify(cart));
    location.href = "panier.html";
  };
})();
