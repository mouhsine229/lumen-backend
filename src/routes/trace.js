// routes/trace.js
// Sert les données affichées sur la page publique de traçabilité (Module 2).
// En production, ces données viendraient du système de production/IoT
// développé côté Mission 1 (traçabilité "du poulailler jusqu'au rayon").

const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "..", "..", "data", "traceability.json");

function getLot(lotId) {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const all = JSON.parse(raw);
  return all[lotId.toUpperCase()] || null;
}

module.exports = { getLot };
