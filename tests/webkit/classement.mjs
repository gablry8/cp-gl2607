// OUTILLAGE-8 (20/12/2026) — classement des suites pour la batterie WebKit INDICATIVE (tests/webkit/lancer.sh).
// RETENUES : suites jouées par défaut en WebKit. NON_APPLICABLES : jamais jouées en WebKit (raison). NON_RETENUES : jouables, mais pas
// dans le passage par défaut (raison ; CP_SUITES_WEBKIT permet de les jouer quand même).
// CONNUS : échecs déjà examinés (preuves : docs/OUTILLAGE-8-COMPTE-RENDU.md). Chacun dit sa suite, un motif sur le NOM du contrôle,
// facultativement un motif que CHAQUE partie du détail (séparées par « | ») doit vérifier, sa cause (« banc » = limite du banc de
// tests ou du WebKit de Playwright ; « appli » = défaut probable de l'appli sur Safari) et l'explication. Tout autre échec est
// « NON CLASSÉ » : à examiner, puis à classer ici avec sa preuve. Ne contient que des noms de suites et de contrôles.

export const NON_APPLICABLES = {
  'suiteX-mise-a-jour': "mise à jour du service worker : en WebKit, Playwright 1.56 ne voit pas les requêtes du service worker (request.serviceWorker() « Chromium only », PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS lu par le code Chromium seulement) et le banc bloque le service worker (tests/env.mjs) : suite gardée en Chromium seulement",
};

export const NON_RETENUES = {
  'suiteF-einvoice': "validation des XML par les validateurs officiels (Python, Saxon) : ne dépend pas du navigateur, et le travail CI WebKit n'installe pas les validateurs",
  'suiteAA-registre-illisible': "deux appareils : a planté 1 fois sur 5 passages (« Can't find variable: DEVIS ») : lire() de tests/banc-appareils.mjs ne relit après un rechargement que si l'erreur contient « is not defined » (texte de Chromium), pas le texte de WebKit — défaut du banc, à corriger quand #24 (qui modifie ce fichier) sera fusionnée, puis remettre AA ici dans RETENUES",
  'suiteQ-recette': "recette deux appareils : 8 min, et un contrôle (« fluides », mise à jour reçue) a échoué une fois dans un passage chargé puis réussi 3 fois sur 3 seul — trop long et pas assez stable pour un passage indicatif ; à jouer à la main (CP_SUITES_WEBKIT=suiteQ-recette)",
};

export const RETENUES = ['suiteA', 'suiteB', 'suiteC', 'suiteD-memoire', 'suiteE-avoirs', 'suiteG-virgule', 'suiteH-superpdp', 'suiteI-emission',
  'suiteJ-particuliers', 'suiteK-fiscal', 'suiteL-documents', 'suiteM-adresse-copie', 'suiteN-passage-reel', 'suiteO-objectifs', 'suiteP-ameliorations',
  'suiteR-fiabilite', 'suiteS-planning', 'suiteT-terrain', 'suiteU-fusion', 'suiteV-numerotation', 'suiteW-enveloppes', 'suiteY-golden-docs', 'suiteZ-golden',
  'suiteAC-articles-absents', 'suiteAD-af1-pertes', 'suiteAE-p3-fusion', 'suiteAB-securite'];

/* message de WebKit (« Fetch API cannot load https://data.geopf.fr/… due to access control checks. ») pour une requête de géocodage ou
   d'itinéraire coupée par le banc (route abort de tests/lib.mjs et tests/banc-appareils.mjs) : la promesse est rattrapée par l'appli
   (next-adresse.js : fetchJSON l. 38-43 ; itinéraire l. 89-94, repli sur une distance estimée) ; Playwright le remonte en WebKit comme
   « erreur de page » (pile relevée : fetchJSON ← geocode ← distance). Mesuré le 20/12/2026 (itinéraire : suite B, passage du samedi 19/12). */
const GEOPF_COUPE = /^PAGEERR \/data\.geopf\.fr\/(geocodage\/search|navigation\/itineraire)\?\S* due to access control checks\.?$/;
const BRUIT_GEOPF = "message de WebKit pour le géocodage ou l'itinéraire coupé par le banc (data.geopf.fr) : promesse rattrapée par l'appli, remontée par Playwright WebKit comme erreur de page ; aucune autre erreur dans le détail";

export const CONNUS = [
  { suite: 'autotest-isolation', motif: /requête partie d'un service worker refusée/, cause: 'banc',
    raison: "WebKit rend une réponse « opaque » (statut 0) à un fetch no-cors refusé par le mandataire, là où Chromium rejette ; le refus est prouvé par le journal du mandataire (CONNECT reçu et refusé)" },
  { suite: 'suiteB', motif: /Mémoire presque pleine → prévenu au démarrage/, cause: 'banc',
    raison: "navigator.storage (StorageManager) n'existe pas dans le WebKit de Playwright sous Linux (mesuré) : l'imitation « mémoire presque pleine » du test ne peut pas s'appliquer" },
  { suite: 'suiteD-memoire', motif: /Données seulement dans la base \+ base muette/, cause: 'banc',
    raison: "l'imitation du test (propriété open posée sur l'objet indexedDB) disparaît en WebKit avant que l'appli ouvre la base (mesuré : propriété absente, la vraie fonction est appelée)" },
  { suite: 'suiteM-adresse-copie', motif: /^Copie autorisée : réussite annoncée et texte réellement copié$/, cause: 'banc',
    raison: "le WebKit de Playwright refuse les permissions clipboard-read/clipboard-write : le test ne peut pas relire le presse-papiers (l'appli annonce bien la copie)" },
  { suite: 'suiteP-ameliorations', motif: /Téléphone : fenêtre du relevé bancaire sans débordement/, cause: 'appli',
    raison: "la liste « facture à rapprocher » (option longue) fait déborder la fenêtre de 50 px en WebKit, pas en Chromium ; corrigé en sonde par contain:paint sur cette liste (diff proposé, non appliqué)" },
  { suite: 'suiteAB-securite', motif: /^Aucune erreur JavaScript pendant la lecture de plaque$/, detail: /^CONSOLE Refused to connect to data:application\/octet-stream;base64,/, cause: 'banc',
    raison: "le moteur Tesseract tente d'abord de lire son wasm par fetch(data:), refusé par la CSP (connect-src), puis le décode sur place (code lu : Na() puis Ma()) ; la lecture réussit ; WebKit remonte ce message du worker à la page, Chromium non (probable)" },
  ...['suiteQ-recette', 'suiteAA-registre-illisible', 'suiteAE-p3-fusion'].map((suite) => ({ suite, motif: /^Aucune erreur JavaScript/, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF })),
  { suite: 'suiteB', motif: /^Aucune erreur$/, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF },
  { suite: 'suiteQ-recette', motif: /^Demande d’avis faite depuis le téléphone/, detail: /"lien":""/, cause: 'banc',
    raison: "le test relit le lien copié dans le presse-papiers : impossible sans les permissions clipboard, refusées par le WebKit de Playwright" },
];
