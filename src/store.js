// store.js
// Petite "base de données" persistée dans un fichier JSON.
// Aucune dépendance externe : suffisant pour le prototype du hackathon.
// À remplacer par une vraie base (Postgres/Airtable/HubSpot) une fois le
// pilote validé — voir README.md, section "Passer à l'échelle".

const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "data", "db.json");
const POINTS_PER_TOUCH = 10;
const POINTS_REFERRAL_BONUS = 50;

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    const empty = { leads: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error("db.json corrompu, réinitialisation.", e);
    const empty = { leads: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function genId() {
  return "lead_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

/** Code court, lisible à l'oral, à partager sur WhatsApp pour parrainer. */
function genReferralCode(phone) {
  const suffix = phone.slice(-4);
  const rand = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `LUM-${suffix}${rand}`;
}

/**
 * Crée un lead ou met à jour un lead existant (même numéro de téléphone).
 * C'est ici que se fait la logique "CRM" : segmentation + score + fidélité.
 * `referralCode` : code LUM-xxxx éventuellement transmis dans le message
 * (ex: un client existant partage son code à un proche).
 */
function upsertLead({ phone, name, source, segment, note, lot, referralCode }) {
  const db = readDb();
  const existing = db.leads.find((l) => l.phone === phone);

  if (existing) {
    existing.touchpoints += 1;
    existing.lastContactAt = new Date().toISOString();
    existing.points = (existing.points || 0) + POINTS_PER_TOUCH;
    if (note) existing.notes.push({ at: existing.lastContactAt, note });
    if (lot) existing.lastLotScanned = lot;
    existing.score = computeScore(existing);
    existing.tier = computeTier(existing.points);
    writeDb(db);
    return existing;
  }

  const lead = {
    id: genId(),
    phone,
    name: name || null,
    source: source || "whatsapp",
    segment: segment || "particulier", // grossiste | detaillant | particulier
    status: "nouveau", // nouveau -> contacte -> qualifie -> client
    touchpoints: 1,
    notes: note ? [{ at: new Date().toISOString(), note }] : [],
    lastLotScanned: lot || null,
    createdAt: new Date().toISOString(),
    lastContactAt: new Date().toISOString(),
    points: POINTS_PER_TOUCH,
    referralCode: genReferralCode(phone),
    referredBy: null,
  };
  lead.score = computeScore(lead);
  lead.tier = computeTier(lead.points);

  // Bonus de parrainage : le nouveau client ET son parrain gagnent des points.
  if (referralCode) {
    const sponsor = db.leads.find((l) => l.referralCode === referralCode);
    if (sponsor && sponsor.phone !== phone) {
      lead.referredBy = sponsor.phone;
      lead.points += POINTS_REFERRAL_BONUS;
      lead.tier = computeTier(lead.points);
      sponsor.points = (sponsor.points || 0) + POINTS_REFERRAL_BONUS;
      sponsor.tier = computeTier(sponsor.points);
    }
  }

  db.leads.push(lead);
  writeDb(db);
  return lead;
}

/** Score simple : privilégie les segments B2B et les prospects actifs. */
function computeScore(lead) {
  let score = 10;
  if (lead.segment === "grossiste") score += 40;
  if (lead.segment === "detaillant") score += 25;
  score += Math.min(lead.touchpoints * 5, 30);
  return Math.min(score, 100);
}

/** Palier de fidélité pour le module Croissance (Module 3). */
function computeTier(points) {
  if (points >= 300) return "or";
  if (points >= 120) return "argent";
  return "bronze";
}

function getLeadByReferralCode(code) {
  const db = readDb();
  return db.leads.find((l) => l.referralCode === code) || null;
}

function getLoyalty(phone) {
  const db = readDb();
  const lead = db.leads.find((l) => l.phone === phone);
  if (!lead) return null;
  const referredCount = db.leads.filter((l) => l.referredBy === phone).length;
  return {
    phone: lead.phone,
    name: lead.name,
    points: lead.points || 0,
    tier: lead.tier || computeTier(lead.points || 0),
    referralCode: lead.referralCode,
    referredCount,
  };
}

/** Masque un numéro de téléphone pour un affichage public (garde les 3 derniers chiffres). */
function maskPhone(phone) {
  if (!phone || phone.length < 4) return phone;
  return phone.slice(0, -4).replace(/./g, "•") + phone.slice(-4);
}

/**
 * Espace personnel d'un client, accessible via son lien unique
 * (/my/<referralCode>). Le code lui-même sert de clé d'accès — quiconque
 * le possède peut voir cet espace, exactement comme un lien de partage
 * classique. Le téléphone est masqué par précaution.
 */
function getPersonalSpace(referralCode) {
  const lead = getLeadByReferralCode(referralCode);
  if (!lead) return null;
  const db = readDb();
  const referredCount = db.leads.filter((l) => l.referredBy === lead.phone).length;

  return {
    name: lead.name,
    phoneMasked: maskPhone(lead.phone),
    segment: lead.segment,
    points: lead.points || 0,
    tier: lead.tier || computeTier(lead.points || 0),
    referralCode: lead.referralCode,
    referredCount,
    lastLotScanned: lead.lastLotScanned || null,
    memberSince: lead.createdAt,
  };
}

function listLeads({ segment } = {}) {
  const db = readDb();
  let leads = db.leads;
  if (segment) leads = leads.filter((l) => l.segment === segment);
  return leads.sort((a, b) => new Date(b.lastContactAt) - new Date(a.lastContactAt));
}

function getStats() {
  const db = readDb();
  const leads = db.leads;
  const bySegment = { grossiste: 0, detaillant: 0, particulier: 0 };
  for (const l of leads) bySegment[l.segment] = (bySegment[l.segment] || 0) + 1;

  const last7d = leads.filter(
    (l) => Date.now() - new Date(l.createdAt).getTime() < 7 * 24 * 3600 * 1000
  ).length;

  return {
    totalLeads: leads.length,
    newLast7Days: last7d,
    bySegment,
    avgScore: leads.length
      ? Math.round(leads.reduce((s, l) => s + l.score, 0) / leads.length)
      : 0,
  };
}

/**
 * Agrège les leads par canal d'acquisition réel (parrainage / qr-produit /
 * whatsapp-direct) — alimente la Vue Marketing avec des chiffres calculés
 * en direct sur le CRM, pas des données inventées.
 */
function getChannelStats() {
  const db = readDb();
  const leads = db.leads;
  const CHANNELS = ["parrainage", "qr-produit", "whatsapp-direct"];
  const byChannel = {};

  for (const channel of CHANNELS) {
    const channelLeads = leads.filter((l) => (l.source || "whatsapp-direct") === channel);
    byChannel[channel] = {
      count: channelLeads.length,
      avgScore: channelLeads.length
        ? Math.round(channelLeads.reduce((s, l) => s + l.score, 0) / channelLeads.length)
        : 0,
    };
  }

  return { total: leads.length, byChannel };
}

module.exports = {
  upsertLead,
  listLeads,
  getStats,
  getChannelStats,
  getLoyalty,
  getPersonalSpace,
  getLeadByReferralCode,
  readDb,
  writeDb,
};
