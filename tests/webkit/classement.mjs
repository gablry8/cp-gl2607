// OUTILLAGE-8 (20/12/2026) — classement des suites pour la batterie WebKit INDICATIVE (tests/webkit/lancer.sh).
// RETENUES : suites jouées par défaut en WebKit. NON_APPLICABLES : jamais jouées en WebKit (raison). NON_RETENUES : jouables, mais pas
// dans le passage par défaut (raison ; CP_SUITES_WEBKIT permet de les jouer quand même ; une suite NON_APPLICABLE est refusée par lancer.sh).
// CONNUS : échecs déjà examinés (preuves : docs/OUTILLAGE-8-COMPTE-RENDU.md). Relecture du 20/12/2026 : classement par SIGNATURE, pas
// par nom seul. Chaque entrée dit sa suite, un motif sur le NOM exact du contrôle (« nom »), et OBLIGATOIREMENT une signature sur le
// DÉTAIL qui décrit exactement le défaut observé (« detail » : motif sur tout le détail, ou fonction ; avec « parties », motif que CHAQUE
// partie (séparées par « | ») doit vérifier, aucune n'étant retirée ; « plafondParties » : la suite ne garde que N erreurs, donc N parties
// ou plus = liste peut-être coupée = non jugé), au besoin une preuve dans un journal d'isolation (« journal »), sa cause (« banc » = limite
// du banc ou du WebKit de Playwright ; « appli » = défaut probable de l'appli sur Safari) et l'explication. Tout autre échec, ou toute
// autre valeur observée, est « NON CLASSÉ » : à examiner, puis à classer ici avec sa preuve. Ne contient que des noms de suites, de
// contrôles et des valeurs de test (aucune donnée réelle).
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
  'suiteAC-articles-absents', 'suiteAD-af1-pertes', 'suiteAE-p3-fusion', 'suiteAB-securite', 'suiteAI-panne', 'suiteAG-p11-sante', 'suiteAJ-fluides', 'suiteAK-factures', 'suiteAL-attente', 'suiteAM-deux-appareils', 'suiteAN-un-seul-appel', 'suiteAO-petits-3', 'suiteAP-terrain-2', 'suiteAQ-ecrans', 'suiteAR-petits-4'];

/* message de WebKit (« Fetch API cannot load https://data.geopf.fr/… due to access control checks. ») pour une requête de géocodage ou
   d'itinéraire coupée par le banc (route abort de tests/lib.mjs et tests/banc-appareils.mjs) : la promesse est rattrapée par l'appli
   (next-adresse.js : fetchJSON l. 38-43 ; itinéraire l. 89-94, repli sur une distance estimée) ; Playwright le remonte en WebKit comme
   « erreur de page » (pile relevée : fetchJSON ← geocode ← distance). Mesuré le 20/12/2026 (itinéraire : suite B, passage du samedi 19/12 ;
   son lien avec la date n'est pas expliqué : à surveiller). */
const GEOPF_COUPE = /^PAGEERR \/data\.geopf\.fr\/(geocodage\/search|navigation\/itineraire)\?\S* due to access control checks\.?$/;
const BRUIT_GEOPF = "message de WebKit pour le géocodage ou l'itinéraire coupé par le banc (data.geopf.fr) : promesse rattrapée par l'appli, remontée par Playwright WebKit comme erreur de page ; chaque erreur du détail ENTIER est ce message, aucune autre";

