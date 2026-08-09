// routes/catalog.js
// Catalogue public — la page qui relie enfin traçabilité, certificat et
// fidélité en un seul parcours client, plutôt que trois pages isolées que
// le client doit trouver séparément.

const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "..", "..", "data", "catalog.json");

function getCatalog() {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw);
}

module.exports = { getCatalog };
