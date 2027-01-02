// =========================================================
// YORKIDE — admin-cost-sheet.js
// Fèy Jesyon Pri & Maj pou fòm piblikasyon pwodwi a (#addProductForm).
// Modil apa : li pa modifye admin.js. Li sèlman li chan yo, epi bloke
// piblikasyon an lè fèy la WOUJ.
// =========================================================
(function () {
  "use strict";

  var form = document.getElementById("addProductForm");
  if (!form) return;

  var COSTS = [
    ["unit", "Prix initial par unité (unit_cost)"],
    ["ship", "Livraison (pour tout le lot)"],
    ["customs", "Douane (pour tout le lot)"],
    ["transport", "Transport (pour tout le lot)"],
    ["other", "Autres frais (pour tout le lot)"],
    ["pack", "Emballage / cadeau (par unité)"]
  ];
  // ---------- 4 palèt maj (% sou landed_cost) ----------
  // target/floor = valè chaje automatiqueman ; range = sa paj la montre
  var MIN_FLOOR = 10;   // plancher absolu : override manyèl pa ka desann anba l
  var LOW_MARGIN_MAX = 10;   // maj brit (pri vs landed_cost) ≤ 10 % = LOW_MARGIN
  var PCT_MAX = 40;          // rabè koupon panye maksimòm sou sit la
  var PALETTES = {
    A: { name: "Palette A — Marge élevée", target: 45, floor: 25, range: "marge cible 45–60 %, plancher 25–30 %", keys: ["beaute", "parfum", "hygiene", "bijou", "montre", "cheveux", "perruque"] },
    B: { name: "Palette B — Moyenne / textile", target: 35, floor: 20, range: "marge cible 35–50 %, plancher 20–25 %", keys: ["mode homme", "mode femme", "enfant", "bebe", "maison", "literie"] },
    C: { name: "Palette C — Volume / technique", target: 25, floor: 12, range: "marge cible 25–35 %, plancher 12–15 %", keys: ["electronique", "outil", "quincaillerie"] },
    D: { name: "Palette D — Gros / B2B", target: 15, floor: 10, range: "marge cible 15–25 %, plancher absolu 10 %, sans coupon" }
  };
  var FALLBACK = "B";   // kategori ki pa matche okenn palèt
  var appliedCategory = null;
  function norm(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function paletteFor(category) {
    var c = norm(category);
    var found = ["A", "B", "C"].filter(function (k) { return PALETTES[k].keys.some(function (w) { return c.indexOf(w) >= 0; }); })[0];
    return { id: found || FALLBACK, matched: Boolean(found) };
  }

  var pending = null;      // fèy pou anrejistre apre piblikasyon reyisi
  var blockedByUs = false;
  var state = null;        // dènye kalkil

  function $(id) { return document.getElementById(id); }
  function num(id) { var v = Number($(id) && $(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function siteRate() { return Number(window.YORKIDE_RATE) || 132; }
  function htg(n) { return (Math.round(n * 100) / 100).toLocaleString("fr-FR") + " HTG"; }
  function pct(n) { return isFinite(n) ? (Math.round(n * 10) / 10) + " %" : "—"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function today() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }

  // ---------- Entèfas ----------
  function field(id, label, value, step) {
    return '<div class="ykc-field"><label for="' + id + '">' + label + '</label><input type="number" min="0" step="' + (step || "0.01") + '" id="' + id + '" value="' + (value === undefined ? "" : value) + '"></div>';
  }
  var box = document.createElement("div");
  box.className = "panel-box ykc";
  box.id = "ykcBox";
  box.innerHTML =
    '<h2 class="box-title">🧮 Gestion des prix et marges</h2>' +
    '<p class="ykc-help">Renseignez le coût de revient du produit à publier. Les prix de vente viennent du formulaire ci-dessus.</p>' +
    '<div class="ykc-grid">' +
    COSTS.map(function (c) {
      return '<div class="ykc-field"><label for="ykc_' + c[0] + '">' + c[1] + '</label><div class="ykc-money"><input type="number" min="0" step="0.01" id="ykc_' + c[0] + '">' +
        '<select id="ykc_' + c[0] + '_cur" aria-label="Devise"><option value="USD">USD</option><option value="HTG">HTG</option></select></div></div>';
    }).join("") +
    field("ykc_batch", "Nombre d’unités du lot", 1, "1") +
    field("ykc_fx", "Taux de change (HTG pour 1 USD)", siteRate()) +
    '<div class="ykc-field"><label for="ykc_fxdate">Date de révision du taux</label><input type="date" id="ykc_fxdate" value="' + today() + '"></div>' +
    field("ykc_shrink", "Pertes / casse / vol (%)", 3) +
    field("ykc_fee", "Frais MonCash / NatCash / transaction (%)", 3) +
    field("ykc_disc", "Coupon / remise maximum (%)", 15) +
    field("ykc_m_b2c", "Marge cible Boutique B2C (%)", 35) +
    field("ykc_floor", "Plancher Boutique après remise (%) — min. 10", 20) +
    field("ykc_m_b2b", "Marge cible Gros B2B (%) — Palette D", 15) +
    field("ykc_fixed", "Charges fixes par mois (HTG)", "") +
    '</div>' +
    '<p><label><input type="checkbox" id="ykc_allow_c" checked> Accepte les coupons</label> &nbsp; <label><input type="checkbox" id="ykc_allow_p" checked> Accepte les points</label></p>' +
    '<p class="ykc-help" id="ykcPalette"></p>' +
    '<div id="ykcResult"></div>' +
    '<div class="ykc-actions"><button type="button" class="btn-secondary" id="ykcSave">Enregistrer la fiche</button></div>' +
    '<div id="ykcHistory"></div>';

  var css = document.createElement("style");
  css.textContent = ".ykc-low_margin{border-color:#1d4ed8;background:#eff6ff;color:#1e3a8a}.ykc-low_margin .ykc-tag{background:#1d4ed8}";
  document.head.appendChild(css);

  var panel = form.closest(".panel-box") || form;
  panel.parentNode.insertBefore(box, panel.nextSibling);

  var banner = document.createElement("div");
  banner.id = "ykcBanner";
  banner.setAttribute("role", "status");
  var buttons = form.querySelector(".form-btns");
  form.insertBefore(banner, buttons);
  var publishBtn = form.querySelector('button[type="submit"]');

  // Lè kategori a chanje : chaje palèt la (override manyèl la rete jiskaske kategori a chanje)
  function syncPalette(force) {
    var category = ($("pCategory") && $("pCategory").value) || "";
    var p = paletteFor(category), pal = PALETTES[p.id];
    if (force || category !== appliedCategory) {
      appliedCategory = category;
      $("ykc_m_b2c").value = pal.target;
      $("ykc_floor").value = pal.floor;
      $("ykc_m_b2b").value = PALETTES.D.target;
    }
    var manual = Number($("ykc_m_b2c").value) !== pal.target || Number($("ykc_floor").value) !== pal.floor;
    $("ykcPalette").textContent = (p.matched ? pal.name : (category ? "Catégorie « " + category + " » sans palette" : "Aucune catégorie") + " : " + pal.name + " par défaut") +
      " (" + pal.range + ")" + (manual ? " · ✏️ valeurs modifiées à la main" : "") + " · B2B : " + PALETTES.D.range + ".";
    return p.id;
  }

  // ---------- Kalkil (tout an HTG) ----------
  function eventPct() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem("yorkideEvents")) || []; } catch (_) {}
    var now = Date.now();
    return list.reduce(function (m, e) {
      if (!e || e.enabled === false || e.type !== "discount" || !(Date.parse(e.end) > now)) return m;
      return Math.max(m, Number(e.discountPercent) || 0);
    }, 0);
  }

  function compute() {
    var R = window.YKRegles;
    var cfg = (R && R.config) || {};
    var ptsNo = (cfg.ptsSansCoupon || [3, 3])[1];
    var ptsWith = (cfg.ptsAvecCoupon || [3, 3])[1];
    var couponMax = cfg.couponPctMax || 15;
    function cashback(coupon, points) { return R ? R.tauxCashback(coupon, points) : (coupon && points ? 0 : coupon ? 0.01 : points ? 0.005 : 0.02); }

    var fx = num("ykc_fx"), batch = Math.max(1, Math.floor(num("ykc_batch")) || 1);
    function cost(k) { return num("ykc_" + k) * ($("ykc_" + k + "_cur").value === "USD" ? fx : 1); }
    var unit = cost("unit");
    var shrink = Math.min(num("ykc_shrink"), 95) / 100, fee = Math.min(num("ykc_fee"), 95) / 100;
    if (!unit || !fx) return { level: "none", message: "Saisissez le coût unitaire et le taux pour vérifier le prix." };

    var landed = (unit + (cost("ship") + cost("customs") + cost("transport") + cost("other")) / batch + cost("pack")) / (1 - shrink);

    var ev = eventPct();
    var disc = num("ykc_disc");
    if (ev) disc = Math.max(disc, ev + Math.min(couponMax, 15));   // evènman + koupon anpile sou sèvè a
    disc = Math.min(disc, 100);

    // Ka yo : [non, pati kliyan an peye, cashback ki dwe (pati pri a)]
    var b2cCases = [
      ["Coupon/remise " + disc + " % + points " + ptsWith + " %", Math.max(0, 1 - (disc + ptsWith) / 100), cashback(true, true)],
      ["Points " + ptsNo + " % sans coupon", 1 - Math.max(ptsNo, 0) / 100, cashback(false, true)],
      ["Coupon/remise " + disc + " % seulement", 1 - disc / 100, cashback(true, false)],
      ["Prix normal", 1, cashback(false, false)]
    ];
    // Gros : sèvè a pa aksepte ni koupon ni pwen
    var b2bCases = [["Prix de gros (sans coupon ni points)", 1, cashback(false, false)]];

    var retail = Number($("pPriceUsd").value) || 0;
    var wholesaleTyped = Number($("pWholesaleUsd").value) || 0;
    var wholesale = wholesaleTyped || Number((retail * 0.8).toFixed(2));   // menm règ ak admin.js

    function channel(name, priceUsd, cases, target, floor, ptsPct) {
      var price = Math.round(priceUsd * siteRate());
      function profit(c) { return price * c[1] * (1 - fee) - price * c[2] - landed; }
      var normal = cases[cases.length - 1];
      var worst = cases.reduce(function (w, c) { return profit(c) < profit(w) ? c : w; }, cases[0]);
      var normalProfit = profit(normal), worstProfit = profit(worst);
      var markup = (normalProfit / landed) * 100;
      var kNormal = normal[1] * (1 - fee) - normal[2];
      var kWorst = Math.min.apply(null, cases.map(function (c) { return c[1] * (1 - fee) - c[2]; }));
      var recommended = null;
      if (kNormal > 0 && kWorst > 0) {
        var needHtg = Math.max(landed * (1 + target / 100) / kNormal, landed * (1 + floor / 100) / kWorst);
        recommended = Math.ceil((needHtg / siteRate()) * 100) / 100;
      }
      // Rabè maksimòm san desann anba plancher : (1 - rabè - pwen) × (1 - frè) - cashback = minimòm / pri
      var maxDisc = null;
      var minProfit = landed * floor / 100;   // plancher a an HTG
      if (price > 0) {
        var need = (landed + minProfit) / price;
        var limits = [1 - (need + cashback(Boolean(ptsPct), false)) / (1 - fee)];   // gros : pa gen koupon
        if (ptsPct) limits.push(1 - ptsPct / 100 - (need + cashback(true, true)) / (1 - fee));
        maxDisc = Math.floor(Math.min.apply(null, limits) * 1000) / 10;
      }
      var gross = (price - landed) / landed * 100;   // maj brit
      var level = !priceUsd ? "none" : price <= landed ? "red" : gross <= LOW_MARGIN_MAX + 1e-9 ? "low_margin"
        : (markup + 1e-9 < target || worstProfit < minProfit - 0.005) ? "orange" : "green";

      // max_allowed_discount_pct : rabè total (koupon + evènman + pwen) ki kite landed_cost + planche
      var allowed = null, allowC = false, allowP = false;
      if (priceUsd && ptsPct) {
        var d = 1 - ((landed + minProfit) / price + cashback(true, false)) / (1 - fee);
        allowed = level === "red" || level === "low_margin" ? 0 : Math.max(0, Math.min(PCT_MAX, Math.floor(d * 1000) / 10));
        allowC = allowed > 0 && $("ykc_allow_c").checked;
        allowP = allowed > 0 && $("ykc_allow_p").checked;
      }
      return { name: name, priceUsd: priceUsd, price: price, normalProfit: normalProfit, worstProfit: worstProfit, worstName: worst[0], markup: markup, target: target, floor: floor, minProfit: minProfit, gross: gross, allowed: allowed, allowC: allowC, allowP: allowP, recommended: recommended, maxDisc: maxDisc, isWholesale: !ptsPct, level: level };
    }

    var floor = Math.max(MIN_FLOOR, num("ykc_floor"));
    var b2c = channel("Boutique (B2C)", retail, b2cCases, num("ykc_m_b2c"), floor, ptsWith);
    var b2b = channel("Gros (B2B)" + (wholesaleTyped ? "" : " — automatique 80 %"), wholesale, b2bCases, num("ykc_m_b2b"), PALETTES.D.floor);
    // Estati jeneral : WOUJ si youn nan de pri yo pèdi ; LOW_MARGIN se pri Boutique la ki deside l
    var level = b2b.level === "red" ? "red" : b2c.level === "green" && b2b.level !== "green" && b2b.level !== "none" ? "orange" : b2c.level;
    return { level: level, landed: landed, fx: fx, discount: disc, event: ev, b2c: b2c, b2b: b2b, fixed: num("ykc_fixed") };
  }

  var LABEL = { green: "VERT", orange: "ORANGE", red: "ROUGE", low_margin: "LOW_MARGIN", none: "—" };
  function units(fixed, profit) { return profit > 0 ? Math.ceil(fixed / profit) + " unités" : "impossible (aucun bénéfice)"; }

  function redText(c) {
    return "PERTE DIRECTE : le prix de vente (" + htg(c.price) + ") ne dépasse pas le coût de revient.";
  }

  function channelHtml(c, s) {
    var text = c.level === "green" ? "Respecte le plancher de " + c.floor + " % même dans le pire cas."
      : c.level === "orange" ? "Pas de perte directe, mais la marge (" + pct(c.markup) + ") ou le pire cas est sous l’objectif de la palette."
      : c.level === "low_margin" ? "Marge faible (" + pct(c.gross) + "). Publication possible, mais " + (c.isWholesale ? "ce prix ne peut pas baisser." : "coupons et points bloqués sur cet article.") + (c.normalProfit <= 0 ? " ⚠️ Les frais absorbent tout le bénéfice." : "")
      : c.level === "red" ? redText(c)
      : "Saisissez le prix de vente dans le formulaire.";
    var rows = c.level === "none" ? "" :
      '<dl><dt>Prix de vente</dt><dd>' + c.priceUsd.toFixed(2) + ' $ = ' + htg(c.price) + '</dd>' +
      '<dt>Bénéfice normal</dt><dd>' + htg(c.normalProfit) + ' (marge ' + pct(c.markup) + ')</dd>' +
      '<dt>Pire cas</dt><dd>' + htg(c.worstProfit) + '<br><small>' + esc(c.worstName) + '</small></dd>' +
      (s.fixed ? '<dt>Break-even</dt><dd>' + units(s.fixed, c.normalProfit) + ' (normal) · ' + units(s.fixed, c.worstProfit) + ' (pire cas)</dd>' : '') +
      '</dl>';
    return '<div class="ykc-card ykc-' + c.level + '"><h3><span class="ykc-tag">' + LABEL[c.level] + '</span> ' + c.name + '</h3><p>' + text + '</p>' + rows +
      (c.level === "none" ? "" : c.isWholesale
        ? '<p>Baisse possible du prix de gros sans passer sous le plancher : <strong>' + (c.maxDisc > 0 ? pct(c.maxDisc) : "aucune remise possible") + '</strong></p>'
        : '<p>Remise maximum autorisée : <strong>' + pct(c.allowed) + '</strong><br>Coupons : <strong>' + (c.allowC ? "OUI" : "NON") + '</strong> · Points : <strong>' + (c.allowP ? "OUI" : "NON") + '</strong></p>') +
      '<p>Prix recommandé : <strong>' + (c.recommended ? c.recommended.toFixed(2) + " $" : "impossible avec ces pourcentages") + '</strong></p></div>';
  }

  function render() {
    syncPalette(false);
    state = compute();
    var out = $("ykcResult");
    if (state.level === "none" && !state.b2c) {
      out.innerHTML = '<p class="ykc-help">' + state.message + '</p>';
    } else {
      var fxWarn = Math.abs(state.fx - siteRate()) > 0.001 ? '<p class="ykc-help">⚠️ Le taux de la fiche (' + state.fx + ') diffère de celui du site (' + siteRate() + '). Les prix de vente utilisent le taux du site.</p>' : "";
      var evNote = state.event ? '<p class="ykc-help">⚠️ Événement de remise actif : ' + state.event + ' % ; le pire cas utilise ' + state.discount + ' %.</p>' : "";
      out.innerHTML = '<p class="ykc-landed">Coût de revient réel : <strong>' + htg(state.landed) + '</strong> · ' + (state.landed / state.fx).toFixed(2) + ' $</p>' +
        fxWarn + evNote + '<div class="ykc-cards">' + channelHtml(state.b2c, state) + channelHtml(state.b2b, state) + '</div>';
    }

    var red = state.level === "red";
    banner.className = "ykc-banner ykc-" + state.level;
    if (state.level === "none") banner.textContent = "🧮 Fiche de prix vide : aucune vérification de perte.";
    else {
      var bad = [state.b2c, state.b2b].filter(function (c) { return c.level === "red"; }).map(function (c) {
        return c.name + " : " + redText(c) + (c.recommended ? " Prix minimum recommandé : " + c.recommended.toFixed(2) + " $." : "");
      });
      banner.textContent = red ? "⛔ PUBLICATION BLOQUÉE. " + bad.join(" · ")
        : state.level === "low_margin" ? "🔵 LOW_MARGIN : publication possible. Coupons et points seront bloqués sur cet article."
        : state.level === "orange" ? "🟠 Pas de perte directe. Remise sur cet article limitée à " + pct(state.b2c.allowed) + "." : "🟢 Marge correcte. Remise maximum autorisée : " + pct(state.b2c.allowed) + ".";
    }
    if (publishBtn) {
      if (red && !publishBtn.disabled) { publishBtn.disabled = true; blockedByUs = true; }
      else if (!red && blockedByUs) { publishBtn.disabled = false; blockedByUs = false; }
    }
  }

  // ---------- Supabase ----------
  function inputs() {
    var o = {};
    box.querySelectorAll("input,select").forEach(function (el) { o[el.id] = el.type === "checkbox" ? el.checked : el.value; });
    return o;
  }
  function snapshot() {
    if (!state || !state.b2c) return null;
    var title = ($("pTitle").value || "").trim();
    if (!title) return null;
    function ch(c) { return { price_usd: c.priceUsd, price_htg: c.price, profit_htg: Math.round(c.normalProfit * 100) / 100, worst_profit_htg: Math.round(c.worstProfit * 100) / 100, recommended_usd: c.recommended, target_markup: c.target, level: c.level }; }
    return { product_title: title, landed_cost_htg: Math.round(state.landed * 100) / 100, fx_htg_per_usd: state.fx, fx_date: $("ykc_fxdate").value || null,
      max_discount_pct: state.discount, level: state.level,
      max_allowed_discount_pct: state.b2c.allowed, allow_coupons: state.b2c.price ? state.b2c.allowC : true, allow_points: state.b2c.price ? state.b2c.allowP : true, inputs: inputs(), results: { b2c: ch(state.b2c), b2b: ch(state.b2b) } };
  }
  function toast(msg) {
    var el = $("adminToast");
    if (!el) return;
    el.textContent = msg; el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 3500);
  }
  function save(sheet) {
    if (!window.YKA) return toast("Fiche non enregistrée : admin-common.js manquant");
    window.YKA.api("products?select=sku&title=eq." + encodeURIComponent(sheet.product_title) + "&order=listed_at.desc&limit=1")
      .then(function (p) {
        sheet.product_sku = (p && p[0] && p[0].sku) || null;
        return window.YKA.api("product_cost_sheets", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(sheet) });
      })
      .then(function () { toast(sheet.product_sku ? "Fiche de prix enregistrée" : "Enregistré, mais aucun produit avec ce titre : la règle de remise ne s’appliquera pas"); history(sheet.product_title); })
      .catch(function (e) { toast("Fiche NON enregistrée (" + e.message + "). low-margin.sql a-t-il été exécuté ?"); });
  }
  function history(title) {
    var out = $("ykcHistory");
    out.textContent = "";
    if (!title || !window.YKA || !window.YKA.token()) return;
    window.YKA.api("product_cost_sheets?select=created_at,landed_cost_htg,level,inputs,results&product_title=eq." + encodeURIComponent(title) + "&order=created_at.desc&limit=5")
      .then(function (rows) {
        if (!rows || !rows.length || ($("pTitle").value || "").trim() !== title) return;
        out.innerHTML = "<h3>Istorik</h3>";
        rows.forEach(function (r) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "ykc-hist ykc-" + r.level;
          b.textContent = new Date(r.created_at).toLocaleString("fr-FR") + " · " + htg(Number(r.landed_cost_htg)) + " · " + (LABEL[r.level] || "") + " · reprendre";
          b.onclick = function () {
            syncPalette(false);
            Object.keys(r.inputs || {}).forEach(function (id) { var el = $(id); if (el && box.contains(el)) { if (el.type === "checkbox") el.checked = Boolean(r.inputs[id]); else el.value = r.inputs[id]; } });
            render();
          };
          out.appendChild(b);
        });
      }).catch(function () {});
  }

  // ---------- Koneksyon ak fòm nan ----------
  box.addEventListener("input", render);
  form.addEventListener("input", render);
  if ($("pCategory")) {
    $("pCategory").addEventListener("change", render);
    // admin.js ranpli lis la san evènman "change"
    new MutationObserver(function () { setTimeout(render, 0); }).observe($("pCategory"), { childList: true });
  }
  $("pTitle").addEventListener("change", function () { history(this.value.trim()); });
  $("ykcSave").onclick = function () {
    render();
    var s = snapshot();
    if (!s) return toast("Saisissez le nom du produit, le prix de vente et le coût unitaire");
    save(s);
  };

  // Faz "capture" sou document : kouri ANVAN handleCreateProduct
  document.addEventListener("submit", function (e) {
    if (e.target !== form) return;
    render();
    if (state.level === "red") {
      e.preventDefault();
      e.stopImmediatePropagation();
      box.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    pending = snapshot();
  }, true);

  // admin.js fè form.reset() sèlman lè piblikasyon an reyisi
  form.addEventListener("reset", function () {
    var sheet = pending;
    pending = null;
    if (sheet) save(sheet);
    COSTS.forEach(function (c) { $("ykc_" + c[0]).value = ""; });
    $("ykc_batch").value = 1;
    $("ykc_allow_c").checked = true;
    $("ykc_allow_p").checked = true;
    appliedCategory = null;     // override manyèl la se pou yon sèl atik
    setTimeout(render, 0);
  });

  render();
})();
