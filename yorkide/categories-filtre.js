// YORKIDE — cache aux clients les catégories et sous-catégories sans produit.
// À charger APRÈS yorkide-sync.js et AVANT index.js / categories.js. Jamais sur les pages admin.
// Rien n'est effacé : on filtre seulement l'affichage.
(function () {
  if (typeof YORKIDE_CATEGORIES === "undefined" || typeof YORKIDE_PRODUCTS === "undefined") return;

  function norm(v) { return String(v || "").trim().replace(/\s+/g, " ").toLowerCase(); }
  var cats = {}, subs = {}, pairs = {};
  YORKIDE_PRODUCTS.forEach(function (p) {
    cats[norm(p.category)] = true;
    subs[norm(p.subCategory)] = true;
    pairs[norm(p.category) + "|" + norm(p.subCategory)] = true;
  });

  var visibles = [];
  YORKIDE_CATEGORIES.forEach(function (c) {
    var nom = norm(c.name);
    if (nom === "tout") { visibles.push(c); return; }
    var vedette = nom === "en vedette";
    var liste = (c.subCategories || []).filter(function (s) {
      var sn = norm(s.name);
      return vedette ? subs[sn] : pairs[nom + "|" + sn];
    });
    if (liste.length || (!vedette && cats[nom])) visibles.push(Object.assign({}, c, { subCategories: liste }));
  });

  Array.prototype.splice.apply(YORKIDE_CATEGORIES, [0, YORKIDE_CATEGORIES.length].concat(visibles));
})();
