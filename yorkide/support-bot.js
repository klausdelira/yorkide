(function () {
  var cfg = window.YORKIDE_SUPABASE, $ = function (i) { return document.getElementById(i); };
  var seen = {}, first = true;
  // [bouton, message envoyé, réponse, lien, texte du lien]
  var FAQ = [
    ["🛍️ Catalogue", "Montrez-moi le catalogue et les catégories disponibles.",
     "Parcourez toutes nos catégories (Mode Homme, Mode Femme, cheveux, électronique et plus) dans le catalogue Yorkide. Dites-moi ce que vous cherchez.", "categories.html", "Voir le catalogue"],
    ["🚚 Livraison", "Quels sont les frais de livraison de Delmas et Pétion-Ville vers ma zone ?",
     "Nos zones principales incluent Delmas et Pétion-Ville. Les frais dépendent de votre zone et s'affichent à la commande.\n\nDélais indicatifs :\n• Commande confirmée vers 17h : entre 3 heures et 1 jour\n• Commande confirmée en soirée (20h–21h) : le lendemain, entre 8h et 20h\n\nZone non couverte ? Écrivez-la ici. Urgent ? Écrivez « urgence de livraison ».", "", ""],
    ["⭐ Points", "Comment fonctionnent les points et leur équivalence en gourdes ?",
     "Vos points se cumulent sur vos achats et ont une valeur en gourdes selon les règles affichées dans votre espace « Vous ». Utilisez-les à la commande selon le palier actif, avec ou sans coupon.", "vous.html", "Voir mes points"],
    ["🎟️ Coupons", "Comment utiliser un coupon et le combiner avec mes points ?",
     "À la commande, appliquez votre code coupon, puis choisissez d'y combiner vos points. En cas de cumul, la remise des points est réduite ; sans coupon, le palier standard s'applique.", "", ""],
    ["💳 Paiement", "Comment payer avec MonCash, NatCash ou WhatsApp et envoyer la capture ?",
     "1. Transférez le montant exact par MonCash ou NatCash (ou finalisez via WhatsApp si demandé).\n2. Prenez une capture d'écran lisible.\n3. Envoyez-la sur votre commande.\n\nLe statut reste en attente jusqu'à la validation par l'équipe.", "", ""],
    ["📦 Suivi", "Je veux suivre ma commande.",
     "Consultez le suivi ci-dessous. Pour demander à l'équipe, envoyez votre numéro de commande (ex. YK-…).", "suivi-commande.html", "Suivre ma commande"],
    ["💬 Autre", "J'ai une autre question ou un problème sur un produit.",
     "Décrivez brièvement votre question ou le souci avec le produit. Votre message sera transmis à l'équipe.", "", ""]
  ];
  function add(cls, text, box) {
    var d = document.createElement("div"); d.className = cls; d.textContent = text;
    (box || $("list")).appendChild(d); d.scrollIntoView({ block: "end" }); return d;
  }
  function bot(text, href, label) {
    var d = add("msg them", text);
    if (href) { var a = document.createElement("a"); a.href = href; a.textContent = label; d.appendChild(a); d.scrollIntoView({ block: "end" }); }
  }
  function api(path, body) {
    return window.YorkideAuth.token().then(function (t) {
      if (!t) throw new Error("login");
      return fetch(cfg.url + "/rest/v1/" + path, {
        method: body ? "POST" : "GET",
        headers: { apikey: cfg.anonKey, Authorization: "Bearer " + t, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: body ? JSON.stringify(body) : undefined
      });
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return body ? null : r.json(); });
  }
  function load() {
    return api("yk_messages?select=*&channel=eq.support&order=created_at.desc&limit=100").then(function (rows) {
      rows.reverse().forEach(function (m) {
        if (seen[m.id]) return; seen[m.id] = 1;
        if (first || (m.from_staff && m.body.indexOf("🤖") !== 0)) add("msg " + (m.from_staff ? "them" : "me"), m.body);
      });
      first = false;
      return api("yk_notifications?select=body&order=created_at.desc&limit=3").then(function (n) {
        $("notifs").textContent = ""; n.forEach(function (x) { var d = document.createElement("div"); d.className = "notif"; d.textContent = x.body; $("notifs").appendChild(d); });
      });
    }).catch(function () {});
  }
  var history = [];
  function askIA(text) {
    add("msg me", text); $("text").value = ""; $("send").disabled = true;
    history.push({ role: "user", content: text });
    var wait = add("msg them", "…");
    window.YorkideAuth.token().then(function (t) {
      if (!t) throw new Error("login");
      return fetch(cfg.url + "/functions/v1/support-ia", {
        method: "POST",
        headers: { apikey: cfg.anonKey, Authorization: "Bearer " + t, "Content-Type": "application/json" },
        body: JSON.stringify({ history: history.slice(-7) })
      });
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      var agent = d.reply.indexOf("[AGENT]") >= 0, reply = d.reply.replace(/\[AGENT\]/g, "").trim();
      wait.remove(); bot(reply); history.push({ role: "assistant", content: reply });
      if (agent) bot("✅ Demande transmise à l'équipe Yorkide.");
    }).catch(function (e) {
      wait.remove(); history.pop();
      if (e.message === "login") bot("Connectez-vous pour discuter avec l'assistant.", "vous.html", "Me connecter");
      else toTeam(text, true);
    }).then(function () { $("send").disabled = false; });
  }
  function toTeam(text, shown) {
    $("send").disabled = true;
    api("yk_messages", { channel: "support", body: text }).then(function () {
      if (!shown) add("msg me", text); $("text").value = "";
      bot("✅ Message transmis à l'équipe Yorkide. La réponse s'affichera ici.");
    }).catch(function (e) {
      if (e.message === "login") bot("Pour écrire à un agent, connectez-vous d'abord.", "vous.html", "Me connecter");
      else bot("Message non envoyé. Vérifiez votre connexion et réessayez.");
    }).then(function () { $("send").disabled = false; });
  }
  FAQ.forEach(function (f) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = f[0];
    b.onclick = function () { add("msg me", f[1]); bot(f[2], f[3], f[4]); };
    $("chips").appendChild(b);
  });
  $("send").onclick = function () {
    var text = $("text").value.trim(); if (!text) return;
    // Urgence et numéro de commande : directement à l'équipe
    if (/urgence|YK-/i.test(text)) toTeam(text); else askIA(text);
  };
  load().then(function () {
    bot("Bonjour ! Je suis l'assistant IA de Yorkide. En quoi puis-je vous aider aujourd'hui ?");
    $("text").value = new URLSearchParams(location.search).get("m") || "";
    setInterval(load, 8000);
  });
})();
