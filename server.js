// server.js
// Backend du prototype LUMEN — Mission 2 (NOVATECH).
//
// Volontairement écrit sans dépendance externe (pas de "npm install"
// nécessaire) pour pouvoir tourner instantanément pendant le hackathon :
// $ node server.js
//
// Une fois le pilote validé, migrer vers Express + une vraie base de
// données est trivial (voir README.md, section "Passer à l'échelle").

const http = require("http");
const url = require("url");
const fs = require("fs");
const path = require("path");

require("./src/env").loadEnv();

const { handleVerify, handleIncoming } = require("./src/routes/whatsapp");
const { getLot } = require("./src/routes/trace");
const { getCertificate } = require("./src/routes/certificate");
const { getBusinessSnapshot } = require("./src/routes/business");
const { getCatalog } = require("./src/routes/catalog");
const { buildInsights } = require("./src/routes/insights");
const { upsertLead, listLeads, getStats, getChannelStats, getLoyalty, getPersonalSpace } = require("./src/store");
const { isAuthorized, requireAuth } = require("./src/auth");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

/** Sert le dashboard statique (public/). Renvoie false si le fichier n'existe pas. */
function serveStatic(req, res, pathname) {
  const rel = pathname === "/cockpit" ? "/cockpit.html" : pathname;
  const filePath = path.join(PUBLIC_DIR, rel);

  // Empêche de sortir du dossier public/
  if (!filePath.startsWith(PUBLIC_DIR)) return false;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;

  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*", // simplifie les tests depuis le dashboard pendant le hackathon
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        const badJson = new Error("JSON invalide dans le corps de la requête");
        badJson.statusCode = 400;
        reject(badJson);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const { pathname, query } = parsed;

  if (req.method === "OPTIONS") {
    return sendJson(res, 200, {});
  }

  // --- La racine du site ne montre rien d'interne : redirection vers la
  //     page client. Le cockpit n'est accessible que via /cockpit.
  if (pathname === "/" && req.method === "GET") {
    res.writeHead(302, { Location: "/trace.html" });
    return res.end();
  }

  // --- Espace personnel du client : un lien unique par personne, propre à
  //     chacun (ex: /my/LUM-0001AB), distinct de la page fidélité générique. ---
  if (pathname.startsWith("/my/") && req.method === "GET") {
    const filePath = path.join(PUBLIC_DIR, "my.html");
    if (fs.existsSync(filePath)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return fs.createReadStream(filePath).pipe(res);
    }
  }

  // --- Protection du cockpit interne (pas les pages/API destinées aux clients) ---
  const COCKPIT_PATHS = ["/cockpit", "/cockpit.html", "/app.js", "/qrcodes.html", "/qrcodes.js", "/api/leads", "/api/stats", "/api/business", "/api/marketing", "/api/insights"];
  if (COCKPIT_PATHS.includes(pathname) && !isAuthorized(req)) {
    return requireAuth(res);
  }

  try {
    // --- Vérification du webhook WhatsApp (Meta) ---
    if (pathname === "/webhook/whatsapp" && req.method === "GET") {
      const { status, body } = handleVerify(query);
      res.writeHead(status, { "Content-Type": "text/plain" });
      return res.end(body);
    }

    // --- Réception des messages WhatsApp entrants ---
    if (pathname === "/webhook/whatsapp" && req.method === "POST") {
      const payload = await readBody(req);
      const leads = await handleIncoming(payload);
      return sendJson(res, 200, { received: true, leads });
    }

    // --- Création manuelle d'un lead (démo sans WhatsApp réel) ---
    if (pathname === "/api/leads" && req.method === "POST") {
      const data = await readBody(req);
      if (!data.phone) return sendJson(res, 400, { error: "phone requis" });
      const lead = upsertLead(data);
      return sendJson(res, 201, lead);
    }

    // --- Liste des leads (alimente le cockpit) ---
    if (pathname === "/api/leads" && req.method === "GET") {
      const leads = listLeads({ segment: query.segment });
      return sendJson(res, 200, leads);
    }

    // --- Statistiques agrégées (KPIs du cockpit) ---
    if (pathname === "/api/stats" && req.method === "GET") {
      return sendJson(res, 200, getStats());
    }

    // --- Vue affaires : ventes / stock / sentiment (Module 4, données démo) ---
    if (pathname === "/api/business" && req.method === "GET") {
      return sendJson(res, 200, getBusinessSnapshot());
    }

    // --- Marketing : répartition réelle des leads par canal d'acquisition ---
    if (pathname === "/api/marketing" && req.method === "GET") {
      return sendJson(res, 200, getChannelStats());
    }

    // --- Copilote : observations calculées en direct sur les vraies données ---
    if (pathname === "/api/insights" && req.method === "GET") {
      return sendJson(res, 200, { insights: buildInsights() });
    }

    // --- Catalogue produits public ---
    if (pathname === "/api/catalog" && req.method === "GET") {
      return sendJson(res, 200, getCatalog());
    }

    // --- Traçabilité publique (module "Dashboard de Confiance") ---
    if (pathname.startsWith("/api/trace/") && req.method === "GET") {
      const lotId = pathname.split("/api/trace/")[1];
      const lot = getLot(decodeURIComponent(lotId));
      if (!lot) return sendJson(res, 404, { error: "Lot introuvable" });
      return sendJson(res, 200, lot);
    }

    // --- Certificat de Confiance (module "signature", le twist) ---
    if (pathname.startsWith("/api/certificate/") && req.method === "GET") {
      const lotId = pathname.split("/api/certificate/")[1];
      const cert = getCertificate(decodeURIComponent(lotId), query.name);
      if (!cert) return sendJson(res, 404, { error: "Certificat introuvable pour ce lot" });
      return sendJson(res, 200, cert);
    }

    // --- Fidélité / parrainage (module Croissance) — recherche manuelle par numéro ---
    if (pathname.startsWith("/api/loyalty/") && req.method === "GET") {
      const phone = pathname.split("/api/loyalty/")[1];
      const loyalty = getLoyalty(decodeURIComponent(phone));
      if (!loyalty) return sendJson(res, 404, { error: "Aucun profil pour ce numéro" });
      return sendJson(res, 200, loyalty);
    }

    // --- Espace personnel via lien unique (/my/CODE) ---
    if (pathname.startsWith("/api/my/") && req.method === "GET") {
      const code = decodeURIComponent(pathname.split("/api/my/")[1]);
      const space = getPersonalSpace(code);
      if (!space) return sendJson(res, 404, { error: "Lien invalide" });
      return sendJson(res, 200, space);
    }

    // --- Santé du service ---
    if (pathname === "/health") {
      return sendJson(res, 200, { status: "ok", service: "lumen-backend" });
    }

    // --- Dashboard statique (cockpit + vitrine de confiance) ---
    if (req.method === "GET" && !pathname.startsWith("/api/")) {
      const served = serveStatic(req, res, pathname);
      if (served) return;
    }

    return sendJson(res, 404, { error: "Route inconnue", pathname });
  } catch (err) {
    if (err.statusCode) {
      return sendJson(res, err.statusCode, { error: err.message });
    }
    console.error(err);
    return sendJson(res, 500, { error: "Erreur serveur" });
  }
});

server.listen(PORT, () => {
  console.log(`LUMEN backend démarré sur http://localhost:${PORT}`);
  console.log(`Webhook WhatsApp : http://localhost:${PORT}/webhook/whatsapp`);
});