export const CONNUS = [
  { suite: 'autotest-isolation', nom: /^Navigateur : requête partie d'un service worker refusée$/, detail: /^\{"ok":true,"type":"opaque","status":0\}$/,
    journal: { canal: 'navigateur-mandataire', ligne: { suite: 'autotest.mjs', methode: 'CONNECT', hote: 'sw.autotest-isolation.supabase.co:443' } }, cause: 'banc',
    raison: "WebKit rend une réponse « opaque » (statut 0) à un fetch no-cors refusé par le mandataire, là où Chromium rejette ; classé seulement si le journal du mandataire montre le CONNECT de CE contrôle (hôte propre au service worker), reçu et refusé" },
  { suite: 'suiteB', nom: /^Mémoire presque pleine → prévenu au démarrage$/, detail: /^\{"b":"","mode":"idb","storage":"undefined"\}$/, cause: 'banc',
    raison: "navigator.storage (StorageManager) n'existe pas dans le WebKit de Playwright sous Linux (détail : storage = undefined) : l'imitation « mémoire presque pleine » du test ne peut pas s'appliquer" },
  { suite: 'suiteD-memoire', nom: /^Données seulement dans la base \+ base muette → écran « rouvre », appli non lancée$/,
    detail: /^\{"mode":"idb","block":false,"app":true,"imitationPosee":true,"imitationPresente":false\} ks=\{"s":\d+,"o":\d+\}$/, cause: 'banc',
    raison: "l'imitation du test (propriété open posée sur l'objet indexedDB) est posée puis disparaît en WebKit avant que l'appli ouvre la base (détail : imitationPosee vrai, imitationPresente faux ; la vraie base répond)" },
  { suite: 'suiteM-adresse-copie', nom: /^Copie autorisée : réussite annoncée et texte réellement copié$/, detail: /^\{"r":true,"lu":"\?"\}$/, cause: 'banc',
    raison: "le WebKit de Playwright refuse les permissions clipboard-read/clipboard-write : le test ne peut pas relire le presse-papiers (lu = « ? ») ; l'appli annonce bien la copie (r = true)" },
  { suite: 'suiteAB-securite', nom: /^Aucune erreur JavaScript pendant la lecture de plaque$/, parties: true, plafondParties: 6, cause: 'banc',
    /* message ENTIER tel que WebKit l'écrit (mesuré le 20/12 : 1 134 caractères ; WebKit raccourcit lui-même l'adresse data: au milieu par « ... ») */
    detail: /^CONSOLE Refused to connect to data:application\/octet-stream;base64,[A-Za-z0-9+/=]+(\.\.\.[A-Za-z0-9+/=]+)? because it does not appear in the connect-src directive of the Content Security Policy\.$/,
    raison: "le moteur Tesseract tente d'abord de lire son wasm par fetch(data:), refusé par la CSP (connect-src), puis le décode sur place (code lu : Na() puis Ma()) ; la lecture réussit ; WebKit remonte ce message du worker à la page, Chromium non (probable) ; message ENTIER vérifié" },
  ...['suiteQ-recette', 'suiteAA-registre-illisible', 'suiteAE-p3-fusion'].map((suite) => ({ suite, nom: /^Aucune erreur JavaScript/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF })),
  { suite: 'suiteAK-factures', nom: /^AK\d[a-z]?.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // AF1-B1a (24/12/2026) : la suite garde toutes ses erreurs
  { suite: 'suiteAL-attente', nom: /^AL\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // AF1-B1b (25/12/2026)
  { suite: 'suiteAM-deux-appareils', nom: /^AM\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // PETITS-2 (25/12/2026)
  { suite: 'suiteAN-un-seul-appel', nom: /^AN\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // AF1-B2 (26/12/2026)
  { suite: 'suiteAO-petits-3', nom: /^AO\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // PETITS-3 (27/12/2026)
  { suite: 'suiteAP-terrain-2', nom: /^AP\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // AF5-A (28/12/2026)
  { suite: 'suiteAQ-ecrans', nom: /^AQ\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // AF5-B (01/01/2027)
  { suite: 'suiteAR-petits-4', nom: /^AR\d.* : aucune erreur JavaScript$/, parties: true, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF }, // PETITS-4 (02/01/2027)
  { suite: 'suiteB', nom: /^Aucune erreur$/, parties: true, plafondParties: 6, detail: GEOPF_COUPE, cause: 'banc', raison: BRUIT_GEOPF },
  { suite: 'suiteQ-recette', nom: /^Demande d’avis faite depuis le téléphone \(message copié avec le lien Google\) : le client n’est plus proposé sur le PC$/, detail: /^\{"tel":\["M\. \\"Jojo\\" Martin","Boulangerie Dupré"\],"pc":\["Boulangerie Dupré"\],"lien":""\}$/, cause: 'banc', // valeur observée le 20/12 (données fictives du banc)
    raison: "le test relit le lien copié dans le presse-papiers : impossible sans les permissions clipboard, refusées par le WebKit de Playwright ; classé seulement pour la valeur observée exacte" },
];

/* garde : une entrée sans motif de nom ou sans signature sur le détail arrête le rapport (code 1) — jamais de classement par nom seul */
export function verifierConnus() {
  for (const c of CONNUS) if (!(c.nom instanceof RegExp) || !(c.detail instanceof RegExp || typeof c.detail === 'function') || !['banc', 'appli'].includes(c.cause))
    throw new Error('classement.mjs : entrée connue incomplète (nom, signature du détail et cause obligatoires) : ' + c.suite);
}
