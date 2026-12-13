# ClimPilot — Mission OUTILLAGE-6 : compteur de la suite W (enveloppes) — compte rendu

> Rédigé le 12/12/2026, **repris le 13/12/2026** (nouveau prompt, après la fusion de #29) par Claude (Opus 5.5), **exécutant** de la mission. Tests et documentation seulement : **aucun fichier de l'appli**.
> Accords écrits de Gab du 12/12 et du 13/12/2026 (en tête des prompts) : régénération de `tests/golden/enveloppes.json`, partie « statique » seulement (`go`, `compute`, `recalc`). Aucune autre régénération.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. Tout le compte rendu est aussi dans le message final.
> Tout est **sur une branche** : `outillage/compteur-w-6` (demande de fusion **#30**, en brouillon). Rien n'est en ligne (main), rien sur TEST.

## Ce que Gab décide / fait (dans l'ordre)
0. **Reprise du 13/12** : la branche et la demande de fusion #30 existaient déjà (12/12). Les refaire depuis `main` aurait demandé un push forcé (interdit) : j'ai **fusionné `origin/main` (avec #29) dans la branche** (`124848a`), puis tout rejoué sur le nouveau `main` (§ 2.0). Même résultat qu'hier.
1. **Fait ici** : le compteur de la suite W oubliait des enveloppes. Corrigé (1 ligne de test), golden régénéré avec ton accord : `go` 14 → **18**, `compute` 2 → **3**, `recalc` 2 → **3**. Rien d'autre n'a bougé dans le golden.
   - **À confirmer par toi** : la suite AB (contrôle AB12) fige l'empreinte de chaque golden pour repérer une régénération non voulue. J'ai remplacé **la seule empreinte d'`enveloppes.json`** (1 ligne de `tests/suiteAB-securite.mjs`), sinon la batterie reste rouge. C'est la suite directe de ta régénération ; si tu préfères qu'on en parle avant, ne fusionne pas (§ 2.4).
2. **Rien ne change dans l'appli** : le nombre réel d'enveloppes était déjà 18 / 3 / 3 ; seul le comptage du test était faux.
3. **Ton geste** : relecture par **Fable 5.1** (`relecture-p10`) et par ChatGPT (fichiers en fin de compte rendu), puis fusion.
4. **Ordre de fusion** : cette branche ne touche aucun fichier de #24 (COMPTE) ni de #29 (OUTILLAGE-5), aucun conflit. Avec le compteur corrigé, le code de #24 donne le même golden (vérifié, § 2.5) : l'ordre de fusion est libre.
5. **Documentation** : § 5.1 d'OUTILLAGE-5 rectifié (daté du 13/12, § 9 ici) : la suite Y utilise bien `SEED`, mais une correction compatible de sa date ne change aucun golden ; `__REF.jour` seul casserait la suite Y (vérifié par exécution). `tests/lib.mjs` n'est pas touché.
6. **CORRECTIF-Q7 n'est pas lancé** : il attend la fusion de #24 (COMPTE) **et** de cette branche. Les deux sont des gestes à toi.
7. **Pas de faille, pas de montant, pas de golden Y ou Z touché.**
8. Résultats du 13/12 : preuve rouge sur `main` (`40efda3`), verte sur la branche ; batterie locale 1 693 / 0 ; CI : § 5.

---

## 1. Constat (certain : code lu, recompté à la main)

### 1.1 Le défaut
- W1 (`tests/suiteW-enveloppes.mjs`, l. 25-26) cherche `window.<fonction> = function` dans chaque couche avec **une seule** expression régulière en mode `g`.
- En mode `g`, `test()` reprend la recherche à `lastIndex`. L'ancien code ne remettait `lastIndex` à zéro **que si la recherche échouait** (`re.test(...) || (re.lastIndex = 0, false)`).
- Après une couche qui contient la fonction, la couche suivante est donc lue **à partir de la position du match précédent**. Si son propre `window.go = function` est plus haut dans le fichier, il est sauté, puis `lastIndex` repart à zéro. D'où des « trous » juste après une couche trouvée.

### 1.2 Recomptage indépendant (grep, 44 couches chargées par `index.html`)
Commande : pour chaque couche listée dans `index.html` (`type="text/x-climpilot"`), `grep -qE "window\.<fn>\s*=\s*function"`.

| Fonction | Golden (ancien) | Recomptage | Couches (dans l'ordre de chargement) |
|---|---|---|---|
| `go` | 14 | **18** | addons, regime, statut, activite, **relance**, commande, assistant, **signature**, cerfa, **journee**, devis2, mod-entretien, adresse, avoir, **einvoice**, superpdp, emission, objectifs |
| `compute` | 2 | **3** | addons, **regime**, devis2 |
| `recalc` | 2 | **3** | addons, **regime**, devis2 |
| `updateBadges` | 4 | 4 | addons, relance, avoir, objectifs |
| `renderDash` | 3 | 3 | addons, statut, objectifs |
| `showStep` | 2 | 2 | addons, statut |
| `formToDevis` | 2 | 2 | addons, devis2 |
| `loadDevisToForm` | 2 | 2 | addons, devis2 |
| `saveDevis` | 2 | 2 | addons, devis2 |
| `migrate` | 1 | 1 | statut |
| `renderPlanning` | 3 | 3 | addons, adresse, planning |
| `openFlu` | 2 | 2 | cerfa, flu-guide |
| `saveFlu` | 2 | 2 | cerfa, flu-guide |
| `nextFacNum` | 1 | 1 | emission |
| `renderList` | 1 | 1 | statut |
| `printDevis` | 1 | 1 | devis2 |
| `openDevis` | 1 | 1 | devis2 |

En gras : les couches oubliées par l'ancien compteur. Résultat identique au § 5.2 d'OUTILLAGE-5 (sur `main` depuis la fusion de #29, le 13/12), confirmé par la relecture ChatGPT du 13/12. Recomptage refait le 13/12 sur la branche fusionnée avec `main` : identique.

### 1.3 Ce que W1 compte, et ce qu'il ne compte pas (certain : grep)
W1 compte des **couches** (une couche = 1, même si elle enveloppe deux fois), et seulement la forme `window.X = function`. Pour information, sans rien changer à la suite :
- `go` : 18 couches, **19** affectations `window.go = function` (2 dans `next-devis2.js`), et **23** affectations `window.go =` toutes formes (4 de plus, sous une autre forme : `next-fiabilite.js`, `next-particuliers.js`, `next-taux.js`, `next-documents.js`). C'est le « 23 » d'OUTILLAGE-5.
- `compute` : 3 couches ; une 4e affectation d'une autre forme dans `next-mobile.js`.
- `recalc` : 3 couches, aucune autre forme.
- Ces formes non comptées ne sont **pas** un défaut de cette mission (le prompt limite la correction à `lastIndex`). Élargir le motif changerait encore le golden : ce serait une décision à part (probable : utile pour la mission P4 sur les enveloppes).

### 1.4 Couches
`index.html` déclare **44** couches `next-*.js` (45 fichiers `next-*.js` au total : `next-store.js` est le chargeur, il n'est pas dans la liste). Le « 45 couches » de `CLAUDE.md` compte probablement `next-store.js` (probable).

## 2. Test rouge, correction, test vert

### 2.0 Reprise du 13/12 (certain : exécuté)
- `git fetch --prune origin` : `main` = `40efda3` (fusion de #29). Branches ouvertes : #24 (`correctif/compte`) et #30 (celle-ci). #24 ne touche ni `tests/suiteW-enveloppes.mjs` ni `tests/golden/enveloppes.json` (`git diff --stat origin/main...origin/correctif/compte` : seulement `docs/FILE-DES-MISSIONS.md`). #29 ne les touchait pas non plus.
- `git merge origin/main` dans la branche (`124848a`), sans conflit ni réécriture.
- Preuve ROUGE refaite sur `40efda3` : même sortie qu'au § 2.1 (3 écarts, code 1). Preuve VERTE sur `124848a` : 0 écart.
- Régénération refaite (`CP_GOLDEN_REGEN=1`) sur le code fusionné : `enveloppes.json` **identique octet pour octet** (sha256 `b5d83e54…d184`, aucun diff).
- Incident d'environnement : le premier passage du 13/12 a vu 6 échecs SQL ; PostgreSQL local n'était plus démarré (machine relancée dans la nuit). Relancé par `bash ~/climpilot-pg.sh` ; la batterie complète a ensuite été jouée (§ 4).

### 2.1 Preuve ROUGE sur `main` (`8da67c0`) — journal hors dépôt
Script de preuve (hors dépôt, dans la session) : il extrait le bloc W1 **tel qu'il est écrit** dans `tests/suiteW-enveloppes.mjs`, l'exécute, et compare son résultat à un recomptage indépendant (une expression neuve, sans `g`, par couche).
```
FAIL  go : W1 14, recomptage 18 — oubliées par W1 : relance, signature, journee, einvoice
FAIL  compute : W1 2, recomptage 3 — oubliées par W1 : regime
FAIL  recalc : W1 2, recomptage 3 — oubliées par W1 : regime
PASS  updateBadges : W1 4, recomptage 4
… (13 autres PASS)
44 couches ; 3 fonction(s) en écart        → code 1
```

### 2.2 Correction (une ligne, `tests/suiteW-enveloppes.mjs` l. 26)
```diff
-  nouveau.statique[fn] = couches.filter((f) => re.test(sources[f]) || (re.lastIndex = 0, false)).map(…);
+  nouveau.statique[fn] = couches.filter((f) => (re.lastIndex = 0, re.test(sources[f]))).map(…); /* lastIndex remis à zéro AVANT chaque fichier (OUTILLAGE-6) */
```
Rien d'autre dans la suite.

### 2.3 Vert
- Même script de preuve sur la branche : **0 écart** sur les 17 fonctions (code 0).
- Suite W **avant** régénération, code corrigé : 61 réussis, **3 échecs**, exactement les trois attendus : « enveloppes de go : 18 (figé : 14) ; compute : 3 (figé : 2) ; recalc : 3 (figé : 2) ».
- Suite W **après** régénération : **64 réussis, 0 échec** (`CP_SUITES=suiteW-enveloppes`, code 3 = passage partiel normal).

### 2.4 Empreinte du golden dans AB12 (certain : batterie lue)
- La première batterie complète (§ 4) a échoué sur AB12 : « Références golden … 20 fichiers identiques à ceux de main (aucune régénération sur cette branche) », détail `enveloppes.json`. C'est **voulu** : AB12 est un garde-fou contre une régénération non annoncée.
- Correction : `tests/suiteAB-securite.mjs` l. 587, empreinte sha256 d'`enveloppes.json` `3595c295…888e` (celle de `main`) → `b5d83e54…d184` (le nouveau golden). Les 19 autres empreintes (Y, Z, U) ne changent pas.
- Après : suite AB **86 / 0**.

### 2.5 Compatibilité avec #24 (COMPTE, `correctif/compte`) — certain
Compteur corrigé appliqué au code de `origin/correctif/compte` : 44 couches, **0 écart** avec le nouveau golden `statique`. #24 ne modifie ni `tests/suiteW-enveloppes.mjs` ni `tests/golden/enveloppes.json`. Les parties W2 et W3 n'ont pas été rejouées sur #24 (hors périmètre : cette branche ne les change pas).
`git merge-tree --write-tree` de cette branche avec `origin/correctif/compte` (#24) puis avec `origin/outillage/tests-stables-5` (#29) : **aucun conflit** (code 0 dans les deux cas). Ni #24 ni #29 ne touchent `tests/suiteAB-securite.mjs` ni `tests/golden/`.

## 3. Golden `tests/golden/enveloppes.json` : avant / après
Régénéré par `CP_GOLDEN_REGEN=1 CP_SUITES=suiteW-enveloppes bash tests/run-all.sh`. Comparaison clé par clé des trois parties (`statique`, `doubleExecution`, `couche404`) : **seules `statique.go`, `statique.compute` et `statique.recalc` ont changé**. `doubleExecution` (44 couches) et `couche404` (2 couches) sont identiques octet pour octet.

| Clé | AVANT | APRÈS |
|---|---|---|
| `statique.go` | addons, regime, statut, activite, commande, assistant, cerfa, devis2, mod-entretien, adresse, avoir, superpdp, emission, objectifs (14) | addons, regime, statut, activite, **relance**, commande, assistant, **signature**, cerfa, **journee**, devis2, mod-entretien, adresse, avoir, **einvoice**, superpdp, emission, objectifs (18) |
| `statique.compute` | addons, devis2 (2) | addons, **regime**, devis2 (3) |
| `statique.recalc` | addons, devis2 (2) | addons, **regime**, devis2 (3) |

`git diff --stat` du golden : 6 lignes ajoutées, 0 supprimée.

## 4. Batterie complète (locale)
- **1er passage** (contenu de `511aa86`, avant la mise à jour d'AB12) : **1 690 réussis, 3 échoués**, 0 SKIP, 5 non bloquants (les « À TRANCHER » connus de Y).
  - AB12 (1 échec) : l'empreinte d'`enveloppes.json`, attendue (§ 2.4).
  - Suite Q (2 échecs) : « PC resté ouvert, revenu au premier plan… » (`{"note":"Vu sur le téléphone","v":"nx_journee"}`) et « Conflit pendant une saisie… ». **Sans lien avec cette branche (certain)** : Q ne lit ni `suiteW-enveloppes.mjs` ni `enveloppes.json`. Le symptôme (la vue revient à « Ma journée ») ressemble à l'instabilité de Q traitée par #29 (OUTILLAGE-5), pas encore fusionnée (probable).
- **Contrôles rejoués un par un** (`ea01354`) : AB 86 / 0 ; Q **64 / 0 deux fois de suite** ; W 64 / 0 sous faketime au samedi 19/12/2026, au dimanche 20/12/2026 et au 05/01/2027 (date lue dans chaque rapport).
- **3e passage complet, 13/12** (arbre de `124848a`, `main` fusionné ; le rapport affiche `b446f50`, qui n'ajoute que le rectificatif d'OUTILLAGE-5) : **COMPLET, RÉUSSI — 1 693 réussis, 0 échoué, 0 SKIP**, 5 non bloquants (« À TRANCHER » de Y). Q 64 / 0, W 64 / 0, Y 21 / 0, AB 86 / 0.
- **2e passage complet, 12/12** (arbre de `ea01354` ; le rapport affiche `0e118d3`, qui n'ajoute que ce compte rendu) : **COMPLET, RÉUSSI — 1 693 réussis, 0 échoué, 0 SKIP**, 5 non bloquants (les « À TRANCHER » connus de Y). Q 64 / 0, W 64 / 0, AB 86 / 0.

## 5. CI
Contrôle « batterie complète », rapport lu (`gh api …/commits/<sha>/check-runs`).

| Tête | Événement | Run | Résultat |
|---|---|---|---|
| `511aa86` | push / pull_request (#30) | 245 / 246 | annulés (push suivant) ; auraient échoué sur AB12 (§ 2.4) |
| `ea01354` | push | 247 | **vert** : 1 689 réussis, 0 échoué, 2 SKIP connus, 5 non bloquants ; Q 64 / 0, W 64 / 0, AB 86 / 0 |
| `ea01354` | pull_request (#30) | 248 | **vert** |
| `1926e05` | push / pull_request | 251 / 252 | **verts** : 1 689 réussis, 0 échoué, 2 SKIP connus (12/12) |
| `b446f50` (`main` fusionné, 13/12) | pull_request (#30) | 255 | **vert** |
| tête finale | push et pull_request | voir #30 | commits qui ne touchent que la documentation |

## 6. `git diff --stat origin/main`
```
 docs/OUTILLAGE-5-COMPTE-RENDU.md |   7 +   (rectificatif daté du § 5.1)
 docs/OUTILLAGE-6-COMPTE-RENDU.md | (ce fichier, nouveau)
 tests/golden/enveloppes.json     |   6 ++
 tests/suiteAB-securite.mjs       |   2 +-
 tests/suiteW-enveloppes.mjs      |   2 +-
```

Aucun fichier de l'appli (`index.html`, `sw.js`, `signer.html`, `next-*.js`, `vendor/`, `supabase/`), donc pas de changement de cache (`const C=`) ni de version. Aucun golden Y, Z, U touché.

## 7. Ce qui n'a pas pu être vérifié, et écarts
- **Outil Projects absent** : copie `claude/ClimPilot-OUTILLAGE-6-compte-rendu.md` dans le Project non faite. À faire par Gab ou une session qui a l'outil.
- **Branche non refaite depuis `main`** le 13/12 (elle existait avec #30) : `main` y est fusionné, sans push forcé (§ 2.0).
- **Nom de branche** : la consigne système de la session proposait `claude/modest-sagan-nljfv7`. J'ai suivi le prompt de la mission (`outillage/compteur-w-6`), comme OUTILLAGE-4 et 5.
- **`docs/FILE-DES-MISSIONS.md` non modifié** : #24 le touche (§ 8).
- **Contrôle permanent « W1 = recomptage »** : non ajouté à la suite (le prompt limite la correction à une ligne). Le script de preuve est resté hors dépôt. Idée, si tu la veux plus tard : un contrôle de W qui recompte chaque couche avec une expression neuve.

## 8. Lignes à ajouter à `docs/FILE-DES-MISSIONS.md` (non modifié ici : #24 le touche)
- Section « Outillage » : `| OUTILLAGE-6 : compteur de la suite W (lastIndex), golden enveloppes.json régénéré (statique : go 14 → 18, compute 2 → 3, recalc 2 → 3 ; accord écrit de Gab du 12/12) | outillage/compteur-w-6 | fait le 12/12, repris le 13/12 après #29 (Opus 5.5), PR #30 en brouillon ; rectificatif du § 5.1 d'OUTILLAGE-5 ; docs/OUTILLAGE-6-COMPTE-RENDU.md | relecture Fable 5.1 + ChatGPT, puis fusion par Gab |`
- Ligne suivante : `| CORRECTIF-Q7 : « Facturer » pendant le démarrage | correctif/q7-facturer-demarrage | prompt prêt (12/12) ; attend la fusion de #24 (COMPTE) et d'OUTILLAGE-6 | lancement d'une session Claude Code | Gab |`

## 9. Rectificatif du § 5.1 d'OUTILLAGE-5 (13/12/2026, constat 7 de la relecture ChatGPT)
- **Certain (code lu)** : `tests/suiteY-golden-docs.mjs` → `releverDocuments()` (`tests/golden/generer-documents.mjs`) → `pageFigee({ horloge: HORLOGE })` puis `p.evaluate(SEED)`. Y utilise donc `SEED`, indirectement, avec une horloge figée à `HORLOGE` (20/10/2026), la même constante que `REF` (`tests/lib.mjs` l. 3 et 9).
- **Certain (code lu)** : `pageFigee()` (`tests/golden/page-figee.mjs`) n'injecte pas `window.__REF` ; seule `page()` de `tests/lib.mjs` (l. 51) le fait.
- **Certain (exécuté, copies hors dépôt)** : date de `SEED` = `(window.__REF && window.__REF.jour) || dISO(new Date())` → suite Y 21 / 0, aucun golden modifié ; date = `__REF.jour` seul → suite Y plante (`ReferenceError: __REF is not defined`).
- **Probable** : l'égalité des dates dans Y tient pour un fuseau entre UTC−8 et UTC+14 (`dISO` lit l'heure locale ; `HORLOGE` = 08:00 UTC).
- Écrit dans `docs/OUTILLAGE-5-COMPTE-RENDU.md` § 5.1, sous la phrase d'origine (gardée, pour l'historique). `tests/lib.mjs` **non modifié**.

## 10. Fichiers à faire relire par ChatGPT
1. `tests/suiteW-enveloppes.mjs` : l. 25-26 (la ligne corrigée).
2. `tests/suiteAB-securite.mjs` : l. 587 (empreinte d'`enveloppes.json`, seule changée).
3. `tests/golden/enveloppes.json` : partie `statique`, clés `go`, `compute`, `recalc`.
4. `docs/OUTILLAGE-5-COMPTE-RENDU.md` : § 5.1, le rectificatif du 13/12.
5. `docs/OUTILLAGE-6-COMPTE-RENDU.md` : ce compte rendu (surtout § 1.2, § 2.0, § 3 et § 9).
