// public/trace.js
const card = document.getElementById("resultCard");
const input = document.getElementById("lotInput");
const btn = document.getElementById("lookupBtn");

const params = new URLSearchParams(location.search);
if (params.get("lot")) input.value = params.get("lot");

async function lookup() {
  const lot = input.value.trim();
  if (!lot) return;
  card.innerHTML = `<div class="muted">Recherche du lot ${lot}…</div>`;

  try {
    const res = await fetch(`/api/trace/${encodeURIComponent(lot)}`);
    if (!res.ok) {
      card.innerHTML = `<div class="muted">Aucune information trouvée pour le lot <b>${lot}</b>. Vérifiez le numéro imprimé sur l'emballage.</div>`;
      return;
    }
    const data = await res.json();
    card.innerHTML = `
      <span class="ok-badge">Traçabilité vérifiée</span>
      <h2>${data.produit}</h2>
      <div class="muted">Lot ${data.lot}</div>
      <div class="kv">
        <div>Origine</div><div><b>${data.origine}</b></div>
        <div>Production</div><div>${data.dateProduction}</div>
        <div>Abattage</div><div>${data.dateAbattage}</div>
        <div>Contrôle qualité</div><div>${data.controleQualite}</div>
      </div>
      <div class="timeline">
        ${data.parcours
          .map(
            (p) => `
          <div class="step">
            <div class="etape">${p.etape}</div>
            <div class="meta">${p.date} — ${p.lieu}</div>
          </div>`
          )
          .join("")}
      </div>
      <div style="margin-top:20px;text-align:center;">
        <a href="certificate.html?lot=${encodeURIComponent(data.lot)}"><button>Voir le Certificat de Confiance</button></a>
      </div>
    `;
  } catch (e) {
    card.innerHTML = `<div class="muted">Backend injoignable — lancez : node server.js</div>`;
  }
}

btn.addEventListener("click", lookup);
input.addEventListener("keydown", (e) => { if (e.key === "Enter") lookup(); });
lookup();
