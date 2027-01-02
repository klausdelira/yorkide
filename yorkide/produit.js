// =========================================================
// YORKIDE — produit.js (Connecté à catalog-data.js)
// =========================================================

(function () {
  const HTG_RATE = (window.YORKIDE_RATE || 132);
  const YORKIDE_WHATSAPP = window.YORKIDE_WHATSAPP || "50939371903";


  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get("id");
  const mustPickVariants = params.get("requireVariant") === "1";

  const catalog = typeof YORKIDE_PRODUCTS !== "undefined" ? YORKIDE_PRODUCTS : [];
  const activeProd = catalog.find((p) => String(p.id) === String(requestedId)) || (requestedId ? null : catalog[0]);

  if (!activeProd) {
    const nf = document.createElement("div");
    nf.style.cssText = "position:fixed;inset:0;z-index:9999;background:#fff;color:#16133A;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center";
    nf.innerHTML = '<h1>Produit introuvable</h1><p>Ce produit n’est plus disponible.</p><a href="index.html">Retour à la boutique</a>';
    document.body.appendChild(nf);
    return;
  }
  activeProd.formats = [];

  const wholesaleThreshold = Number(activeProd.wholesaleThreshold) || 4;
  const tiers =
    Array.isArray(activeProd.wholesaleTiers) && activeProd.wholesaleTiers.length > 0
      ? activeProd.wholesaleTiers
      : [
          {
            minQty: wholesaleThreshold,
            label: `${wholesaleThreshold}+ pcs`,
            name: "Gros",
            unitUsd: Number((activeProd.priceUsd * 0.8).toFixed(2)),
            advantage: "Tarif de gros actif"
          }
        ];

  let buyMode = params.get("mode") === "wholesale" ? "wholesale" : "retail";
  let chosenColor = params.get("color") || (mustPickVariants ? "" : activeProd.colors?.[0]?.name || "");
  let chosenSize = params.get("size") || (mustPickVariants ? "" : activeProd.sizes?.[0] || "");
  let chosenFormat = mustPickVariants ? "" : activeProd.formats?.[0] || "";
  let qty = buyMode === "wholesale" ? tiers[0].minQty : 1;

  function formatMoney(usdAmount) {
    const currency = localStorage.getItem("yorkideCurrency") || "Gourdes";
    const num = Number(usdAmount) || 0;
    if (currency === "Gourdes") {
      return `${Math.round(num * HTG_RATE).toLocaleString("fr-FR")} HTG`;
    }
    return `$${num.toFixed(2)}`;
  }

  function getMatchedTier(q) {
    let found = null;
    for (const t of tiers) {
      if (q >= t.minQty) found = t;
    }
    return found;
  }

  function getPricingState() {
    const matched = getMatchedTier(qty);
    if (buyMode === "wholesale" || matched) {
      const t = matched || tiers[0];
      return {
        isWholesale: true,
        unitUsd: Number(t.unitUsd),
        tierName: t.name,
        minQty: t.minQty,
        advantageText: t.advantage || "Avantage tarif de gros actif"
      };
    }
    return {
      isWholesale: false,
      unitUsd: Number(activeProd.priceUsd),
      tierName: "Détail",
      minQty: 1,
      advantageText: ""
    };
  }


  window.setBuyMode = function (mode) {
    buyMode = mode === "wholesale" ? "wholesale" : "retail";
    if (buyMode === "wholesale" && qty < tiers[0].minQty) {
      qty = tiers[0].minQty;
      document.getElementById("qtyField").value = qty;
    }
    renderPage();
  };

  window.selectWholesaleTier = function (minQty) {
    buyMode = "wholesale";
    qty = Number(minQty) || wholesaleThreshold;
    document.getElementById("qtyField").value = qty;
    renderPage();
  };

  window.adjustQty = function (delta) {
    qty = Math.max(1, qty + delta);
    document.getElementById("qtyField").value = qty;
    renderPage();
  };

  window.manualQtyInput = function (val) {
    const n = parseInt(val, 10);
    qty = isNaN(n) || n < 1 ? 1 : n;
    document.getElementById("qtyField").value = qty;
    renderPage();
  };

  window.pickColor = function (c) { chosenColor = c; renderVariants(); };
  window.pickSize = function (s) { chosenSize = s; renderVariants(); };
  window.pickFormat = function (f) { chosenFormat = f; renderVariants(); };

  function renderVariants() {
    const colors = activeProd.colors || [];
    const sizes = activeProd.sizes || [];
    const formats = activeProd.formats || [];

    const cSec = document.getElementById("colorSection");
    if (colors.length <= 1) {
      cSec.style.display = "none";
      chosenColor = colors[0]?.name || "";
    } else {
      cSec.style.display = "block";
      document.getElementById("chosenColorText").textContent = chosenColor || "À choisir";
      document.getElementById("colorOptionsContainer").innerHTML = colors
        .map(
          (c) => `
          <button type="button" class="swatch-chip ${c.name === chosenColor ? "selected" : ""}" onclick="pickColor('${c.name.replace(/'/g, "\\'")}')">
            <span class="dot-color" style="background:${c.hex};"></span>
            <span>${ykEsc(c.name)}</span>
          </button>`
        )
        .join("");
    }

    const sSec = document.getElementById("sizeSection");
    if (sizes.length <= 1) {
      sSec.style.display = "none";
      chosenSize = sizes[0] || "";
    } else {
      sSec.style.display = "block";
      document.getElementById("chosenSizeText").textContent = chosenSize || "À choisir";
      document.getElementById("sizeOptionsContainer").innerHTML = sizes
        .map(
          (s) => `
          <button type="button" class="v-pill-btn ${s === chosenSize ? "selected" : ""}" onclick="pickSize('${s.replace(/'/g, "\\'")}')">${s}</button>`
        )
        .join("");
    }

    const fSec = document.getElementById("formatSection");
    if (formats.length <= 1) {
      fSec.style.display = "none";
      chosenFormat = formats[0] || "";
    } else {
      fSec.style.display = "block";
      document.getElementById("chosenFormatText").textContent = chosenFormat || "À choisir";
      document.getElementById("formatOptionsContainer").innerHTML = formats
        .map(
          (f) => `
          <button type="button" class="v-pill-btn ${f === chosenFormat ? "selected" : ""}" onclick="pickFormat('${f.replace(/'/g, "\\'")}')">${f}</button>`
        )
        .join("");
    }
  }

  // Avis clients : stockés dans Supabase (table reviews). Seul un client dont la commande est
  // LIVRÉE peut publier : le serveur le vérifie (fonction add_review).
  // Note moyenne calculée avec les vrais avis ; rien n'est affiché sans avis.
  function showRating(rows) {
    const notes = rows.map((r) => Number(r.rating)).filter((n) => n >= 1 && n <= 5);
    const avg = notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : 0;
    const txt = avg ? avg.toFixed(1) : "";
    const full = Math.round(avg);
    const line = document.getElementById("ykRatingLine");
    line.style.display = avg ? "" : "none";
    line.textContent = avg ? `${txt} ★ · ${notes.length} avis vérifié${notes.length > 1 ? "s" : ""}` : "";
    document.getElementById("ykRatingAvg").textContent = txt;
    document.getElementById("ykRatingStars").textContent = avg ? "★".repeat(full) + "☆".repeat(5 - full) : "";
  }

  async function renderVerifiedReviews() {
    const sbc = window.YORKIDE_SUPABASE || {};
    const listEl = document.getElementById("verifiedReviewsList");
    let rows = [];
    const get = (cols) => fetch(`${sbc.url}/rest/v1/reviews?product_sku=eq.${encodeURIComponent(activeProd.id)}&select=${cols}&order=created_at.desc&limit=1000`, {
      headers: { apikey: sbc.anonKey, Authorization: `Bearer ${sbc.anonKey}` }
    });
    try {
      let res = await get("author_name,comment,created_at,rating");
      if (!res.ok) res = await get("author_name,comment,created_at");
      if (res.ok) rows = await res.json();
    } catch (_) {}
    showRating(rows);
    rows = rows.slice(0, 30);
    listEl.innerHTML = rows.length
      ? rows.map((r) => `
        <div class="review-card">
          <div class="review-top">
            <strong>${ykEsc(r.author_name)}</strong>
            <span>${ykEsc(new Date(r.created_at).toLocaleDateString("fr-FR"))}</span>
          </div>
          <p class="review-text">${ykEsc(r.comment)}</p>
        </div>`).join("")
      : `<div class="review-card"><p class="review-text">Aucun avis pour le moment.</p></div>`;

    // Le champ d'avis apparaît seulement si le serveur confirme que ce produit a été livré à ce client
    let canReview = false;
    if (window.YorkideAuth && window.YorkideAuth.isLoggedIn()) {
      const r = await window.YorkideAuth.rpc("my_delivered_skus");
      canReview = Boolean(r.ok && Array.isArray(r.data) && r.data.includes(String(activeProd.id)));
    }
    document.getElementById("buyerReviewBox").style.display = canReview ? "block" : "none";
  }

  window.submitVerifiedReview = async function () {
    const input = document.getElementById("buyerReviewInput");
    const txt = (input.value || "").trim();
    if (txt.length < 3) { showToast("Écrivez au moins quelques mots"); return; }
    const r = await window.YorkideAuth.rpc("add_review", { p_sku: String(activeProd.id), p_rating: Number(document.getElementById("buyerReviewStars").value) || 5, p_comment: txt });
    if (!r.ok) {
      const t = JSON.stringify(r.data || "");
      showToast(t.indexOf("not_buyer") >= 0 ? "Seuls les clients livrés de ce produit peuvent laisser un avis" : "Avis non publié. Réessayez.");
      return;
    }
    input.value = "";
    await renderVerifiedReviews();
    showToast("Avis publié");
  };

  function renderGalleryAndRecs() {
    renderSlider();

    // Pwodui similè : menm sou-kategori anvan, apre menm kategori ; an stock sèlman ; 6 maksimòm
    const near = (p) => (activeProd.subCategory && p.subCategory === activeProd.subCategory) ? 2 : (p.category === activeProd.category ? 1 : 0);
    const others = catalog
      .filter((p) => String(p.id) !== String(activeProd.id) && near(p) > 0 && !(p.stockTracked && Number(p.stock) <= 0))
      .sort((x, y) => near(y) - near(x))
      .slice(0, 6);
    document.getElementById("sec-recommande").hidden = !others.length;
    document.getElementById("recommendedGrid").innerHTML = others
      .map(
        (item) => `
        <div class="rec-card">
          <img src="${item.img}" alt="${ykEsc(item.title)}" onclick="window.location.href='produit.html?id=${encodeURIComponent(item.id)}'">
          <div class="rec-info">
            <div class="rec-title">${ykEsc(item.title)}</div>
            <div class="rec-bottom">
              <span class="rec-price">${formatMoney(item.priceUsd)}</span>
              <button type="button" class="rec-cart-btn" onclick="window.location.href='produit.html?id=${encodeURIComponent(item.id)}'">
                <i class="fa-solid fa-cart-plus"></i>
              </button>
            </div>
          </div>
        </div>`
      )
      .join("");
  }

  // Galri : videyo an premye (si genyen), apre sa foto yo, nan menm kad la (glise ak dwèt)
  let slideCount = 1;

  function videoSlide() {
    const url = String(activeProd.video || "").trim();
    if (!/^https:\/\//i.test(url)) return null;
    const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
    const el = document.createElement(yt ? "iframe" : "video");
    if (yt) {
      el.src = "https://www.youtube-nocookie.com/embed/" + yt[1] + "?enablejsapi=1&playsinline=1";
      el.allow = "encrypted-media; picture-in-picture";
      el.allowFullscreen = true;
      el.title = "Vidéo du produit";
    } else {
      el.src = url; el.controls = true; el.playsInline = true; el.preload = "metadata";
      el.poster = activeProd.img || "";
    }
    el.className = "yk-slide";
    return el;
  }

  function slider() { return document.getElementById("ykSlider"); }
  function slideIndex() { const t = slider(); return t.clientWidth ? Math.round(t.scrollLeft / t.clientWidth) : 0; }

  function goToSlide(i) {
    const t = slider();
    t.scrollTo({ left: Math.max(0, Math.min(slideCount - 1, i)) * t.clientWidth, behavior: "smooth" });
  }

  function onSlide() {
    const i = slideIndex();
    document.getElementById("photoCounter").textContent = `${i + 1}/${slideCount}`;
    // kanpe videyo a lè kliyan an glise sou yon foto
    Array.from(slider().children).forEach((el, n) => {
      if (n === i) return;
      if (el.tagName === "VIDEO") el.pause();
      if (el.tagName === "IFRAME" && el.contentWindow) el.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', "*");
    });
  }

  function renderSlider() {
    const photos = (activeProd.gallery && activeProd.gallery.length ? activeProd.gallery : [activeProd.img]).filter(Boolean);
    const hero = document.getElementById("heroProductImg");
    const track = document.createElement("div");
    track.id = "ykSlider";
    const video = videoSlide();
    if (video) track.appendChild(video);
    photos.forEach((src, i) => {
      const img = document.createElement("img");
      img.src = src; img.alt = `Photo ${i + 1}`; img.className = "yk-slide"; img.draggable = false;
      track.appendChild(img);
    });
    slideCount = track.children.length;
    hero.style.display = "none";
    hero.parentNode.insertBefore(track, hero);
    track.addEventListener("scroll", onSlide, { passive: true });

    if (slideCount > 1) {
      [["prev", -1, "chevron-left"], ["next", 1, "chevron-right"]].forEach(([cls, step, icon]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "glass-btn yk-arrow yk-" + cls;
        b.setAttribute("aria-label", step < 0 ? "Précédent" : "Suivant");
        b.innerHTML = `<i class="fa-solid fa-${icon}"></i>`;
        b.onclick = () => goToSlide(slideIndex() + step);
        hero.parentNode.appendChild(b);
      });
    }
    document.getElementById("photoCounter").textContent = `1/${slideCount}`;

    // Ti foto yo anba deskripsyon an : yon klik montre foto a anwo
    const strip = document.getElementById("galleryStrip");
    strip.innerHTML = "";
    photos.forEach((src, i) => {
      const img = document.createElement("img");
      img.src = src; img.alt = `Vue ${i + 1}`;
      img.onclick = () => {
        goToSlide(i + (video ? 1 : 0));
        hero.parentNode.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      strip.appendChild(img);
    });
  }

  function syncCartBadge() {
    const cart = JSON.parse(localStorage.getItem("yorkideCart")) || [];
    const total = cart.reduce((s, i) => s + (Number(i.qty) || 1), 0);
    document.getElementById("floatingCartCount").textContent = total;
  }

  function renderPage() {
    const state = getPricingState();
    const totalUsd = state.unitUsd * qty;

    document.getElementById("modeRetailBtn").classList.toggle("active", !state.isWholesale);
    document.getElementById("modeWholesaleBtn").classList.toggle("active", state.isWholesale);
    document.getElementById("heroProductImg").src = activeProd.img;
    document.getElementById("prodTitle").textContent = activeProd.title;
    document.getElementById("prodFullDesc").textContent = activeProd.desc;
    document.getElementById("thresholdLabel").textContent = `Dès ${wholesaleThreshold} pcs`;

    document.getElementById("mainUnitPrice").textContent = formatMoney(state.unitUsd);
    const oldEl = document.getElementById("mainOldPrice");
    if (!state.isWholesale && activeProd.oldPriceUsd > 0) {
      oldEl.style.display = "inline";
      oldEl.textContent = formatMoney(activeProd.oldPriceUsd);
    } else {
      oldEl.style.display = "none";
    }

    document.getElementById("discountPercentBadge").textContent = state.tierName;

    const advBanner = document.getElementById("advantageBanner");
    if (qty >= wholesaleThreshold && state.advantageText) {
      advBanner.style.display = "block";
      advBanner.innerHTML = `<i class="fa-solid fa-gift" style="color:#0284c7;"></i> ${state.advantageText}`;
    } else {
      advBanner.style.display = "none";
    }

    document.getElementById("wholesaleTiersGrid").innerHTML = tiers
      .map(
        (t) => `
        <div class="w-tier-card ${state.isWholesale && state.minQty === t.minQty ? "active" : ""}" onclick="selectWholesaleTier(${t.minQty})">
          <strong>${ykEsc(t.label)}</strong>
          <span>${formatMoney(t.unitUsd)}</span>
        </div>`
      )
      .join("");

    document.getElementById("inlineSubtotal").textContent = formatMoney(totalUsd);
    document.getElementById("buyNowPrice").textContent = formatMoney(totalUsd);

    const negoSeuil = Number(activeProd.whatsappTriggerQty) || wholesaleThreshold;
    document.getElementById("waDiscussBtn").style.display = state.isWholesale ? "" : "none";

    renderVariants();
    syncCartBadge();
    mountPointsOffer();
    mountStockState();
  }

  // Evènman "achte ak pwen" : bouton espesyal sou pwodwi ki nan evènman an
  function mountPointsOffer() {
    const YE = window.YorkideEvents;
    const footer = document.querySelector(".bottom-dual-bar");
    if (!YE || !footer) return;
    const offer = YE.pointsOffer(activeProd);
    let box = document.getElementById("ykPointsOffer");
    const normal = footer.querySelectorAll(".btn-add-cart, .btn-buy-now");
    if (!offer) {
      if (box) box.remove();
      normal.forEach((el) => { el.style.display = ""; });
      return;
    }
    const total = offer.points * qty;
    const bal = YE.getPoints();
    if (!box) {
      box = document.createElement("button");
      box.id = "ykPointsOffer";
      box.type = "button";
      box.setAttribute("onclick", "handlePointsBuy()");
      footer.insertBefore(box, footer.firstChild);
    }
    box.style.cssText = "flex:1;width:100%;border:0;border-radius:14px;padding:12px 14px;font-weight:800;font-size:15px;color:#fff;cursor:pointer;background:var(--yk-event-accent,#1e3a8a)";
    box.innerHTML = `🪙 Acheter avec mes points — ${total.toLocaleString("fr-FR")} pts<br><small style="font-weight:600">votre solde : ${bal.toLocaleString("fr-FR")} pts · ${ykEsc(offer.event.name)}${Number.isFinite(YE.pointsRemaining(offer.event)) ? ` · limite restante : ${YE.pointsRemaining(offer.event).toLocaleString("fr-FR")} pts` : ""}</small>`;
    // Pendant l'évènman, ces pwodwi yo achte ak pwen sèlman
    normal.forEach((el) => { el.style.display = offer.event.pointsOnly === false ? "" : "none"; });
  }

  // Pwodwi fini (stok = 0) : bouton yo dezaktive
  function mountStockState() {
    const YE = window.YorkideEvents;
    const footer = document.querySelector(".bottom-dual-bar");
    if (!YE || !footer) return;
    const st = YE.stockOf(activeProd);
    let tag = document.getElementById("ykStockTag");
    if (st === null) { if (tag) tag.remove(); return; }
    if (!tag) {
      tag = document.createElement("div");
      tag.id = "ykStockTag";
      const anchor = document.getElementById("prodTitle");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(tag, anchor.nextSibling);
    }
    if (st <= 0) {
      tag.style.cssText = "margin:6px 0;font-weight:800;color:#b91c1c";
      tag.textContent = "Épuisé";
      footer.querySelectorAll("button, a").forEach((el) => { el.style.opacity = ".45"; el.style.pointerEvents = "none"; });
    } else {
      tag.style.cssText = "margin:6px 0;font-weight:700;color:" + (st <= 5 ? "#b45309" : "#15803d");
      tag.textContent = st <= 5 ? `Plus que ${st} en stock` : "En stock";
      footer.querySelectorAll("button, a").forEach((el) => { el.style.opacity = ""; el.style.pointerEvents = ""; });
    }
  }

  window.handlePointsBuy = function () {
    const YE = window.YorkideEvents;
    if (!YE) return;
    if ((activeProd.colors || []).length > 1 && !chosenColor) { showToast("Veuillez choisir une couleur"); return; }
    if ((activeProd.sizes || []).length > 1 && !chosenSize) { showToast("Veuillez choisir une taille"); return; }
    if ((activeProd.formats || []).length > 1 && !chosenFormat) { showToast("Veuillez choisir un format"); return; }
    const parts = [activeProd.title];
    if (chosenColor) parts.push(`Couleur : ${chosenColor}`);
    if (chosenSize) parts.push(`Taille : ${chosenSize}`);
    if (chosenFormat) parts.push(`Format : ${chosenFormat}`);
    YE.buyWithPoints({ prod: activeProd, qty, title: parts.join(" — "), size: chosenSize || "", color: chosenColor || "", format: chosenFormat || "" });
  };

  window.handleAddToCart = function (goCheckout, ev) {
    if (goCheckout && ev) {
      ev.preventDefault();
    }

    if ((activeProd.colors || []).length > 1 && !chosenColor) {
      showToast("Veuillez choisir une couleur");
      return;
    }
    if ((activeProd.sizes || []).length > 1 && !chosenSize) {
      showToast("Veuillez choisir une taille");
      return;
    }
    if ((activeProd.formats || []).length > 1 && !chosenFormat) {
      showToast("Veuillez choisir un format");
      return;
    }

    {
      const YEs = window.YorkideEvents;
      const left = YEs ? YEs.stockOf(activeProd) : null;
      if (left !== null && left <= 0) { showToast("Produit épuisé"); return; }
      if (left !== null && qty > left) { showToast(`Stock limité : ${left} disponible(s)`); return; }
    }
    const state = getPricingState();
    const cart = JSON.parse(localStorage.getItem("yorkideCart")) || [];

    const parts = [activeProd.title];
    if (chosenColor) parts.push(`Couleur : ${chosenColor}`);
    if (chosenSize) parts.push(`Taille : ${chosenSize}`);
    if (chosenFormat) parts.push(`Format : ${chosenFormat}`);
    if (state.isWholesale) parts.push(`[${state.tierName}]`);

    const finalTitle = parts.join(" — ");

    if (goCheckout) {
      if (window.YorkideSync && !window.YorkideSync.requireAccount()) return;
      localStorage.removeItem("yorkidePendingCheckout");
      localStorage.setItem("yorkideBuyNowItem", JSON.stringify({
        id: activeProd.id, pid: activeProd.id, title: finalTitle, priceHtg: Math.round(state.unitUsd * HTG_RATE), qty,
        size: chosenSize || "", color: chosenColor || "", img: activeProd.img,
        discount: state.isWholesale ? "GROS" : ""
      }));
      window.location.assign("checkout.html?source=buy_now");
      return;
    }
    const idx = cart.findIndex((i) => i.title === finalTitle);

    if (idx >= 0) {
      cart[idx].qty += qty;
      cart[idx].priceUsd = state.unitUsd;
      delete cart[idx].priceHtg;
      cart[idx].pid = activeProd.id;
      Object.assign(cart[idx], { tiers, baseUsd: activeProd.priceUsd });
      cart[idx].selected = true;
    } else {
      cart.unshift({
        id: `${activeProd.id}-${chosenColor}-${chosenSize}-${chosenFormat}-${state.tierName}`,
        pid: activeProd.id,
        tiers,
        baseUsd: activeProd.priceUsd,
        color: chosenColor,
        size: chosenSize,
        title: finalTitle,
        priceUsd: state.unitUsd,
        wasPriceUsd: !state.isWholesale ? activeProd.oldPriceUsd : 0,
        discount: state.isWholesale ? "GROS" : "",
        stockBadge: "",
        localWarehouse: true,
        qty,
        selected: true,
        img: activeProd.img,
        url: `produit.html?id=${encodeURIComponent(activeProd.id)}`
      });
    }

    localStorage.setItem("yorkideCart", JSON.stringify(cart));
    syncCartBadge();

    if (goCheckout) {
      if (window.YorkideSync && !window.YorkideSync.requireAccount()) return;
      setTimeout(() => {
        window.location.assign("checkout.html");
      }, 80);
    } else {
      showToast("Ajouté au panier");
    }
  };

  function buildWaText() {
    const state = getPricingState();
    return (
      `Bonjour Yorkide, je souhaite discuter de cet avantage / tarif :\n\n` +
      `• Produit : ${activeProd.title}\n` +
      `• Couleur : ${chosenColor || "Standard"}\n` +
      `• Taille : ${chosenSize || "Standard"}\n` +
      `• Quantité : ${qty}\n` +
      `• Tarif : ${formatMoney(state.unitUsd)} (${state.tierName})\n` +
      `• Total : ${formatMoney(state.unitUsd * qty)}`
    );
  }

  window.openWaModal = function () {
    document.getElementById("waPreviewBox").value = buildWaText();
    document.getElementById("waModal").classList.add("show");
  };

  window.closeWaModal = function () {
    document.getElementById("waModal").classList.remove("show");
  };

  window.sendWaMessage = function () {
    location.href = "negociation.html?m=" + encodeURIComponent(buildWaText());
      };

  window.shareProduct = function () {
    const msg = `Découvrez ce produit sur Yorkide : ${activeProd.title}\n${window.location.href}`;
    if (navigator.share) return navigator.share({ title: activeProd.title, url: window.location.href }).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  window.setAnchorTab = function (el) {
    document.querySelectorAll(".anchor-tab").forEach((a) => a.classList.remove("active"));
    el.classList.add("active");
  };

  window.addEventListener("scroll", () => {
    document.getElementById("stickyTopBar").classList.toggle("visible", window.scrollY > 220);
  });

  function showToast(msg) {
    const t = document.getElementById("toastMsg");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(window.__pToast);
    window.__pToast = setTimeout(() => t.classList.remove("show"), 2000);
  }

  document.getElementById("qtyField").value = qty;
  renderVerifiedReviews();
  renderGalleryAndRecs();
  renderPage();
})();

// ===== Favoris (gardés sur ce téléphone) =====
(function () {
  const title = document.getElementById("prodTitle");
  if (!title || typeof YORKIDE_PRODUCTS === "undefined") return;
  const asked = new URLSearchParams(location.search).get("id");
  const prod = YORKIDE_PRODUCTS.find((p) => String(p.id) === String(asked)) || (asked ? null : YORKIDE_PRODUCTS[0]);
  if (!prod) return;
  const id = String(prod.id);
  const read = () => { try { const a = JSON.parse(localStorage.getItem("ykFavoris")); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const btn = document.createElement("button");
  btn.type = "button";
  btn.style.cssText = "margin:4px 12px;padding:8px 14px;border-radius:999px;border:1px solid #D4AF37;background:#fff;color:#DC2626;font-weight:700";
  const paint = () => { const on = read().includes(id); btn.textContent = on ? "♥ Dans mes favoris" : "♡ Ajouter aux favoris"; btn.setAttribute("aria-pressed", on); };
  btn.onclick = () => {
    const a = read();
    try { localStorage.setItem("ykFavoris", JSON.stringify(a.includes(id) ? a.filter((x) => x !== id) : [id, ...a])); } catch (e) {}
    paint();
  };
  title.after(btn);
  paint();
})();

// ===== Achetez aussi + Vus récemment =====
(function () {
  const anchor = document.getElementById("sec-recommande");
  if (!anchor || typeof YORKIDE_PRODUCTS === "undefined") return;
  const asked = new URLSearchParams(location.search).get("id");
  const prod = YORKIDE_PRODUCTS.find((p) => String(p.id) === String(asked)) || (asked ? null : YORKIDE_PRODUCTS[0]);
  if (!prod) return;
  const inStock = (p) => !(p.stockTracked && Number(p.stock) <= 0);
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem("ykRecents")) || []; if (!Array.isArray(seen)) seen = []; } catch (e) {}
  seen = seen.filter((x) => x !== String(prod.id));
  function section(label, list) {
    if (!list.length) return;
    const box = document.createElement("section");
    box.style.cssText = "padding:12px";
    const h = document.createElement("h3");
    h.textContent = label;
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;overflow-x:auto";
    list.forEach((p) => {
      const a = document.createElement("a");
      a.href = "produit.html?id=" + encodeURIComponent(p.id);
      a.style.cssText = "flex:0 0 120px;font-size:12px;color:inherit;text-decoration:none";
      const img = document.createElement("img");
      img.src = p.img; img.alt = ""; img.style.cssText = "width:120px;height:120px;object-fit:cover;border-radius:12px";
      const t = document.createElement("div");
      t.textContent = p.title;
      a.append(img, t);
      row.append(a);
    });
    box.append(h, row);
    anchor.before(box);
  }
  section("Achetez aussi", YORKIDE_PRODUCTS.filter((p) => p.id !== prod.id && p.category === prod.category && p.subCategory !== prod.subCategory && inStock(p)).slice(0, 4));
  section("Vus récemment", seen.map((id) => YORKIDE_PRODUCTS.find((p) => String(p.id) === id)).filter(Boolean).slice(0, 6));
  try { localStorage.setItem("ykRecents", JSON.stringify([String(prod.id), ...seen].slice(0, 12))); } catch (e) {}
})();
