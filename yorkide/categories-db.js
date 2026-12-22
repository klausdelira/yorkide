// Catégories : la liste enregistrée dans l'admin (Supabase) remplace celle de catalogue-data.js
(function () {
  var sb = window.YORKIDE_SUPABASE;
  if (!sb || !sb.url || typeof YORKIDE_CATEGORIES === "undefined") return;
  var old = localStorage.getItem("ykCategories"), list = null;
  try { list = JSON.parse(old); } catch (_) {}
  if (Array.isArray(list) && list.length) Array.prototype.splice.apply(YORKIDE_CATEGORIES, [0, YORKIDE_CATEGORIES.length].concat(list));
  fetch(sb.url + "/rest/v1/yk_catalog?id=eq.1&select=data", { cache: "no-store", headers: { apikey: sb.anonKey } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d[0] || !Array.isArray(d[0].data)) return;
      var now = JSON.stringify(d[0].data);
      if (now === localStorage.getItem("ykCategories")) return;
      localStorage.setItem("ykCategories", now);
      location.reload();
    }).catch(function () {});
})();
