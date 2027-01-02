# Batterie de tests ClimPilot (30/09/2026, mise à jour le 03/10/2026)

Tests automatiques (Playwright + Chromium) : écrans, boutons, devis de chaque nature, factures,
noms piégés, données abîmées, gros volume, stockage plein, hors réseau, fuseaux horaires,
calculs de dimensionnement, sauvegarde/restauration, brouillons, fiche fluide guidée.

Pas utilisé par l'application (fichiers ignorés par le service worker).

## Lancer toute la batterie (03/10/2026)

```bash
tests/run-all.sh
```

Le script lance, **hors réseau** : l'autotest d'isolation, les suites A à L, les tests des fonctions serveur
(`signature`, listes blanches `assistant` et `superpdp`), les tests SQL (si `PGHOST` est fourni) et la
construction + le test de l'aperçu (`tools/apercu`). Il écrit `rapport.md` et `rapport.json` dans
`$CP_TEST_OUT` (par défaut un dossier temporaire daté) : commit testé, versions, résultats étape par étape,
tentatives réseau bloquées. Code de sortie : 0 tout réussi, 1 au moins un échec, 3 incomplet (non exécuté).

**Lecture des résultats** : un test sans résultat écrit = **NON EXÉCUTÉ** ; un plantage = **ÉCHEC** ;
un validateur absent = **SKIP**. Aucun de ces cas n'est compté comme réussi.

### Installation (versions utilisées le 03/10/2026)

| Outil | Version | Installation |
|---|---|---|
| Node.js | 22.22.0 (≥ 22.6 requis) | https://nodejs.org |
| Playwright + Chromium | 1.56.1 (Chromium 141.0.7390.37) | `npm i -g playwright@1.56.1 && npx playwright@1.56.1 install chromium` |
| Python | 3.11.15 | — |
| Modules Python | pytest 9.1.1, psycopg 3.3.6 (+ psycopg-binary), factur-x 7.1, lxml 6.1.3, saxonche 13.0.0 | `pip install pytest==9.1.1 "psycopg[binary]==3.3.6" factur-x==7.1 lxml==6.1.3 saxonche==13.0.0` |
| PostgreSQL | 16.14 (la production Supabase est en 17) | paquet `postgresql-16` |
| Validateur CEN EN 16931 | tag `validation-1.3.16` (b6c9e06) | `git clone --depth 1 --branch validation-1.3.16 https://github.com/ConnectingEurope/eInvoicing-EN16931` |
| Règles françaises FNFE-MPE | tag `v1.4.0.04` (97ba0f3) | `git clone --depth 1 --branch v1.4.0.04 https://github.com/fnfempe/France_RFE` |

### Variables d'environnement

| Variable | Rôle | Si absente |
|---|---|---|
| `CP_TEST_OUT` | dossier des résultats, XML, journaux, rapport | dossier temporaire daté |
| `PLAYWRIGHT_MODULE` | chemin de `playwright/index.mjs` | module local, sinon `npm root -g` |
| `CHROMIUM_PATH` | exécutable Chromium | Chromium complet de Playwright (`channel: 'chromium'`) |
| `EN16931_XSLT` | `<eInvoicing-EN16931>/cii/xslt/EN16931-CII-validation.xslt` | contrôles CEN en SKIP |
| `BRFR_DIR` | dossier `France_RFE` | contrôles BR-FR en SKIP |
| `PGHOST`, `PGPORT` | banc PostgreSQL local (socket) | tests SQL NON EXÉCUTÉS |
| `CP_SANS_NETNS=1` | accepter de tourner sans isolation du noyau | le script s'arrête si `unshare -n` est impossible |
| `CP_SUITES` | liste réduite de suites (débogage) ; le rapport est alors **PARTIEL** (code 3), jamais « COMPLET » | toutes |
| `CP_SANS_Q=1` | retire la suite Q (débogage local seulement ; rapport PARTIEL, code 3). En CI, Q est jouée et bloquante | Q jouée |

Statuts d'un contrôle dans le rapport (M3 C5/C9, 21/10/2026) : `PASS` ; `FAIL` (bloquant) ; `SKIP` (non vérifié, rend le passage INCOMPLET — sauf les 2 SKIP connus de l'autotest d'isolation sans `unshare -n`) ; `INSTABLE` (statut conservé mais **plus utilisé** depuis P0-suite, 24/10/2026 : les deux contrôles de la suite Q qui le portaient sont redevenus bloquants) ; `À TRANCHER` (suite Y : références « assujetti » en attente d'une décision de Gabriel, non bloquantes, listées). `INSTABLE` et `À TRANCHER` ne sont **jamais** comptés comme réussis. Codes de sortie de `run-all.sh` : 0 complet et tout réussi ; 1 échec ; 3 incomplet ou partiel.

### Banc PostgreSQL local (tests SQL)

```bash
initdb -D <dossier>/data -U postgres --auth=trust
pg_ctl -D <dossier>/data -l <dossier>/log.txt -w start \
  -o "-p 54329 -k <dossier> -c listen_addresses= -c cluster_name=climpilot-test"
PGHOST=<dossier> PGPORT=54329 tests/run-all.sh
```

`listen_addresses=` : aucune écoute réseau, socket Unix seulement. `cluster_name=climpilot-test` est le
**marqueur** exigé par `tests/sql/cible_locale.py` : sans lui, les tests SQL refusent de s'exécuter.

### Isolation réseau (aucune connexion à la production)

Bloquer Supabase dans Playwright ne suffit pas. La batterie est isolée par deux couches indépendantes :

1. **Noyau** : `run-all.sh` se relance dans `unshare -n`, un espace réseau qui ne contient que la boucle
   locale. Tous les processus y sont enfermés : navigateur, service worker, WebSockets, Node, Python,
   libpq (PostgreSQL), Saxon. Aucune connexion externe n'y est possible, qu'elle soit prévue ou non.
2. **Gardes qui refusent et comptent** (journaux dans `$CP_TEST_OUT/isolation/`) :
   - Node : `isolation/garde-reseau.mjs`, chargé par `NODE_OPTIONS` (sous-processus compris) ;
   - Python : `isolation/sitecustomize.py`, chargé par `PYTHONPATH` ;
   - navigateur : mandataire « refus » local (toute requête non locale, service worker, WebSocket et
     adresse IP brute compris) + règles de résolution de Chromium ; journal des requêtes vues par Playwright ;
   - PostgreSQL : `sql/cible_locale.py` exige un socket local ou la boucle locale, aucune redirection
     (`PGHOSTADDR`, `PGSERVICE`, `DATABASE_URL`), puis, côté serveur, une connexion locale **et** le
     marqueur `climpilot-test`. `PGHOST` seul ne suffit pas.
3. **Autotest** (`isolation/autotest.mjs`, lancé en premier) : contrôle positif (le serveur local répond),
   puis tentatives volontaires vers `*.supabase.co`, `*.superpdp.tech` et 192.0.2.1 depuis Node, Python, une
   page, un WebSocket et un service worker : chacune doit échouer **et** être notée. Gardes désactivées,
   une connexion brute doit encore échouer (preuve que la couche noyau suffit seule).

