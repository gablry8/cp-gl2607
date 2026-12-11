# ClimPilot — Mission OUTILLAGE-5 : échecs aléatoires des suites Q et AE, trous des suites P et X, artefact par tentative — compte rendu

> Rédigé le 11/12/2026 par Claude (Opus 5.5), **exécutant** de la mission. Tests et CI seulement : **aucun fichier de l'appli, aucun golden**.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite, et la relecture ChatGPT de #26 n'a pas pu être lue (§ 7). Tout le compte rendu est aussi dans le message final.
> Tout est **sur une branche** : `outillage/tests-stables-5` (demande de fusion en brouillon). Rien n'est en ligne (main), rien sur TEST.

## Ce que Gab décide / fait (dans l'ordre)
1. **Décision (vrai défaut de l'appli trouvé, non corrigé)** : pendant les 0,3 à 3 s où les derniers modules se chargent, « Facturer » numérote la facture **sur l'appareil, sans le serveur**. Je l'ai prouvé par l'écran seul, réseau lent (§ 1.2). C'est la cause de l'échec « Avoir PARTIEL ». **Ouvrir une mission de correction de l'appli ?** (mon avis : oui, priorité moyenne).
2. **Décision** : en attendant, le contrôle Q7 « Avoir PARTIEL » **n'est pas modifié** : il échouera encore rarement sur la CI, et c'est un vrai signal. Faut-il plutôt le faire attendre la fin du démarrage (plus d'échec, mais le défaut n'est plus vu par ce test) ? Mon avis : non, attendre la correction.
3. **Décision** : le compteur de la suite W oublie des enveloppes (14 comptées sur 18 pour `go`), § 5.2. Le corriger change `tests/golden/enveloppes.json` : accord à donner, ou non, pour une petite mission.
4. **Fait ici (tests seulement)** : Q10 d « Filtre et recherche » et AE5 corrigés (cause reproduite, rouge → vert), P « Ma journée » et X « icônes du manifeste » durcis (mutation : l'ancien passait, le nouveau échoue), artefact CI par tentative.
5. **Ton geste** : relecture par **Fable 5.1** (`relecture-p10`) et par ChatGPT (fichiers en fin de message), puis fusion. **Pas de conflit avec #24** (`correctif/compte`), vérifié (§ 6).
6. **Ton geste (facultatif)** : j'ai ajouté deux hôtes à l'environnement « Climpilot » pour télécharger les artefacts de la CI (§ 7). Tu peux les retirer.
7. Résultats : 20 passages avant / 20 après de la suite Q, faketime, batterie, CI : § 4 et § 6.

---

## 1. Suite Q (priorité)

### 1.1 Les échecs de la CI (certain : journaux et artefacts lus)
| Run (événement, tête) | Tentative | Contrôle en échec | Détail |
|---|---|---|---|
| 214 (push, `441c02f`, #26) | 2 | Filtre et recherche touchés sur le PC (Interventions)… | artefact **perdu** : les tentatives suivantes l'ont écrasé (même nom) → point 4 de la mission |
| 214 (push, `441c02f`, #26) | 3 | Avoir PARTIEL fait sur le PC… | `{"fX":"F-2027-001","avoir":"AV-2027-001","tX":"F-2027-001","docs":["AV-2027-001","F-2027-001","F-2027-002"]}` |
| 230 (pull_request, `73ca49d`, #28) | 1 | Filtre et recherche… | `{"note":"Pendant le filtre","v":"nx_journee","recharges":1}` |
| batterie locale de FACT-0 | — | Écritures pendant une synchro — essai interrompu | `page.evaluate: Execution context was destroyed…` (aucun journal gardé) |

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

### 1.4 « Écritures pendant une synchro — essai interrompu » — **hypothèse**, rien de modifié
- Aucun journal de cet échec n'existe : seul le message est connu.
- Hypothèse : une lecture de page brute (`PC10.p.evaluate`, sans reprise après rechargement) tombe pendant un rechargement lancé par la vérification de chaque minute, juste après un saut d'horloge. C'est le même mécanisme qu'en 1.3.
- Lignes candidates : le « focus » qui suit `fastForward` en 10 a et en 10 d.
- Non reproduit : 14 passages des parties 7 et 10 sur un cœur occupé, plus les boucles du § 4. **Pas de correction sans preuve rouge** (règle 3). À reprendre s'il revient : avec l'artefact par tentative (point 4), son journal sera gardé.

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
  - **§ 1.5 d'OUTILLAGE-4 rectifié**, la phrase fausse est barrée par un rectificatif daté.
- **X, certain**. Le contrôle du cache d'installation exige maintenant aussi les icônes déclarées dans `manifest.json` (icônes de l'appli et de ses raccourcis : `icon-192.png`, `icon-512.png`).
  - Mutation M3 (`./icon-512.png` retirée de la liste de `sw.js`, copie hors dépôt) : ancienne suite **8 / 0** (trou confirmé) ; nouvelle **7 / 1**, « manquants : /icon-512.png ».

## 4. Preuves d'ensemble (journaux hors dépôt, dans la session)
### 4.1 Suite Q, 20 passages avant / après (`CP_SUITES=suiteQ-recette`, run-all, isolement réseau)
À COMPLÉTER

Les deux boucles tournaient **en même temps**, avec en plus les essais faketime : c'est aussi le passage « sous charge, 2 suites en parallèle » demandé.

### 4.2 faketime (samedi 19/12/2026, dimanche 20/12/2026, 05/01/2027), suites modifiées
À COMPLÉTER

### 4.3 Batterie complète (un passage)
À COMPLÉTER

## 5. Ce que je n'ai PAS fait (golden), et ce que changerait la correction
### 5.1 `tests/lib.mjs` — date réelle du jeu de données
- Constat (certain : code lu) : `SEED` (l. 74) prend `t = dISO(new Date())` **dans la page**.
  - Avec une horloge figée (suites Q, AE, AA), c'est la date figée.
  - **Sans horloge (suites B et X)**, c'est le vrai jour : la date de conclusion des devis des particuliers et la `datePlanif` des devis acceptés.
- Ce que changerait une correction (`t = __REF.jour`, ou horloge figée dans B et X) :
  - fichiers : `tests/lib.mjs`, éventuellement `tests/suiteB.mjs` et `tests/suiteX-mise-a-jour.mjs` ;
  - **golden : aucun d'après ma lecture** (Y, Z, W et U n'utilisent pas `SEED`).
  - **Écart avec le prompt**, qui dit que cela changerait des golden : je n'ai pas pu lire le constat de ChatGPT (§ 7). À vérifier par la relecture avant d'en faire une mission.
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
- `git diff --stat origin/main` (à la tête finale) : À COMPLÉTER
- **#24 (`correctif/compte`, tête `031b6cc`)** : aucun fichier en commun ; `git merge-tree --write-tree origin/correctif/compte HEAD` → **aucun conflit** (code 0).
- CI : À COMPLÉTER
- Non touchés : `tests/banc-appareils.mjs`, `tests/LISEZMOI.md`, `tests/run-all.sh`, `tests/isolation/`, `tests/lib.mjs`, `tests/suiteW-enveloppes.mjs`, `docs/FILE-DES-MISSIONS.md` (#24 les touche ou le prompt l'interdit).

## 7. Ce qui n'a pas pu être vérifié, et écarts
- **Relecture ChatGPT de #26** : ni sur GitHub ni dans le dépôt, et pas d'outil Projects dans la session. J'ai suivi le résumé du prompt (constats 1 et 6) ; § 5.1 à confirmer.
- **Q7 et AE5 sur la CI** : je ne peux pas forcer leur échec sur la CI. Les preuves sont des mutations locales, qui reproduisent les signatures exactes.
- **Fenêtre de « Facturer »** : non mesurée sur un vrai téléphone ni au premier chargement sans cache.
- **Hôtes ajoutés à l'environnement « Climpilot »** (approuvés pendant la session, pour télécharger les artefacts de la CI) : `productionresultssa0.blob.core.windows.net` et `productionresultssa17.blob.core.windows.net`. Tu peux les retirer dans les réglages de l'environnement.
- **Nom de branche** : la consigne système de la session proposait `claude/jolly-einstein-lhah71`. J'ai suivi le prompt de la mission (`outillage/tests-stables-5`), comme OUTILLAGE-4.

## 8. Lignes à ajouter à `docs/FILE-DES-MISSIONS.md` (non modifié ici : #24 le touche)
- Section « Outillage » : `| OUTILLAGE-5 : Q10 d et AE5 stabilisés (cause reproduite), P « Ma journée » et X « icônes du manifeste » durcis, artefact CI par tentative | outillage/tests-stables-5 | fait le 11/12 (Opus 5.5), demande de fusion en brouillon ; docs/OUTILLAGE-5-COMPTE-RENDU.md | relecture Fable 5.1 + ChatGPT, puis fusion par Gab |`
- Missions à créer (si Gab décide) :
  - `| CORRECTIF « Facturer pendant le démarrage » : pas de numéro local quand la facturation réelle est décidée (Q7) | à créer | défaut trouvé par OUTILLAGE-5 § 1.2 | décision de Gab |` ;
  - `| OUTILLAGE : compteur W (lastIndex) + golden enveloppes.json | à créer | OUTILLAGE-5 § 5.2 | accord de Gab pour la régénération |`.
