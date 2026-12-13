# ClimPilot — Mission OUTILLAGE-5 : échecs aléatoires des suites Q et AE, trous des suites P et X, artefact par tentative — compte rendu

> Rédigé le 11/12/2026 par Claude (Opus 5.5), **exécutant** de la mission. Tests et CI seulement : **aucun fichier de l'appli, aucun golden**.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite, et la relecture ChatGPT de #26 n'a pas pu être lue (§ 7). Tout le compte rendu est aussi dans le message final.
> Tout est **sur une branche** : `outillage/tests-stables-5` (demande de fusion #29, en brouillon). Rien n'est en ligne (main), rien sur TEST.

## Ce que Gab décide / fait (dans l'ordre)
1. **Décision (vrai défaut de l'appli trouvé, non corrigé)** : pendant les 0,2 à 3 s où les derniers modules se chargent, « Facturer » numérote la facture **sur l'appareil, sans le serveur**. Je l'ai prouvé par l'écran seul, réseau lent (§ 1.2). C'est la cause de l'échec « Avoir PARTIEL ». **Ouvrir une mission de correction de l'appli ?** (mon avis : oui, priorité moyenne).
2. **Décision** : en attendant, le contrôle Q7 « Avoir PARTIEL » **n'est pas modifié** : il échouera encore rarement sur la CI, et c'est un vrai signal. Faut-il plutôt le faire attendre la fin du démarrage (plus d'échec, mais le défaut n'est plus vu par ce test) ? Mon avis : non, attendre la correction.
3. **Décision** : le compteur de la suite W oublie des enveloppes (14 comptées sur 18 pour `go`), § 5.2. Le corriger change `tests/golden/enveloppes.json` : accord à donner, ou non, pour une petite mission.
4. **Fait ici (tests seulement)** : Q10 d « Filtre et recherche », Q10 a « essai interrompu » et AE5 corrigés (cause trouvée, rouge → vert), P « Ma journée » et X « icônes du manifeste » durcis (mutation : l'ancien passait, le nouveau échoue), artefact CI par tentative.
5. **Ton geste** : relecture par **Fable 5.1** (`relecture-p10`) et par ChatGPT (fichiers en fin de message), puis fusion. **Pas de conflit avec #24** (`correctif/compte`), vérifié (§ 6).
6. **Ton geste (facultatif)** : j'ai ajouté deux hôtes à l'environnement « Climpilot » pour télécharger les artefacts de la CI (§ 7). Tu peux les retirer.
7. **Résultats** : suite Q, 20 passages sur `main` (0 échec) et 22 sur la version finale (0 échec), sous charge ; faketime aux 3 dates, vert ; batterie locale 1 693 / 0 ; CI verte sur les deux événements (`ff50a9a`). Détail : § 4 et § 6.

---

## 1. Suite Q (priorité)

### 1.1 Les échecs de la CI (certain : journaux et artefacts lus)
| Run (événement, tête) | Tentative | Contrôle en échec | Détail |
|---|---|---|---|
| 214 (push, `441c02f`, #26) | 2 | Filtre et recherche touchés sur le PC (Interventions)… | artefact **perdu** : les tentatives suivantes l'ont écrasé (même nom) → point 4 de la mission |
| 214 (push, `441c02f`, #26) | 3 | Avoir PARTIEL fait sur le PC… | `{"fX":"F-2027-001","avoir":"AV-2027-001","tX":"F-2027-001","docs":["AV-2027-001","F-2027-001","F-2027-002"]}` |
| 230 (pull_request, `73ca49d`, #28) | 1 | Filtre et recherche… | `{"note":"Pendant le filtre","v":"nx_journee","recharges":1}` |
| batterie locale de FACT-0 | — | Écritures pendant une synchro — essai interrompu | `page.evaluate: Execution context was destroyed…` (aucun journal gardé ; revu ici, § 1.4) |

### 1.2 « Avoir PARTIEL » (Q7) — **vrai défaut de l'appli** (certain : reproduit par l'écran seul), le test n'est pas modifié
- **Mécanisme (certain, signature de la CI reproduite à l'identique)**. Après un rechargement du PC, le test a appelé « Facturer » **avant** que `next-emission.js` ait branché la numérotation par le serveur. Les couches se chargent en parallèle et `next-emission` ne s'enveloppe qu'à la fin. La fonction du cœur a alors donné **en local** le numéro `F-2027-001`, qui n'est jamais allé au registre du serveur. L'avoir `AV-2027-001` a été émis sur ce numéro. Puis le téléphone a reçu du serveur le vrai `F-2027-001` pour une autre facture : deux factures portent le même numéro, et l'avoir du registre vise la mauvaise.
- **Reproduction sur le test (copie hors dépôt, ancien test, une couche ralentie de 3 s + rechargement du PC)** : 5 passages, dont 2 avec **exactement** la ligne de la CI (`docs: AV@pc, F-001@tel, F-002@pc`), 1 avec une facture locale mais un avoir refusé (« Facture introuvable »), 2 verts.
- **Le même trou atteint par un utilisateur, par l'écran seul** (copie de `main`, sonde hors dépôt, aucun appel de fonction) :
  - tableau de bord affiché, menu « Tous les devis », ouvrir le devis, onglet « Récapitulatif », bouton « 🧾 Facturer la totalité » ;
  - au clic, la numérotation serveur n'est pas encore branchée (`facturerDevis` non enveloppé) ;
  - résultat : facture `F-2027-001` créée sur l'appareil, **registre du serveur vide** ;
  - quand le démarrage se termine, l'appli la classe « facture d'essai » et la renomme `ESSAI-F-2027-001`, sans aucune boîte de dialogue.
  - Si la facture a été imprimée ou envoyée entre-temps, le client a un numéro que le serveur redonnera à une autre facture.
- **Durée de la fenêtre** (écran utilisable → numérotation serveur branchée), mesurée 2 à 4 fois par cas :
  - réseau rapide : **0,22 à 0,34 s** ; processeur bridé ×4 : 0,46 à 0,70 s ;
  - réseau lent sur les 12 dernières couches : **2,7 à 2,9 s**, plafonnée par le service worker, qui sert sa copie en cache au bout de 2,5 s ;
  - plus long au premier chargement sans cache (non mesuré).
  - Il faut 4 gestes rapides : rare, mais possible (probable), par exemple juste après un rechargement automatique dû à une synchro.
- Observé en passant (non analysé) : pendant la fenêtre, le bouton affichait « 315,00 € » ; une fois tout chargé, « 273,00 € ». Hypothèse : des couches de calcul pas encore chargées.
- **Pourquoi je ne corrige pas le test** : la consigne dit « si la cause est dans l'appli, ne la corrige pas, arrête-toi et écris-le ». Faire attendre au test la fin du démarrage supprimerait l'échec **et** cacherait le défaut. C'est la décision 2.
- Pistes pour la mission de correction (à trancher par Gab, rien n'est codé) :
  - le cœur refuse de numéroter en local quand la facturation réelle est décidée ;
  - ou « Facturer » et « Avoir » restent inactifs tant que `next-emission` n'est pas branché ;
  - plus un test dédié de cette fenêtre.

### 1.3 « Filtre et recherche » (Q10 d) — **défaut du test** (certain : reproduit par mutation), corrigé
- **Cause** :
  - le test avance l'horloge du PC de 21 s d'un coup pour dépasser le délai de 20 s entre deux vérifications ;
  - pendant ce saut, la vérification de chaque minute (`verifMinute`) peut se déclencher, voir la modification du téléphone et lancer le rechargement ;
  - la page suivante trouve alors la marque « rechargement automatique » vieille de plus de 10 s (l'horloge a sauté) et ne rouvre pas l'écran ;
  - on obtient « dash » ou « nx_journee » au lieu de « dep ».
  - **L'appli n'est pas en cause** : en vrai, l'horloge ne saute pas de 21 s.
- **Correction (test seul)**, sans délai fixe ni relance ; tous les contrôles d'avant sont gardés :
  - l'horloge du PC est mise **en pause** (`clock.pauseAt`, au plus 1 s plus tard que l'heure lue) **avant** la modification du téléphone ;
  - elle est avancée de 21 s (`fastForward`), reprise, puis le retour sur la fenêtre est simulé ;
  - le test attend l'état observable « note arrivée + au moins un rechargement » ;
  - ajouts au contrôle : le PC était au repos, sans voile ni rechargement en cours, juste avant le saut.
- **Preuve** (mutation hors dépôt qui force la vérification pendant le saut, 3 passages chacun) :
  - ancien test **ROUGE 3 / 3**, `{"note":"Pendant le filtre","v":"dash","recharges":1}` (la même famille que la CI) ;
  - nouveau test **VERT 3 / 3**.
- **Le contrôle n'est pas affaibli** (mutation M1 : l'appli ne rouvre plus l'écran après une mise à jour) : ancien **et** nouveau test rouges (5 / 2 chacun, ce contrôle et celui de la fiche client).

### 1.4 « Écritures pendant une synchro — essai interrompu » (Q10 a) — **défaut du test** (certain : pile d'appels relevée), corrigé
- Le journal de FACT-0 n'existe plus, mais l'échec **est revenu ici, sur la partie 10 a, identique sur `main`** :
  - au 1er passage de la boucle « après » (3 suites en parallèle) ;
  - puis dans une boucle de diagnostic de la partie 10 seule, qui écrit la pile d'appels : **1 sur 15**, sous la même charge.
- **Cause (certaine, pile)** : l'erreur vient de la ligne qui pose l'observateur du voile sur la page en cours (`PC10.p.evaluate(observateurVoile)`, ancienne l. 770). Juste après l'ouverture d'« Interventions », un envoi du PC entre en conflit avec la connexion du téléphone (rechargement relevé : `cpReload < pushState`). La page se recharge **pendant** cette pose, et la lecture brute ne survit pas à un rechargement. L'appli n'est pas en cause.
- **Correction (test seul)** : cette pose passe par `lire()` du banc, qui attend que le PC soit calme puis la refait. Après un rechargement, l'observateur est de toute façon déjà posé par le script d'initialisation de la ligne d'avant. Aucun contrôle changé.
- **Preuve** :
  - avant : 2 échecs naturels sous charge, dont 1 avec la pile ;
  - après : partie 10 seule, **20 passages sur 20 verts** sous la même charge (avant : 1 sur 15 en échec) ; plus les boucles du § 4.
  - Mutation (hors dépôt : envoi du PC en conflit juste avant la pose) **non déterministe**, car la fenêtre ne dure que quelques millisecondes. Sur les passages où le rechargement a bien été provoqué : ancien test rouge 1 fois sur 2, avec le message exact ; nouveau test vert 3 fois sur 3. Je ne présente donc la preuve du vert que comme **probable**.
- Autres lectures brutes de la même partie, pas en cause dans la pile : le « focus » qui suit chaque saut d'horloge (10 a et 10 d). Non modifiées, faute de preuve.

## 2. Suite AE (AE5) — **défaut du test** (probable pour la cause, certain pour le mécanisme), corrigé
- CI (run 226, pull_request `d93d48a`) : `{"stub":"function","okAnn":true,"conflits":1,"srv":{"statut":"annule","date":"2027-09-20"}}`, puis journal du téléphone vide.
  - Le serveur a reçu « annulé » + la date : la fusion du PC s'est faite avec la **vraie** règle P3, donc **sans** le faux « ancien code » posé par le test.
- **Cause probable** : la connexion du téléphone vient de changer le serveur. Un envoi du PC est en route au moment où le test pose le faux. Le conflit et le rechargement qui suivent effacent le faux (une page rechargée repart avec le vrai code).
- Non reproduit tel quel en local : **47 passages verts** (17 sur un cœur bridé, 30 sans bridage). Le diagnostic montre des rechargements du PC jusqu'à 0,5 s **avant** la pose : la marge est mince.
- **Reproduit par mutation** (hors dépôt : envoi du PC lancé juste avant la pose, réponse « conflit » attendue, fusion et rechargement non attendus) :
  - ancien test **ROUGE 3 / 3**, **exactement** les deux lignes de la CI ;
  - nouveau test **VERT 3 / 3**.
- **Correction (test seul)** :
  - `pret(S, PC)` juste avant la pose du faux : envoi fait, rechargement absorbé ;
  - la mise en place exige en plus que le faux soit **encore là** juste avant le retour du réseau (`stubAvantRetour`, nombre de chargements donné dans le détail).
  - Aucun contrôle retiré.

## 3. Suite P (« Ma journée », constat 1 de la relecture de #26) et suite X (icônes, constat 6)
- **P, certain (mutation exécutée)**. Avant, l'attente de l'écran « nx_journee » expirait dans un `catch` vide, et le contrôle comparait deux écrans lus de la même façon. Avec « Ma journée » cassée, les deux restaient sur « dash » et **le contrôle passait**.
  - Maintenant : l'attente rend l'écran attendu, l'écran observé, la durée et l'expiration, et écrit l'expiration dans le journal. Le contrôle exige « nx_journee » aux **deux** navigations.
  - Mutation M2 (bascule vers « Ma journée » retirée de `next-journee.js`, copie hors dépôt) : ancienne suite **138 / 0** (trou confirmé) ; nouvelle **137 / 1**, avec « ATTENTE EXPIRÉE… écran observé « dash » au bout de 15008 ms ».
  - Arbre normal : vert (§ 4).
  - **§ 1.5 d'OUTILLAGE-4 rectifié** : la phrase fausse est retirée, et un rectificatif daté explique pourquoi.
- **X, certain**. Le contrôle du cache d'installation exige maintenant aussi les icônes déclarées dans `manifest.json` (icônes de l'appli et de ses raccourcis : `icon-192.png`, `icon-512.png`).
  - Mutation M3 (`./icon-512.png` retirée de la liste de `sw.js`, copie hors dépôt) : ancienne suite **8 / 0** (trou confirmé) ; nouvelle **7 / 1**, « manquants : /icon-512.png ».

## 4. Preuves d'ensemble (journaux hors dépôt, dans la session)
### 4.1 Suite Q, 20 passages avant / après (`CP_SUITES=suiteQ-recette`, run-all, isolement réseau, Chromium 141, 4 cœurs)
| Version de la suite Q | Passages | Échecs | Durée de la suite |
|---|---:|---:|---|
| **avant** : `main` (`a8768bf`) | 20 | **0** | 447 à 467 s |
| après, version intermédiaire (`97d39da`, 10 a pas encore corrigée) | 3 | 1 (10 a « essai interrompu », § 1.4) | 419 à 455 s |
| **après** : version finale (`ff50a9a`) | 22 | **0** | 445 à 464 s |

- **Ce que ce tableau prouve, et ce qu'il ne prouve pas.** Les échecs de la CI sont rares : environ 1 passage sur plusieurs dizaines, sur des machines différentes. 20 passages n'en montrent aucun sur `main`. La comparaison « nombre d'échecs avant / après » ne départage donc pas, à elle seule. Les preuves rouge → vert sont les mutations, qui forcent le moment fautif (§ 1.3, § 1.4, § 2, § 3). Ce tableau montre que les corrections ne cassent rien et ne créent pas de nouvel échec, sur au moins 20 passages.
- **Sous charge** : 2 suites tournaient toujours en parallèle (boucle avant + boucle après, puis 2 copies « après »), parfois 3 avec les essais faketime ou la boucle de diagnostic. C'est le passage « 2 suites en parallèle » demandé.
- Le redémarrage de la machine de la session (vers 11 h) a interrompu les boucles. Elles ont repris là où elles s'étaient arrêtées ; aucun passage n'est compté deux fois.
- Journaux gardés hors dépôt (session), un dossier par passage.

### 4.2 faketime (samedi 19/12/2026, dimanche 20/12/2026, 05/01/2027), suites modifiées
`faketime "<date> 10:00:00" bash tests/run-all.sh` avec `CP_SUITES`, dans la copie de la branche (date vue par le rapport : celle demandée).

| Date vue par la machine | P | X | AE | Q |
|---|---|---|---|---|
| samedi 19/12/2026 | **138 / 0** | **8 / 0** | **26 / 0** | **64 / 0** |
| dimanche 20/12/2026 | **138 / 0** | **8 / 0** | **26 / 0** | **64 / 0** |
| mardi 05/01/2027 | **138 / 0** | **8 / 0** | **26 / 0** | **64 / 0** |

- Têtes testées : P, X et AE sur l'arbre de travail puis `97d39da` et `a53e4de`, dont les fichiers de ces trois suites sont identiques à ceux de la tête finale ; Q sur `ff50a9a` (version finale de Q) aux trois dates.
- Le passage du 20/12 a fini en code 1 à cause de l'étape `sql` : PostgreSQL local avait été arrêté par un redémarrage de la machine de la session. Relancé ensuite ; sans rapport avec ces suites.

### 4.3 Batterie complète (un passage, seule sur la machine)
- `bash tests/run-all.sh` sur `ff50a9a` (arbre propre), le 11/12/2026 vers 14 h, Playwright 1.56.1, Chromium 141.0.7390.37, PostgreSQL local relancé.
- Verdict : **COMPLET, RÉUSSI** (code 0) : **1 693 réussis, 0 échoué, 0 SKIP**, 5 non bloquants. Ce sont les 5 « À TRANCHER » connus de la suite Y (M3 C2, en attente de la comptable), jamais comptés comme réussis.
- Suites touchées : P 138 / 0, Q 64 / 0, X 8 / 0, AE 26 / 0 ; W 64 / 0 (golden des enveloppes inchangé) ; SQL 147 / 0. Rapport lu : rien d'autre que PASS.

## 5. Ce que je n'ai PAS fait (golden), et ce que changerait la correction
### 5.1 `tests/lib.mjs` — date réelle du jeu de données
- Constat (certain : code lu) : `SEED` (l. 74) prend `t = dISO(new Date())` **dans la page**.
  - Avec une horloge figée (suites Q, AE, AA), c'est la date figée.
  - **Sans horloge (suites B et X)**, c'est le vrai jour : la date de conclusion des devis des particuliers et la `datePlanif` des devis acceptés.
- Ce que changerait une correction (`t = __REF.jour`, ou horloge figée dans B et X) :
  - fichiers : `tests/lib.mjs`, éventuellement `tests/suiteB.mjs` et `tests/suiteX-mise-a-jour.mjs` ;
  - **golden : aucun d'après ma lecture** (Y, Z, W et U n'utilisent pas `SEED`).
  - **Écart avec le prompt**, qui dit que cela changerait des golden : je n'ai pas pu lire le constat de ChatGPT (§ 7). À vérifier par la relecture avant d'en faire une mission.
- **Rectificatif du 13/12/2026 (OUTILLAGE-6, d'après la relecture ChatGPT du 13/12, constat 7 ; certain : code lu)**. La phrase « Y, Z, W et U n'utilisent pas `SEED` » est **fausse pour Y** :
  - la suite Y (`tests/suiteY-golden-docs.mjs`) appelle `releverDocuments()` de `tests/golden/generer-documents.mjs`, qui ouvre `pageFigee({ horloge: HORLOGE })` puis exécute `p.evaluate(SEED)` : Y utilise donc `SEED`, **indirectement** ;
  - mais l'horloge de cette page est **déjà figée** à `HORLOGE` (`tests/golden/cas-calculs.mjs`, 20/10/2026 10:00 +02:00), la même constante que `REF` (`tests/lib.mjs` l. 9 : `REF.jour = HORLOGE.slice(0, 10)`). Dans Y, `dISO(new Date())` vaut déjà `REF.jour` (probable hors fuseaux extrêmes : `dISO` lit l'heure locale ; vrai de UTC−8 à UTC+14) ;
  - **une correction compatible** de la date de `SEED` (même date que l'horloge quand elle est figée, par exemple `window.__REF ? __REF.jour : dISO(new Date())`) ne change donc **aucun golden** ;
  - en revanche, remplacer la date par `__REF.jour` **tout court casserait le générateur** et la suite Y : `pageFigee()` (`tests/golden/page-figee.mjs`) n'injecte pas `window.__REF` (seule `page()` de `tests/lib.mjs`, l. 51, le fait), et `SEED` lèverait une erreur dans la page ;
  - **vérifié aussi par exécution** (13/12, copies hors dépôt de la branche OUTILLAGE-6, `CP_SUITES=suiteY-golden-docs`) : avec `(window.__REF && window.__REF.jour) || dISO(new Date())`, suite Y 21 / 0 et aucun fichier de `tests/golden/` modifié ; avec `__REF.jour` seul, la suite Y plante (`page.evaluate: ReferenceError: __REF is not defined`) ;
  - `tests/lib.mjs` n'est **pas** corrigé ici (OUTILLAGE-6 ne le touche pas) ; une future mission devra garder `SEED` utilisable dans les deux pages.
### 5.2 Compteur de la suite W (enveloppes)
- Constat (certain : recompté).
  - W1 cherche `window.<fonction> = function` avec une expression régulière en mode `g`, réutilisée d'un fichier à l'autre. Quand une couche contient la fonction, la position de recherche n'est pas remise à zéro, et la couche suivante est lue **à partir de cette position** : des enveloppes sont sautées.
  - Le golden actuel a figé ces erreurs : `go` **14** comptées pour **18** (oubliées : relance, signature, journee, einvoice ; 23 affectations `window.go=` toutes formes confondues) ; `compute` 2 pour 3 et `recalc` 2 pour 3 (oubliée : regime). Les autres fonctions ne bougent pas.
- Ce que changerait la correction :
  - fichier : `tests/suiteW-enveloppes.mjs` (une ligne) ;
  - golden : **`tests/golden/enveloppes.json`**, partie `statique` (`go`, `compute`, `recalc`) ;
  - les libellés « enveloppes de go : 18 (figé : 18) » changeraient aussi.
  - Régénération (`CP_GOLDEN_REGEN=1`) seulement avec ton accord (décision 3).

## 6. Fichiers, conflit avec #24, CI
- `git diff --stat origin/main` (tête finale) :
```
 .github/workflows/tests.yml      |   2 +-
 docs/OUTILLAGE-4-COMPTE-RENDU.md |   3 +-
 docs/OUTILLAGE-5-COMPTE-RENDU.md | (ce fichier, nouveau)
 tests/suiteAE-p3-fusion.mjs      |  12 ++-
 tests/suiteP-ameliorations.mjs   |  24 +++--
 tests/suiteQ-recette.mjs         |  26 ++++-
 tests/suiteX-mise-a-jour.mjs     |   8 +-
```
  Aucun fichier de l'appli (`index.html`, `sw.js`, `signer.html`, `next-*.js`, `vendor/`, `supabase/`), aucun golden.
- **#24 (`correctif/compte`, tête `031b6cc`)** : aucun fichier en commun ; `git merge-tree --write-tree origin/correctif/compte HEAD` → **aucun conflit** (code 0).
- CI (contrôle « batterie complète », rapport lu) :

| Tête | Événement | Run | Résultat |
|---|---|---|---|
| `97d39da` | push | 238 | annulé (push suivant, `cancel-in-progress`) |
| `a53e4de` | push | 239 | annulé (push suivant) |
| `ff50a9a` | push | 240 | **vert** : 1 689 réussis, 0 échoué, 2 SKIP connus, 5 non bloquants ; Q 64 / 0 en 442 s |
| `ff50a9a` | pull_request (#29) | 241 | **vert** : mêmes chiffres |
| tête finale (ce compte rendu) | push et pull_request | voir la demande de fusion | relancés par ce commit, qui ne touche que la documentation |
- Non touchés : `tests/banc-appareils.mjs`, `tests/LISEZMOI.md`, `tests/run-all.sh`, `tests/isolation/`, `tests/lib.mjs`, `tests/suiteW-enveloppes.mjs`, `docs/FILE-DES-MISSIONS.md` (#24 les touche ou le prompt l'interdit).

## 7. Ce qui n'a pas pu être vérifié, et écarts
- **Relecture ChatGPT de #26** : ni sur GitHub ni dans le dépôt, et pas d'outil Projects dans la session. J'ai suivi le résumé du prompt (constats 1 et 6) ; § 5.1 à confirmer.
- **Q7 et AE5 sur la CI** : je ne peux pas forcer leur échec sur la CI. Les preuves sont des mutations locales, qui reproduisent les signatures exactes.
- **Fenêtre de « Facturer »** : non mesurée sur un vrai téléphone ni au premier chargement sans cache.
- **Hôtes ajoutés à l'environnement « Climpilot »** (approuvés pendant la session, pour télécharger les artefacts de la CI) : `productionresultssa0.blob.core.windows.net` et `productionresultssa17.blob.core.windows.net`. Tu peux les retirer dans les réglages de l'environnement.
- **Nom de branche** : la consigne système de la session proposait `claude/jolly-einstein-lhah71`. J'ai suivi le prompt de la mission (`outillage/tests-stables-5`), comme OUTILLAGE-4.

## 8. Lignes à ajouter à `docs/FILE-DES-MISSIONS.md` (non modifié ici : #24 le touche)
- Section « Outillage » : `| OUTILLAGE-5 : Q10 a, Q10 d et AE5 stabilisés (cause trouvée), P « Ma journée » et X « icônes du manifeste » durcis, artefact CI par tentative ; défaut de l'appli trouvé (Q7, « Facturer » pendant le démarrage) | outillage/tests-stables-5 | fait le 11/12 (Opus 5.5), PR #29 en brouillon ; docs/OUTILLAGE-5-COMPTE-RENDU.md | relecture Fable 5.1 + ChatGPT, puis fusion par Gab |`
- Missions à créer (si Gab décide) :
  - `| CORRECTIF « Facturer pendant le démarrage » : pas de numéro local quand la facturation réelle est décidée (Q7) | à créer | défaut trouvé par OUTILLAGE-5 § 1.2 | décision de Gab |` ;
  - `| OUTILLAGE : compteur W (lastIndex) + golden enveloppes.json | à créer | OUTILLAGE-5 § 5.2 | accord de Gab pour la régénération |`.

## 9. Fichiers à faire relire par ChatGPT
1. `tests/suiteQ-recette.mjs` : partie 10 a (pose de l'observateur, l. 769 à 774) et partie 10 d (pause de l'horloge, l. 842 à 868).
2. `tests/suiteAE-p3-fusion.mjs` : partie 2, AE5 (vers les l. 115 à 135).
3. `tests/suiteP-ameliorations.mjs` : bloc « raccourcis » (vers les l. 591 à 611).
4. `tests/suiteX-mise-a-jour.mjs` : icônes du manifeste (vers les l. 49 à 56).
5. `.github/workflows/tests.yml` : nom de l'artefact (l. 127).
6. `docs/OUTILLAGE-4-COMPTE-RENDU.md` : rectificatif du § 1.5.
7. `docs/OUTILLAGE-5-COMPTE-RENDU.md` : ce compte rendu, surtout le § 1.2 (défaut de l'appli) et le § 5 (compteur W, date de `SEED`).
