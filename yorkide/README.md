# Yorkide WhatsApp Bot

Webhook Cloudflare Worker (JavaScript) reliant WhatsApp Business Cloud API, Gemini API et Supabase (`public.whatsapp_sessions`).

## Comportement
1. Premier message : envoie l'accueil et passe `welcomed = true`, `status = 'bot_active'`.
2. Message dans le périmètre Yorkide : Gemini répond et garde `status = 'bot_active'`.
3. Message hors périmètre : envoie le message de transfert et passe `status = 'handoff_pending'` (Gemini n'est plus appelé).
4. Prise en main humaine : l'agent répond sur WhatsApp Business ; pour redonner la main au bot, repasser `status` à `bot_active` dans Supabase.

## Variables et secrets (Cloudflare Workers)
- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `WHATSAPP_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `VERIFY_TOKEN`
