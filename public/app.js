// public/app.js
// Aucun framework : fetch natif + DOM. Suffisant pour la démo du hackathon,
// et facile à relire pour n'importe quel membre de l'équipe.

const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");

async function api(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Erreur ${res.status}`);
  }
  return res.json();
}

function setConnected(ok) {
  statusDot.classList.toggle("on", ok);
  statusText.textContent = ok
    ? "Backend connecté — données en direct"
    : "Backend injoignable — lancez : node server.js";
}

function segmentLabel(s) {
  return { grossiste: "Grossiste", detaillant: "Détaillant", particulier: "Particulier" }[s] || s;
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
}

function renderKpis(stats) {
  document.getElementById("kpiTotal").textContent = stats.totalLeads;
  document.getElementById("kpiNew").textContent = `+${stats.newLast7Days} cette semaine`;
  document.getElementById("kpiGrossiste").textContent = stats.bySegment.grossiste || 0;
  document.getElementById("kpiDetaillant").textContent = stats.bySegment.detaillant || 0;
  document.getElementById("kpiScore").textContent = stats.avgScore;
}

function renderLeads(leads) {
  const body = document.getElementById("leadsBody");
  const empty = document.getElementById("leadsEmpty");
  document.getElementById("leadsCount").textContent = `${leads.length} au total`;

  if (!leads.length) {
    body.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";

  body.innerHTML = leads
    .map(
      (l) => `
    <tr>
      <td><strong>${l.name || "—"}</strong><br><span style="color:var(--grey)">${l.phone}</span></td>
      <td><span class="badge ${l.segment}">${segmentLabel(l.segment)}</span></td>
      <td>
        <span class="score-bar"><span style="width:${l.score}%"></span></span>${l.score}
      </td>
      <td>${l.lastLotScanned || "—"}</td>
      <td>${l.touchpoints}</td>
      <td>${timeAgo(l.lastContactAt)}</td>
    </tr>`
    )
    .join("");
}

function renderBusiness(biz) {
  // Ventes
  const maxVal = Math.max(...biz.salesTrend.map((d) => d.ventes), 1);
  document.getElementById("salesBars").innerHTML = biz.salesTrend
    .map((d) => {
      const h = Math.round((d.ventes / maxVal) * 100);
      return `<div class="bar-col">
        <div class="val">${d.ventes}</div>
        <div class="bar" style="height:${h}%"></div>
        <div class="day">${d.day}</div>
      </div>`;
    })
    .join("");

  // Stock
  document.getElementById("stockList").innerHTML = biz.stock
    .map((s) => {
      const low = s.niveau <= s.seuilAlerte;
      return `<div class="stock-row ${low ? "alert" : ""}">
        <span class="name">${s.produit}${low ? " — stock bas" : ""}</span>
        <span class="level-bar"><span class="${low ? "low" : "ok"}" style="width:${s.niveau}%"></span></span>
        <span class="pct">${s.niveau}%</span>
      </div>`;
    })
    .join("");

  // Sentiment
  const s = biz.sentiment;
  document.getElementById("sentimentBox").innerHTML = `
    <div class="sentiment-score">${s.score}/100</div>
    <div class="sentiment-sub">tendance : ${s.tendance}</div>
    <div class="sentiment-split">
      <span class="pos">${s.mentionsPositives} positives</span> ·
      <span class="neg">${s.mentionsNegatives} négatives</span>
    </div>
  `;
}

const CHANNEL_LABEL = {
  parrainage: "Parrainage",
  "qr-produit": "Scan QR produit",
  "whatsapp-direct": "WhatsApp direct",
};

const INSIGHT_ICON = {
  canal: "CANAL",
  segment: "SEGMENT",
  opportunite: "PRIORITÉ",
  stock: "STOCK",
  sentiment: "MARQUE",
};

function renderInsights(data) {
  const list = document.getElementById("insightsList");
  list.innerHTML = data.insights
    .map(
      (i) => `
    <li class="insight-item">
      <span class="insight-tag">${INSIGHT_ICON[i.type] || "INFO"}</span>
      <span class="insight-text">${i.text}</span>
    </li>`
    )
    .join("");
}

function renderChannels(data) {
  const entries = Object.entries(data.byChannel);
  const maxCount = Math.max(...entries.map(([, v]) => v.count), 1);
  const container = document.getElementById("channelList");

  if (!data.total) {
    container.innerHTML = `<div class="empty">Aucun lead pour l'instant.</div>`;
    return;
  }

  container.innerHTML = entries
    .map(([channel, v]) => {
      const pct = data.total ? Math.round((v.count / data.total) * 100) : 0;
      const barPct = Math.round((v.count / maxCount) * 100);
      return `
      <div class="channel-row">
        <div class="channel-label">${CHANNEL_LABEL[channel] || channel}</div>
        <div class="channel-bar-track"><div class="channel-bar-fill" style="width:${barPct}%"></div></div>
        <div class="channel-meta">${v.count} lead${v.count > 1 ? "s" : ""} · ${pct}% · score moy. ${v.avgScore}</div>
      </div>`;
    })
    .join("");
}

async function refresh() {
  try {
    const [stats, leads, business, channels, insights] = await Promise.all([
      api("/api/stats"),
      api("/api/leads"),
      api("/api/business"),
      api("/api/marketing"),
      api("/api/insights"),
    ]);
    setConnected(true);
    renderKpis(stats);
    renderLeads(leads);
    renderBusiness(business);
    renderChannels(channels);
    renderInsights(insights);
  } catch (e) {
    setConnected(false);
  }
}

refresh();
setInterval(refresh, 5000);
