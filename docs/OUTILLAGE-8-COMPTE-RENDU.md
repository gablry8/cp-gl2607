# ClimPilot — Mission OUTILLAGE-8 : batterie WebKit (moteur de Safari), à titre indicatif — compte rendu

> Rédigé le 20/12/2026 par Claude (Opus 5.5), **exécutant** de la mission. **Tests, CI et documentation seulement** : aucun fichier de l'appli, aucun golden, aucun déploiement, aucune écriture Supabase.
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-OUTILLAGE-8-compte-rendu.md` n'est pas faite ; tout le compte rendu est dans le message final.
> Tout est **sur une branche** : `outillage/webkit-8`, demande de fusion [#32](https://github.com/gablry8/cp-gl2607/pull/32) **en brouillon**. Rien en ligne (main), rien sur TEST.
> **Corrigé le 20/12/2026 après la relecture ChatGPT de #32** : dernière section (« Corrections après la relecture ChatGPT du 20/12 ») ; elle fait foi pour le classement, les codes de sortie, l'état « en ligne » et les nombres du passage WebKit.
> **Rien n'a été vu sur un vrai iPhone.** Le WebKit de Playwright (26.0, build 2215, sous Linux) n'est pas le Safari d'iOS : un rouge « appli » est une alerte à vérifier sur l'appareil.

## Ce que Gab décide / fait (dans l'ordre)
1. **Rien ne change pour « batterie complète »** : mêmes nombres avant et après, étape par étape (en session 1 693 / 0 / 0 SKIP / 5 non bloquants ; en CI 1 689 / 0 / 2 SKIP connus / 5, comme `main`). Job CI inchangé (diff § 6).
2. **Un défaut Safari probable trouvé** : sur téléphone, la fenêtre « Mon relevé bancaire » déborde de 50 px de côté quand la liste « facture » a un long libellé (§ 4). **Essai iPhone de 3 min (§ 4.3)**, puis **ta décision** : l'ajouter à la petite mission de code CORRECTIF-MENU (même passage, un seul `const C=`) — diff proposé, non appliqué.
3. **Ne rends PAS bloquants** « webkit (indicatif) » ni « rapport — webkit (indicatif) » dans la protection de `main` (rien à faire : ils ne le sont pas).
4. **Ta décision plus tard** (dans 4 semaines, § 10) : rendre bloquantes Z, Y, U et V en WebKit (calculs et documents identiques dans le moteur de Safari) ; rien d'autre.
5. **Après la fusion de #24** : petite mission OUTILLAGE-8 bis (1 ligne dans `tests/banc-appareils.mjs`, § 5.2) pour remettre la suite AA en WebKit.
6. **Relecture** : ChatGPT (fichiers § 13), puis Fable 5.1 (`relecture-p10`), puis fusion de #32. **Aucun conflit** avec #24 ni #31 : ordre de fusion libre.
7. **Coût** : le job WebKit dure ≈ 20 min, en parallèle de « batterie complète » (qui reste ≈ 27 min) : il ne retarde rien.
8. **Ajouter les lignes du § 12** à `docs/FILE-DES-MISSIONS.md` et `tests/LISEZMOI.md` (non modifiés ici : #24 les touche).

---

## 1. Inventaire : ce qui, dans le banc, ne marche qu'avec Chromium (fait avant tout code)
Source de la documentation : le texte de l'API de **Playwright 1.56.1**, livré avec le paquet installé (`playwright-core/types/types.d.ts`, numéros de ligne ci-dessous ; c'est le texte publié sur playwright.dev/docs/api, **probable**, non comparé en ligne) et, pour la variable d'environnement, le code de Playwright 1.56.1 lui-même.

| # | Point du banc | Où | Ce que dit Playwright 1.56 | En WebKit | Certitude |
|---|---|---|---|---|---|
| 1 | `channel: 'chromium'` et options en ligne de commande (`--proxy-server`, `--host-resolver-rules`, `--disable-*`) | `tests/env.mjs` l. 58-61 (sur main) | `args` : « The list of Chromium flags » (l. 14781) ; `channel` : distributions Chromium/Chrome/Edge (l. 14805-14817) ; `proxy` : « Network proxy settings », pour tous les navigateurs (l. 15075) | Même mandataire « refus » posé par l'option `proxy`, boucle locale exemptée (`bypass`). Mesuré : une requête vers `x.supabase.co` arrive au mandataire (`CONNECT x.supabase.co:443`), est refusée et notée ; l'autotest d'isolation en WebKit passe ses contrôles réseau | **certain** (mesuré) |
| 2 | Session CDP `Network.emulateNetworkConditions` (état « en ligne » dans l'espace isolé) | `tests/env.mjs` l. 77-78 (sur main) | « CDP sessions are only supported on Chromium-based browsers » (l. 9013, 9653) | Mesuré dans `unshare -n` : `navigator.onLine` = **false**, et `ctx.setOffline(false)` n'y change rien. Contourné : seule la lecture de `navigator.onLine` est remplacée dans les pages de test (« en ligne », sauf après `setOffline(true)`, qui garde son vrai effet et envoie `offline` / `online`) | **certain** (mesuré avant / après) |
| 3 | Routes de **contexte** qui voient les requêtes du service worker, grâce à `PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1` | `tests/lib.mjs` l. 10-26 (sur main), `tests/run-all.sh` l. 35 | `route` « will not intercept requests intercepted by Service Worker … We recommend disabling Service Workers … `serviceWorkers: 'block'` » (l. 9030-9040) ; `request.serviceWorker()` « is Chromium only » (l. 20540) ; la variable n'est lue que dans `lib/server/chromium/crServiceWorker.js` (lu) | Service worker **bloqué** en WebKit (`serviceWorkers: 'block'`, l. 10035-10041), sauf pour l'autotest d'isolation (`CP_WEBKIT_SW=allow`). Chaque chargement passe alors par le réseau de la page, que les routes voient | **certain** (doc + code lu) ; effet : **service worker bloqué dans les suites WebKit, autorisé seulement dans l'autotest d'isolation ; cache, mise à jour et hors ligne de la PWA : Chromium seulement** |
| 4 | Événements et liste des service workers (`ctx.on('serviceworker')`, `ctx.serviceWorkers()`, `r.serviceWorker()`) | `tests/suiteX-mise-a-jour.mjs` | « Service workers are only supported on Chromium-based browsers » (l. 8335, 9179) | Suite X **non applicable** en WebKit : Chromium seulement | **certain** (doc) |
| 5 | Autres sessions CDP dans les suites | — | — | Aucune : `newCDPSession` n'existe que dans `tests/env.mjs` (recherche dans `tests/` et `tools/apercu/`) | **certain** (lu) |
| 6 | Coupure réseau par `unshare -n` | `tests/run-all.sh` l. 21-24 | (noyau Linux, hors Playwright) | Fonctionne pour WebKit comme pour Chromium : aucun nom ne se résout, seule la boucle locale existe (contrôles « couche noyau » de l'autotest verts en WebKit). Seul effet de bord : le point 2 | **certain** (mesuré) |
| 7 | `grantPermissions(['clipboard-read','clipboard-write'])` | `tests/suiteM-adresse-copie.mjs` l. 62 (sur main) ; `tests/banc-appareils.mjs` l. 182 (déjà dans un `try`) | « Supported permissions differ between browsers » (l. 8981-8991) | Mesuré : `Unknown permission: clipboard-write` → la suite M **plantait** (0 contrôle joué). Contourné en WebKit seulement (refus noté, la suite continue) ; en Chromium l'erreur est relevée comme avant | **certain** (mesuré) |

Trouvé en plus pendant les passages (limites du **WebKit de Playwright**, pas du banc Chromium) — chacune est classée « banc » au § 3 :
- `navigator.storage` (StorageManager) **n'existe pas** dans ce WebKit sous Linux (mesuré : `typeof navigator.storage` = `undefined`, `window.isSecureContext` = `true`).
- Une propriété posée par un test sur l'objet `indexedDB` **disparaît** avant que l'appli ouvre la base (mesuré : `hasOwnProperty(indexedDB,'open')` vrai au début, faux 9 s plus tard ; l'appli appelle la vraie fonction). **Hypothèse** sur la cause : l'objet JavaScript qui représente `indexedDB` est recréé par WebKit.
- Un `fetch` en mode `no-cors` refusé par le mandataire rend une réponse « opaque » (statut 0) en WebKit, là où Chromium rejette (mesuré ; le refus est bien dans le journal du mandataire).
- Playwright remonte en WebKit, comme « erreur de page », un message console de WebKit accompagné d'une pile (mesuré, § 3, bruit « géocodage »).
- Le message d'erreur d'une variable absente est « Can't find variable: X » en WebKit, « X is not defined » en Chromium (mesuré, § 5.2).

## 2. Ce qui a été fait
### 2.1 Option `CP_NAVIGATEUR=webkit` (`tests/env.mjs`, `tests/lib.mjs`)
- Sans la variable (ou `chromium`) : **le même code qu'avant s'exécute** (les ajouts sont tous derrière `if (WEBKIT)` ; le seul changement du chemin Chromium est la condition `NETNS && !WEBKIT`, équivalente puisque `WEBKIT` est faux). Toute autre valeur arrête la suite (pas de repli muet).
- Avec `webkit` : WebKit de Playwright **1.56.1** (le même paquet épinglé que la CI), profil **« iPhone 13 »** de `page()` (`tests/lib.mjs`, inchangé), mandataire « refus » par l'option `proxy`, **service worker bloqué dans les suites WebKit, autorisé seulement dans l'autotest d'isolation ; cache, mise à jour et hors ligne de la PWA : Chromium seulement**, état « en ligne » rétabli dans l'espace isolé (§ 1, points 1 à 3).
- `tests/lib.mjs` : réexporte `NAVIGATEUR` ; commentaires seulement.
- `tests/suiteM-adresse-copie.mjs` : `grantPermissions` dans un `try` ; en WebKit le refus est noté, en Chromium l'erreur est relancée (aucun changement).

### 2.2 Lanceur à part : `tests/webkit/` (pas `run-all.sh`)
- `lancer.sh` : même isolation que `run-all.sh` (`unshare -n` sinon `CP_SANS_NETNS=1`, gardes Node et Python, serveur local), vérifie que WebKit se lance (sinon code 2), joue l'autotest d'isolation **en WebKit** puis les suites retenues, écrit `rapport-webkit.md` / `rapport-webkit.json`. `CP_SUITES_WEBKIT` pour une liste réduite ; `CP_RAPPORT_CHROMIUM` pour dire si chaque échec existe aussi en Chromium.
- `classement.mjs` : suites **retenues** (27), **non applicables** (X), **non retenues** (F, Q, AA, avec la raison), et **échecs déjà examinés** (suite, nom du contrôle, au besoin le contenu exact du détail, cause « banc » ou « appli », explication). Un échec qui ne correspond à rien est « NON CLASSÉ ».
- `rapport.mjs` : classe chaque suite **VERTE**, **ROUGE À CAUSE DU BANC**, **ROUGE À CAUSE DE L'APPLI** (défaut probable sur Safari) ou **ROUGE NON CLASSÉ (à examiner)**. Code de sortie : 0 = rien de nouveau ; 1 = un échec non classé ou une suite plantée ; 2 = lancement impossible.
- `LISEZMOI.md` : mode d'emploi court.

### 2.3 CI : travail séparé « webkit (indicatif) » (`.github/workflows/tests.yml`)
- Ajouté **après** le travail `tests` (« batterie complète »), sans `needs` : les deux tournent en parallèle, chacun sur sa machine. `continue-on-error: true` : un rouge WebKit ne fait pas échouer l'exécution.
- Étapes : Node 22, Python 3.12, `npm i -g playwright@1.56.1`, `npx playwright@1.56.1 install --with-deps webkit`, test `unshare -n`, `bash tests/webkit/lancer.sh`, publication du contrôle **« rapport — webkit (indicatif) »** (success = rien de nouveau ; **neutral** = un défaut « appli » déjà classé ; failure = rouge non classé), résumé, artefact `rapport-webkit-…`.
- Pas de PostgreSQL ni de validateurs : aucune suite retenue en WebKit n'en a besoin.
- **Plafond : 45 min**, environ deux fois la durée mesurée (≈ 20 min en CI, § 7) : assez pour un runner lent ; un WebKit bloqué n'occupe pas la machine 90 min (plafond de « batterie complète »). Au-delà, le travail est arrêté, sans effet sur « batterie complète ».

## 3. Tableau des suites en WebKit
Passage local final sur `172d941` (`bash tests/webkit/lancer.sh`, `unshare -n`, comparaison avec la batterie Chromium `a7d46d3` de la même session) — voir § 8 pour les autres passages.

| Suite | Classement | Réussis / échoués | Durée | Échec(s) |
|---|---|---:|---:|---|
| autotest-isolation | ROUGE À CAUSE DU BANC (partie Chromium seulement) | 19 / 1 | 4 s | Navigateur : requête partie d'un service worker refusée |
| A | VERTE | 14 / 0 | 77 s | — |
| B | ROUGE À CAUSE DU BANC (partie Chromium seulement) | 53 / 1 | 101 s | Mémoire presque pleine → prévenu au démarrage |
| C | VERTE | 17 / 0 | 34 s | — |
| D-memoire | ROUGE À CAUSE DU BANC (partie Chromium seulement) | 17 / 1 | 52 s | Données seulement dans la base + base muette → écran « rouvre », appli non lancée |
| E-avoirs | VERTE | 19 / 0 | 8 s | — |
| G-virgule | VERTE | 11 / 0 | 6 s | — |
| H-superpdp | VERTE | 46 / 0 | 24 s | — |
| I-emission | VERTE | 43 / 0 | 39 s | — |
| J-particuliers | VERTE | 56 / 0 | 8 s | — |
| K-fiscal | VERTE | 32 / 0 | 5 s | — |
| L-documents | VERTE | 25 / 0 | 10 s | — |
| M-adresse-copie | ROUGE À CAUSE DU BANC (partie Chromium seulement) | 22 / 1 | 23 s | Copie autorisée : réussite annoncée et texte réellement copié |
| N-passage-reel | VERTE | 37 / 0 | 19 s | — |
| O-objectifs | VERTE | 78 / 0 | 32 s | — |
| P-ameliorations | ROUGE À CAUSE DE L'APPLI (défaut probable sur Safari) | 137 / 1 | 51 s | Téléphone : fenêtre du relevé bancaire sans débordement, bouton de validation visible |
| R-fiabilite | VERTE | 42 / 0 | 21 s | — |
| S-planning | VERTE | 21 / 0 | 5 s | — |
| T-terrain | VERTE | 25 / 0 | 8 s | — |
| U-fusion | VERTE | 90 / 0 | 0 s | — |
| V-numerotation | VERTE | 8 / 0 | 4 s | — |
| W-enveloppes | VERTE | 64 / 0 | 129 s | — |
| Y-golden-docs | VERTE | 21 / 0 | 3 s | — |
| Z-golden | VERTE | 55 / 0 | 4 s | — |
| AC-articles-absents | VERTE | 131 / 0 | 33 s | — |
| AD-af1-pertes | VERTE | 148 / 0 | 110 s | — |
| AE-p3-fusion | ROUGE À CAUSE DU BANC (partie Chromium seulement) | 22 / 4 | 130 s | Aucune erreur JavaScript (partie 1) ; Aucune erreur JavaScript (partie 2) ; Aucune erreur JavaScript (partie 3) ; Aucune erreur JavaScript (partie 4) |
| AB-securite | ROUGE À CAUSE DU BANC (partie Chromium seulement) | 85 / 1 | 219 s | Aucune erreur JavaScript pendant la lecture de plaque |
| X | NON APPLICABLE (service worker, Chromium seulement) | — | — | — |
| F, Q, AA | NON RETENUES par défaut (raisons ci-dessous) | — | — | — |

**Total : 1338 réussis, 10 échoués (tous classés), 0 SKIP, 5 non bloquants (les 5 « À TRANCHER » de Y, identiques à Chromium) ; rouges déjà classés seulement (1 suite(s) « appli », 6 « banc »).** Durée du passage : 19 min 20 s ; code de sortie 0.

**Suites non retenues par défaut** (jouables à la main avec `CP_SUITES_WEBKIT=…`) : **F** (validateurs officiels en Python et Saxon, indépendants du navigateur, non installés dans le travail WebKit) ; **Q** (recette deux appareils, 8 min, une instabilité vue, § « Instabilités ») ; **AA** (défaut du banc, § 5.2, à remettre après #24).

**Échecs « banc » (partie Chromium seulement du banc, ou limite du WebKit de Playwright), tous expliqués :**
- **autotest-isolation**, « requête partie d'un service worker refusée » : WebKit rend une réponse opaque (statut 0) au lieu d'une erreur ; le refus est prouvé par le journal du mandataire (`CONNECT autotest-isolation.supabase.co:443`, refusé). Tous les autres contrôles d'isolation sont verts en WebKit.
- **B**, « Mémoire presque pleine → prévenu au démarrage » : `navigator.storage` absent de ce WebKit (§ 1) ; l'imitation du test ne s'applique pas.
- **D**, « Données seulement dans la base + base muette » : l'imitation `indexedDB.open` du test disparaît (§ 1). En Chromium, même séquence : écran « La mémoire de l'appareil ne répond pas » (mesuré).
- **M**, « Copie autorisée » : l'appli annonce bien la copie (`r: true`) ; c'est la **relecture** du presse-papiers par le test qui est refusée sans la permission. Les 22 autres contrôles de M passent (dont « Texte copié » et « Copie refusée »).
- **AE** (et Q, AA quand on les joue ; B « Hors réseau : Aucune erreur » une fois), « Aucune erreur JavaScript » : uniquement le message de WebKit « Fetch API cannot load https://data.geopf.fr/… due to access control checks » pour le géocodage ou l'itinéraire coupés par le banc. Pile relevée : `fetchJSON` (`next-adresse.js` l. 40) ← `geocode` ← `distance` ; la promesse est rattrapée par l'appli (l. 42, et l. 191 / 279). Itinéraire : même `fetchJSON`, erreur rattrapée avec repli sur une distance estimée (`next-adresse.js` l. 89-94, lu) ; vu **une seule fois**, dans la suite B du passage « samedi 19/12/2026 » (planning hors réseau) : ce rouge est d'abord sorti **non classé** (code 1) ; le classement a été élargi ensuite (commit final), et le rapport rejoué sur les mêmes résultats donne code 0. Le classement n'accepte ce cas que si **chaque** erreur du détail est ce message : contre-épreuve faite (une erreur `TypeError` ajoutée au même détail → « NON CLASSÉ », code 1).
- **AB13**, « Aucune erreur JavaScript pendant la lecture de plaque » : « Refused to connect to data:application/octet-stream;base64,… ». Le moteur Tesseract embarqué tente d'abord de lire son wasm par `fetch(data:)` (fonction `Na()` de `vendor/tesseract-core/*.wasm.js`, lue), refusé par la CSP (`connect-src` sans `data:`), puis le décode sur place (`Ma()`). La lecture réussit (2 s, mêmes champs qu'en Chromium, « 0 violation de la CSP » dans la page). **Probable** : le même refus a lieu en Chromium, dans le worker, où Playwright ne le montre pas. Rien à corriger.

**Échec « appli »** : suite **P**, § 4.

**Instabilités vues, non classées (à surveiller)** :
- **O**, « Synchro réelle : une case décochée sur le PC est décochée sur le téléphone » : rouge **une fois** (CI, événement « demande de fusion » de `a7d46d3` : `{"decl":"2027-11-12","envoi":"2027-11-12"}`), vert dans tous les autres passages (5 en session, 5 en CI hors exécutions annulées). Cause **non établie** ; hypothèse : le test annule l'envoi programmé (`clearTimeout(window._pushT)`) par des appels successifs, sensible au minutage. Laissé « non classé » exprès : s'il revient, le job WebKit devient rouge et le rapport le montre.
- **Q** (non retenue), « Téléphone sur l'écran « fluides » : la mise à jour … » : rouge une fois dans un passage chargé (mes sondes tournaient en parallèle : note encore ancienne après le rechargement), puis **vert 3 fois sur 3** en jouant la partie 8 seule.

## 4. Défaut Safari probable : fenêtre « Mon relevé bancaire » trop large sur téléphone (suite P)
### 4.1 Constat, preuve et correction proposée (NON appliquée)
- **Contrôle** : suite P, « Téléphone : fenêtre du relevé bancaire sans débordement, bouton de validation visible » (profil iPhone 13, 390 px).
- **Observé en WebKit** (certain, valeurs mesurées, tous les passages) : `{"d":50,"bouton":true}` — la fenêtre peut défiler de **50 px** de côté ; le bouton de validation reste visible. **Vert en Chromium** (`d = 0`) dans toutes les batteries.
- **Où** (mesuré) : la grille « facture / mode de règlement / date » de chaque ligne (`next-banque.js` l. 310-312) a un contenu de 389 px pour 312 px de large ; en cachant la liste « facture » (option longue « F-2027-202 · L'Atelier du Froid · 450,00 € · du … »), le débordement disparaît ; avec une option courte aussi. **Probable** : WebKit compte le texte de l'option choisie dans le débordement de la liste.
- **Captures** (hors dépôt, session éphémère) : `wk2/suiteP-releve-telephone.png` (WebKit) et `batt-avant/suiteP-releve-telephone.png` (Chromium) : rien n'est visiblement coupé ; le défaut est une **zone qui glisse de côté**.
- **Corrections essayées en sonde** (WebKit / Chromium, mesure à 0, 300 ms et 1,5 s) : aucune → 50/50/50 | 0/0/0 ; `select{min-width:0}` → 50/50/50 | 0/0/0 ; `.nxbq-p{overflow-x:hidden}` → 50/50/50 | 0/0/0 ; **`select{contain:paint}`** → **0/0/0 | 0/0/0**.
- **Diff proposé** (pour la mission de code ; les deux seules listes de `next-banque.js` sont dans cette grille) :
```diff
--- next-banque.js l. 310-311
-        +'<div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))"><select onchange="nxbqFacture('+i+',this.value)" aria-label="Facture">'+opt(r)+'</select>'
-        +'<select onchange="nxbqMode('+i+',this.value)" aria-label="Mode de règlement">'+…
+        +'<div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))"><select style="contain:paint" onchange="nxbqFacture('+i+',this.value)" aria-label="Facture">'+opt(r)+'</select>'
+        +'<select style="contain:paint" onchange="nxbqMode('+i+',this.value)" aria-label="Mode de règlement">'+…
```
  - `sw.js` l. 1 : `next-banque.js` est en cache → incrémenter `const C=` **une fois** sur la branche (avec CORRECTIF-MENU d'OUTILLAGE-7 : un seul incrément pour les deux). `VERSION` / `NX_VERSION` : à demander à Gab.
  - `tests/webkit/classement.mjs` : retirer l'entrée « appli » de la suite P (elle doit devenir VERTE en WebKit ; sinon le rapport le montre).
  - Aucun montant, aucun texte affiché, aucun golden ne change (style seulement). `contain:paint` : Safari 15.4 et plus (**probable**, non vérifié en ligne).

### 4.2 Gravité (probable)
Faible : sur iPhone, la fenêtre glisserait de ≈ 50 px de côté sous le doigt ; rien n'est caché, aucune donnée en jeu. Sur un vrai iPhone, la liste déroulante est dessinée par iOS : le défaut peut être différent, ou absent (**hypothèse**).

### 4.3 Essai à faire par Gab sur son iPhone (3 min, version en ligne, sans rien enregistrer)
1. Ouvrir ClimPilot dans Safari, aller sur l'écran où l'on importe le relevé bancaire (« Mon relevé bancaire »), avec un relevé de test qui contient un crédit égal au montant d'une facture impayée dont le **nom de client est long**.
2. Attendu (défaut) : la fenêtre « Mon relevé bancaire » peut **glisser vers la gauche** de quelques millimètres en balayant horizontalement.
3. Fermer avec ✕ **sans** cliquer « Marquer … payée(s) ».
- Si rien ne glisse : le dire ; on garde le diff comme précaution ou on l'abandonne (ta décision).

## 5. Autres diffs proposés (non appliqués)
### 5.1 Aucun pour l'appli en dehors du § 4.
### 5.2 Banc : `lire()` de `tests/banc-appareils.mjs` (fichier modifié par #24 : à faire après sa fusion)
- **Constat (certain)** : la suite AA a planté une fois sur cinq en WebKit : `page.evaluate: ReferenceError: Can't find variable: DEVIS` (l. 37, appareil qui se recharge). `lire()` (l. 241-244) ne réessaie que si l'erreur contient `context was destroyed|is not defined|navigation` : le texte de Chromium, pas celui de WebKit.
```diff
-    catch (e) { if (i >= 3 || !/context was destroyed|is not defined|navigation/i.test(String(e && e.message))) throw e; …
+    catch (e) { if (i >= 3 || !/context was destroyed|is not defined|Can't find variable|navigation/i.test(String(e && e.message))) throw e; …
```
- Puis remettre `suiteAA-registre-illisible` dans `RETENUES` (`tests/webkit/classement.mjs`) et y ajouter `suiteAH-compte` (nouvelle suite de #24).

## 6. `git diff --stat origin/main` (tête de la branche, ce compte rendu compris)
```
 .github/workflows/tests.yml      |  83 +++++++++++++
 docs/OUTILLAGE-8-COMPTE-RENDU.md | 254 +++++++++++++++++++++++++++++++++++++++
 tests/env.mjs                    |  43 ++++++-
 tests/lib.mjs                    |   9 +-
 tests/suiteM-adresse-copie.mjs   |   7 +-
 tests/webkit/LISEZMOI.md         |  21 ++++
 tests/webkit/classement.mjs      |  48 ++++++++
 tests/webkit/lancer.sh           |  72 +++++++++++
 tests/webkit/rapport.mjs         |  80 ++++++++++++
 9 files changed, 611 insertions(+), 6 deletions(-)
```
Aucun fichier de l’appli, aucun golden.

Diff du fichier CI : **aucune ligne retirée ni modifiée** ; 83 lignes ajoutées (dont 10 vides) après la dernière ligne du travail `tests` (`retention-days: 30`). Le travail `tests` (« batterie complète ») est donc identique, octet pour octet. Vérification : `git diff origin/main -- .github/workflows/tests.yml | grep -c '^-[^-]'` = 0.

## 7. Durée du job WebKit
| Commit | Événement | Job « webkit (indicatif) » | « batterie complète » |
|---|---|---|---|
| `a7d46d3` | push | 20 min 17 s, succès (neutral) | 26 min 43 s, succès |
| `a7d46d3` | demande de fusion | 20 min 07 s, **échec** (O, non classé) | 27 min 25 s, succès |
| `35ba74d` (rouge provoqué) | push | 21 min 20 s, **échec** | 27 min 26 s, succès |
| `35ba74d` (rouge provoqué) | demande de fusion | 20 min 40 s, **échec** | 27 min 30 s, succès |
| `172d941` | push | 19 min 46 s, succès (neutral) | annulée par mon push suivant (`cancel-in-progress`), pas un échec de test |
| `172d941` | demande de fusion | annulé (même raison) | annulée (même raison) |
| `c3b185f` | push | 19 min 44 s, succès (neutral) | 27 min 08 s, succès |
| `c3b185f` | demande de fusion | 20 min 07 s, succès | 26 min 15 s, succès |
| `954480f` | push | 20 min, succès (neutral) | 27 min, succès |
| `954480f` | demande de fusion | 20 min, succès | 27 min, succès |

Plafond retenu : **45 min** (§ 2.3). En session (4 processeurs), le passage complet de `lancer.sh` dure 19 min 08 s à 19 min 28 s (4 passages).

## 8. Résultats
### 8.1 Batterie Chromium avant / après (même session, rapports lus)
| | Commit | Verdict | Réussis | Échoués | SKIP | Non bloquants |
|---|---|---|---:|---:|---:|---:|
| Avant | `cc622b1` (main, copie à part) | COMPLET, RÉUSSI | 1 693 | 0 | 0 | 5 |
| Après | `a7d46d3` (branche) | COMPLET, RÉUSSI | 1 693 | 0 | 0 | 5 |
- **Mêmes nombres pour chacune des 39 étapes** (comparaison automatique des deux `rapport.json`). Les 5 non bloquants sont les « À TRANCHER » connus de Y. Durées : 26 min 34 s et 26 min 56 s.
- `172d941` ne change que `tests/webkit/classement.mjs` (lu par le seul lanceur WebKit) : la batterie Chromium n'est pas rejouée en session pour ce commit ; la CI l'a jouée (§ 8.3).

### 8.2 `lancer.sh` en session et sous faketime (code des tests de `172d941` ; le rapport cite `c3b185f`, commit du brouillon de ce compte rendu, même code)
| Passage | Horloge vue par les tests | Durée | Verdict du rapport | Code |
|---|---|---:|---|---:|
| par défaut (`CP_RAPPORT_CHROMIUM` = batterie `a7d46d3`) | vraie date (20/12/2026) | 19 min 20 s | rouges déjà classés seulement (1 appli, 6 banc) — 1 338 / 10 / 0 / 5 ; chaque échec « vert en Chromium » | 0 |
| `faketime '2026-12-19 10:00:00'` (samedi) | 19/12/2026 | 19 min 14 s | **NOUVEAU ROUGE NON CLASSÉ (1)** — 1 337 / 11 / 0 / 5 : suite B « Aucune erreur » (itinéraire coupé, § 3) ; rejoué avec le classement final : code 0 | **1**, puis 0 |
| `faketime '2026-12-20 10:00:00'` (dimanche) | 20/12/2026 | 19 min 28 s | rouges déjà classés seulement (1 appli, 6 banc) — 1 338 / 10 / 0 / 5 | 0 |
| `faketime '2027-01-05 10:00:00'` | 05/01/2027 | 19 min 08 s | rouges déjà classés seulement (1 appli, 6 banc) — 1 338 / 10 / 0 / 5 | 0 |

(réussis / échoués / SKIP / non bloquants). Mêmes suites vertes dans les quatre passages (21) ; mêmes échecs classés ; les golden Y et Z sont identiques à chaque date. Le seul écart dépendant de la date est le rouge « itinéraire » du samedi, bruit du banc (§ 3) : il a fait ce qu'il doit (code 1, « à examiner »), puis a été examiné et **reclassé** ; **son lien avec la date n'est pas expliqué : à surveiller** (relecture du 20/12).

### 8.3 CI (contrôles lus par `gh api …/check-runs` et journaux des jobs)
| Commit | Événement | « batterie complète » (réussis / échoués / SKIP / non bloquants) | « rapport — webkit (indicatif) » | Conclusion de l'exécution |
|---|---|---|---|---|
| `cc622b1` (main, référence) | push | 1 689 / 0 / 2 SKIP connus / 5 | — | succès |
| `a7d46d3` | push | 1 689 / 0 / 2 / 5 | neutral : 1 appli, 7 banc, 0 non classé | succès |
| `a7d46d3` | demande de fusion | 1 689 / 0 / 2 / 5 | failure : 1 non classé (O, instabilité) | succès |
| `35ba74d` rouge provoqué | push | 1 689 / 0 / 2 / 5 | failure : « NOUVEAU ROUGE NON CLASSÉ (1) » (P) | succès |
| `35ba74d` rouge provoqué | demande de fusion | 1 689 / 0 / 2 / 5 | failure (même cause) | succès |
| `172d941` | push / demande de fusion | annulées (mon push suivant) | neutral (push) | annulée |
| `c3b185f` | push | 1 689 / 0 / 2 / 5 | neutral : 1 appli, 6 banc, 0 non classé ; 1 334 réussis, 10 échoués, 2 SKIP, 5 non bloquants | succès |
| `c3b185f` | demande de fusion | succès | neutral : même verdict (1 334 réussis, 1 appli, 6 banc, 0 non classé) | succès |
| `954480f` (classement élargi, ce compte rendu) | push | 1 689 / 0 / 2 / 5, succès (≈ 27 min) | neutral : rouges déjà classés seulement (1 appli, 6 banc, 0 non classé) ; 1 334 réussis, 10 échoués, 2 SKIP, 5 non bloquants | succès |
| `954480f` | demande de fusion | succès (≈ 27 min) | webkit (indicatif) : succès (≈ 20 min) | succès |

Les 2 SKIP de la CI (Chromium comme WebKit) sont les contrôles « couche noyau » de l'autotest d'isolation : la CI n'a pas `unshare` (`CP_SANS_NETNS=1`), déjà connus sur `main`. Sur l'événement « demande de fusion », les contrôles « rapport — … » sont publiés sur le commit de fusion temporaire de GitHub, pas sur le commit de la branche (comme pour « batterie complète » sur `main`) : verdicts lus dans les journaux des jobs.
- **Preuve demandée** : sur `35ba74d` (entrée « appli » de P désactivée exprès, donc un rouge **non classé**), le job WebKit est **rouge sur les deux événements** et « rapport — webkit (indicatif) » est en **failure**, alors que « batterie complète » est **verte sur les deux** et que les deux exécutions concluent **success**. Le rouge est retiré par `eab7295` (annulation, contenu identique à `a7d46d3`). Même constat, sans le faire exprès, sur l'événement « demande de fusion » de `a7d46d3` (instabilité de O).

### 8.4 Conflits avec #24 et #31
`git merge-tree --write-tree` de la branche contre `origin/correctif/compte` (#24) et `origin/outillage/menu-iphone-7` (#31) : **aucun conflit** (code 0), et **aucun fichier en commun** (comparaison des listes `git diff --name-only`). Fichiers de #24 / #31 non touchés : `tests/run-all.sh`, `tests/suiteA.mjs`, `tests/suiteAB-securite.mjs`, `tests/banc-appareils.mjs`, `tests/isolation/rapport.mjs`, `tests/LISEZMOI.md`, `docs/FILE-DES-MISSIONS.md`, `docs/APRES-PRO-V1.md`, `index.html`, `sw.js`.

## 9. Ce qui n'a pas pu être vérifié, écarts, incident
- **Aucun vrai iPhone, aucun vrai Safari.** WebKit 26.0 de Playwright sous Linux : pas la même interface de liste, pas les barres de Safari (cf. OUTILLAGE-7), pas de StorageManager.
- **Service worker bloqué dans les suites WebKit, autorisé seulement dans l'autotest d'isolation ; cache, mise à jour et hors ligne de la PWA : Chromium seulement** (§ 1 point 3). La suite X reste en Chromium.
- **Suite A6 (menu ☰, #31)** : pas encore sur `main` ; quand #31 sera fusionnée, A6 tournera aussi en WebKit (suite A retenue). OUTILLAGE-7 l'a déjà sondée dans WebKit hors batterie.
- **Pages playwright.dev** non consultées en ligne : la documentation citée est celle livrée avec Playwright 1.56.1.
- **Outil Projects absent** : copie du compte rendu dans le Project non faite.
- `docs/FILE-DES-MISSIONS.md` et `tests/LISEZMOI.md` non modifiés (#24 les touche) : lignes au § 12.
- **Nom de branche** : la consigne de la session proposait `claude/dreamy-dijkstra-tltwfw` ; j'ai suivi le prompt de la mission (`outillage/webkit-8`), comme OUTILLAGE-4 à 7.
- **CI annulée** (`172d941`, push et demande de fusion) : exécutions arrêtées par mon push suivant (`cancel-in-progress` du fichier CI), avant leur fin : ce n'est **pas** un échec de test ; le commit suivant (`c3b185f`) a été joué en entier sur les deux événements (§ 7, § 8.3).
- **Contrôle des secrets** : la première version de ce compte rendu ne disait pas s'il avait été lancé à chaque commit. Rejoué le 20/12 sur une copie de `954480f` (`bash tools/claude/verif-secrets.sh --branche`) : code 0, rien signalé (**certain**) ; aucune dérogation `CP_SECRETS_OK=1` n'est mentionnée pour cette branche. Pour les corrections après la relecture : lancé avant chaque commit et `--branche` avant chaque push (section « Corrections après la relecture ChatGPT du 20/12 »).
- **Incident (local, corrigé, rien de faux publié)** : pour annuler le rouge provoqué, `git revert -q` a échoué (option inconnue) et la commande suivante, `git commit --amend`, a renommé mon commit local au lieu d'en créer un nouveau. Ce commit modifié n'a **jamais été poussé** ; la branche locale a été remise sur le commit publié `35ba74d` (même contenu, `git reset --soft`), puis l'annulation créée proprement (`eab7295`). Aucun push forcé, aucun historique publié réécrit.
- **Référence Chromium refaite** : la première batterie « avant » a été arrêtée après 3 suites, parce que j'avais modifié `tests/env.mjs` pendant qu'elle tournait ; la référence a été rejouée dans une copie à part de `main` (`git worktree`, hors dépôt).
- Un passage WebKit local de découverte (`a7d46d3` + classement provisoire) et ses sondes ne sont pas dans le dépôt ; leurs chiffres utiles sont repris ici.

## 10. Recommandation : suites à rendre bloquantes plus tard (décision de Gab)
- **Pas maintenant.** Le WebKit de Playwright n'est pas Safari, et il faut quelques semaines de passages pour voir les instabilités (O et Q en ont déjà montré une chacune).
- **Dans ≈ 4 semaines, si elles restent vertes à chaque passage** : rendre bloquantes en WebKit **Z** (calculs golden), **Y** (documents et XML golden), **U** (fusion) et **V** (numérotation) — ≈ 10 s à elles quatre, sans interface ni minutage. Elles prouvent que **les montants, les factures et les XML sont identiques dans le moteur JavaScript de Safari** (aujourd'hui : identiques, certain pour ce WebKit). Il faudrait alors un contrôle séparé et exigé, pas « webkit (indicatif) ».
- **Jamais bloquantes en WebKit** : les suites d'interface et à deux appareils (A, B, D, M, O, P, Q, AA, AE…) : trop de différences de banc.

## 11. Ce que ça change pour Gab
- Chaque push et chaque demande de fusion donnent un **deuxième avis, dans le moteur de Safari**, à côté de « batterie complète ». Il ne bloque rien ; un rouge « NON CLASSÉ » veut dire : quelque chose de nouveau à regarder.
- Premier résultat : 1 défaut probable (§ 4), et la confirmation que calculs, documents et XML sont identiques dans ce moteur.

## 12. Lignes à ajouter (fichiers non modifiés ici : #24 les touche)
**`docs/FILE-DES-MISSIONS.md`, section « Outillage »** :
- `| OUTILLAGE-8 : batterie WebKit indicative (CP_NAVIGATEUR=webkit, tests/webkit/lancer.sh, travail CI « webkit (indicatif) » jamais bloquant) ; 1 défaut Safari probable (relevé bancaire, suite P), diff proposé non appliqué | outillage/webkit-8 | fait le 20/12 (Opus 5.5), PR #32 en brouillon ; docs/OUTILLAGE-8-COMPTE-RENDU.md | relecture ChatGPT + Fable 5.1, essai iPhone (§ 4.3), fusion par Gab | Gab |`
- Ligne suivante : `| CORRECTIF-MENU élargi : diff § 2.5 d'OUTILLAGE-7 + diff § 4.1 d'OUTILLAGE-8 (next-banque.js l. 310-311, contain:paint), un seul const C= | correctif/menu-iphone | à lancer par Gab, après #24, #31 et #32 | session Claude Code, puis essais iPhone | Gab |`
- Puis : `| OUTILLAGE-8 bis (après #24) : lire() de banc-appareils reconnaît « Can't find variable » ; AA remise et suiteAH ajoutée à la liste WebKit | outillage/webkit-8-bis | à lancer après la fusion de #24 | session Claude Code | Gab |`

**`tests/LISEZMOI.md`, nouvelle section « Ajouts 20/12/2026 (OUTILLAGE-8) »** :
- `tests/webkit/lancer.sh` : batterie **WebKit indicative** (moteur de Safari, Playwright 1.56.1) ; rapport `rapport-webkit.md` (suite verte / rouge banc / rouge appli / non classée) ; mode d'emploi `tests/webkit/LISEZMOI.md`. `CP_NAVIGATEUR=webkit` dans `tests/env.mjs` (sans la variable, rien ne change). Ne remplace pas `run-all.sh`.

## 13. Fichiers à faire relire par ChatGPT
1. `tests/env.mjs` : tout le diff (option `CP_NAVIGATEUR`, `proxy`, service worker bloqué, `enLigneWebKit`) — surtout : le chemin Chromium est-il vraiment inchangé ?
2. `.github/workflows/tests.yml` : le nouveau travail `webkit` (`continue-on-error`, plafond, conclusion du contrôle) ; vérifier qu'aucune ligne du travail `tests` ne change.
3. `tests/webkit/lancer.sh`, `tests/webkit/rapport.mjs`, `tests/webkit/classement.mjs` : isolation, codes de sortie, règle de classement (motif du détail « chaque partie »), entrées « banc ».
4. `tests/suiteM-adresse-copie.mjs` l. 62-65 et `tests/lib.mjs` (commentaires, réexport).
5. Ce compte rendu, surtout § 1 (inventaire), § 3 (raisons « banc ») et § 4 (défaut et diff proposé).

---

## Corrections après la relecture ChatGPT du 20/12

> Mission **CORRECTIONS-32**, exécutée le 20/12/2026 par Claude (Opus 5.5) sur la branche existante `outillage/webkit-8` (départ `954480f`, vérifié). **Tests, CI et documentation seulement** : aucun fichier de l'appli, aucun golden, aucun déploiement, aucune écriture Supabase. Tout est **sur une branche** ; #32 reste **en brouillon**.
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-CORRECTIONS-32-compte-rendu.md` n'est pas faite ; la section est en entier dans le message final.
> Contre-épreuves et journaux : hors dépôt (dossier temporaire de la session, éphémère) ; les résultats utiles sont recopiés ici.

### Ce que Gab décide / fait (dans l'ordre)
1. **Rien à faire sur l'appli.** « batterie complète » : travail CI inchangé (0 ligne), mêmes nombres avant / après dans la session (1 693 / 0 / 0 SKIP / 5 non bloquants, les 39 étapes identiques).
2. **Faire relire** les seuls fichiers modifiés depuis `954480f` (liste à la fin) : ChatGPT, puis Fable 5.1 (`relecture-p10`).
3. **Nouveau défaut du banc, trouvé par le nouvel autotest et corrigé** : en WebKit, dans l'espace réseau isolé, l'appli recevait **deux** événements « hors ligne » à chaque coupure et **un « hors ligne » de plus au retour en ligne** (B4). Les résultats WebKit d'avant sur les coupures réseau étaient donc moins sûrs qu'annoncé.
4. **À confirmer (lecture technique, pas tranchée en douce)** : l'autotest d'isolation sort à 1 **par construction** quand il a écrit un échec ; le rapport accepte ce seul cas (1 + échec écrit) et traite tout autre code comme anomalie (B5). Sans cette lecture, le passage WebKit serait rouge à chaque fois.
5. **Suite Q (non retenue)** : 2 essais interrompus en WebKit (« Can't find variable », même défaut du banc que AA ; 3 sur l'ancien code) : non classés exprès ; à traiter avec OUTILLAGE-8 bis, après #24.
6. **Suite O, instabilité connue, revue une 2e fois** en CI (`6bded9c`, événement « demande de fusion », même valeur que la 1re fois) : non classée exprès, donc contrôle WebKit rouge ce jour-là ; à surveiller.
7. **CORRECTIF-MENU** : essayer d'abord `contain:paint` sur la seule liste « Facture », puis vérifier sur iPhone lisibilité, focus et sélection (B9).
8. **Le rouge du samedi** (suite B, itinéraire) reste classé « banc », mais **son lien avec la date n'est pas expliqué : à surveiller**.
9. Fusion de #32 : toujours ton geste, après les relectures ; aucun conflit avec #24 ni #31 (`git merge-tree`, aucun fichier commun).

### Constat (certain : code relu au départ, puis mesuré)
La relecture avait raison sur chaque point : le classement pouvait ranger une vraie régression en « banc ». Exemples **mesurés sur l'ancien rapport** (`954480f`, rejoué sur des copies modifiées d'un vrai passage, journal « ancien-rapport ») : **12 contre-épreuves sur 13 classées à tort, code 0** (M avec `r:false`, M avec un autre texte, P bouton invisible, P à 61 px, TypeError cachée derrière la coupe à 400 caractères, avec ou sans détail entier, autotest sans CONNECT, suite absente, résultat vide, arrêt 124, journal invalide, AB à six messages). Seul le résultat illisible sortait déjà en code 1. (14e cas, `attendues.txt` absent : n'existait pas avant.)

### B1. Classement par signature
- **Changé** (`tests/webkit/classement.mjs`) : chaque entrée connue a un **nom exact** (motif ancré) ET une **signature obligatoire sur le détail** (garde `verifierConnus()` : une entrée sans signature arrête le rapport). Signatures, toutes mesurées dans le passage du 20/12 :
  - B : `{"b":"","mode":"idb","storage":"undefined"}` (navigator.storage absent ; la suite B écrit maintenant `storage` dans le détail) ;
  - D : `{"mode":"idb","block":false,"app":true,"imitationPosee":true,"imitationPresente":false} ks={"s":…,"o":…}` (imitation posée puis disparue ; la suite D l'écrit maintenant) ;
  - M : `{"r":true,"lu":"?"}` seulement ;
  - P : JSON à deux clés exactes, débordement entier de 2 à 60 px **et** bouton visible ;
  - Q (avis) : la valeur observée exacte `{"tel":["M. \"Jojo\" Martin","Boulangerie Dupré"],"pc":["Boulangerie Dupré"],"lien":""}` (données fictives du banc) ;
  - AB : le message **entier** « Refused to connect to data:application/octet-stream;base64,… because it does not appear in the connect-src directive of the Content Security Policy. » (WebKit raccourcit lui-même l'adresse au milieu par « ... » : format accepté, rien d'autre) ;
  - géocodage / itinéraire : chaque partie du détail **entier** est le message de `data.geopf.fr`, aucune autre.
- **Preuve** (rapport rejoué sur une copie du passage, une modification par cas) :

| Cas | Ancien rapport | Nouveau rapport |
|---|---|---|
| M avec `{"r":false,"lu":"?"}` | classé banc, code 0 | **NON CLASSÉ, code 1** (« signature différente ») |
| M avec `{"r":true,"lu":"autre texte"}` | classé, code 0 | **NON CLASSÉ, code 1** |
| P avec `{"d":50,"bouton":false}` | classé appli, code 0 | **NON CLASSÉ, code 1** |
| P avec `{"d":61,"bouton":true}` (en plus) | classé, code 0 | **NON CLASSÉ, code 1** |
| AB avec six messages (liste coupée à 6 par la suite) | classé, code 0 | **NON CLASSÉ, code 1** (« d'autres ont pu être retirées ») |
| passage tel quel (référence) | code 0 | code 0 (rouges déjà classés seulement) |

### B2. Détail jamais amputé
- **Changé** : `partiesDetail` supprimée (`tests/webkit/rapport.mjs`) : aucune partie n'est plus retirée. En WebKit, `tests/lib.mjs` écrit le détail **entier** de chaque contrôle non réussi dans `$CP_TEST_OUT/details-complets/<suite>.jsonl` (posé par `lancer.sh` ; ni dans le rapport, ni dans le contrôle CI, ni dans l'artefact) ; le rapport juge ce détail entier, et, à défaut, un détail de plus de 395 caractères n'est **pas jugé** (NON CLASSÉ). En WebKit aussi, les messages console de `page()` ne sont plus coupés à 200 caractères ; ceux de `tests/banc-appareils.mjs` (non modifiable ici, #24) le sont encore : un message console de 200 caractères exactement n'est pas jugé. La suite AE ne coupe plus elle-même à 400 avant `rec()` (qui coupe déjà à 400 : rapport identique).
- **Mesuré** : les détails entiers de AE font 1 158 à 2 706 caractères (9 à 21 erreurs) ; l'ancien rapport n'en jugeait que les 2 ou 3 premières. Toutes sont le message de géocodage (vérifié une par une).
- **Preuve** : géocodage connu + `TypeError` dans un détail de plus de 395 caractères → ancien : classé, code 0 ; nouveau : **NON CLASSÉ, code 1**, sans détail entier (« détail coupé … non jugé ») comme avec (« partie hors signature : PAGEERR TypeError … »).

### B3. Autotest d'isolation et journaux
- **Changé** : la requête du service worker de l'autotest part vers un hôte à elle (`sw.autotest-isolation.supabase.co`, `tests/isolation/autotest.mjs` ; en Chromium : même contrôle, refusé, mêmes nombres). Le rouge WebKit n'est « banc » que si le détail est exactement `{"ok":true,"type":"opaque","status":0}` **et** que le journal du mandataire contient le `CONNECT sw.autotest-isolation.supabase.co:443` de l'autotest (mesuré : présent ; c'est la première preuve que la requête du service worker WebKit arrive bien au mandataire). `lignes()` remplacée : journal absent, illisible ou ligne JSON invalide = **anomalie écrite dans le rapport, code 1**.
- **Preuve** : journal sans ce CONNECT → ancien : classé, code 0 ; nouveau : **NON CLASSÉ, code 1** (« aucune ligne … dans le journal navigateur-mandataire »). Journal `node.jsonl` avec une ligne invalide → ancien : code 0 ; nouveau : **anomalie, code 1**.

### B4. État « en ligne » en WebKit
- **Changé** (`tests/env.mjs`, `enLigneWebKit`) : **un seul** script d'init par contexte, qui lit l'état **courant** à chaque chargement (cookie `__cp_hors_ligne` de localhost:8765 et 127.0.0.1:8765, posé par `setOffline`) ; plus d'empilement de scripts. Une page ouverte non mise à jour fait **échouer** `setOffline` (après une seule attente si elle était en pleine navigation, puis vérification), au lieu d'un `console.log`. Les événements `online` / `offline` envoyés **par WebKit lui-même** sont arrêtés ; seuls passent ceux du banc, un par changement d'état. Limite écrite : une page hors de ces deux origines (about:blank neuve) se lance « en ligne ».
- **Nouvel autotest** `tests/webkit/autotest-en-ligne.mjs` (joué à chaque passage) : 3 fois hors ligne → en ligne → rechargement, sur deux pages : requêtes vraiment coupées puis rétablies, `navigator.onLine`, exactement un `offline` puis un `online`, état après rechargement ; plus une page ouverte pendant la coupure (chargement refusé, puis normal au retour) et le service worker bloqué (B6).
- **Rouge sur l'ancien code** (`954480f`, journal gardé) : **6 échecs sur 6 tours** — à chaque coupure `{"online":0,"offline":2}`, au retour `{"online":1,"offline":3}` (deux pages). Même rouge avec mon premier essai (cookie seul) : c'est WebKit qui envoie ses propres événements. **Vert après** : 20 / 20.
- Ce que ça change : dans l'ancien banc WebKit, l'appli voyait une coupure « en double » et une fausse coupure au retour. Les suites retenues donnent pourtant les mêmes résultats avant / après (§ passage complet ci-dessous) ; la suite Q, non retenue, montre 2 essais interrompus (point 5 en tête), qui **existaient déjà** sur l'ancien code (3 interruptions, même session : § passage complet).

### B5. Codes de sortie et CI
- **Changé** : `lancer.sh` écrit `attendues.txt` (autotests + suites demandées). Le rapport met **code 1** pour toute étape attendue non lancée, sans résultat, avec un résultat vide ou illisible, ou un code de sortie anormal (124 compris), **même si un échec connu est écrit** (l'ancienne règle « plantage » classable est supprimée). Seule exception, de construction : l'autotest d'isolation sort à 1 quand il a écrit un échec (dernière ligne de `tests/isolation/autotest.mjs`) ; 1 sans échec écrit, ou tout autre code, est une anomalie. CI : rapport absent, illisible, ou `code_sortie` ≠ 0 alors que le lanceur dit 0 → **failure** ; publication du contrôle impossible → avertissement et ligne dans le résumé du travail. Le travail « tests » (« batterie complète ») n'a **aucune ligne** changée (`git diff 954480f -- .github/workflows/tests.yml` : deux blocs, lignes 138 et 194, tous deux dans le travail `webkit`).
- **Preuves** : suite attendue absente (résultat et code retirés) → ancien code 0, nouveau **code 1** ; résultat vide `[]` → ancien code 0 (« VERTE » !), nouveau **code 1** ; résultat illisible → code 1 (les deux) ; arrêt 124 avec résultat partiel contenant l'échec connu de M → ancien code 0, nouveau **code 1** ; `attendues.txt` absent → anomalie, code 1.
- **CI, rouge WebKit volontaire** : commit `492f784` (signature de M faussée exprès, annulée par `31e7edc`) : sur **les deux événements**, « webkit (indicatif) » en **failure**, contrôle « rapport — webkit (indicatif) » publié en **failure** (« NOUVEAU ROUGE NON CLASSÉ (1) », M « signature différente », code 1), « batterie complète » **verte** (1 689 / 0 / 2 SKIP connus / 5), exécutions **success** (le travail WebKit ne bloque rien).

### B6. Service worker et suite X
- **Changé** (`lancer.sh`) : `CP_WEBKIT_SW` remis à **vide** pour toutes les étapes sauf l'autotest d'isolation ; `suiteX` (et toute suite non applicable ou inconnue) **refusée** avant tout lancement, code 2, avec la raison.
- **Preuves** : `CP_WEBKIT_SW=allow` posé dans l'environnement du lanceur → l'autotest « en ligne » voit le service worker **bloqué** (« bloqué (aucun enregistrement rendu) », vert) ; le même autotest lancé sans la remise à vide → « enregistré », **rouge**. `CP_SUITES_WEBKIT="suiteB suiteX-mise-a-jour"` → « Suite(s) refusée(s) en WebKit : suiteX-mise-a-jour — mise à jour du service worker … », code 2, rien lancé.

### B7. Export WebKit
- **Changé** : `tests/env.mjs` ne lit `pw.webkit` que si `CP_NAVIGATEUR=webkit` (sinon `null`, jamais touché). Preuve : batterie Chromium identique (ci-dessous).

### B8. Documentation
- `tests/webkit/LISEZMOI.md` : non retenues **F, Q, AA** ; nouvelles règles (signature, détail entier, codes, X refusée, autotest « en ligne »).
- Ce compte rendu, texte d'origine mis à jour : renvoi « § 10 » (point 4 en tête), CI du commit final `954480f` (§ 7 et § 8.3), notes du § 9 (CI annulée de `172d941` ; contrôle des secrets rejoué sur `954480f` : rien signalé), rouge du samedi reclassé mais lien avec la date non expliqué (§ 8.2).
- Partout : **service worker bloqué dans les suites WebKit, autorisé seulement dans l'autotest d'isolation ; cache, mise à jour et hors ligne de la PWA : Chromium seulement** (aussi dans le rapport WebKit lui-même).
- `docs/FILE-DES-MISSIONS.md` et `tests/LISEZMOI.md` : **non modifiés** (#24 les touche) ; lignes du § 12 toujours valables.

### B9. Défaut du relevé bancaire (pour CORRECTIF-MENU)
Rien de changé dans l'appli ici. Note pour CORRECTIF-MENU : **essayer d'abord `contain:paint` sur la seule liste « Facture »** (pas sur « Mode de règlement », contrairement au diff du § 4.1), mesurer de nouveau en WebKit, puis **vérifier sur iPhone la lisibilité de l'option choisie, le focus et la sélection** (ouverture de la liste, choix au doigt, retour). Seulement si le débordement reste, étendre à la seconde liste.

### Passage complet de `lancer.sh` (même session)
Copie propre de `6bded9c` (même code de tests que la tête finale), `unshare -n`, comparaison avec la batterie Chromium « après » (`CP_RAPPORT_CHROMIUM`) :

| Passage | Horloge vue par les tests | Durée des étapes | Verdict du rapport | Réussis / échoués / SKIP / non bloquants | Code |
|---|---|---:|---|---|---:|
| par défaut | vraie date (21/12/2026) | 18 min | rouges déjà classés seulement (1 appli, 6 banc) | 1 358 / 10 / 0 / 5 | 0 |
| `faketime '2026-12-19 10:00:00'` (samedi) | 19/12/2026 | 18 min | idem | 1 358 / 10 / 0 / 5 | 0 |
| `faketime '2026-12-20 10:00:00'` (dimanche) | 20/12/2026 | 18 min | idem | 1 358 / 10 / 0 / 5 | 0 |
| `faketime '2027-01-05 10:00:00'` | 05/01/2027 | 18 min | idem | 1 358 / 10 / 0 / 5 | 0 |

- **Mêmes suites vertes qu'avant** (les 21 du § 3) **plus le nouvel autotest « en ligne »** (20 / 20) : 22 vertes dans les quatre passages ; **mêmes rouges classés** qu'avant, aux mêmes causes (autotest d'isolation, B, D, M : banc ; P : appli ; AE × 4, AB : banc), chacun **vert en Chromium**. Comparaison automatique des quatre `rapport-webkit.json` : listes des suites vertes et des échecs identiques.
- **Seul écart avec le § 3 : + 20 réussis** (1 338 → 1 358), tous ceux du nouvel autotest. Aucun autre changement de nombre.
- Le rouge « itinéraire » du premier samedi (§ 8.2) n'est **pas revenu** ce samedi-ci : toujours classé « banc » s'il revient (signature géocodage / itinéraire), **lien avec la date non expliqué : à surveiller**.
- Passage de mesure avec Q en plus (suites retenues + `suiteQ-recette`, même session, avant le commit) : mêmes résultats pour les suites retenues ; Q 46 / 13 : 10 « Aucune erreur JavaScript » et l'avis classés « banc » par leur signature, **2 essais interrompus NON CLASSÉS** (« Devis ouvert pendant une mise à jour » : `Can't find variable: _curView` ; « Écritures pendant une synchro » : `Can't find variable: go`). Contre-épreuve : Q rejouée **sur l'ancien code** (`954480f`, même session) : 39 / 15, avec **3** essais interrompus (les deux mêmes, plus « Appareil resté ouvert, saisie en cours ») : ces interruptions **existaient déjà**, elles ne viennent pas des corrections (**certain** pour ces deux passages). Cause **probable** : l'appli se recharge pendant un `evaluate`, et le texte d'erreur de WebKit n'est pas reconnu par les reprises de `tests/banc-appareils.mjs` (même défaut que AA, § 5.2).

### Batterie Chromium avant / après (même session)
| | Commit | Verdict | Réussis | Échoués | SKIP | Non bloquants |
|---|---|---|---:|---:|---:|---:|
| Avant | `954480f` (copie à part) | COMPLET, RÉUSSI | 1 693 | 0 | 0 | 5 |
| Après | `6bded9c` (copie à part, même code de tests que la tête finale) | COMPLET, RÉUSSI | 1 693 | 0 | 0 | 5 |

Comparaison automatique des deux `rapport.json` : **39 étapes, aucune différence** (réussis / échoués / SKIP / non bloquants / autres). Les 5 non bloquants sont les « À TRANCHER » connus de Y. Les commits suivants ne changent rien au code des tests (`492f784` puis `31e7edc` : `classement.mjs` faussé puis rétabli, identique à `6bded9c`) ; le dernier ne touche que la documentation.

### CI
| Commit | Événement | « batterie complète » | « webkit (indicatif) » et contrôle « rapport — webkit (indicatif) » | Exécution |
|---|---|---|---|---|
| `6bded9c` (corrections) | push | succès, 1 689 / 0 / 2 SKIP connus / 5 | succès ; neutral : rouges déjà classés seulement (1 appli, 6 banc), code 0 — 1 354 / 10 / 2 / 5 | succès |
| `6bded9c` | demande de fusion | succès, 1 689 / 0 / 2 / 5 | **failure** : suite O non classée (instabilité connue, `{"decl":"2027-11-12","envoi":"2027-11-12"}`), code 1 — le classement a fait ce qu'il doit | succès |
| `492f784` (rouge volontaire) | push | succès, 1 689 / 0 / 2 / 5 | **failure**, contrôle publié en **failure** : M non classé, code 1 | succès |
| `492f784` (rouge volontaire) | demande de fusion | succès, 1 689 / 0 / 2 / 5 | **failure** (même cause) | succès |
| tête finale (`31e7edc` + ce compte rendu) | push / demande de fusion | voir le message final | voir le message final | voir le message final |

Les 2 SKIP de la CI sont les contrôles « couche noyau » de l'autotest d'isolation (pas d'`unshare` sur le runner), connus. En CI, l'autotest « en ligne » est joué sans espace isolé : il vérifie alors `setOffline` de Playwright seul (vert, 20 / 20).

### `git diff --stat 954480f` (tête finale)
```
 .github/workflows/tests.yml        |  12 ++-
 docs/OUTILLAGE-8-COMPTE-RENDU.md   | 159 +++++++++++++++++++++++++++++++++++--
 tests/env.mjs                      |  38 +++++++--
 tests/isolation/autotest.mjs       |   9 ++-
 tests/lib.mjs                      |  12 ++-
 tests/suiteAE-p3-fusion.mjs        |   8 +-
 tests/suiteB.mjs                   |   3 +-
 tests/suiteD-memoire.mjs           |   5 +-
 tests/webkit/LISEZMOI.md           |  23 ++++--
 tests/webkit/autotest-en-ligne.mjs |  58 ++++++++++++++
 tests/webkit/classement.mjs        |  63 +++++++++------
 tests/webkit/lancer.sh             |  38 +++++++--
 tests/webkit/rapport.mjs           | 117 +++++++++++++++++++++------
 13 files changed, 458 insertions(+), 87 deletions(-)
```
Aucun fichier de l’appli (`index.html`, `sw.js`, `signer.html`, `next-*.js`, `*.css`, `vendor/`, `supabase/`), aucun golden. Fichiers de #24 / #31 non touchés.

Par point : B1 `tests/webkit/classement.mjs`, `tests/suiteB.mjs`, `tests/suiteD-memoire.mjs` ; B2 `tests/webkit/rapport.mjs`, `tests/lib.mjs`, `tests/suiteAE-p3-fusion.mjs`, `tests/webkit/lancer.sh` ; B3 `tests/isolation/autotest.mjs`, `tests/webkit/rapport.mjs`, `tests/webkit/classement.mjs` ; B4 `tests/env.mjs`, `tests/webkit/autotest-en-ligne.mjs` ; B5 `tests/webkit/rapport.mjs`, `tests/webkit/lancer.sh`, `.github/workflows/tests.yml` (travail `webkit` seulement) ; B6 `tests/webkit/lancer.sh`, `tests/webkit/autotest-en-ligne.mjs` ; B7 `tests/env.mjs` ; B8 `tests/webkit/LISEZMOI.md`, ce compte rendu ; B9 ce compte rendu.

### Ce qui n'a pas pu être vérifié
- Toujours **aucun vrai iPhone** ni vrai Safari.
- Les messages console de `tests/banc-appareils.mjs` restent coupés à 200 caractères (fichier de #24) : non jugés s'ils atteignent 200 (règle prudente, jamais classés à tort).
- Q : cause des essais interrompus probable, non prouvée (rechargement pendant un `evaluate`, texte de WebKit non reconnu par `tests/banc-appareils.mjs`, comme AA) ; ils existaient déjà avant ces corrections.
- O : cause de l'instabilité toujours non établie (2 fois, toutes deux en CI sur l'événement « demande de fusion », même valeur).
- Le résultat CI de la tête finale ne peut pas être écrit dans son propre commit : il est dans le message final.
- Outil Projects absent.
