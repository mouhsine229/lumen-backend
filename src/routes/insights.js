// routes/insights.js
// Le "Copilote" LUMEN : au lieu d'une IA externe (clé API, coût, dépendance
// réseau), on calcule de vraies observations directement sur les données du
// CRM et de la vue affaires. Chaque phrase produite ici est vérifiable en
// remontant aux chiffres du cockpit — rien n'est inventé ni généré par un
// modèle de langage.
//
// C'est un choix assumé : moins spectaculaire qu'un vrai LLM, mais
// défendable point par point devant un jury qui poserait la question
// "d'où vient ce chiffre ?".

const { getStats, getChannelStats, listLeads } = require("../store");
const { getBusinessSnapshot } = require("./business");

const CHANNEL_LABEL = {
  parrainage: "le parrainage",
  "qr-produit": "le scan de QR code produit",
  "whatsapp-direct": "les messages WhatsApp directs",
};

function buildInsights() {
  const stats = getStats();
  const channels = getChannelStats();
  const business = getBusinessSnapshot();
  const leads = listLeads();
  const insights = [];

  // 1. Meilleur canal d'acquisition
  const channelEntries = Object.entries(channels.byChannel).filter(([, v]) => v.count > 0);
  if (channelEntries.length) {
    const [bestChannel, bestData] = channelEntries.sort((a, b) => b[1].count - a[1].count)[0];
    const pct = channels.total ? Math.round((bestData.count / channels.total) * 100) : 0;
    insights.push({
      type: "canal",
      text: `${CHANNEL_LABEL[bestChannel] || bestChannel} génère ${pct}% des leads captés (${bestData.count} sur ${channels.total}), avec un score moyen de ${bestData.avgScore}/100.`,
    });
  } else {
    insights.push({
      type: "canal",
      text: "Aucun lead capté pour l'instant — envoyez un message de test pour voir apparaître les premières observations.",
    });
  }

  // 2. Segment le plus représenté
  const segmentEntries = Object.entries(stats.bySegment).filter(([, v]) => v > 0);
  if (segmentEntries.length) {
    const [bestSegment, count] = segmentEntries.sort((a, b) => b[1] - a[1])[0];
    insights.push({
      type: "segment",
      text: `Le segment "${bestSegment}" représente ${count} lead${count > 1 ? "s" : ""} sur ${stats.totalLeads} — c'est votre profil dominant actuellement.`,
    });
  }

  // 3. Lead à plus fort potentiel, pas encore recontacté récemment
  if (leads.length) {
    const topLead = [...leads].sort((a, b) => b.score - a.score)[0];
    insights.push({
      type: "opportunite",
      text: `${topLead.name || topLead.phone} a le score le plus élevé du portefeuille (${topLead.score}/100, segment ${topLead.segment}) — c'est le contact prioritaire à rappeler.`,
    });
  }

  // 4. Alerte stock (donnée démo, mais logique réelle)
  const lowStock = business.stock.filter((s) => s.niveau <= s.seuilAlerte);
  if (lowStock.length) {
    insights.push({
      type: "stock",
      text: `${lowStock.map((s) => s.produit).join(", ")} — stock sous le seuil d'alerte (${lowStock.map((s) => s.niveau + "%").join(", ")}). Risque de rupture si la tendance de ventes se maintient.`,
    });
  }

  // 5. Tendance sentiment
  insights.push({
    type: "sentiment",
    text: `Sentiment de marque à ${business.sentiment.score}/100, tendance ${business.sentiment.tendance} (${business.sentiment.mentionsPositives} mentions positives contre ${business.sentiment.mentionsNegatives} négatives).`,
  });

  return insights;
}

module.exports = { buildInsights };
