// routes/whatsapp.js
//
// Tout le "bot WhatsApp" tient ici, côté backend : il n'y a rien à installer
// côté client, WhatsApp appelle simplement notre serveur (webhook) à chaque
// message reçu. On utilise l'API officielle Meta Cloud API pour WhatsApp
// Business.
//
// Mise en service réelle (à faire une fois le pilote validé) :
//   1. Créer une app Meta for Developers + un compte WhatsApp Business.
//   2. Renseigner WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, VERIFY_TOKEN dans .env
//   3. Déclarer l'URL publique de ce serveur (ex: https://.../webhook/whatsapp)
//      comme webhook dans la config Meta, avec le même VERIFY_TOKEN.
//
// Tant que ces variables ne sont pas configurées, le webhook fonctionne quand
// même en local : on peut simuler des messages entrants avec le script
// scripts/simulate-whatsapp.js (voir README).

const { upsertLead } = require("../store");

const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "lumen_verify_token";
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || null;
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID || null;
// URL publique du site, pour construire le lien personnel envoyé au client
// (ex: https://lumen-backend-ocdv.onrender.com). En local, reste vide et le
// lien est simplement omis du message (pas d'URL publique à donner).
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");

/**
 * GET /webhook/whatsapp
 * Meta appelle cette route une seule fois, pour vérifier que le webhook
 * nous appartient bien.
 */
function handleVerify(query) {
  const mode = query["hub.mode"];
  const token = query["hub.verify_token"];
  const challenge = query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return { status: 200, body: challenge };
  }
  return { status: 403, body: "forbidden" };
}

/**
 * Déduit un "segment" CRM à partir du texte du message ou du paramètre de
 * référence du QR code scanné (ex: un QR "grossiste" pré-rempli renvoie
 * automatiquement wa.me/xxxx?text=GROS-LOT4521).
 */
function detectSegment(text) {
  const t = (text || "").toUpperCase();
  if (t.startsWith("GROS")) return "grossiste";
  if (t.startsWith("DET")) return "detaillant";
  return "particulier";
}

/** Extrait un numéro de lot éventuel du message (ex: "GROS-LOT4521"). */
function detectLot(text) {
  const match = (text || "").match(/LOT[-_]?(\w+)/i);
  return match ? match[1] : null;
}

/** Extrait un code de parrainage éventuel du message (ex: "LUM-1234AB"). */
function detectReferralCode(text) {
  const match = (text || "").match(/LUM-[A-Z0-9]{4,8}/i);
  return match ? match[0].toUpperCase() : null;
}

/**
 * Déduit le vrai canal d'acquisition à partir du contenu du message —
 * alimente la Vue Marketing avec des chiffres réels plutôt qu'inventés.
 * Priorité : un parrainage prime sur un simple scan produit, qui prime
 * sur un message écrit spontanément.
 */
function detectChannel(text, referralCode, lot) {
  if (referralCode) return "parrainage";
  if (lot) return "qr-produit";
  return "whatsapp-direct";
}

/**
 * POST /webhook/whatsapp
 * Reçoit la charge utile envoyée par Meta à chaque nouveau message.
 * Format simplifié (voir la doc Meta Cloud API pour le format complet) :
 * {
 *   "entry": [{
 *     "changes": [{
 *       "value": {
 *         "messages": [{ "from": "22990000000", "text": { "body": "GROS-LOT4521" } }],
 *         "contacts": [{ "profile": { "name": "Aïcha" } }]
 *       }
 *     }]
 *   }]
 * }
 */
async function handleIncoming(payload) {
  const results = [];
  const entries = payload?.entry || [];

  for (const entry of entries) {
    for (const change of entry.changes || []) {
      const value = change.value || {};
      const messages = value.messages || [];
      const contacts = value.contacts || [];

      for (const msg of messages) {
        const phone = msg.from;
        const text = msg.text?.body || "";
        const name = contacts.find((c) => true)?.profile?.name || null;

        const segment = detectSegment(text);
        const lot = detectLot(text);
        const referralCode = detectReferralCode(text);
        const channel = detectChannel(text, referralCode, lot);

        const lead = upsertLead({
          phone,
          name,
          source: channel,
          segment,
          lot,
          referralCode,
          note: text,
        });

        results.push(lead);
        await sendAutoReply(phone, lead);
      }
    }
  }
  return results;
}

/**
 * Envoie une réponse automatique de confirmation.
 * Ne fait rien (juste un log) tant que WHATSAPP_TOKEN n'est pas configuré,
 * pour que le prototype tourne sans compte Meta actif.
 */
async function sendAutoReply(phone, lead) {
  const base =
    `Merci ${lead.name || ""} ! Votre demande est enregistrée. ` +
    `Un conseiller ${lead.segment === "particulier" ? "" : "commercial "}vous recontacte sous peu.`;

  const personalLink = PUBLIC_BASE_URL ? `${PUBLIC_BASE_URL}/my/${lead.referralCode}` : null;
  const loyalty = personalLink
    ? ` Vous cumulez ${lead.points} points (palier ${lead.tier}). Votre espace personnel : ${personalLink}`
    : ` Vous cumulez ${lead.points} points (palier ${lead.tier}). ` +
      `Partagez votre code ${lead.referralCode} : vos filleuls et vous gagnez des points.`;
  const message = base + loyalty;

  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID) {
    console.log(`[whatsapp:simulé] -> ${phone}: ${message}`);
    return;
  }

  try {
    await fetch(`https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone,
        text: { body: message },
      }),
    });
  } catch (err) {
    console.error("Échec envoi WhatsApp:", err.message);
  }
}

module.exports = { handleVerify, handleIncoming };
