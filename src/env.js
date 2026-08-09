// src/env.js
// Charge le fichier .env (s'il existe) dans process.env, avant que le reste
// du code ne démarre. Écrit à la main (pas de paquet "dotenv") pour rester
// fidèle au principe "zéro dépendance à installer" du projet.
//
// Important : doit être appelé tout en haut de server.js, avant les
// require() des routes — WHATSAPP_TOKEN et WHATSAPP_PHONE_ID sont lus dès
// le chargement de src/routes/whatsapp.js, donc l'ordre compte.

const fs = require("fs");
const path = require("path");

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf-8");
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    // Retire d'éventuels guillemets autour de la valeur.
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // Ne jamais écraser une variable déjà définie par le système
    // (utile sur Render, où les variables sont injectées directement).
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

module.exports = { loadEnv };
