// src/auth.js
// Protège le cockpit (données internes : leads, ventes, stock) par un mot
// de passe simple. Les pages destinées aux clients (traçabilité, certificat,
// fidélité) ne passent PAS par ici — elles doivent rester publiques.
//
// Méthode : "Basic Auth" HTTP, standard du navigateur (fait apparaître une
// fenêtre de connexion native), sans dépendance ni base de données.
// Suffisant pour une démo ou un usage interne à une petite équipe ; pour un
// vrai usage en production, prévoir des comptes individuels côté "Passer à
// l'échelle" (README.md).

const ADMIN_USER = process.env.COCKPIT_USER || null;
const ADMIN_PASSWORD = process.env.COCKPIT_PASSWORD || null;

if (!ADMIN_USER || !ADMIN_PASSWORD) {
  console.warn(
    "[auth] COCKPIT_USER / COCKPIT_PASSWORD non définis dans .env — " +
      "le cockpit refusera tout accès tant qu'ils ne sont pas renseignés."
  );
}

/**
 * Vérifie l'en-tête Authorization d'une requête.
 * Retourne true si l'accès est autorisé, false sinon.
 */
function isAuthorized(req) {
  if (!ADMIN_USER || !ADMIN_PASSWORD) return false; // pas de config = pas d'accès, jamais de mot de passe par défaut

  const header = req.headers["authorization"];
  if (!header || !header.startsWith("Basic ")) return false;

  const decoded = Buffer.from(header.slice(6), "base64").toString("utf-8");
  const separatorIndex = decoded.indexOf(":");
  if (separatorIndex === -1) return false;

  const user = decoded.slice(0, separatorIndex);
  const password = decoded.slice(separatorIndex + 1);
  return user === ADMIN_USER && password === ADMIN_PASSWORD;
}

/** Envoie la réponse "401 non autorisé" qui déclenche la popup de connexion du navigateur. */
function requireAuth(res) {
  res.writeHead(401, {
    "WWW-Authenticate": 'Basic realm="Cockpit LUMEN"',
    "Content-Type": "text/plain; charset=utf-8",
  });
  res.end("Accès réservé à l'équipe.");
}

module.exports = { isAuthorized, requireAuth };
