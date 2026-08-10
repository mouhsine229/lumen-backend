# LUMEN — Prototype complet (backend + cockpit)

Équipe **NOVATECH** — Mission 2 (Marque / Digital / Données / Croissance)

Les 5 modules du dossier de candidature sont implémentés et testés :
1. **Capture intelligente** — webhook WhatsApp → CRM (segmentation, scoring)
2. **Dashboard de Confiance** — traçabilité publique par lot
3. **Moteur de croissance** — points de fidélité + parrainage
4. **Cockpit de pilotage** — leads en direct + vue ventes/stock/sentiment
5. **Certificat de Confiance** — message personnalisé du fermier, restitué à l'oral

Trois extensions ajoutées ensuite, avec le même principe : de vraies données
plutôt que des chiffres inventés.
- **Marketing** — répartition des leads par canal d'acquisition réel
  (parrainage / scan QR produit / WhatsApp direct), calculée sur le CRM.
- **Copilote** — observations générées par calcul direct sur les données du
  cockpit (pas une IA externe : pas de clé API, pas de coût, et chaque
  phrase est vérifiable en remontant au chiffre source).
- **Catalogue produits public** — relie enfin traçabilité, certificat et
  fidélité en un seul parcours client au lieu de trois pages isolées.

Une quatrième chose, orthogonale aux modules : **chaque client a son propre
lien** (`/my/<son-code>`), envoyé automatiquement dans la réponse WhatsApp.
Il n'a plus besoin de retaper son numéro sur une page partagée — l'admin
(vous) a sa page séparée et protégée (`/cockpit`), chaque client a la
sienne, propre à lui.

Zéro dépendance à installer : uniquement Node.js (>= 18).

## Démarrer

```bash
node server.js
```

Puis ouvrir :
- **http://localhost:3000/cockpit** → le cockpit (KPIs, leads, vue affaires) —
  demande l'identifiant/mot de passe, voir section "Protection du cockpit"
- **http://localhost:3000/trace.html** → la vitrine de confiance publique
- **http://localhost:3000/certificate.html?lot=LOT4521** → le Certificat de Confiance
- **http://localhost:3000/loyalty.html** → l'espace fidélité / parrainage client

Le cockpit se rafraîchit automatiquement toutes les 5 secondes.

## Préparer et démontrer le flux complet (le moment "wow" de la démo)

