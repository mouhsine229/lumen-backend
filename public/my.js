// public/my.js
const card = document.getElementById("myCard");

const TIER_TARGET = { bronze: 120, argent: 300, or: 300 };
const TIER_LABEL = { bronze: "Bronze", argent: "Argent", or: "Or" };

// Le code est le dernier segment de l'URL : /my/LUM-0001AB -> "LUM-0001AB"
const code = decodeURIComponent(location.pathname.replace(/^\/my\/?/, ""));

async function load() {
  if (!code) {
    card.innerHTML = `<div class="muted">Lien incomplet — vérifiez que vous avez copié l'adresse en entier.</div>`;
    return;
  }

  try {
    const res = await fetch(`/api/my/${encodeURIComponent(code)}`);
    if (!res.ok) {
      card.innerHTML = `<div class="muted">Ce lien n'est pas reconnu. Écrivez-nous sur WhatsApp pour recevoir le vôtre.</div>`;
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
      ${
        d.lastLotScanned
          ? `<div class="lot-box">Dernier produit scanné : lot <b>${d.lastLotScanned}</b><br>
             <a href="/trace.html?lot=${encodeURIComponent(d.lastLotScanned)}">Voir sa traçabilité</a> ·
             <a href="/certificate.html?lot=${encodeURIComponent(d.lastLotScanned)}">Voir le Certificat</a></div>`
          : ""
      }
      <div class="member-since">Client depuis le ${new Date(d.memberSince).toLocaleDateString("fr-FR")}</div>
    `;
  } catch (e) {
    card.innerHTML = `<div class="muted">Backend injoignable — lancez : node server.js</div>`;
  }
}

load();