Le rapport distingue : tentatives vues par Playwright (dont celles que les tests simulent), tentatives
arrivées au réseau du navigateur (toutes refusées), refus des gardes Node et Python, et connexions
externes **réellement établies** (0 : aucune interface externe dans l'espace réseau des tests).
Le service worker n'est **pas** bloqué : il s'installe et ses tests restent possibles (vérifié par l'autotest).
Chromium tente aussi de joindre des services Google (mises à jour de composants) : refusé et classé à part.
Dans l'espace réseau isolé, Chromium se croit **hors ligne** (aucune interface externe) et l'appli refuse alors,
à juste titre, d'émettre en mode réel. `env.mjs` rétablit l'état « en ligne » par le protocole DevTools
(`Network.emulateNetworkConditions`), comme un appareil connecté dont le serveur est simulé : le réseau reste
coupé, et une vraie coupure se simule toujours par `ctx.setOffline(true)`.
Le rapport compte à part les tentatives vers le projet Supabase **réel** (par exemple la page de signature, dont
l'adresse de fonction est écrite en dur) : elles sont servies par une simulation du test et n'atteignent jamais le réseau.

### Ce qui est réel, simulé ou non couvert

| | Réel dans les tests | Simulé | Non couvert ici |
|---|---|---|---|
| Appli | code de la branche servi localement, Chromium | horloge (2027), réseau coupé, presse-papiers | iPhone et Safari réels, impression PDF |
| Serveur Supabase | migration sur PostgreSQL 16 local | serveur des suites H, I, J (mêmes règles que le SQL), authentification des fonctions | projet Supabase (PostgreSQL 17, RLS, Deno, Auth) |
| Fonctions serveur | code TypeScript exécuté par Node | base et authentification | exécution Deno, secrets réels |
| SUPER PDP | — | plateforme simulée (suite H) | bac à sable réel |
| Facture électronique | XSD Factur-X, schematron CEN, règles BR-FR | — | réception par une plateforme |
| Adresses | — | géocodage et itinéraires (suites A, B) | API IGN réelle |

## Ajouts 01/10/2026
- suiteD-memoire.mjs : grande mémoire (IndexedDB), migration, secours, fusion
- suiteE-avoirs.mjs : avoirs (total/partiel, refacturation, remboursements, séries)
- suiteF-einvoice.mjs + genxml.mjs + validate-einvoice.py : XML CII EN 16931, validés contre le XSD Factur-X
  (pip : factur-x, saxonche, lxml) et le schematron officiel CEN
  (git clone https://github.com/ConnectingEurope/eInvoicing-EN16931 ; variable EN16931_XSLT)
- suiteG-virgule.mjs : saisie des nombres à virgule
- suiteH-superpdp.mjs : plateforme agréée Super PDP (serveur simulé) — connexion, contrôle, envoi test,
  statuts, factures reçues, annuaire, compte réel, cadre de facturation BT-23

## Ajouts 02/10/2026 (1.10 — préparation, non déployée)
- suiteI-emission.mjs : émission sécurisée (série TEST en démonstration, numéro du serveur en mode réel,
  facture non émise si serveur ou migration absents, réponse perdue puis nouvelle tentative, double clic,
  avoir, rapprochement, doublons, fusion PC/téléphone, restauration, version envoyée à la synchro,
  deux onglets, ancienne version qui écrit). Le serveur y est SIMULÉ avec les mêmes règles que le SQL.
- tests/sql/ : la migration supabase/migrations/20261002120000_documents_emis.sql testée sur un VRAI
  PostgreSQL (16) avec l'authentification Supabase imitée (00_supabase_emul.sql) et le schéma de production
  relu le 02/10/2026 (01_base_actuelle.sql). Lancer : PGHOST=<socket> PGPORT=<port> pytest tests/sql
  (pip : psycopg[binary], pytest). Concurrence, nouvelle tentative, plantage, écrasement, suppression,
  autre utilisateur, ancienne version : voir test_migration.py.
- Les suites A à H attendent désormais la série de démonstration TEST-F / TEST-AV (pas de cloud dans les tests).
- suiteJ-particuliers.mjs : contrats avec les particuliers (mode de conclusion et urgence distincts,
  « à préciser » bloquant, délai de 7 jours L221-10 sur facture / XML / PDF / encaissement / bascule
  « payée » / relance, paiement irrégulier tracé, rétractation selon le mode, contrat de dépannage avant
  travaux, remise de l'exemplaire, page de signature).
- functions/test-signature.mjs : fonction serveur « signature » (copie 1.10 non déployée) testée avec
  une base simulée : node tests/functions/test-signature.mjs (Node ≥ 22.6).
- Depuis l'étape 3, le jeu de données (lib.mjs SEED) indique « signé dans les locaux » pour le client
  particulier, afin que les autres suites testent la facturation sans le contrôle L221-10.
- suiteK-fiscal.mjs : taux unique (next-taux.js) selon le profil fiscal et la date (ACRE, versement
  libératoire, CFP, CMA, mixte), même taux sur tous les écrans, plafonds micro, franchise de TVA
  (année de création, suivante, courante), avertissement logiciel de caisse.
- suiteL-documents.mjs : dénomination « EI », pied de facture ≠ pied de devis, validité unique, nature S/M,
  assurance et médiateur selon les travaux et le client (blocage en mode réel), factures à 0 €, RGPD,
  sauvegarde au premier lancement de la 1.10, mention de franchise selon la date du document (horloge 2027).

## Ajouts 03/10/2026 (livraison vérifiable)
- run-all.sh, env.mjs, isolation/ : batterie portable et isolée du réseau (voir plus haut).
- functions/test-liste-blanche.mjs : listes blanches des fonctions `assistant` et `superpdp` lues dans la
  configuration serveur `ALLOWED_USER_IDS` ; refus si elle manque (20 contrôles, sans réseau).
- sql/test_cible_locale.py : garde « base de test locale » (14 contrôles) ; sql/test_migration.py : preuve de
  remise non inscriptible à la création du lien (déclencheur cp_sig_insert de la production, complété).
- 01_base_actuelle.sql comparé à supabase/schema.sql (copie de lecture venue de main) et complété.
- tools/apercu/ : construction (`build.sh`) et test (`test-apercu.mjs`) de l'aperçu isolé.

## Ajouts 04/10/2026
- suiteM-adresse-copie.mjs (23 contrôles) :
  - point de départ des trajets absent du code : adresse de l'entreprise géocodée une fois, recalcul après un déménagement, point saisi à la main jamais écrasé, message si rien n'est réglé ;
  - presse-papiers : « Copié » seulement après une vraie copie, et aucune erreur non interceptée en cas de refus ;
  - registre : affichage par 200, recherche et filtres sur tous les documents, compteurs, vitesse (médiane de 5 mesures).
- lib.mjs pose un point de départ **fictif** dans chaque page de test (`depart:false` pour s'en passer).

## Ajouts 05/10/2026 (relecture R1 à R4)
- suiteN-passage-reel.mjs (30 contrôles) :
  - sans démarrage explicite, aucun passage en réel ni import, même avec un SIRET ;
  - démarrage par l'écran : anciennes factures ESSAI- par défaut, import seulement si choisi, `p_min_numero` sans les essais ;
  - chiffre d'affaires, recettes et impayés sans les essais ; date future ; refus sans SIRET ou avec une date passée ;
  - R3 : réponse perdue puis devis modifié ;
  - R4 : année du document au 31/12.
- serveur-simule.mjs : serveur Supabase simulé, partagé par les suites I et N.
- functions/test-superpdp-envoi.mjs (7 contrôles) : en production, envoi depuis le registre (R2).

## Ajouts 21/10/2026 (mission F, C1 — branche `correctif/c1-registre-illisible`)
- suiteAA-registre-illisible.mjs (16 contrôles, banc deux appareils) : registre des factures **illisible** ou **lent** (plus de 25 s)
  → rien n'est émis, aucune demande au serveur, message « impossible de vérifier » ; registre lisible → reprise de la facture émise
  ailleurs, solde = total − acompte ; registre lu **périmé** → refus du serveur, reprise ; hors ligne inchangé ; **mode démonstration**
  (numéros TEST-, pas de registre serveur) : même règle appuyée sur l'état synchronisé (cloud muet → rien ; état plus récent sur le
  serveur pas encore reçu → rien, « pas à jour » ; après synchro → solde TEST = total − acompte).
- banc-appareils.mjs : `S.registreBloque[dev]` (lecture du registre en erreur), `S.registrePendu[dev]` (lecture qui ne revient pas) ;
  règle serveur `regleSource` (identique à la migration) dans le serveur commun ; même règle dans serveur-simule.mjs (suites I, N, R).
- tests/sql/test_une_facture_par_source.py (16 contrôles, vrai PostgreSQL) : migration `20261021180000_une_facture_par_source.sql`
  appliquée deux fois — 2e solde refusé avec la facture existante renvoyée et aucun numéro consommé ; solde qui ignore l'acompte refusé ;
  solde cohérent accepté (±0,011) ; avoir total libère, avoir partiel non ; acompte annulé puis refait ; 2e acompte et acompte après
  solde refusés ; une facture vivante par intervention / location / année de contrat ; autre utilisateur ; rejeu `request_id` ;
  reconstituées hors règle ; 8 soldes simultanés → un seul accepté ; droits ; retour arrière = fonction 1.10.
- tests/supabase-test/4-une-facture-par-source-TEST.sql (verrou par marqueur, 5 « OK ») et 4-une-facture-par-source-retour-arriere.sql.

## Ajouts 24/10/2026 (P0-suite — branche `refonte/p0-suite`, tests et docs seulement)
- **Suite Q, contrôles « acompte » (Q7) et « voile » (Q10) : de nouveau BLOQUANTS** (plus aucun INSTABLE). Q7 : le registre des factures est coupé pour le téléphone
  (`S.registreBloque`) pendant que le PC émet, un rapprochement tardif est FORCÉ puis l'état « pas à jour » est vérifié (deux contrôles « Mise en place »), le registre n'est
  rouvert qu'avant le clic du téléphone ; le PC émet l'acompte de Y seulement APRÈS la reprise de X (la reprise relit tout le registre : constat P0-suite, voir
  `docs/P0-SUITE-COMPTE-RENDU.md` § 2). Q10 : le PC est au repos (ni envoi ni lecture) avant son retour simulé sur la fenêtre (`cpVerifierDistant` l'ignore sinon).
- **Suite T, T5b** (M3 C10) : tournée dont les adresses n'ont aucune coordonnée → « Ma journée » lance `completerGeo`, une fois par adresse, affiche « en cours de calcul »,
  se réaffiche avec les km quand c'est fini (géocodage simulé ralenti à 0,7 s pour observer l'état « en cours »).
- **Faux serveur** (`serveur-simule.mjs`) : `fail.horsService` rend la forme réelle de supabase-js 2.117.3 (réponse RÉSOLUE `{error:{message:'TypeError: Failed to fetch'}, data:null, status:0}`),
  plus une promesse rejetée ; suite I (I3) : deux contrôles de plus (message « serveur injoignable » inchangé, forme de la réponse).
- **Indépendance du jour réel (R12)** : `tests/lib.mjs` exporte `REF` (date de référence figée = celle des suites golden : mardi 20/10/2026 10:00 Paris ; `REF.horloge`, `REF.jour`,
  `REF.an`) et pose `window.__REF` dans chaque page. Une suite dont le résultat dépend du jour fige sa page par `page({horloge:REF.horloge})` et écrit ses attendus avec `REF.an` :
  suites E (avoirs), F (2e bloc), M (M6). **Vérification : `faketime '2027-01-05 10:00:00' bash tests/run-all.sh`** (paquet `faketime`) doit rester vert.
  **Exception admise (OUTILLAGE-2, 05/11/2026)** : les tests SQL de l'agenda (`tests/sql/test_agenda.py`) lisent `current_date` **du serveur PostgreSQL** une fois par test, au lieu d'une date figée : le ménage de `cp_busy_remplacer` se fait sur la date du serveur, et une date figée finirait « passée ». L'esprit de la règle est gardé (le résultat ne dépend plus du jour de la machine qui lance les tests : 66 / 66 sous `faketime` samedi, dimanche et 05/01), la lettre non.
  Les « 2026 » restants dans les suites sont classés dans `docs/P0-SUITE-COMPTE-RENDU.md` § 4 (commentaires datés, barèmes légaux 2026, calendrier, données de test sans lien avec le jour).
- **Chromium récent (Playwright ≥ 1.63, Chromium ≥ 153) dans `unshare -n`** : il ignore `Network.emulateNetworkConditions{offline:false}` et se croit hors ligne, la suite I s'arrête alors à I5.
  Contournement **hors dépôt** utilisé pour ces essais : dans l'espace réseau isolé, une paire `veth` avec adresses privées (10.9.9.1/24 et 10.9.9.2/24) et **sans route** (rien ne peut sortir).
  Conséquence : le contrôle « seule la boucle locale existe » de l'autotest est rouge par construction, et la suite X (hors ligne) doit être rejouée sans veth (8/8). Non corrigé dans `env.mjs`.

## Ajouts 30/10/2026 (mission F, C3 — branche `correctif/c3-article-absent`, compte rendu `docs/C3-COMPTE-RENDU.md`)
- suiteAC-articles-absents.mjs (≈ 130 contrôles ; le préfixe AB est réservé à la mission S) : un article absent de la base de prix (renommé,
  supprimé, ancienne sauvegarde, nom de repli de l'assistant) reste compté 0 € — **aucun calcul ne change** — mais il est **signalé** :
  - C3-T1 à C3-T3 (page figée des golden) : ancien format, clim murale v2, gainable v2 ; mêmes totaux et mêmes lignes au millième que le
    même devis avec ces noms présents dans la base à 0 € ; `absents` = la liste attendue ; avertissement sur chaque ligne ;
  - C3-T4 : PDF (HTML de l'aperçu, comme la suite Y) : mention sur chaque ligne concernée, montants = ceux du calcul ;
  - C3-T5 : bandeau rouge (style « Montant différent ») à l'ouverture et au récapitulatif, téléphone et PC, ancien et nouveau format ;
  - C3-T6 : confirmation avant l'envoi (liste « Envoyer », mail, signature en ligne ; refus = rien envoyé, statut inchangé) ;
  - C3-T7, C3-T8 : Base de prix — renommer (propagation aux devis non facturés, ou « seulement l'article »), supprimer ; devis facturés intacts ;
  - C3-T9 : assistant — noms de repli vérifiés dans la base ; C3-T10 : les 52 cas golden, montants identiques au millième, `absents` vide
    sauf 3 cas qui contenaient déjà un article absent (« Support mural », « Article inexistant XYZ ») ; C3-T11 : sauvegarde restaurée.
  Les scénarios de page sont des chaînes autonomes (`AIDE`, `SC_…`) qui rendent leurs verdicts : la suite n'ajoute **aucun cas** à
  `tests/golden/cas-calculs.mjs` (les 3 cas golden C3 sont à ajouter sur une machine avec Chromium, voir le compte rendu § 7).
- `tests/isolation/rapport.mjs` : étape `suiteAC-articles-absents` → `resAC.json` (sans elle, la suite serait ignorée par le rapport).

## Ajouts 31/10/2026 (P6+ — branche `correctif/p6-env-superpdp`)
- **`tests/sql/test_p6_droits.py`** (15 tests, PostgreSQL local) : retrait des droits inutiles du visiteur non connecté (`anon`) —
  cinq petites fonctions, tables ClimPilot et leurs séquences ; appli connectée et `service_role` inchangés ; rejouable, tables
  absentes tolérées ; retour arrière ; scripts TEST / RÉEL (copie conforme de la migration, verrous éprouvés, lignes « OK », et
  « À REVOIR » sur une base non migrée) ; script d'essai n° 1 (mêmes 36 contrôles, plus rien d'ouvert au visiteur).
  **Garde** (`test_p6_14`) : la base de test applique **toutes** les migrations de `supabase/migrations` (ordre des noms) ; aucun
  objet du schéma `public` ne doit rester accessible à `anon`. Une nouvelle migration qui oublie `revoke … from public, anon` le fait échouer.
- `tests/supabase-test/6-droits-anon-TEST.sql` (verrou par marqueur, 27 « OK »), `6-REEL-droits-anon.sql` (refuse le projet TEST,
  19 « OK »), `6-droits-anon-retour-arriere.sql` (2 « OK »).
- `tests/functions/test-superpdp-envoi.mjs` : 30 contrôles (bac à sable seulement si `env === 'sandbox'`, valeur brute enregistrée à la
  connexion) ; suite H, bloc H3 (environnement inattendu → compte réel).

## Ajouts 03/11/2026 (mission AF1 — zéro perte de données)
- suiteAD-af1-pertes.mjs : AF1-T1 à T13 du dossier `docs/MISSION-AF-CORRECTIONS.md` (§ 2) + C-N1 + A-N5 : devis signé, accepté ou
  facturé en lecture seule (enregistrement refusé, « Faire un avenant », suppression refusée) ; fiche fluide numérotée jamais à la
  corbeille avant 5 ans, « annulée » avec motif ; garde « Enregistrer / Abandonner » des Paramètres ; coordonnées du détenteur gardées
  sur la fiche fluide et envoi du lien refusé sans adresse ; fiche fluide rouverte puis enregistrée sans perte (signature, refus, lien) ;
  « Lieu / urgence » du contrat d'intervention gardé au clic suivant ; fiche client existante jamais écrasée par l'adresse d'un document.
  Horloge figée sur REF. Rouge sur le code d'avant (46 contrôles), verte après la correction.
- AF1-bis (relecture indépendante du 03/11, exception au gel décidée par Gabriel) : 17 contrôles ajoutés à la suite AD (74 en tout) et 2 contrôles T9 à l'attendu changé — T14 avenant / original
  (pas d'avenant sur un devis facturé ; avenant accepté → original « remplacé par l'avenant », hors facturation, « À commander », « Planifier » et carnet ;
  acceptation refusée si l'original a été facturé entre-temps), T15 « Annuler le devis » (motif obligatoire, refusé tant qu'une facture vivante existe,
  PDF ANNULÉ, non supprimable, journal), T16 verrou de la signature sur l'ancien formulaire (boutons cachés, `nxsSendDevis` refusé), T17 apostrophe ’ du
  détenteur, T9 texte de la question des Paramètres. Rouges sur `9fcf2cf`, verts après. Suite I : cas I3d (devis « envoyé » passé « Accepté » à l'écran
  sans enregistrer, puis modifié → « Facturer » enregistre d'abord), vert d'emblée.

## Ajouts 06/11/2026 (mission P3 — branche `correctif/p3-fusion-etats`, compte rendu `docs/P3-COMPTE-RENDU.md`)
- **suiteU-fusion.mjs** : la seconde passe `cpFusionEtats` (états terminaux) est extraite d'`index.html` avec `cpMerge` ; cas **U-P3-1 à U-P3-16** sur les vraies clés
  (`cp2_devis`, `cp2_fluides`, `cp2_dep`, `cp2_fluseq`) : annulé / remplacé / signé / facturé contre planification, relance ou lignes modifiées ; deux gestes terminaux
  (premier en date) ; fiche fluide annulée ou signée contre observation ; compteur des fiches au plus grand ; encaissements à trois voies ; témoins (retour en arrière voulu,
  sans base) ; **U-P3-15** symétrie (L et R échangés → même état) ; propriétés : idempotence avec des devis, entrées intactes, liste des arbitrages non énumérable ni sérialisée.
  **Golden `tests/golden/fusion-empreinte.txt` régénéré** (3f01fbdc → 76e10290) avec l'accord écrit de Gabriel du 06/11 : les 23 cas et 3 propriétés d'origine sont inchangés.
- **suiteAD-af1-pertes.mjs** : **T32 à T41** (faux cloud EN PAGE : vrais `pushState` / `pullState`, vraie `cpMerge` enveloppée, rechargement compté) — annulation, signature
  en ligne, signé contre lignes, facture contre annulation (deux sens), deux factures dans l'arbre, avenant contre annulation (dates dans les deux ordres, posées à la main),
  fiches fluides, **garde à la réception** (T39), encaissements (T40), **vieille sauvegarde restaurée** (T41, `importJSON`) ; **T42** : `nxSetStatut` refuse un changement de
  statut sur un devis signé (constat 1). **T19a et T22a réécrits** : la fusion ne reproduit plus le défaut D1 (l'original reste « remplacé ») ; les contrôles de réparation
  partent d'un état posé à la main. Rouges sur `297cc7e` (24 ; le 1er contrôle de T36 est un témoin), verts après.
- **suiteAE-p3-fusion.mjs** (nouvelle, 22 contrôles, banc deux appareils `banc-appareils.mjs`) : AE1 annulation contre planification par la vraie synchro (conflit, fusion,
  rechargement, nouvel envoi, réception sur le téléphone) ; AE2 signature en ligne contre relance (le PC refuse ensuite d'enregistrer) ; AE3 avenant accepté contre date sur
  l'original (une seule facture dans l'arbre) ; AE6 témoins ; AE5 **ancienne version** (seconde passe et garde remplacées par l'identité sur le PC) : le téléphone P3 remet
  l'état, écritures bornées (2 ou 3 observées, borne du test 4) puis plus aucune au tour suivant ; AE4 **facturation réelle démarrée**, deux appareils facturent chacun un devis du même arbre (état gelé, registre ouvert) :
  les deux factures restent, message « deux factures », une 3e est refusée. Inscrite dans `run-all.sh` (`SUITES_DEFAUT`) et `isolation/rapport.mjs` (`resAE.json`).
- Pièges rencontrés en écrivant ces tests (côté test, pas côté appli) : en mode démonstration connecté, un appareil **n'émet pas** de facture si le serveur a un état plus
  récent que le sien (garde-fou C1 « pas à jour ») : dans un scénario « le PC facture pendant que le téléphone annule », le PC doit facturer **avant** que l'état du téléphone
  n'arrive au serveur ; un avenant est un nouveau contrat au mode de conclusion « à préciser » : pour un **particulier**, la facture est bloquée (L221-10, voulu), d'où un
  client professionnel dans AE4. Dates qui départagent deux gestes : posées à la main, à 10 ou 20 minutes d'écart (horloge figée dans la page).
- **P3-bis (09/11/2026, relecture P10 d'Opus 5.5)** : suite U, cas **U-P3bis-1 à 9** (un geste ordinaire reçu de l'autre appareil n'est pas un arbitrage ; libellé exact sans « geste fait
  ici » ; option `{reception:true}` de `cpFusionEtats` : rangs ≥ 2, fiches ≥ 1 et compteur seulement, rien sans base ; `cpFusionLibelle` extraite d'`index.html` comme `cpFusionEtats`) ;
  suite AD **T43 à T46** (message exact ; réception d'un geste ordinaire sans « à envoyer », sans ligne, sans version écartée, sans écriture serveur ; garde sans base inactive ; garde avec base :
  signature, fiche annulée et compteur remis, encaissement retiré appliqué) ; suite AE **AE7** (témoin deux appareils : trois gestes ordinaires du PC en ligne, le téléphone au repos ne journalise
  rien et n'affiche aucun message « états remis » ; revu en **P3-ter** : chaque écriture serveur est attribuée à l'appareil qui la fait en enveloppant `S.appel`, et chaque écriture du téléphone
  ne change que `figEnv` dans `cp2_devis` ou `cpnext_objsuivi`, ou rien — comme sur `main` (1 à 3 écritures du téléphone, borne large 4) ; plus de borne sur le total, qui varie avec la charge).
  Rouges sur `a2e15a8` : U 82 / 8, AD 141 / 7, AE 24 / 1 ; verts après.

## Ajouts 10/11/2026 (mission S — sécurité de l'appli, branche `correctif/s-securite`, compte rendu `docs/S-COMPTE-RENDU.md`)
- **suiteAB-securite.mjs** (71 contrôles, horloge figée REF, cloud coupé) : un jeu de huit textes d'essai (noms avec apostrophe, guillemet, et textes
  préparés pour s'exécuter : ni secret ni donnée personnelle) passe par chaque porte d'entrée d'un texte tiers, et rien ne doit s'exécuter.
  - AB1 noms de clients : 13 écrans + 8 fiches 360 + éditeur ouverts et survolés, ≈ 490 clics, texte affiché à l'identique, sept boutons qui portent le
    nom (cellule des contrats, « Proposer un contrat », « Nouveau devis » = choix de la nature avec ce client, « + Contrat », « + Équipement », « Nouveau contrat »,
    « Plus de messages ») vérifiés pour un nom avec apostrophe et un nom avec guillemet ;
  - AB2 articles : import de tarif simulé (`nxcatParseCSV` + `nxcatImportRows` + `nxcatPromote`), catégories créées par l'assistant, base de prix, filtres
    de catégorie, devis (articles et récapitulatif), à commander (stock enregistré pour le bon article), bon de commande PDF ;
  - AB3 réservation du site (8 demandes, `nxtrPlanifierSite` avec `nxaSiteLigne` simulé) ; AB4 assistant (`nxaApply.client/machine/article`) ;
  - AB5 facture reçue (plateforme simulée comme en suite H, 8 numéros) : « Fichier » appelé avec le numéro exact ; AB6 sauvegarde restaurée (`importJSON`,
    rechargement) : identifiants invalides réparés et journalisés (`cpnext_journal`, `id_repare`), textes affichés sans exécution ;
  - AB7 réservation au nom d'un client existant (nom écrit autrement : espaces, majuscules) : aucune fiche en double, rien d'effacé, différences notées ;
  - AB8 page de signature (`signer.html`, serveur simulé par une route) : exemplaire téléchargé capturé, rouvert dans une page : aucun script exécuté, CSP du
    fichier, signature PNG embarquée seulement, 0 violation de la CSP sur la page ;
  - AB9 six exports CSV (recettes, livre, facturier, registre des documents, devis, dépannages) : cellule « formule » neutralisée, montant négatif intact ;
  - AB10 CSP : balises de `index.html` et `signer.html`, copie d'essai construite (`tools/essai`) avec la CSP, 33 écrans × 2 appareils avec écoute de
    `securitypolicyviolation` (0), fonctions sous la CSP (adresses, SIREN, PDF, signature, ZIP, import Excel avec un classeur construit par le vendor xlsx) ;
  - AB11 bibliothèques : xlsx, jszip, tesseract chargés depuis `vendor/` avec une empreinte sha384 juste, les six fichiers Tesseract listés avec leur empreinte
    dans `vendor/LISEZMOI.md`, tous dans `sw.js`, plus aucune adresse de CDN dans l'appli, aucune requête CDN ni extérieure pendant la suite ;
  - AB12 golden : empreintes sha256 des 20 fichiers de référence (Y, Z, W, U) figées dans la suite (une régénération se fait en changeant ces valeurs, en
    conscience) ; rendu imprimé de « M. "Jojo" Martin » et « L'Atelier du Froid » à l'identique ;
  - AB13 lecture de plaque : image de plaque **fixe** (`tests/plaque-essai.png`, texte noir sur blanc dessiné une fois : la police du système changeait la lecture
    d'une machine à l'autre), `#nxOcrFile` rempli, `nxRunOCR()` : champs marque / modèle / série / fluide / charge, requêtes vers `vendor/` seulement, 0 violation de la CSP.
  Rouge sur `main` (`6a89e60`) : 21 / 50 ; vert après : 71 / 0. Journaux rouges hors dépôt (règle 8).
- `tests/lib.mjs` et `tests/golden/page-figee.mjs` : la route qui coupait tout nom contenant « tesseract » ne coupe plus que les hôtes de CDN
  (`cdnjs.cloudflare.com`, `cdn.jsdelivr.net`, `unpkg.com`, `tessdata.projectnaptha.com`) : les fichiers de `vendor/` se chargent en local.
- `tests/lib.mjs`, `cspPourLesTests` : la CSP de l'appli interdit `eval` ; les suites écrites avant S exécutent leur code de fin de scénario dans la page par `eval(c)`
  (I, J, K, L, N, R, AD). `page()` sert donc `index.html` avec `'unsafe-eval'` en plus dans `script-src` (tout le reste gardé, route de contexte : service worker compris) ;
  `page({cspReelle:true})` sert la page telle quelle (suite AB, qui vérifie que la CSP réelle est bien là et qu'`eval` est refusé). `page-figee.mjs` (Y, Z, W, AC) sert la page telle quelle.
- `tests/isolation/rapport.mjs` : étape `suiteAB-securite` → `resAB.json`. `tools/apercu/build.sh` retire la balise CSP de l'aperçu (publié dans une autre page).

## Ajouts 11/11/2026 (S-bis — conditions C1 et C2 de la relecture P10 de S, même branche, `docs/S-COMPTE-RENDU.md` § 10)
- **suiteAB-securite.mjs** : 13 contrôles de plus (86 au total), chacun dans sa propre page.
  - AB5 bis : huit numéros de facture et huit numéros d'avoir d'essai (apostrophe, guillemet, barre oblique inverse, textes préparés pour s'exécuter, un numéro
    régulier en témoin) posés sur 8 devis facturés, 8 avoirs (`cp2_avoirs`, `nxavReload`) et 8 envois (`cpnext_pdp`), plateforme simulée comme en AB5. Chaque bouton
    qui porte un numéro est cliqué avec sa fonction remplacée par un espion : « Faire un avoir », « XML », « Avoir sur … » et « Envoyer … » (bloc facturation du devis),
    « Détail », « Envoyer » (écran Facture électronique), « Copie déposée » (historique), choix de la nature (fenêtre d'envoi, XML simulé). Attendu : la fonction reçoit
    le numéro exact, rien ne s'exécute à l'ouverture, au survol ni au clic.
  - AB6 bis : sauvegarde à l'**ancien format** (sans clé `all`, appliquée sans rechargement) avec des identifiants hors règle dans les sept listes et un article :
    identifiants réparés en mémoire et dans le stockage, journalisés (`id_repare`), identifiant valide gardé, 7 écrans ouverts, survolés et cliqués, la ligne du
    client ouvre toujours sa fiche.
  Rouge sur `c99dc00` : 75 / 11 (les 73 contrôles de S verts, 11 des 13 nouveaux rouges, 2 témoins verts) ; vert après : 86 / 0. Journal rouge hors dépôt.
- **suiteX-mise-a-jour.mjs** (diagnostic seul ; **cause trouvée et corrigée le 13/11/2026 par OUTILLAGE-X**, `docs/OUTILLAGE-X-COMPTE-RENDU.md`) : sur la CI, le rechargement
  hors ligne de l'étape 3 n'atteignait parfois jamais « load » (plantage au bout de 90 s). Cause : la réouverture de l'étape 2 partait à heure fixe et tombait parfois pendant
  l'installation de la nouvelle version ; Playwright attache ses outils de développement au service worker, Chromium ne termine alors plus l'ancienne version, la nouvelle
  reste « en attente », et la navigation suivante déclenche son activation sans jamais se terminer (reproduit ici à coup sûr ; même course sans rien d'attaché au service
  worker, comme sur un appareil réel : la page se charge). Correction (test seul) : l'étape 2 attend que la mise à jour soit **finie** (nouvelle version activée, ancien cache
  supprimé, 120 s au plus, sinon contrôles ROUGES sans navigation) avant de rouvrir l'appli. L'étape 3 compte aussi les requêtes **en échec** et exige que chaque fichier
  demandé soit servi par le service worker (un fichier listé mais absent du cache passait : il est rouge désormais). Le diagnostic `DIAGNOSTIC rechargement hors ligne — …`
  reste, avec l'état de la mise à jour et les requêtes en suspens du service worker.
  **OUTILLAGE-4 (13/11/2026**, `docs/OUTILLAGE-4-COMPTE-RENDU.md`) : l'attente de la mise à jour est aussi bornée côté Node (150 s ; à expiration, contrôles ROUGES avec
  le dernier état connu, plus aucune commande à la page, navigateur fermé, suite terminée). Juste avant le rechargement hors ligne, les deux routes de
  `sansBibliothequesCloud` (supabase-js et Chart.js, au niveau du contexte) sont retirées : elles répondaient aussi aux requêtes réseau du service worker. Le service
  worker sert alors ces deux fichiers depuis son cache (les remplaçants de test, mis en cache à l'installation à travers ces routes : la page reste sans cloud), et
  l'étape 3 exige en plus qu'aucune requête réseau du service worker n'aboutisse et qu'aucune requête ne parte vers Supabase.
- `tests/suiteX-mise-a-jour.mjs` : la copie « version N » crée les sous-dossiers listés par `sw.js` (`vendor/tesseract-core/`, `vendor/tessdata/`) avant de copier ; 8 / 8 comme avant.

## Ajouts 12/11/2026 (mission COMPTE — mot de passe, double authentification, appareils, branche `correctif/compte`, compte rendu `docs/COMPTE-COMPTE-RENDU.md`)
- **faux-auth.mjs** (nouveau) : faux serveur d'authentification Supabase, réponses aux formes de supabase-js 2.117.3 embarqué (relues dans `vendor/`) : `updateUser`, `reauthenticate`,
  `signOut` et ses portées (`local`, `global`, `others`), `mfa.enroll / challenge / verify / challengeAndVerify / unenroll / listFactors`, `getAuthenticatorAssuranceLevel` **local**,
  `refreshSession`, `onAuthStateChange` (INITIAL_SESSION, SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, USER_UPDATED, MFA_CHALLENGE_VERIFIED). Chaque appel REND `{data, error}` ;
  coupure = `AuthRetryableFetchError`, status 0. Sessions par appareil (révocation : autres appareils, activation de la double authentification), facteurs TOTP, défis,
  code de ré-authentification « envoyé » lisible par le test, erreurs injectables (`S.auth.injecter`). Code TOTP **calculé par le test** (RFC 6238) depuis la graine
  publique de l'annexe B de la RFC 6238 ; heure du serveur simulé = `REF.horloge` (+ décalage réglé par le test), jamais la vraie date.
- **banc-appareils.mjs** : `serveurCommun(debut, { auth: {…} })` active l'authentification simulée (sinon l'ancien faux client, inchangé pour Q, AA et AE) ;
  `S.auth.exigerJeton = true` : sans session, l'état et le registre sont refusés comme pour un visiteur non connecté ; message de dialogue gardé sur 600 caractères.
- **suiteAH-compte.mjs** (64 contrôles à COMPTE, 95 depuis COMPTE-bis ; ≈ 210 puis ≈ 340 s ; sous la CSP réelle) : test du test TOTP ; carte « Mon compte » : AH1 (12 caractères comptés par caractère), AH2, AH3 (corps
  `{current_password, password}`, champs vidés, mot de passe absent du stockage, du journal, des messages, de l'écran et de la console), AH4 (code par e-mail), AH5 (réponses du
  serveur), AH6 (hors ligne), AH7 (« Déconnecter mes autres appareils » : portée `others`, une fois), AH8 (« Déconnexion » : portée `local`), AH9 (PC : QR code fabriqué dans
  l'appli ; iPhone : lien `otpauth://`), AH10 à AH12 (code faux, juste, facteur fantôme), AH11 bis (appareil de secours), AH13 (2e étape de connexion, aucune lecture de l'état
  avant le code), AH14 (démarrage), AH15 (retrait), Q8 (« Continuer sans connexion »), AH16 (code PIN : témoin + texte), AH17 (session fermée pendant l'usage : bandeau sans
  nombre, formulaire gardé), AH18 (**vrai** supabase-js, jeton expiré, Supabase injoignable : pas d'écran de connexion, reprise au retour du réseau, ≈ 90 s), AH20 (sans cloud) ;
  banc deux appareils AHB1 à AHB4 et AH21 (mise à jour reçue pendant un parcours « Mon compte » : pas de rechargement, rien d'effacé) ; test du test du QR code (`cpQr`) : identique module par module à qrcode 8.2 (Python) pour 3 textes × 8 masques (segno 1.6.6 ajoute
  toujours un octet nul de plus en mode octets : écartée comme référence). Inscrite dans `run-all.sh` et `isolation/rapport.mjs` (`resAH.json`).
  Rouge sur `main` (`99ddd50`) : 15 / 48 sur les 63 premiers contrôles (témoins verts : TOTP, PIN, CSP, démarrage aal2…) ; AH21 rouge sur `1eeae01` ; vert après : 64 / 0. Journaux rouges hors dépôt.
  **COMPTE-bis (12/11/2026, conditions C1 à C7 de la relecture P10)** : AH22 (« Déconnexion » hors ligne au jeton expiré : session de cet appareil effacée, l'appareil
  reste déconnecté au retour du réseau ; sur le banc ET avec le **vrai** supabase-js, horloge de la page avancée de 95 s), AH23 (niveau de session illisible — erreur ou
  exception — : décision par `session.user.factors`, 2e étape, 0 lecture et 0 envoi, dans `doLogin` et au démarrage ; témoin sans facteur), AH24 (« Annuler » du code et
  `SIGNED_OUT` : mot de passe en attente oublié, mise à jour reçue appliquée sans quitter les Paramètres), AH25 (réponse d'`enroll` après « Annuler » ou la sortie des
  Paramètres : facteur retiré, rien d'affiché ; « Continuer » grisé ; nettoyage limité aux facteurs non vérifiés de plus de 15 minutes ; retrait en échec dit à l'écran),
  AH26 (clé TOTP absente de `document.documentElement.outerHTML` après une activation réussie ou annulée), AH13 et AH13 bis plus stricts (lectures et envois de l'état
  comptés à part, reprise déclenchée ; « Continuer sans connexion » depuis la 2e étape). `faux-auth.mjs` : `S.auth.retards[méthode]` (réponse retardée), panne du niveau
  de session (`localStorage.__essai_aal_panne` = `erreur` | `exception`), `signOut` qui charge d'abord la session comme la bibliothèque, `storageKey`.
  Rouge sur `e017bfa` : 73 réussis / 22 échoués sur 95 contrôles (les 22 = exactement les nouveaux contrôles de C1 à C5 ; ceux de C6 sont des témoins verts) ; vert après : 95 / 0 (≈ 340 s). Journaux rouges hors dépôt.
  **COMPTE-ter (13/11/2026, points T1 à T5)** : AH25 (d) (« Annuler » ou sortie des Paramètres pendant la lecture du niveau de session, retenue par le test sur
  `getAuthenticatorAssuranceLevel` ; témoin sans annulation), AH25 (e) (réponse d'`enroll` tardive et retrait en échec : message visible) ; contrôles resserrés : `etatMfa` en
  erreur (AH25), vue « params » exigée (AH24), erreurs de `doLogin` / `cpLoginRecommencer` gardées et exigées absentes (AH23). Rouge sur `f25406b` : 97 / 4 ; vert après :
  101 / 0. Mutations hors dépôt des trois contrôles resserrés : 92 / 9 (anciens contrôles sous les mêmes mutations : 95 / 0).

## CORRECTIF-PANNE (22/12/2026)
- **suiteAI-panne.mjs** (72 contrôles, ≈ 60 s, 4 essais de front ; **vraie** bibliothèque supabase-js, serveur simulé dans `route`, horloge de la page figée sur `REF`
  puis avancée) : bandeau de panne de la barre du haut (`cpPanneAfficher`, `index.html`). Modes du serveur : `ok`, `coupe` (requête coupée), `pause` (HTTP 540), `muet`
  (aucune réponse), `lecture` (lit, refuse les envois). AI1 (orange : 23 h rien, 25 h oui), AI2 (rouge : idem), AI3 (session expirée ; projet en pause), AI4 (ouverture après
  3 jours, serveur en marche : aucun bandeau, relevé en continu par un observateur ; retour d'arrière-plan), AI5 (serveur muet : rien avant 30 s), AI6 (retour du serveur ;
  date de la PLUS ANCIENNE modification ; envois refusés), AI7 (une seule alerte à la fois, ordre rouge / « connexion fermée » / orange), AI8 (explication, « Réessayer »,
  « Export complet »), AI9 (appareil jamais connecté), AI10 (« Tu peux décrocher »), AI11 (tous les écrans, iPhone 390 × 664 et PC), AI12 (`cpnext_sante` ni synchronisée ni
  sauvegardée). Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAI.json`) et la liste WebKit (`webkit/classement.mjs`).
- **suiteA, A6** : la correction du menu ☰ étant faite, `A6_DEFAUT_CONNU=false` (les 4 contrôles bloquent). Un lien du pied invisible (`visibility`, `opacity`) ou non
  touchable (`pointer-events`) est maintenant un échec.
- **suiteO, « Synchro réelle »** : le test attend que le téléphone ait fini son envoi avant de continuer (cause du rouge vu en CI ; reproduit en retardant de 400 ms la
  réponse du serveur à l'envoi du téléphone).

## P11-A (23/12/2026)
- **suiteAG-p11-sante.mjs** (68 contrôles, ≈ 60 s ; **vraie** bibliothèque supabase-js, serveur simulé dans `route`, vraie CSP, horloge figée sur `REF`) : export complet
  proposé sur ordinateur et bloc « Sauvegardes » (`next-assistant.js`). « Ordinateur » = pointeur fin ET fenêtre d'au moins 900 px. Écrans : PC 1440 × 900, iPhone 390 × 664, iPad avec
  clavier (1024 px, pointeur fin), iPad au doigt. AG1 (export : carte partie, message jusqu'à « Compris », fichier relu, date au serveur ; export incomplet), AG2 (**jamais exporté** dès
  l'ouverture, seuil de 7 jours, avant la première lecture, « Plus tard », heure de l'ordinateur corrigée en arrière), AG3 (téléphone et iPad), AG4 (pas connecté, serveur injoignable), AG5 (bloc des Paramètres), AG6 (alerte
  « copie quotidienne arrêtée », sans fausse alerte après des jours sans travail). Un observateur note toute apparition de la carte, même brève.
  Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAG.json`) et la liste WebKit. Rouge sur `main` (`36eef59`) : 26 / 42 ; vert après : 68 / 0.
  « Appli rouverte » = nouveau contexte Playwright qui reprend le stockage (une 2e horloge dans le même contexte échoue sous WebKit). `releve()` note l'état de l'appli jusqu'à la carte : à lire
  d'abord si la carte manque (c'est lui qui a montré que l'appli comparait deux heures : contrôle « heure de l'ordinateur corrigée en arrière »).
  Piège : `next-icons.js` remplace les emojis par des dessins, `innerText` ne contient donc plus « 💾 » ni « ⚠ ».
- **suiteAI-panne.mjs** (94 contrôles) : AI13, projet en pause (HTTP 540) **et** jeton expiré : la session reste, pas d'écran de connexion, bon bandeau, tout repart seul. Rouge sur `main` : 80 / 14.
- **banc-appareils.mjs** : `curseurEmail(A)` attend que le curseur soit dans le champ (e-mail, ou mot de passe au 2e essai) avant de taper ; utilisé par `seConnecter` et par
  `seConnecterCode` (suite AH). C'était la cause du rouge intermittent de la suite AH : test seulement, l'appli n'a pas changé.

## CORRECTIF-FLUIDES (24/12/2026)
- **suiteAJ-fluides.mjs** (116 contrôles, ≈ 60 s ; serveur coupé, horloge figée sur `REF`, données fictives) : fiche d'intervention fluides. Chaque contrôle est joué dans les **deux
  modes** (guidé, et « Tout afficher » = clé `cpnext_flu_guide` à `false`), avec le vrai bouton « Enregistrer » s'il est visible.
  TÉMOIN (empreinte du HTML de `printFicheFlu` pour trois fiches fixes, prise sur l'ancien code : à ne **pas** régénérer sans l'accord de Gab), AJ1 (détecteur retrouvé par n° + modèle),
  AJ2 (réponse au contrôle obligatoire, seuil calculé, PRP de l'ancien fluide vidé sur les 4 chemins), AJ3 (fluide vierge à PRP élevé), AJ4 (recharge sur fuite non réparée),
  AJ5 (code UN, quantités cachées, fluide hors liste). Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAJ.json`) et la liste WebKit. Rouge sur `main` (`b4d1279`) : 30 / 86 ; vert après : 116 / 0.
  Un contrôle de la fiche = `nxcControles()` (`next-cerfa.js`), lue par le récapitulatif guidé et par l'enregistrement : y ajouter une règle suffit pour les deux modes.
- **suiteAD-af1-pertes.mjs**, T10 : une ligne ajoutée à deux enregistrements (la réponse au contrôle d'étanchéité est devenue obligatoire) ; aucun attendu changé.
- Chrome plus récent que le 141 (vu avec le 159) : les suites I et N plantent, l'appli se croit hors ligne sous `unshare -n`. Même passage avec Chrome for Testing 141 : vertes. Mettre son chemin dans `CHROMIUM_PATH`.

## AF1-B1a (24/12/2026)
- **suiteAK-factures.mjs** (≈ 3 min, 3 essais de front ; banc `banc-appareils.mjs`, serveur commun simulé, clics par l'écran, horloge figée sur `REF`, données fictives) : « aucune fausse
  facture, aucun PDF perdu ». Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAK.json`) et la liste WebKit. `CP_AK_PARTIES=1,3` ne joue que ces parties (débogage).
  AK1 (« Facturer » et « Avoir » pendant le démarrage : une couche `next-*.js` est **retenue par une route**, `A.rechargerEnRetenant(re)` puis `A.lacher()`), AK2 (pas connecté, SIRET manquant,
  décision introuvable, avoir d'un document d'essai, confirmation avant un document TEST ; témoins N8 à N13), AK3 (PDF et XML : marque avant l'envoi, reprises, refus, bandeau, registre,
  réponse perdue). Pour B6, les PDF et XML refabriqués sont comparés **au caractère près** à ceux de quatre émissions normales.
- **banc-appareils.mjs** : `S.fichiers[dev]` = ce qui arrive au dépôt du PDF (`'pendu'`, `'reseau'`, `'refus'`), `S.perdreEmission[dev]` = facture enregistrée mais réponse perdue, `S.depots` =
  journal des dépôts ; `opts.contexte` et `opts.avant` (préparation avant la première ouverture).
  Le contenu d'un document est maintenant rendu **comme le vrai serveur** : clés rangées par PostgreSQL (`jsonb`), pas dans l'ordre d'envoi. Avant, un défaut de comparaison ne se voyait pas ici.
- `calme()` attend aussi que l'émission soit **branchée** (`facturerDevis._nxem`) : la suite Q, partie 7, pouvait facturer pendant la fin du démarrage, ce que l'appli refuse maintenant.
- **suiteH-superpdp.mjs** : le document de démonstration est fabriqué **avant** le démarrage de la facturation réelle (vider le SIRET ne remet plus l'appli en démonstration). Attendus inchangés.

## CORRECTIF-PETITS-1 (25/12/2026)
- **suiteAK-factures.mjs**, AK4 (33 contrôles ; `CP_AK_PARTIES=4`) : réponse perdue **pendant un rapprochement** (`pendantRapprochement` : la réponse est retenue par l'essai, le rapprochement est
  celui de chaque connexion, `nxEmisConnexion`) pour les quatre sortes de factures, émission normale dans la même situation, avoir total puis nouvelle facture sans rouvrir l'appli, fichiers différents
  déjà au serveur, 401 puis 503 au dépôt, contenu du serveur différent de celui envoyé, avoir perdu puis refait le lendemain. Rouge sur `main` (`1585d0c`) : 25 / 8.
- **banc-appareils.mjs** : `S.retenirEmission[dev]` = promesse (la facture est enregistrée, la réponse, bonne ou perdue, n'arrive qu'une fois la promesse tenue) ; `S.fichiers[dev]` accepte `'401'` et `'503'`.
- **suiteAG-p11-sante.mjs** (135 contrôles) : AG7 (lot B : rappel et message de fin sur iPhone, iPad et PC ; « vu » = réellement dessiné, bouton touchable d'au moins 44 px ; un observateur note toute apparition,
  même brève, de l'ancienne carte `nxAvant110`), AG6 complété (lot C : envoi identique, vrai changement, envoi en échec, date absente). Rouge sur `main` : 105 / 30.
  - `envoisFinis(A)` : fin des envois que l'appli fait d'elle-même à la première ouverture (le dernier est le suivi mensuel, `next-objectifs.js`). À utiliser à la place d'une attente fixe.
  - `S.heure` = l'heure du serveur simulé, posée à chaque envoi, même identique (comme `cp_state_push`) ; `S.retenue` = promesse qui retient toutes les réponses ; `S.latenceDe` = ne ralentir que ces requêtes.
  - Débogage : `CP_AG_ESSAIS="heure corrigée"` ne joue que les essais dont le nom contient ce texte ; `CP_AG_RALENTI=4` ralentit le processeur de chaque page (Chromium).
  - Piège WebKit : une requête coupée par un rechargement de l'appli y est signalée comme une erreur de page (« due to access control checks »), pas sous Chromium.
- **suiteAJ-fluides.mjs** (118 contrôles) : AJ4 bis, fiche existante, client effacé puis « Enregistrer » en « Tout afficher ».
- **suiteR-fiabilite.mjs** : le contrôle du rappel d'export lisait un texte présent dans la page mais jamais affiché ; il exige maintenant qu'il soit vu, sur une largeur de téléphone.
- Machine sans Chromium 141 (téléchargement bloqué) : Chrome 159 avec `CP_SANS_NETNS=1` donne sur `main` exactement les chiffres de la CI (2 213 / 0 / 2 SKIP connus), suites I et N comprises.

## AF1-B1b (25/12/2026)
- **suiteAL-attente.mjs** (≈ 60 s, 3 essais de front ; banc `banc-appareils.mjs`, horloge figée sur `REF`, données fictives) : « pas encore envoyé » visible sans ouvrir le menu (T17), et plus de
  sauvegarde partielle proposée à un appareil connecté. Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAL.json`) et la liste WebKit (AL13 n'y est pas joué : il demande Chromium).
  `CP_AL_PARTIES=3,10` ne joue que ces parties. AL1 et AL2 chargent `cpNbAttente` seule dans Node ; AL3 à AL8 = N14 à N18 et B3 du dossier ; AL10 = ouvrir et parcourir l'appli sans rien toucher ;
  AL11 = ordre des alertes ; AL12 = rythme et frappe ; AL13 = vitesse (jugée sur le meilleur de 9 calculs, médiane et maximum affichés) ; AL14 = N19 ; AL20 à AL22 = export complet.
- **Ralentir le processeur sous `faketime` bloque Chromium** (reproduit sur des pages vides) : AL13 joue alors à vitesse normale et l'écrit au journal. Ne pas combiner `CP_AK_RALENTI` et `faketime`.
- **Une nouvelle écriture faite par l'appli toute seule** (sans geste de Gab) doit entrer dans la liste « CE QUE L'APPLI ÉCRIT SEULE », au-dessus de `cpNbAttente` (`index.html`), avec une ligne dans AL2.
  Sinon la pastille s'allume pour rien ; AL10 le voit si l'écriture a lieu à l'ouverture ou en changeant d'écran.
- **suiteAK-factures.mjs** : AK4a vérifie « réponse perdue » au registre avant la réouverture ; AK1e attend que l'appli soit prête au lieu de 2,5 s ; `CP_AK_RALENTI=4` ralentit le processeur.

## CORRECTIF-PETITS-2 (25/12/2026)
- **suiteAM-deux-appareils.mjs** (≈ 35 s, 3 essais de front ; banc `banc-appareils.mjs`, horloge figée sur `REF`, données fictives) : une modification faite sur un appareil n'est plus effacée
  par un autre qui n'y a pas touché. Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAM.json`) et la liste WebKit. `CP_AM_PARTIES=1,2` ne joue que ces parties.
  AM1 charge la fusion et le compte seuls dans Node ; AM2 = l'histoire de la relecture, dans les deux sens (avec un témoin qui est vert aussi sur l'ancien code) ; AM3 suppression ; AM4 devis neuf ;
  AM5 même client changé des deux côtés ; AM6 anciens `_ca` / `_n` et ancienne sauvegarde importée ; AM7 tous les écrans ouverts ; AM8 le compte ; AM9 la ligne de « À faire ».
- **Un champ que l'appli complète seule** se déclare dans `cpChampCalcule` ou `cpChampDefaut` (`index.html`) : la fusion et le compte « pas encore envoyé » s'en servent tous les deux (`cpMemeFiche`).
  AM7 devient rouge si un écran écrit seul un champ inconnu. La liste `CONNUS` de cet essai (`figEnv`, `facFig`, `ctrFaits`) est expliquée dans `docs/PETITS-2-COMPTE-RENDU.md` § 1.4 : ne pas l'allonger pour faire passer l'essai.
- **suiteU-fusion.mjs** : `golden/fusion-empreinte.txt` régénéré avec l'accord de Gab (le texte des fonctions a changé, pas les résultats des cas).
- **Lancer une suite à deux appareils à la main** : poser `CP_DANS_NETNS=1` dans l'espace réseau isolé, comme `run-all.sh`. Sans lui, les pages se croient hors ligne et rien ne part au serveur simulé.

## AF1-B2 (26/12/2026)
- **suiteAN-un-seul-appel.mjs** (≈ 2 min, 3 essais de front ; banc `banc-appareils.mjs`, horloge figée sur `REF`, données fictives) : le numéro, la facture, son PDF et son XML partent dans un seul appel.
  Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAN.json`) et la liste WebKit. `CP_AN_PARTIES=1,2` ne joue que ces parties (AN1 et AN2 portent toutes les deux le n° 1).
  AN1 = N1 et N4 du dossier ; AN2 = PDF et XML identiques au caractère près au chemin en deux appels ; AN3 = N2 ; AN4 = N3 (et la fonction installée entre deux clics) ; AN5 = numéro provisoire ; AN6 = B1 ; AN7 = B2 ;
  AN8 = deux appareils en même temps ; AN9 = empreintes différentes ; AN10 = double clic ; AN11 = trop gros ; AN12 et AN13 = réponse perdue (lot 3) ; AN14 = PDF ou XML impossible à fabriquer ; AN15 = rien de provisoire ; AN16 = démonstration.
  - `CP_AN_DUMP=<fichier>` écrit les huit documents (HTML et XML) du chemin en deux appels : lancé sur `main` puis sur une branche, il prouve l'identité octet par octet entre deux versions du code.
  - `noterImpressions(A)` : l'appli remplace `window.print` par son aperçu (`next-pdf.js`) ; poser un faux `window.print` avant le chargement ne capture rien.
- **emission-complete.mjs** : les règles de `cp_emettre_document_complet` pour **tous** les faux serveurs (navigateur et Node), avec une vraie empreinte sha256. La vraie fonction est testée par `sql/test_emission_avec_fichiers.py`.
  Une règle qui change dans la migration se change ici aussi.
- **Serveur sans la nouvelle fonction** : `S.sansComplet = true` (banc) ou `srv.fail.sansComplet = true` (`serveur-simule.mjs`). Les parties 3 et 4 de la suite AK, écrites pour le chemin en deux appels, tournent ainsi.
- **Compter les émissions** : toujours `/^cp_emettre_document/`, jamais le nom exact ; sinon « aucune émission » est vrai pour une mauvaise raison.
- **sql/test_scripts_emission_avec_fichiers.py** : joue les trois scripts `supabase-test/9-*.sql`, deux fois chacun, et vérifie que la migration y est recopiée telle quelle.

## PETITS-3 (27/12/2026)
- **suiteAO-petits-3.mjs** (≈ 1 min 30, 3 essais de front ; banc `banc-appareils.mjs`, horloge figée sur `REF`, données fictives, PC et iPhone 390 × 664) : les cinq lots de `docs/PETITS-3-COMPTE-RENDU.md`.
  Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAO.json`) et la liste WebKit. `CP_AO_PARTIES=1,2` ne joue que ces parties.
  AO1 = une autre intervention (ou la même) ouverte pendant « Facturer » ; AO2 = PDF impossible à fabriquer ; AO3 = fiche client ; AO4 = ligne « Cloud » ; AO5 = article dicté ; AO6 = photo de plaque ; AO7 = M1 du dossier AF2 ; AO8 = M2.
  - `BOITE` (dans la suite) : petite fausse table `climpilot_inbox` gardée d'un rechargement à l'autre (lecture filtrée, `update` conditionnel). Le banc commun, lui, ignore toujours les écritures de cette table.
  - Retenir une émission : `S.retenirEmission[dev]` en réel ; en démonstration, `S.latence[dev]` (l'appli lit d'abord la date de l'état du serveur).
- **suite AD** : elle lit le compteur de « À commander » par son libellé, devenu « Chantiers à approvisionner » ; T15b attend maintenant les acceptés **pas soldés** (M1), au lieu de tous les acceptés.

## AF5-A (28/12/2026)
- **suiteAP-terrain-2.mjs** (≈ 1 min, 3 essais de front ; banc `banc-appareils.mjs`, horloge tirée de `REF`, données fictives, PC et iPhone 390 × 664) : les points T2, T3, T4, T6 et T8 de `docs/MISSION-AF5.md`.
  Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAP.json`) et la liste WebKit. `CP_AP_PARTIES=2,3` ne joue que ces parties : le numéro est celui du point (AP2 = T2, AP3 = T3, AP4 = T4, AP6 = T6, AP8 = T8).
  - `a(n, h)` : n jours après `REF.jour` (un mardi), à h heures. T4 joue à 15 h ; T8 un mardi, un vendredi, un samedi et un dimanche.
  - Noms piégés : `<` devant une lettre est remplacé à l'enregistrement (`nxClean`), donc un nom avec `<b>` ne prouve rien sur l'échappement. Le piège utile est `&lt;b&gt;`, avec un guillemet et une apostrophe.
  - Les pictogrammes (🤝, ⏱) sont redessinés en icônes quelques millisecondes plus tard (`next-icons.js`) : comparer les textes sans eux.
- **Rouvrir l'appli dans un robot** : elle va d'elle-même sur « Ma journée » 1,4 s après le démarrage si personne n'a touché l'écran. Attendre 2 à 3 s avant d'ouvrir un autre écran.

## AF5-B (01/01/2027)
- **suiteAQ-ecrans.mjs** (≈ 2 min, 3 essais de front ; banc `banc-appareils.mjs`, horloge tirée de `REF`, données fictives, PC et iPhone 390 × 664) : les huit lots de `docs/AF5B-COMPTE-RENDU.md`.
  Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAQ.json`) et la liste WebKit. `CP_AQ_PARTIES=1,8` ne joue que ces parties : le numéro est celui du **lot** (9 : les retouches).
  La lettre AF était libre ; elle est laissée de côté parce que « AF » est le nom des missions.
  - **Sur téléphone, c'est `<body>` qui défile** (`html, body { overflow-x: hidden }`), sur PC la fenêtre. Un test qui fait seulement `window.scrollTo` ne bouge rien sur iPhone.
  - `SOUS` (AQ6) cherche tout ce qui est réellement affiché sous le bouton « Assistant », texte compris. Il ignore ce qui est dans un bloc replié (`checkVisibility`) ou coupé par un cadre qui défile.
  - `LIENS` (AQ5) : fausse table `climpilot_signatures`, un lien est toujours rendu. Les liens `mailto:` et `sms:` sont notés dans `window.__mails`, rien ne s'ouvre.
  - AQ9 (02/01/2027, retouches après relecture) : `parMenu` ouvre le registre par le menu, comme au doigt ; `COMPTE` compte les documents de l'année d'après l'export CSV ; `cpReload()` joue un vrai rechargement.
  - `cowork: true` (AQ4) simule l'appli ouverte dans Cowork : textes « Notion ».
- **Trois essais fragiles corrigés** (l'appli n'était pas en cause) :
  - **AG7**, pas connecté : l'appli ouvre « Ma journée » d'elle-même 1,4 s après son démarrage. Sur une machine lente, cela passait **après** le « tableau de bord » demandé par le test. Il attend maintenant ce moment. Reproduit en Chromium avec `CP_AG_RALENTI=4`.
  - **AK1d** : `next-avoir.js` arrive après le cœur, on l'attend.
  - **AO4, déconnexion** : se déconnecter recharge la page. On attend la page neuve, au lieu de 700 ms fixes.
- **suiteK-fiscal.mjs**, « Profil modifié » (02/01/2027) : joué dans une page à part, horloge figée sur `REF`. À la vraie date, l'ACRE de son profil d'essai finit le 30/06/2027.

## PETITS-4 (02/01/2027)
- **suiteAR-petits-4.mjs** (≈ 4 min, 3 essais de front ; banc `banc-appareils.mjs`, horloge tirée de `REF`, données fictives, PC et iPhone 390 × 664) : les lots 1 à 5 de `docs/PETITS4-COMPTE-RENDU.md`.
  Inscrite dans `run-all.sh`, `isolation/rapport.mjs` (`resAR.json`) et la liste WebKit. `CP_AR_PARTIES=1,4` ne joue que ces parties : le numéro est celui du lot.
  - `portrait(A, nom)` (AR3) lit tout ce que l'appli retrouve d'un client. Le test compare le portrait **avant** et **après** le changement de nom : un nouvel endroit qui relie par le nom s'ajoute là.
  - AR3e : pour fusionner, un appareil doit avoir **quitté l'éditeur**. Sinon la fusion attend (c'est voulu) et les deux appareils restent différents.
  - AR4 : `S.auth.lien(appareil).adresse` fabrique l'adresse d'un lien « mot de passe oublié » ; `S.auth.demandes` garde ce que l'appli a demandé ; `options.lienSansActuel = false` joue le refus « mot de passe actuel demandé » (hypothèse).
  - AR4v joue le **vrai** supabase-js embarqué : c'est lui qui lit l'adresse, l'efface et range la session.
  - AR5 : `nxParseOCR` n'est pas publique. Le test passe par la vraie fenêtre « Scanner la plaque », avec un moteur de lecture qui rend le texte voulu.
- **faux-auth.mjs** : `createClient(…, { auth: { storage } })`, `initialize()`, `resetPasswordForEmail()` et l'arrivée par `#access_token=…&type=recovery`, comme la bibliothèque.
- **AK2c** attend `cpEmissionBranchee`. `calme()` rend la main après 10 s, même si l'émission n'est pas branchée : ne pas s'y fier seul sur une machine lente.
