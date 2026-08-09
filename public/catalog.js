// public/catalog.js
const grid = document.getElementById("catalogGrid");

async function load() {
  grid.innerHTML = `<div class="muted">Chargement…</div>`;
  try {
    const res = await fetch("/api/catalog");
    if (!res.ok) throw new Error("Catalogue indisponible");
    const products = await res.json();

    if (!products.length) {
      grid.innerHTML = `<div class="empty">Aucun produit pour l'instant.</div>`;
      return;
    }

    grid.innerHTML = products
      .map(
        (p) => `
      <div class="product-card">
        <div class="product-photo">
          ${p.premium ? '<span class="premium-badge">Premium</span>' : ""}
          ${p.produit}
        </div>
        <div class="product-body">
          <div class="product-category">${p.categorie}</div>
          <div class="product-name">${p.produit}</div>
          <div class="product-desc">${p.description}</div>
          <div class="product-origin">${p.aPartirDe}</div>
          <div class="product-actions">
            <a href="trace.html?lot=${encodeURIComponent(p.lot)}"><button class="secondary">Traçabilité</button></a>
            ${p.premium ? `<a href="certificate.html?lot=${encodeURIComponent(p.lot)}"><button>Certificat</button></a>` : ""}
          </div>
        </div>
      </div>`
      )
      .join("");
  } catch (e) {
    grid.innerHTML = `<div class="muted">Backend injoignable — lancez : node server.js</div>`;
  }
}

load();
