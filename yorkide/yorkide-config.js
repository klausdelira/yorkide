// =========================================================
// YORKIDE — yorkide-config.js  (UN SEUL ENDROIT pour Supabase)
// Remplissez url + anonKey (Supabase > Project Settings > API).
// Laissez vide = mode local (rien n'est envoyé à Supabase).
// =========================================================
window.YORKIDE_SUPABASE = {
  url: "https://wbzjhaldcqsnxruogjae.supabase.co",     // ex: "https://abcdxyz.supabase.co"
  anonKey: "sb_publishable_lKkMJlTNalUlq42Fml41xg_by4qJD2P"  // clé "anon public"
};
// Coupon de panier : 40 % maximum (coupon sur un produit : 15 %, voir admin-coupon-limit.js)
window.YORKIDE_REGLES = { couponPctMax: 40 };

// Alias pour suivi.js (ancien nom de variables)
window.YORKIDE_SUPABASE_URL = window.YORKIDE_SUPABASE.url;
window.YORKIDE_SUPABASE_ANON_KEY = window.YORKIDE_SUPABASE.anonKey;

// Numéro WhatsApp de la boutique (utilisé par tous les boutons « envoyer sur WhatsApp »)
window.YORKIDE_WHATSAPP = "50939371903";

// Numéros MonCash / Natcash affichés au client (laissez vide pour ne pas les afficher)
window.YORKIDE_PAY = { moncash: "+50939371903", natcash: "+50955460832" };

// Notifications push (optionnel) : clé PUBLIQUE VAPID (voir INSTALLATION-VERIFICATION.md). Vide = push désactivé.
window.YORKIDE_PUSH = { vapidPublicKey: "BNvMcgjegLaFq3BuvtOBIzGzbpxVGZQpnPhlVE-tPnKeviebtvVWdNjJFRzKSNbKX0xO2hAyS__qW1yT9tjRKkw" };

// To dola a: admin lan chanje l, li sòti nan Supabase (kopi lokal pou chaje vit)
(function () {
  var sb = window.YORKIDE_SUPABASE, old = Number(localStorage.getItem("ykRate")) || 132;
  window.YORKIDE_RATE = old;
  fetch(sb.url + "/rest/v1/yk_settings?key=eq.htg_per_usd&select=value", { cache: "no-store", headers: { apikey: sb.anonKey } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (d) {
      var v = d[0] && Number(d[0].value);
      if (v > 0 && v !== old) { localStorage.setItem("ykRate", v); location.reload(); }
    }).catch(function () {});
})();

// Lien « mot de passe oublié » arrivé sur une autre page : on l'envoie sur la bonne.
if (location.hash.indexOf("type=recovery") >= 0 && location.pathname.indexOf("nouveau-mot-de-passe") < 0) {
  location.replace("nouveau-mot-de-passe.html" + location.hash);
}
