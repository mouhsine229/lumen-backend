// public/loyalty.js
const card = document.getElementById("resultCard");
const input = document.getElementById("phoneInput");
const btn = document.getElementById("checkBtn");

const TIER_TARGET = { bronze: 120, argent: 300, or: 300 };
const TIER_LABEL = { bronze: "Bronze", argent: "Argent", or: "Or" };

async function check() {
  const phone = input.value.trim();
  if (!phone) return;
  card.innerHTML = `<div class="muted">Recherche…</div>`;

  try {
    const res = await fetch(`/api/loyalty/${encodeURIComponent(phone)}`);
    if (!res.ok) {
      card.innerHTML = `<div class="muted">Aucun profil trouvé pour ce numéro. Écrivez-nous sur WhatsApp pour démarrer.</div>`;
      return;
    }
    const d = await res.json();
    const target = TIER_TARGET[d.tier] || 120;
    const pct = Math.min(100, Math.round((d.points / target) * 100));

    card.innerHTML = `
      <span class="tier-badge tier-${d.tier}">Palier ${TIER_LABEL[d.tier]}</span>
      <div class="points-value">${d.points}</div>
      <div class="points-label">points cumulés${d.name ? " — " + d.name : ""}</div>
      <div class="progress"><span style="width:${pct}%"></span></div>
      <div class="referral-box">
        <div class="label">Votre code de parrainage</div>
        <div class="referral-code">${d.referralCode}</div>
        <div class="hint">Partagez-le sur WhatsApp : vous et votre filleul gagnez chacun 50 points.</div>
        <div class="referred-count">${d.referredCount} filleul${d.referredCount > 1 ? "s" : ""} déjà parrainé${d.referredCount > 1 ? "s" : ""}</div>
      </div>
      <div style="text-align:center;margin-top:14px;">
        <a href="/my/${encodeURIComponent(d.referralCode)}"><button class="secondary">Ouvrir mon espace personnel</button></a>
      </div>
    `;
  } catch (e) {
    card.innerHTML = `<div class="muted">Backend injoignable — lancez : node server.js</div>`;
  }
}

btn.addEventListener("click", check);
input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
check();
