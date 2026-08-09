// public/certificate.js
const params = new URLSearchParams(location.search);
const lot = params.get("lot") || "LOT4521";

const lotLabel = document.getElementById("lotLabel");
const fermierName = document.getElementById("fermierName");
const messageText = document.getElementById("messageText");
const playBtn = document.getElementById("playBtn");
const nameInput = document.getElementById("nameInput");
const reloadBtn = document.getElementById("reloadBtn");
const avatarInitials = document.getElementById("avatarInitials");

function initialsFrom(fullLabel) {
  const firstPart = (fullLabel || "").split(",")[0].trim();
  const words = firstPart.split(/\s+/).filter(Boolean);
  if (!words.length) return "—";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

lotLabel.textContent = lot;

let currentMessage = "";

async function load() {
  playBtn.disabled = true;
  fermierName.textContent = "Chargement…";
  messageText.textContent = "…";

  const name = nameInput.value.trim();
  const url = `/api/certificate/${encodeURIComponent(lot)}${name ? `?name=${encodeURIComponent(name)}` : ""}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      fermierName.textContent = "Certificat introuvable";
      messageText.textContent = `Aucun message enregistré pour le lot ${lot}.`;
      return;
    }
    const data = await res.json();
    fermierName.textContent = data.fermier;
    messageText.textContent = data.message;
    avatarInitials.textContent = initialsFrom(data.fermier);
    currentMessage = data.message;
    playBtn.disabled = false;
  } catch (e) {
    fermierName.textContent = "Backend injoignable";
    messageText.textContent = "Lancez : node server.js";
  }
}

playBtn.addEventListener("click", () => {
  if (!currentMessage) return;
  if (!("speechSynthesis" in window)) {
    alert("La synthèse vocale n'est pas disponible dans ce navigateur. Le texte ci-dessus reste consultable.");
    return;
  }
  const utter = new SpeechSynthesisUtterance(currentMessage);
  utter.lang = "fr-FR";
  utter.rate = 0.98;
  speechSynthesis.cancel();
  speechSynthesis.speak(utter);
});

reloadBtn.addEventListener("click", load);
load();
