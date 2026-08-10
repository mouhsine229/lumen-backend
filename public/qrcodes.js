// public/qrcodes.js
const qrBox = document.getElementById("qrcodeBox");
const linkPreview = document.getElementById("linkPreview");
const downloadBtn = document.getElementById("downloadBtn");
const waNumber = document.getElementById("waNumber");
const waText = document.getElementById("waText");
const directUrl = document.getElementById("directUrl");

let qrInstance = null;
const libAvailable = typeof QRCode !== "undefined";

if (!libAvailable) {
  linkPreview.innerHTML =
    "La bibliothèque de génération n'a pas pu se charger (pas de connexion internet, ou réseau qui bloque le CDN). " +
    "Solution de secours : copiez le lien voulu (WhatsApp ou direct) et collez-le sur " +
    "<a href=\"https://www.qr-code-generator.com/\" target=\"_blank\" rel=\"noopener\">qr-code-generator.com</a> " +
    "ou tout autre générateur en ligne gratuit.";
}

const PRESETS = [
  { label: "Grossiste — LOT4521", text: "GROS-LOT4521" },
  { label: "Détaillant — LOT4522", text: "DET-LOT4522" },
  { label: "Particulier — générique", text: "Bonjour, je veux des infos" },
];

document.getElementById("presetGrid").innerHTML = PRESETS.map(
  (p, i) => `<button class="preset-btn" data-i="${i}">${p.label}</button>`
).join("");

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const preset = PRESETS[btn.dataset.i];
    waText.value = preset.text;
    generateWhatsApp();
  });
});

function renderQr(text) {
  if (!libAvailable) {
    linkPreview.innerHTML =
      `<b>Lien à copier :</b><br>${text}<br><br>` +
      "Collez-le sur <a href=\"https://www.qr-code-generator.com/\" target=\"_blank\" rel=\"noopener\">qr-code-generator.com</a> " +
      "(la bibliothèque intégrée n'a pas pu se charger).";
    return;
  }
  qrBox.innerHTML = "";
  qrInstance = new QRCode(qrBox, {
    text,
    width: 220,
    height: 220,
    colorDark: "#0b1b33",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });
  linkPreview.textContent = text;
  downloadBtn.disabled = false;
}

function generateWhatsApp() {
  const number = waNumber.value.trim().replace(/[^0-9]/g, "");
  const text = waText.value.trim();
  if (!number || !text) {
    alert("Renseignez le numéro WhatsApp et le message.");
    return;
  }
  const link = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  renderQr(link);
}

function generateUrl() {
  const url = directUrl.value.trim();
  if (!url) {
    alert("Renseignez une URL.");
    return;
  }
  renderQr(url);
}

document.getElementById("genWaBtn").addEventListener("click", generateWhatsApp);
document.getElementById("genUrlBtn").addEventListener("click", generateUrl);

downloadBtn.addEventListener("click", () => {
  const canvas = qrBox.querySelector("canvas");
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = "qrcode-lumen.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});
