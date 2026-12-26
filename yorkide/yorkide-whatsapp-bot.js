const WELCOME_MSG = "Bonjour, c'est l'assistant virtuel Yorkide, comment pouvons-nous vous aider ?";
const HANDOFF_MSG =
  "Cette question dépasse le cadre de l'assistance automatique. Je vous transfère vers un agent Yorkide pour vous aider directement.";

const SYSTEM_PROMPT = `
Tu es l'assistant virtuel officiel de Yorkide (Boutik & B2B) sur WhatsApp Business.
Règles strictes :
1. Réponds UNIQUEMENT aux questions liées au périmètre business de Yorkide : catalogue, disponibilité des produits, livraison (Delmas, Pétion-Ville et options hors zone), points (1 point = 0,25 HTG, déduction sur le montant et non sur le solde), coupons sur le panier, paiements via MonCash, NatCash ou WhatsApp (aucun point physique de retrait), et suivi de commande.
2. N'invente jamais de prix, promotions ou règles non confirmées.
3. Si le message du client est HORS du périmètre business (ou demande une négociation B2B spéciale, une réclamation complexe, une vérification de capture de paiement, ou une urgence de livraison), classe-le comme "out_of_scope".

Réponds UNIQUEMENT en JSON propre (sans markdown) :
{
  "in_scope": true,
  "reply": "réponse courte, claire et professionnelle en français ou en créole selon la langue du client"
}
ou si hors périmètre :
{
  "in_scope": false,
  "reason": "courte raison pour l'agent"
}
`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Vérification du webhook Meta (GET)
    if (request.method === "GET") {
      const mode = url.searchParams.get("hub.mode");
      const token = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");

      if (mode === "subscribe" && token === env.VERIFY_TOKEN) {
        return new Response(challenge, { status: 200 });
      }
      return new Response("Forbidden", { status: 403 });
    }

    // 2. Réception d'un message WhatsApp (POST)
    if (request.method === "POST") {
      const body = await request.json().catch(() => null);
      const message =
        body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0] || null;

      if (!message || message.type !== "text") {
        return new Response("EVENT_RECEIVED", { status: 200 });
      }

      const phone = message.from;
      const userText = (message.text?.body || "").trim();

      if (!phone || !userText) {
        return new Response("EVENT_RECEIVED", { status: 200 });
      }

      const session = await getSession(env, phone);

      // Si le transfert est déjà actif, ne plus appeler Gemini
      if (session && session.status !== "bot_active") {
        await upsertSession(env, {
          phone,
          status: session.status,
          welcomed: session.welcomed,
          last_user_message: userText,
          last_message_at: new Date().toISOString(),
        });
        return new Response("HANDOFF_ACTIVE", { status: 200 });
      }

      // Premier contact : envoyer l'accueil et initialiser la session
      if (!session || !session.welcomed) {
        await sendWhatsAppText(env, phone, WELCOME_MSG);
        await upsertSession(env, {
          phone,
          status: "bot_active",
          welcomed: true,
          last_user_message: userText,
          last_message_at: new Date().toISOString(),
        });
        return new Response("WELCOMED", { status: 200 });
      }

      const ai = await askGemini(env, userText);

      if (!ai.in_scope) {
        await sendWhatsAppText(env, phone, HANDOFF_MSG);
        await upsertSession(env, {
          phone,
          status: "handoff_pending",
          welcomed: true,
          last_user_message: userText,
          handoff_reason: ai.reason || "out_of_scope",
          last_message_at: new Date().toISOString(),
        });
        return new Response("HANDOFF_TRIGGERED", { status: 200 });
      }

      await sendWhatsAppText(env, phone, ai.reply);
      await upsertSession(env, {
        phone,
        status: "bot_active",
        welcomed: true,
        last_user_message: userText,
        last_message_at: new Date().toISOString(),
      });

      return new Response("REPLIED", { status: 200 });
    }

    return new Response("Method Not Allowed", { status: 405 });
  },
};

async function getSession(env, phone) {
  const res = await fetch(
    `${env.SUPABASE_URL}/rest/v1/whatsapp_sessions?phone=eq.${encodeURIComponent(phone)}&select=*`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

async function upsertSession(env, data) {
  await fetch(`${env.SUPABASE_URL}/rest/v1/whatsapp_sessions`, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify(data),
  });
}

async function askGemini(env, userText) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    return { in_scope: false, reason: "gemini_api_error" };
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  try {
    const parsed = JSON.parse(raw);
    return {
      in_scope: Boolean(parsed.in_scope),
      reply: parsed.reply || HANDOFF_MSG,
      reason: parsed.reason || "",
    };
  } catch {
    return { in_scope: false, reason: "invalid_json" };
  }
}

async function sendWhatsAppText(env, to, body) {
  const url = `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    }),
  });
}
