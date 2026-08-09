// scripts/simulate-whatsapp.js
//
// Simule un message WhatsApp entrant, exactement au format que Meta enverrait
// à notre webhook. Utile pour répéter la démo du hackathon sans dépendre
// d'un vrai numéro WhatsApp Business.
//
// Usage :
//   node scripts/simulate-whatsapp.js "22990000001" "Aïcha" "GROS-LOT4521"
//   node scripts/simulate-whatsapp.js "22990000002" "Koffi" "DET-LOT4522"
//   node scripts/simulate-whatsapp.js "22990000003" "Ines" "Bonjour, je veux des infos"

const phone = process.argv[2] || "22990000000";
const name = process.argv[3] || "Client Test";
const text = process.argv[4] || "Bonjour";

const payload = {
  entry: [
    {
      changes: [
        {
          value: {
            contacts: [{ profile: { name } }],
            messages: [{ from: phone, text: { body: text } }],
          },
        },
      ],
    },
  ],
};

fetch("http://localhost:3000/webhook/whatsapp", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
})
  .then((r) => r.json())
  .then((data) => console.log(JSON.stringify(data, null, 2)))
  .catch((err) => {
    console.error("Le serveur tourne-t-il ? (node server.js)");
    console.error(err.message);
  });