Le cockpit affiche des données réelles (pas de bouton de simulation dans
l'interface) : pour la démo, on envoie les messages WhatsApp de test
**avant** de présenter, avec le script en ligne de commande, exactement
comme le ferait un vrai client.

```bash
node scripts/simulate-whatsapp.js "22990000001" "Aïcha" "GROS-LOT4521"
```

- Un texte commençant par `GROS` → lead classé **grossiste**
- Un texte commençant par `DET` → lead classé **détaillant**
- Tout autre texte → lead classé **particulier**
- `LOT4521` dans le texte → rattache le lead au lot correspondant
- Un code `LUM-xxxx` dans le texte → applique le bonus de parrainage

Déroulé conseillé pour la présentation :

1. Quelques minutes avant de passer, lancer 2-3 messages de test avec le
   script ci-dessus (dont un contenant un code `LUM-xxxx` généré par un
   lead précédent, pour illustrer le parrainage).
2. Ouvrir le cockpit : les leads, KPIs et la vue affaires sont déjà là,
   comme s'ils venaient d'arriver naturellement.
3. Ouvrir `loyalty.html`, saisir un numéro : montrer les points et le code
   de parrainage.
4. Ouvrir `certificate.html?lot=LOT4521`, cliquer sur "Écouter le
   message" : le message personnalisé du fermier est lu à voix haute.
5. Ouvrir `trace.html`, chercher `LOT4521`, montrer le lien direct vers le
   Certificat — les modules se répondent entre eux.

## Endpoints

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/` | Redirige vers `/trace.html` (rien d'interne à la racine) |
| GET | `/cockpit` | Cockpit (protégé, voir "Protection du cockpit") |
| GET | `/my/:code` | Espace personnel du client, lien unique propre à chacun |
| GET | `/qrcodes.html` | Générateur de QR codes à imprimer (protégé, outil interne) |
| GET | `/catalog.html` | Catalogue produits public — relie traçabilité, certificat et fidélité |
| GET | `/trace.html` | Vitrine de confiance publique |
| GET | `/certificate.html?lot=` | Certificat de Confiance (Module 5) |
| GET | `/loyalty.html` | Espace fidélité / parrainage (Module 3) |
| GET | `/webhook/whatsapp` | Vérification du webhook (Meta) |
| POST | `/webhook/whatsapp` | Réception d'un message WhatsApp entrant (format Meta) |
| POST | `/api/leads` | Création manuelle d'un lead (protégé) |
| GET | `/api/leads` | Liste des leads (protégé, filtre `?segment=grossiste`) |
| GET | `/api/stats` | KPIs agrégés pour le cockpit (protégé) |
| GET | `/api/business` | Ventes / stock / sentiment (protégé, données démo) |
| GET | `/api/marketing` | Répartition réelle des leads par canal d'acquisition (protégé) |
| GET | `/api/insights` | Observations calculées en direct sur les vraies données (protégé) |
| GET | `/api/catalog` | Liste des produits du catalogue (public) |
| GET | `/api/trace/:lot` | Données de traçabilité publique d'un lot |
| GET | `/api/certificate/:lot?name=` | Message personnalisé du Certificat de Confiance |
| GET | `/api/loyalty/:phone` | Points, palier et code de parrainage d'un client |
| GET | `/api/my/:code` | Espace personnel complet via le lien unique du client |
| GET | `/health` | Vérifie que le service tourne |

**Note sur `/api/business`** : les chiffres de ventes/stock/sentiment sont
des données de démonstration (`data/business-mock.json`), clairement
marquées `"source": "demo"` dans la réponse. Il n'existe pas encore de
connexion aux vrais systèmes de caisse/stock de l'entreprise — voir
"Passer à l'échelle" ci-dessous.

## Protection du cockpit

Le cockpit (`/cockpit`) et les données internes (`/api/leads`, `/api/stats`,
`/api/business`) sont protégés par un identifiant/mot de passe — un
navigateur affichera une fenêtre de connexion à l'ouverture.

**Obligatoire** : ajoutez `COCKPIT_USER` et `COCKPIT_PASSWORD` dans `.env`
(en local) ou dans l'onglet "Environment" du service sur Render, avec vos
propres valeurs (voir `.env.example`). Il n'existe **aucun mot de passe par
défaut** codé dans le projet — tant que ces deux variables ne sont pas
renseignées, le cockpit refuse tout accès, à quiconque. C'est volontaire :
le dépôt GitHub est public, donc tout ce qui serait écrit en dur dans le
code serait visible par n'importe qui.

Les pages destinées aux clients (`trace.html`, `certificate.html`,
`loyalty.html`) ainsi que le webhook WhatsApp restent volontairement
publics, sans mot de passe — c'est nécessaire pour qu'un client ou que
Meta puisse y accéder.

## Déployer sur Render (URL publique)

Le fichier `render.yaml` fourni permet un déploiement en un clic ("Blueprint").
Étapes détaillées plus bas dans la conversation (installation Node.js,
GitHub, Render).

**Point important** : sur le plan gratuit de Render, il n'y a pas de disque
persistant. `data/db.json` est donc réinitialisé à chaque redéploiement ou
redémarrage du service, et le service s'endort après 15 minutes d'inactivité
(premier chargement plus lent après une pause). Suffisant pour montrer le
projet en ligne ; pas pour un usage réel — voir "Passer à l'échelle".

## Générer les QR codes à imprimer

Ouvrir `/qrcodes.html` (protégé, dans le menu du cockpit). Deux types de codes :

- **QR "message pré-rempli"** — à imprimer sur les emballages. Scanné, il ouvre
  WhatsApp avec un message déjà écrit (ex: `GROS-LOT4521`), qui déclenche la
  capture automatique du lead à l'envoi.
- **QR "lien direct"** — pour renvoyer vers une page précise du site
  (catalogue, traçabilité d'un lot précis...).

**Important, à savoir avant la démo** : tant que le compte WhatsApp est en
mode test (numéro fourni par Meta, avant validation officielle), **seuls les
numéros ajoutés dans la liste "destinataires" de Meta peuvent envoyer un
message et obtenir une réponse** — 5 numéros maximum. Si vous voulez qu'un
membre du jury scanne un code et écrive réellement pendant la présentation,
son numéro doit être ajouté à cette liste à l'avance (Meta for Developers →
WhatsApp → API Setup → "Manage phone number list"). Sinon, faites la
démonstration avec votre propre numéro, déjà ajouté.

## Brancher un vrai compte WhatsApp Business

**1. Créer l'app Meta**
- Aller sur [developers.facebook.com](https://developers.facebook.com/), créer un
  compte développeur si besoin.
- "My Apps" → "Create App" → type "Business" → suivre les étapes.
- Dans le tableau de bord de l'app, ajouter le produit **WhatsApp**.

**2. Récupérer les identifiants de test**
- Dans "WhatsApp" → "API Setup", Meta fournit automatiquement :
  - un **numéro de test** (utilisable tout de suite, sans validation)
  - un **token temporaire** (valable 24h — suffisant pour tester, voir
    l'étape 5 pour un token permanent)
  - un **Phone number ID**
- Ajouter votre propre numéro WhatsApp comme destinataire de test dans
  cette même page ("To" → "Manage phone number list").

**3. Renseigner ces identifiants dans le projet**
- Copier `.env.example` en `.env`
- Renseigner :
  ```
  WHATSAPP_TOKEN=<le token de l'étape 2>
  WHATSAPP_PHONE_ID=<le Phone number ID de l'étape 2>
  VERIFY_TOKEN=<un mot de passe choisi par vous, ex: lumen2026>
  ```
- Relancer `node server.js` — le fichier `.env` est maintenant chargé
  automatiquement au démarrage.

**4. Déployer et déclarer le webhook**
- Déployer sur Render (voir section dédiée plus haut) pour obtenir une URL
  publique en HTTPS, ex: `https://lumen-backend-ocdv.onrender.com`.
- Sur Render, ajouter les mêmes variables (`WHATSAPP_TOKEN`,
  `WHATSAPP_PHONE_ID`, `VERIFY_TOKEN`) dans l'onglet "Environment" du
  service, **plus `PUBLIC_BASE_URL`** avec cette même URL Render (sans `/`
  à la fin) — sans elle, le lien personnel envoyé aux clients ne peut pas
  être construit et cette partie du message est simplement omise.
- Retour dans Meta for Developers → "WhatsApp" → "Configuration" :
  - Callback URL : `https://<votre-url-render>.onrender.com/webhook/whatsapp`
  - Verify token : exactement le même que `VERIFY_TOKEN`
  - Cliquer "Verify and Save" (Meta appelle `GET /webhook/whatsapp` pour
    vérifier — ça doit passer si le token correspond).
  - Dans "Webhook fields", s'abonner à **messages**.

**5. Tester**
- Envoyer un message WhatsApp au numéro de test depuis votre téléphone
  (celui ajouté à l'étape 2).
- Il doit apparaître dans le cockpit en quelques secondes, et une réponse
  automatique doit arriver sur WhatsApp.
- Le token temporaire de l'étape 2 expire après 24h : pour un token
  permanent, créer un "System User" dans Meta Business Settings et générer
  un token avec la permission `whatsapp_business_messaging`.

Tant que `.env` n'est pas renseigné, le serveur fonctionne quand même : les
réponses automatiques sont juste affichées dans la console au lieu d'être
envoyées (pratique pour développer sans dépendre de Meta).

## Passer à l'échelle (après le hackathon)


Ce prototype stocke les leads dans un fichier `data/db.json` — largement
suffisant pour une démo, pas pour la production. Étapes naturelles ensuite :

- Remplacer `src/store.js` par une vraie base (Postgres, Airtable ou
  HubSpot) en gardant la même interface (`upsertLead`, `listLeads`,
  `getStats`, `getLoyalty`) pour ne rien casser côté routes ni côté cockpit.
- Brancher `getLot()` (routes/trace.js) sur les vraies données de
  production/IoT au lieu du fichier `data/traceability.json`.
- Brancher `getBusinessSnapshot()` (routes/business.js) sur les vrais
  systèmes de caisse/stock, et sur un outil d'écoute des réseaux sociaux
  pour le sentiment de marque, au lieu de `data/business-mock.json`.
- Remplacer la restitution vocale du Certificat de Confiance
  (`certificate.html`) par de vraies vidéos courtes tournées avec chaque
  ferme/atelier, hébergées et référencées dans `data/certificates.json`.
- Le cockpit est protégé par un identifiant/mot de passe partagé (voir
  section dédiée ci-dessous) — pour un vrai usage en équipe, remplacer par
  des comptes individuels.

## Structure du projet

```
lumen-backend/
├── server.js                  # routeur HTTP + serveur de fichiers statiques
├── src/
│   ├── env.js                  # charge le fichier .env (WHATSAPP_TOKEN, etc.)
│   ├── auth.js                  # protection du cockpit (identifiant/mot de passe)
│   ├── store.js                # CRM : leads, segmentation, score, fidélité, parrainage, canaux
│   └── routes/
│       ├── whatsapp.js         # logique du bot (webhook Meta)
│       ├── trace.js            # traçabilité publique
│       ├── certificate.js      # message personnalisé par lot
│       ├── business.js         # ventes / stock / sentiment (données démo)
│       ├── insights.js         # Copilote : observations calculées sur les vraies données
│       └── catalog.js          # catalogue produits public
├── public/                     # cockpit + pages publiques
│   ├── cockpit.html              # cockpit : KPIs, leads, marketing, copilote (accès protégé, /cockpit)
│   ├── catalog.html               # catalogue produits public
│   ├── trace.html                # page publique de traçabilité
│   ├── certificate.html          # Certificat de Confiance (message vocal personnalisé)
│   ├── loyalty.html              # espace fidélité / parrainage client
│   ├── my.html                    # espace personnel via lien unique (/my/CODE)
│   ├── qrcodes.html               # générateur de QR codes à imprimer (protégé)
│   ├── style.css
│   ├── robots.txt
│   └── app.js / trace.js / certificate.js / loyalty.js / catalog.js / my.js / qrcodes.js
├── scripts/
│   └── simulate-whatsapp.js    # envoie un message de test au vrai webhook (utile avant une démo)
├── data/
│   ├── db.json                 # leads (généré au premier lancement)
│   ├── traceability.json       # lots de démonstration
│   ├── certificates.json       # messages personnalisés par lot
│   ├── catalog.json            # produits du catalogue public
│   └── business-mock.json      # ventes/stock/sentiment de démonstration
├── .gitignore                  # empêche .env et data/db.json d'être envoyés sur GitHub
└── .env.example
```


