// routes/certificate.js
// Module 5 — "le twist" : au lieu d'une simple fiche de traçabilité, le
// client reçoit un message personnalisé, comme s'il venait directement du
// fermier ou du responsable qualité qui a suivi son produit.
//
// Le prototype restitue ce message avec la voix du navigateur (Web Speech
// API), pour un vrai effet "message vidéo/audio personnalisé" sans dépendre
// d'un tournage ou d'un hébergement vidéo pendant le hackathon. En
// production, `message` peut être remplacé par l'URL d'une vraie vidéo
// courte tournée à l'avance pour chaque ferme/atelier.

const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "..", "..", "data", "certificates.json");

function getCertificate(lotId, customerName) {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const all = JSON.parse(raw);
  const cert = all[lotId.toUpperCase()];
  if (!cert) return null;

  const greeting = customerName ? `Bonjour ${customerName} ! ` : "";
  return { ...cert, message: greeting + cert.message };
}

module.exports = { getCertificate };
