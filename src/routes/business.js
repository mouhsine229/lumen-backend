// routes/business.js
// Alimente la partie "ventes / stock / perception de marque" du cockpit
// (Module 4). Ces trois flux existent déjà dans l'entreprise (caisses,
// gestion de stock, réseaux sociaux) mais ne sont pas accessibles pendant le
// hackathon : ce module retourne donc des données de démonstration,
// clairement marquées comme telles, avec la même forme que les vraies
// données auront une fois connectées.

const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "..", "..", "data", "business-mock.json");

function getBusinessSnapshot() {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const data = JSON.parse(raw);
  return { ...data, source: "demo" }; // "source" permet au front d'afficher un badge "démo"
}

module.exports = { getBusinessSnapshot };
