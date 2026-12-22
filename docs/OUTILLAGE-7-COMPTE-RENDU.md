# ClimPilot — Mission OUTILLAGE-7 : menu ☰ sur iPhone + libellé AB12 — compte rendu

> Rédigé le 13/12/2026 (terminé dans la nuit du 14/12) par Claude (Opus 5.5), **exécutant** de la mission. **Tests et documentation seulement** : aucun fichier de l'appli, aucun golden, aucun déploiement, aucune écriture Supabase.
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-OUTILLAGE-7-compte-rendu.md` dans le Project n'est pas faite. Tout le compte rendu est aussi dans le message final.
> Tout est **sur une branche** : `outillage/menu-iphone-7` (demande de fusion [#31](https://github.com/gablry8/cp-gl2607/pull/31), en brouillon). Rien en ligne (main), rien sur TEST.
> **Rien n'a été vu sur un vrai iPhone.** Le défaut est reproduit dans un iPhone **simulé** (Chromium, et WebKit hors batterie), avec une règle de Safari imitée (§ 2.3).

## Ce que Gab décide / fait (dans l'ordre)
1. **Constat** : ton défaut est reproduit en simulation. Cause **probable** : sur téléphone, le menu ☰ a une hauteur de `100vh` ; Safari compte `100vh` barres **repliées**, alors qu'elles sont affichées : le bas du menu (≈ 86 px estimés) passe sous la barre de Safari, et rien ne peut le faire remonter (§ 2.1).
2. **Aussi en ligne (main)** : le code du menu est identique sur `main` et sur `correctif/compte` ; la règle date du 22/07/2026. Ce n'est pas COMPTE (#24) qui l'a créé (§ 2.2).
3. **Correction proposée, NON appliquée** : 1 ligne de CSS dans `next-theme.css` (+ `const C=` de `sw.js`, + 1 ligne de test). Diff exact au § 2.5. **Ta décision** : quand lancer la petite mission de code qui l'applique (proposition : CORRECTIF-MENU, après #24).
4. **Ta décision du 13/12, appliquée** : tant que ce n'est pas corrigé, les 4 contrôles iPhone du nouveau test sont **non bloquants** (« À TRANCHER » dans chaque rapport, jamais comptés réussis). La mission de correction les remet bloquants (§ 2.4).
5. **Essai sur ton iPhone (5 min, § 2.7)** : confirmer le défaut sur la version en ligne ; si l'appli est **déjà** installée sur l'écran d'accueil, regarder si le pied du menu y est visible (contournement probable en attendant).
6. **AB12** : libellé corrigé (« conformes aux empreintes approuvées »). Aucune empreinte ne change (§ 1).
7. **Résultats** : batterie locale **1 701 réussis, 0 échec** (+ 9 non bloquants : 4 de A6, 5 connus de Y) ; faketime A et AB verts aux trois dates ; CI verte sur les deux événements (§ 3).
8. **Ton geste** : relecture par ChatGPT (fichiers § 8) et par Fable 5.1 (`relecture-p10`), puis fusion de #31. Aucun conflit avec #24 : ordre de fusion libre.
9. **Pas vérifiable ici** : un vrai Safari ; la valeur exacte de la « grande » hauteur de l'iPhone 14 (750 px est une estimation, le défaut apparaît dès ≈ 705 px).

---

## 1. Libellé AB12 (constat 4 de la relecture ChatGPT de #30) — certain
- `tests/suiteAB-securite.mjs` l. 596 : « … 20 fichiers identiques à ceux de main (aucune régénération sur cette branche) » était faux depuis la régénération approuvée d'`enveloppes.json` (OUTILLAGE-6).
- Nouveau libellé : « … 20 fichiers **conformes aux empreintes approuvées** (une régénération ne passe qu'en changeant ces empreintes, avec l'accord écrit de Gab) ». *Précision du 20/12* : le contrôle automatique vérifie seulement que les 20 fichiers ont les empreintes inscrites dans la suite ; « l'accord écrit de Gab » relève de la **procédure** (règle 4 de `CLAUDE.md`, relecture de la demande de fusion), pas du contrôle : AB12 ne peut pas savoir si un changement d'empreinte a été accordé.
- Le commentaire daté au-dessus des empreintes (l. 585) cite aussi la régénération approuvée d'`enveloppes.json` (12-13/12/2026, OUTILLAGE-6).
- **Aucune empreinte ne change**, le contrôle reste aussi strict : `git diff` = 2 lignes (le message et le commentaire). Suite AB : 86 / 0 (§ 3).

## 2. Menu ☰ sur iPhone (défaut vu par Gab le 13/12)

### 2.1 Cause
**Certain (code lu)** — `next-theme.css`, dans `@media(max-width:860px)` (téléphone et fenêtre étroite) :
- l. 155 : `.side{position:fixed!important;…;top:0;bottom:0;…;height:100vh;…}` : le menu est collé en haut de l'écran et mesure **100vh**. Avec `top`, `bottom` et `height` donnés ensemble, c'est `height` qui l'emporte : le bas du menu est à 100vh.
- l. 127 : `.side{…;overflow:hidden}` : le menu lui-même ne défile pas.
- l. 128 : `.side .nav{flex:1;overflow-y:auto}` : seule la liste des écrans défile.
- `index.html` l. 46 : `.side .foot{margin-top:auto;…}` : le pied (état de la synchro, « ⟳ Synchroniser · Déconnexion ») est **posé en bas du menu**, hors de la liste qui défile.
- Donc : si 100vh est plus grand que l'écran visible, le pied est sous le bord de l'écran, et aucun geste ne peut le faire remonter.

**Probable (règle publiée, sources du § 7 ; non vérifiée ici sur un vrai appareil)** : Safari sur iPhone calcule `100vh` avec ses barres **repliées** (la « grande » hauteur), même quand elles sont affichées ([web.dev, « The large, small, and dynamic viewport units »](https://web.dev/blog/viewport-units) ; [WebKit, bogue 141832](https://bugs.webkit.org/show_bug.cgi?id=141832)). Les unités `dvh` (hauteur du moment) et `svh` (petite hauteur) ont été créées pour ce cas (Safari 15.4 et plus, d'après les mêmes sources).

**Probable (déduit)** : sur l'iPhone 14 de Gab, barres affichées, l'écran visible fait ≈ 664 px de haut ; 100vh vaut la grande hauteur (≈ 750 px, **estimation**). Le pied du menu se retrouve sous la barre d'outils de Safari. En glissant, l'iPhone fait « rebondir » la page : on aperçoit le pied, puis il revient. Sur le PC, `100vh` = la hauteur de la fenêtre (546 px) : le pied est visible. Ça colle aux trois observations de Gab.

**Probable (mesuré dans Chromium et WebKit, effet sur Safari non vérifié)** — pourquoi on ne peut pas contourner en faisant défiler la page : sur téléphone, `html,body{height:100%}` (`index.html` l. 31) et `html,body{overflow-x:hidden}` (`next-theme.css` l. 153) font défiler le **corps de la page**, pas le document (mesuré à 390 px de large : `window.scrollY` reste 0, `document.body.scrollTop` passe à 400). Safari ne replie ses barres que quand le document défile : elles restent probablement **toujours affichées**, et le pied toujours caché. Ce point n'est **pas** à corriger dans la même mission (il touche toute l'appli) : voir § 2.6.

**Écarté (lu)** : `next-mobile.js` ne touche pas au menu (il utilise déjà `100dvh` pour les fenêtres, l. 90) ; `next-addons.js` ne fait qu'ajouter le bouton ☰ et la classe `nx-nav-open` ; `next-pro.css` et `next-da.css` ne changent que les couleurs du menu ; `-webkit-overflow-scrolling` n'a pas d'effet ici (le menu ne défile pas).

### 2.2 Main aussi ? — oui (certain pour le code, probable pour l'effet)
- Le code du menu est **identique** sur `origin/main` (`cc622b1`) et `origin/correctif/compte` (#24) : `next-theme.css`, `next-pro.css`, `next-da.css`, `next-addons.js`, `next-mobile.js` ont la même empreinte sha256 ; les lignes du menu dans `index.html` (CSS l. 33-49, 149 et le pied l. 184-187) sont les mêmes. #24 change d'autres parties d'`index.html` (Paramètres, connexion, `go()`, `pushState`, `cloudLogout`…), mais ni le menu, ni son CSS, ni le lien « Déconnexion » lui-même.
- La ligne fautive est là depuis le premier envoi (`dffc7fc`, 22/07/2026) : **toutes les versions en ligne** l'ont.
- Le nouveau test donne le **même** échec, aux mêmes pixels, sur le code de `main` et sur celui de `correctif/compte` (§ 2.3).

### 2.3 Test (suite A, bloc A6) — rouge sur main
**Pourquoi une simulation** : Playwright n'a pas les barres de Safari. Dans Chromium **et** dans WebKit (profil « iPhone 14 », 390 × 664), `100vh` = 664 = l'écran visible : le défaut **ne se voit pas** (certain, sonde hors dépôt : « Déconnexion » au centre y = 625, sous le doigt = le lien). Je le dis franchement : sans aide, l'émulation ne reproduit pas.

**La simulation** (`tests/suiteA.mjs`, bloc A6) : on applique la règle de Safari.
- Écran visible 390 × 664 (profil « iPhone 14 » de Playwright = barres affichées), toucher activé.
- Dans les fichiers de l'appli **servis à la page** (`index.html`, `next-*.css`, `next-*.js` ; rien n'est modifié sur le disque), les unités `vh` et `lvh` sont réécrites à la grande hauteur `GRANDE_H` = 750 px. `dvh` et `svh` restent la hauteur visible, comme dans Safari barres affichées.
- Le test touche ☰, attend que le menu soit ouvert, puis vérifie sans rien faire défiler : le pied entier dans l'écran ; « ⟳ Synchroniser » et « Déconnexion » visibles, et `elementFromPoint` au centre de chaque lien = le lien ; enfin un **vrai toucher** aux coordonnées du centre de « Déconnexion » doit appeler `cloudLogout` (remplacée par un espion : personne n'est déconnecté).
- Pas de clic Playwright sur le lien : il ferait défiler le menu (programme) pour l'atteindre, ce qu'un doigt ne peut pas faire.
- **Témoin** : fenêtre de PC 577 × 546 sans simulation (Gab y voit le pied).
- Seuil (sonde hors dépôt) : le centre de « Déconnexion » sort de l'écran dès que la grande hauteur dépasse ≈ 705 px ; le lien est coupé dès ≈ 698 px. La valeur réelle de l'iPhone 14 n'est pas connue ici (**hypothèse** : 740 à 760 px, d'après la taille estimée des barres repliées ; les chiffres publiés que j'ai trouvés ne concordent pas entre eux) : le test garde 750 px.

**Rouge sur main (strict, avant la décision du § 2.4)** — journaux hors dépôt, extrait :
```
suiteA | ÉCHEC | 22 réussis | 4 échoués                       (code de main cc622b1, lanceur run-all.sh, CP_SUITES=suiteA)
FAIL [Menu ☰ iPhone 14 (Safari, barres affichées)] Pied du menu … entier dans l'écran visible
     — {"ecran":"390×664","menu":{"haut":0,"bas":750},"pied":{"haut":636,"bas":734},"defilementMenu":0,
        "deconnexion":{"haut":703,"bas":717,"centre":[135,710],"sous":"rien (hors de l'écran)"}}
FAIL [Menu ☰ iPhone 14 …] « ⟳ Synchroniser » visible et cliquable … — centre [56,710], sous le doigt : rien (hors de l'écran)
FAIL [Menu ☰ iPhone 14 …] « Déconnexion » visible et cliquable … — centre [135,710], sous le doigt : rien (hors de l'écran)
FAIL [Menu ☰ iPhone 14 …] Toucher « Déconnexion » appelle bien la déconnexion — centre hors de l'écran visible : rien à toucher
PASS [Menu ☰ PC 577 × 546 (témoin)] … les 6 contrôles
```
- Même résultat, mêmes pixels, sur le code de `origin/correctif/compte` (cache 1140, celui de l'essai de Gab).
- Première batterie complète de la branche (`e15867d`, A6 strict) : **1 701 réussis, 4 échoués** (exactement ces 4), 0 SKIP, 5 non bloquants connus (Y) ; toutes les autres suites vertes.
- **Hors batterie, WebKit** (installé pour l'occasion, hors dépôt : WebKit 2215 de Playwright 1.56.1) : même sonde, même règle → « Déconnexion » à y = 711, sous le doigt : rien ; sans la règle → visible et touchable. WebKit n'est pas dans la CI.

### 2.4 Décision de Gab du 13/12 : non bloquant tant que ce n'est pas corrigé
Le prompt demandait un test rouge sur `main` **et** une CI verte, sans correction de l'appli : impossible à la fois. Question posée, réponse de Gab : **non bloquant**.
- Les 4 contrôles iPhone (pied, deux liens, toucher) sont notés **« À TRANCHER »** tant qu'ils échouent, avec « DÉFAUT CONNU (OUTILLAGE-7) : correction proposée, pas encore appliquée » dans leur nom. Le rapport les liste à chaque passage et ne les compte jamais comme réussis (`tests/isolation/rapport.mjs`, statuts non bloquants existants ; fichier non modifié).
- Restent **bloquants** : « Menu ☰ ouvert », « Aucune erreur de page », et tout le témoin PC.
- Interrupteur : `const GRANDE_H=750, A6_DEFAUT_CONNU=true;` (`tests/suiteA.mjs`). La mission de correction le passe à `false` : A6 redevient entièrement bloquant.
- **Garde-fou** : si le défaut disparaît alors que la constante vaut encore `true`, un contrôle **bloquant** « Le défaut connu du menu a disparu : passer A6_DEFAUT_CONNU à false… » échoue. *(Corrigé le 20/12 : la phrase « la constante ne peut pas être oubliée » était trop catégorique.)* Le garde-fou rend un oubli **visible** (rouge bloquant) dès que le débordement disparaît, mais il ne peut rien contre une modification de la constante ou du garde-fou lui-même : c'est la relecture qui le voit. Depuis le 20/12, il se déclenche dès que le pied tient entier dans l'écran, quel que soit le résultat des autres contrôles (voir la section « Corrections après la relecture ChatGPT du 20/12 »).
- Vérifié avec le lanceur (`CP_SUITES=suiteA bash tests/run-all.sh`) :

| Code testé | Constante | Résultat de la suite A |
|---|---|---|
| `main` (défaut présent) | `true` | **RÉUSSI, non bloquant(s) en attente** : 22 réussis, 0 échoué, 4 « À TRANCHER » |
| copie corrigée (hors dépôt) | `true` | **ÉCHEC** : 26 réussis, 1 échoué = le garde-fou |
| copie corrigée (hors dépôt) | `false` | **RÉUSSI** : 26 réussis, 0 échoué |

### 2.5 Correction proposée — NON appliquée (pour la future mission de code)
**Fichier 1 : `next-theme.css`, ligne 155** (dans `@media(max-width:860px)`). Ajouter `height:100dvh;` juste après `height:100vh;` : les anciens navigateurs gardent `100vh`, Safari 15.4 et plus prend la hauteur **du moment** (barres affichées ou non).
```diff
-  .side{position:fixed!important;z-index:9000;left:0;top:0;bottom:0;width:min(310px,88vw)!important;min-width:0!important;height:100vh;transform:translateX(-105%);transition:transform .22s ease;box-shadow:20px 0 55px -30px #000;padding-top:10px}.nx-nav-open .side{transform:translateX(0)}
+  .side{position:fixed!important;z-index:9000;left:0;top:0;bottom:0;width:min(310px,88vw)!important;min-width:0!important;height:100vh;height:100dvh;transform:translateX(-105%);transition:transform .22s ease;box-shadow:20px 0 55px -30px #000;padding-top:10px}.nx-nav-open .side{transform:translateX(0)}
```
**Fichier 2 : `sw.js`, ligne 1** — `next-theme.css` est en cache : incrémenter `const C=` **une seule fois sur la branche** (règle 10). Aujourd'hui `main` = 1137 et #24 = 1140 : si #24 est fusionnée avant, `climpilot-next-1140-production` → `climpilot-next-1141-production`. `VERSION` et `NX_VERSION` : à demander à Gab (règle 10).

**Fichier 3 : `tests/suiteA.mjs`, ligne 98** — A6 redevient bloquant :
```diff
-const GRANDE_H=750, A6_DEFAUT_CONNU=true;
+const GRANDE_H=750, A6_DEFAUT_CONNU=false;
```
**Preuve (copies hors dépôt, jamais commitées)** :
- Copie de `main` + fichier 1 : suite A **26 / 0** (lanceur réel) ; dans les deux moteurs (sonde) : menu de 664 px, pied de 550-552 à 648, « Déconnexion » au centre y = 624-625, sous le doigt = le lien.
- Copie de `bdd8412` + fichiers 1, 2 et 3 : **batterie complète 1 705 / 0, 0 SKIP**, aucun golden changé (§ 3.3).
- Variante essayée : `height:auto` (le menu prend alors `top:0;bottom:0`) : aussi 26 / 0. Je propose `100dvh` : c'est explicite et c'est déjà la solution de `next-mobile.js` (l. 90) pour les fenêtres.
- Rien d'autre n'est proposé (pas de `overflow-y:auto` sur le menu, pas de changement du défilement du corps) : le moins de lignes possible.

### 2.6 Constat annexe (non traité, à décider plus tard)
- **Probable** : comme la page défile dans le `body` et pas dans le document (§ 2.1), les barres de Safari ne se replient sans doute jamais dans ClimPilot : moins de place à l'écran sur iPhone. Ce n'est pas ce défaut-ci, et le corriger toucherait toute l'appli (règles `html,body`). À vérifier sur le vrai iPhone (essai 1, étape 4), puis à mettre dans `docs/APRES-PRO-V1.md` ou une mission de correction si Gab le veut. Je ne l'ai pas ajouté à ce fichier (gel : décision de Gab).

### 2.7 Essais à faire par Gab sur son iPhone
**Essai 1 — confirmer sur la version en ligne (2 min, avant toute correction)**
1. Dans **Safari** (pas l'icône de l'écran d'accueil), ouvrir ClimPilot en ligne.
2. Toucher ☰. Attendu (défaut) : la ligne « ⟳ Synchroniser · Déconnexion » n'est pas visible en bas du menu, ou elle est coupée par la barre de Safari.
3. Glisser vers le haut dans le menu puis lâcher. Attendu (défaut) : le pied apparaît un instant puis redescend.
4. Fermer le menu, faire défiler un long écran (« Mode d'emploi ») vers le bas. Regarder la barre d'adresse de Safari : **se réduit-elle ?** (Si elle ne se réduit jamais, le constat annexe du § 2.6 est confirmé.)

**Essai 2 — contournement probable, seulement si l'appli est DÉJÀ sur l'écran d'accueil**
1. Ouvrir ClimPilot par son **icône** de l'écran d'accueil (mode appli : pas de barres de Safari).
2. Toucher ☰. Attendu (**hypothèse**) : « Déconnexion » visible en bas.
3. Le toucher : la question « Se déconnecter du cloud sur cet appareil ? » doit s'afficher → répondre **Annuler**.
- Si l'appli n'est pas installée, **ne l'installe pas pour cet essai** : sur iPhone, l'appli de l'écran d'accueil a probablement un stockage séparé de Safari (il faudrait se reconnecter et attendre la synchro).

**Essai 3 — après la mission de correction, sur la copie d'essai (5 min)**
1. Dans Safari, ouvrir la copie d'essai, recharger jusqu'au nouveau numéro de cache.
2. Toucher ☰. Attendu : **sans glisser**, la ligne d'état de la synchro et « ⟳ Synchroniser · Déconnexion » sont visibles, au-dessus de la barre de Safari.
3. Toucher « Déconnexion ». Attendu : la question « Se déconnecter du cloud sur cet appareil ? » → répondre **Annuler**.
4. Faire défiler un long écran, puis ☰. Attendu : pied toujours visible.
5. Tourner le téléphone en paysage, ☰. Noter si le pied est visible (non testé ici).

## 3. Batterie, faketime, CI

### 3.1 Batterie complète (locale, `bash tests/run-all.sh`, rapport lu)
- **Passage final** (`bdd8412`, arbre propre, 13-14/12, 26 min) : **COMPLET, RÉUSSI — 1 701 réussis, 0 échoué, 0 SKIP**, 9 non bloquants : les 4 contrôles iPhone de A6 (« À TRANCHER », § 2.4) et les 5 « À TRANCHER » connus de Y. Suite A 22 / 0 (+ 4 non bloquants), AB 86 / 0, Q 64 / 0, W 64 / 0, Y 21 / 0, Z 55 / 0 ; toutes les autres étapes vertes.
- **Premier passage** (`e15867d`, A6 encore strict) : 1 701 réussis, **4 échoués** = exactement les 4 contrôles iPhone de A6 (preuve rouge sur toute la batterie, § 2.3), 0 SKIP, 5 non bloquants (Y). Toutes les autres suites vertes.
- Rapports lus (`rapport.md`) ; journaux gardés hors dépôt.

### 3.2 faketime (suites touchées : A et AB)
`CP_SUITES="suiteA suiteAB-securite" faketime "<date> 10:00:00" bash tests/run-all.sh` sur `bdd8412` (date lue dans chaque rapport) :

| Date simulée | Suite A | Suite AB |
|---|---|---|
| samedi 19/12/2026 | 22 / 0, 4 non bloquants (A6) | 86 / 0 |
| dimanche 20/12/2026 | 22 / 0, 4 non bloquants (A6) | 86 / 0 |
| mardi 05/01/2027 | 22 / 0, 4 non bloquants (A6) | 86 / 0 |

A6 ne lit aucune date (ni la vraie, ni `REF`) : rien n'en dépend.

### 3.3 Batterie complète sur la copie corrigée (hors dépôt)
Copie de `bdd8412` hors dépôt + les 3 changements du § 2.5 (`next-theme.css` l. 155, `sw.js` 1137 → 1138, `A6_DEFAUT_CONNU=false`), jamais commitée ; `bash tests/run-all.sh` complet (14/12, 26 min) :
- **COMPLET, RÉUSSI — 1 705 réussis, 0 échoué, 0 SKIP**, 5 non bloquants (seulement les « À TRANCHER » connus de Y).
- Suite A **26 / 0 en bloquant** (les 4 contrôles iPhone passent, le garde-fou ne se déclenche pas).
- Y 21 / 0, Z 55 / 0, W 64 / 0, AB 86 / 0 (dont AB12, empreintes des golden), X 8 / 0 (mise à jour du cache) : **la correction proposée ne change aucun golden** et ne casse aucune autre suite.
- Le rapport affiche « commit `null` » : la copie n'est pas un dépôt git (voulu : elle ne doit jamais être commitée).

### 3.4 CI (contrôle « batterie complète », rapport lu par `gh api …/check-runs`)
| Tête | Événement | Run | Résultat |
|---|---|---|---|
| `bdd8412` | push | 259 | **vert** |
| `bdd8412` | pull_request (#31) | 260 | **vert** |
| tête finale (+ ce compte rendu) | push et pull_request | voir #31 | commit de documentation seule |

Rapport de la CI pour `bdd8412` (contrôle « rapport — batterie complète ») : **COMPLET, RÉUSSI — 1 697 réussis, 0 échoué, 2 SKIP (les 2 connus de l'autotest), 9 non bloquants** (4 de A6, 5 de Y). Suite A 22 / 0, Q 64 / 0, AB 86 / 0.

### 3.5 Conflits avec #24
`git merge-tree --write-tree` de cette branche avec `origin/correctif/compte` : **aucun conflit** (code 0). #24 ne touche ni `tests/suiteA.mjs` ni `tests/suiteAB-securite.mjs`. Je n'ai modifié aucun fichier que #24 modifie (`tests/run-all.sh`, `tests/isolation/rapport.mjs`, `tests/LISEZMOI.md`, `tests/banc-appareils.mjs`, `docs/FILE-DES-MISSIONS.md`…) : c'est pourquoi le test est dans la suite A, qui existe déjà, et pas dans une nouvelle suite, qu'il aurait fallu inscrire dans `run-all.sh` et `rapport.mjs`.

## 4. `git diff --stat origin/main`
```
 docs/OUTILLAGE-7-COMPTE-RENDU.md | (ce fichier, nouveau)
 tests/suiteA.mjs                 |  69 +++++++++++++-   (bloc A6 + 2 imports)
 tests/suiteAB-securite.mjs       |   4 +-             (libellé et commentaire AB12)
```

Aucun fichier de l'appli (`index.html`, `sw.js`, `signer.html`, `next-*.js`, `next-*.css`, `vendor/`, `supabase/`) : pas de changement de cache ni de version. Aucun golden touché.

## 5. Ce qui n'a pas pu être vérifié, et écarts
- **Aucun vrai iPhone, aucun vrai Safari.** La cause est **probable**, pas certaine : elle colle à toutes les observations et à la règle documentée de Safari, mais seul l'essai 1 (§ 2.7) la confirme sur l'appareil.
- **Valeur de la grande hauteur** (750 px) : **hypothèse**. Le test échoue dès ≈ 705 px ; si un jour un vrai iPhone montre un écart plus petit, il faudra revoir `GRANDE_H`.
- **Paysage, iPad, autres iPhone** : non testés.
- **WebKit** : installé hors dépôt pour la sonde (et ses dépendances système dans la machine de la session, éphémère) ; ni la batterie ni la CI ne l'utilisent.
- **Outil Projects absent** : copie du compte rendu dans le Project non faite.
- **`docs/FILE-DES-MISSIONS.md` et `tests/LISEZMOI.md` non modifiés** : #24 les touche (lignes à ajouter au § 6).
- **Nom de branche** : la consigne système de la session proposait `claude/trusting-dirac-rjzbf7` ; j'ai suivi le prompt de la mission (`outillage/menu-iphone-7`), comme OUTILLAGE-4 à 6.
- Le hook des secrets a bloqué une fois un `git commit` dans une copie hors dépôt (dossier qu'il ne pouvait pas identifier) : commit abandonné, inutile. Aucun `CP_SECRETS_OK` utilisé.

## 6. Lignes à ajouter (fichiers non modifiés ici : #24 les touche)
**`docs/FILE-DES-MISSIONS.md`, section « Outillage »** :
- `| OUTILLAGE-7 : menu ☰ sur iPhone (pied du menu et « Déconnexion » sous la barre de Safari) : test A6 (suite A, iPhone simulé, non bloquant tant que non corrigé, décision de Gab du 13/12), correction proposée non appliquée ; libellé AB12 | outillage/menu-iphone-7 | fait le 13-14/12 (Opus 5.5), PR #31 en brouillon ; docs/OUTILLAGE-7-COMPTE-RENDU.md | relecture ChatGPT + Fable 5.1, essai 1 sur l'iPhone, fusion par Gab | Gab |`
- Ligne suivante : `| CORRECTIF-MENU : appliquer le diff du § 2.5 d'OUTILLAGE-7 (next-theme.css l. 155, const C= de sw.js, A6_DEFAUT_CONNU=false) | correctif/menu-iphone | à lancer par Gab, après #24 et #31 | session Claude Code, puis essai 3 sur l'iPhone | Gab |`

**`tests/LISEZMOI.md`, nouvelle section « Ajouts 13/12/2026 (OUTILLAGE-7) »** :
- `suiteA.mjs`, bloc A6 : menu ☰ sur iPhone 14 simulé (écran 390 × 664, `vh` / `lvh` réécrits à 750 px dans les fichiers servis : règle de Safari barres affichées) ; pied du menu, « ⟳ Synchroniser » et « Déconnexion » visibles et cliquables (`elementFromPoint`, toucher réel avec espion) ; témoin PC 577 × 546. Tant que `A6_DEFAUT_CONNU` vaut `true`, les 4 contrôles iPhone sont « À TRANCHER » ; un contrôle bloquant signale la disparition du défaut.

## 7. Sources
- [web.dev — The large, small, and dynamic viewport units](https://web.dev/blog/viewport-units)
- [WebKit Bugzilla — bogue 141832 (vh et barres de Safari)](https://bugs.webkit.org/show_bug.cgi?id=141832)

## 8. Fichiers à faire relire par ChatGPT
1. `tests/suiteA.mjs` : bloc A6 (l. 82 à 145), surtout la réécriture des `vh`, la mesure `elementFromPoint`, le toucher et la constante `A6_DEFAUT_CONNU` avec son garde-fou.
2. `tests/suiteAB-securite.mjs` : l. 585 et 596 (commentaire et libellé AB12 ; aucune empreinte changée).
3. `docs/OUTILLAGE-7-COMPTE-RENDU.md` : ce compte rendu (surtout § 2.1 cause, § 2.4 décision, § 2.5 diff proposé).

---

## Corrections après la relecture ChatGPT du 20/12 (mission CORRECTIONS-31)

> Rédigé le 20-21/12/2026 par Claude (Opus 5.5), exécutant. **Tests et documentation seulement** (aucun fichier de l'appli, aucun golden, aucun déploiement, aucune écriture Supabase). Tout est **sur la branche** `outillage/menu-iphone-7` (#31, **toujours en brouillon**). Rien en ligne (main), rien sur TEST.
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-CORRECTIONS-31-compte-rendu.md` n'est pas faite ; la section entière est dans le message final.

### Ce que Gab décide / fait (dans l'ordre)
1. **Rien à trancher de nouveau** : ta décision du 13/12 (non bloquant tant que ce n'est pas corrigé) est gardée, mais **resserrée** : « À TRANCHER » seulement si le seul problème est d'être sous le bas de l'écran. Tout autre défaut du menu est rouge bloquant (prouvé par 6 mutations, ci-dessous).
2. **Résultats** : batterie locale **1 703 réussis, 0 échec, 0 SKIP** (+ 9 non bloquants : 4 de A6, 5 connus de Y) ; faketime A vert aux 3 dates.
3. **CI de `81a370d`** : `pull_request` **verte** ; `push` **rouge sur 1 contrôle de la suite Q** (« Avoir PARTIEL », Q7) : c'est l'échec rare **connu** d'OUTILLAGE-5 (vrai défaut de l'appli, non corrigé), sans lien avec la suite A. CI de la tête finale : voir le message final.
4. **Ton geste** : faire relire **seulement** les fichiers modifiés depuis `c171e5e` (liste à la fin), par ChatGPT puis Fable 5.1 (`relecture-p10`), puis fusion de #31.
5. **Aucun conflit** avec #24 (`correctif/compte`) ni avec #32 (`outillage/webkit-8`) : aucun fichier en commun, `git merge-tree` sans conflit.

### A1. « À TRANCHER » seulement pour le défaut connu — certain (exécuté)
- **Changé** (`tests/suiteA.mjs`, fonction `seulementSousLeBas`) : un contrôle iPhone n'est « À TRANCHER » que si l'élément **existe**, a une **largeur et une hauteur non nulles**, est dans l'écran en haut, à gauche et à droite, et que son **bas est sous le bas de l'écran visible** (`bas > innerHeight`). En plus : si son centre est hors de l'écran, il faut « rien » sous le doigt ; si son centre est dans l'écran, il faut que ce soit le lien sous le doigt. Pour le pied : en plus, menu non défilé. Toucher : « À TRANCHER » seulement s'il n'a pas eu lieu parce que le centre de « Déconnexion » est sous le bas de l'écran.
- Tout le reste est **FAIL bloquant**, avec « HORS DU DÉFAUT CONNU (bloquant) » en tête du détail : lien absent, lien recouvert dans l'écran, pied de taille nulle, toucher dans l'écran sans appel, plus d'un appel, espion remplacé.
- **Preuves** (copies hors dépôt, journaux gardés hors dépôt, jamais commitées ; `CP_SUITES=suiteA bash tests/run-all.sh`) :

| Mutation | Résultat de la suite A | Contrôles iPhone |
|---|---|---|
| (a) code de l'appli de `main` (identique sur la branche, vérifié par `git diff origin/main`) | **RÉUSSI** : 24 réussis, 0 échoué, **4 « À TRANCHER »** | les 4 : « centre [135,710] hors de l'écran visible 390×664, sous le doigt : rien » |
| (b) lien « Déconnexion » retiré du pied | **ÉCHEC** : 22 / 4 | « Déconnexion » : FAIL `{"absent":true}` ; toucher : FAIL « lien absent » ; pied et « Synchroniser » restent « À TRANCHER » (vrai débordement) ; + témoin PC (2) |
| (c) élément fixe posé sur le bas du menu ouvert (dans l'écran), règle de Safari désactivée | **ÉCHEC** : 20 / 7 | « Synchroniser » et « Déconnexion » : FAIL « sous : DIV#mutC » ; toucher : FAIL « pas le lien : pas de toucher » ; + garde-fou (A2) ; + témoin PC (3) |
| (d1) `onclick="cloudLogout();cloudLogout()"` (correction CSS appliquée pour que le lien soit touchable) | **ÉCHEC** : 26 / 3 | toucher : FAIL « appels : 2, puis 2 500 ms plus tard » ; + garde-fou ; + témoin PC |
| (d2) `onclick="void 0"` (idem) | **ÉCHEC** : 26 / 3 | toucher : FAIL « aucun appel en 2 s ; appels : 0, puis 0 » ; + garde-fou ; + témoin PC |

- **Avec l'ancien test** (`c171e5e`), les mêmes copies (b), (c), (d2) donnaient côté iPhone **« À TRANCHER »** (non bloquant) au lieu de FAIL. La suite restait rouge **seulement** parce que la mutation cassait aussi le témoin PC. Un défaut propre à l'iPhone serait donc passé. C'était le trou signalé par la relecture.
- (c), premier essai : mon élément ajouté en fin de page était tombé dans un conteneur de taille nulle et ne recouvrait rien (le test était vert pour les liens, donc la mutation ne testait rien). Je l'ai vu, j'ai posé l'élément juste après `<body>` (sonde : 390 × 120 px en bas, `elementFromPoint` = l'élément) et j'ai rejoué. Les deux journaux sont gardés.

### A2. Garde-fou indépendant des autres contrôles — certain (exécuté)
- **Changé** : le contrôle bloquant « Le débordement connu du menu a disparu (pied entier dans l'écran) : passer A6_DEFAUT_CONNU à false… » se déclenche dès que le pied tient entier dans l'écran (`haut ≥ 0` et `bas ≤ innerHeight`), **quel que soit** le résultat des autres contrôles (avant : seulement si les 4 passaient).
- **Preuve (e)** : correction CSS du § 2.5 appliquée, `A6_DEFAUT_CONNU=true` → **ÉCHEC 28 / 1** : le **seul** rouge est le garde-fou (« pied de 550 à 648 px, écran 390×664 »).
- **Preuve (f)** : même copie, `A6_DEFAUT_CONNU=false` → **RÉUSSI 28 / 0**, aucun non bloquant.
- Le garde-fou se déclenche aussi dans (c), (d1), (d2) (pied visible) : voulu.
- **Limite (dite franchement)** : en (g), le pied mesure 0 × 0 et le garde-fou se déclenche aussi, avec un conseil trompeur (« passer à false »). Ce n'est pas dangereux : le pied est de toute façon FAIL bloquant.

### A3. Boîtes de dialogue : plus de `catch` vide — certain (lu)
- `p.on('dialog', d => d.dismiss().catch(e => errs.push('DIALOG non fermé : …')))` : l'erreur va dans `errs`, et c'est « Aucune erreur de page » (bloquant) qui la signale. Pas de mutation dédiée : provoquer un échec de `dismiss()` demanderait de modifier Playwright. Dans tous les passages, « Aucune erreur de page » est vert.

### A4. Simulation contrôlée — certain (exécuté)
- **Changé** : si `r.fetch()` échoue pour un fichier à réécrire, l'échec est noté et la requête est **abandonnée** (`r.abort()`, plus de `r.continue()` muet). Un statut autre que 200 est aussi noté. Deux contrôles **bloquants** (cas iPhone seulement) :
  - « Règle de Safari : tous les fichiers à réécrire se chargent » : sur `main`, **49 fichiers réécrits, 7 remplacements** ;
  - « Règle de Safari appliquée à next-theme.css » : sur `main`, **3 remplacements** ; `vh` des 3 règles `.side` avant : « aucun, 100vh, 100vh » ; après : « aucun, aucun, aucun ».
- **Preuve (g)** : chargement de `next-theme.css` détourné dans la copie du test vers `127.0.0.1:9` (refusé) → **ÉCHEC 22 / 7** : « échecs : next-theme.css : route.fetch: connect ECONNREFUSED 127.0.0.1:9 » et « next-theme.css non réécrit (pas servi par la route) », plus les contrôles du menu en FAIL bloquant « HORS DU DÉFAUT CONNU ». Avec l'ancien code, la page aurait reçu le fichier **non réécrit** sans rien dire.

### A5. Toucher — certain (exécuté)
- **Changé** : le toucher n'a lieu que si le centre de « Déconnexion » est dans l'écran **et** que `elementFromPoint` y donne le lien (ou un de ses descendants), mesuré juste après la pose de l'espion. Sinon pas de toucher, et la raison est dans le détail.
- `window.cloudLogout === espion` est vérifié **juste avant** le toucher (sinon pas de toucher, FAIL) et **après**.
- Après le toucher : attente de l'appel **2 s au plus** (`waitForFunction`, délai dépassé noté dans le détail), puis recontrôle **500 ms plus tard** : il faut 1 appel, puis toujours 1.
- **Preuves** : (b), (c), (d1), (d2) ci-dessus ; témoin PC sur `main` : « toucher en [135,506] (espion en place) ; appel reçu ; appels : 1, puis 1 500 ms plus tard ; espion toujours en place : oui ».

### A6. Défilement noté pour information — certain (exécuté)
- Dans le détail du contrôle « Toucher » : `window.scrollY` et `document.body.scrollTop` **avant l'ouverture**, **après stabilisation** et **après le toucher** (s'il a eu lieu). Information seulement, aucun verdict.
- Sur `main` : 0 et 0 partout (iPhone et PC).

### A7. Compte rendu corrigé — certain (lu)
- § 2.4 : la phrase « La constante ne peut pas être oubliée » était **trop catégorique**. Elle est remplacée : le garde-fou rend un oubli **visible**, mais il ne protège pas d'une modification de la constante ou du garde-fou lui-même ; c'est la relecture qui le voit.
- § 1 (AB12) : précisé que « l'accord écrit de Gab » relève de la **procédure** (règle 4, relecture de la demande de fusion), **pas** du contrôle automatique. AB12 vérifie seulement les empreintes inscrites.

### Batterie, faketime, CI
- **Batterie complète locale** (`81a370d`, arbre propre, Chromium 141, rapport lu) : **COMPLET, RÉUSSI : 1 703 réussis, 0 échoué, 0 SKIP**, 9 non bloquants (4 de A6, 5 connus de Y). Suite A 24 / 0 (+ 4), AB 86 / 0, Y 21 / 0, Z 55 / 0 : aucun golden touché.
- **faketime, suite A** (`CP_SUITES=suiteA faketime "<date> 10:00:00" bash tests/run-all.sh`, date lue dans chaque rapport) : samedi 19/12/2026, dimanche 20/12/2026, mardi 05/01/2027 : **24 / 0, 4 « À TRANCHER »** aux trois dates.
- **CI de `81a370d`** (contrôle « batterie complète ») :
  - `pull_request` : **verte** ;
  - `push` : **ÉCHEC sur 1 contrôle**, « Avoir PARTIEL fait sur le PC : le téléphone pas à jour ne refacture pas le chantier… » (suite Q). Rapport de la CI : 1 698 réussis, 1 échoué, 2 SKIP connus, 9 non bloquants ; suite A 24 / 0 (+ 4). **Probable** : c'est l'échec intermittent **connu** de Q7, documenté dans `docs/OUTILLAGE-5-COMPTE-RENDU.md` § 1.2 (vrai défaut de l'appli : « Facturer » numérote sur l'appareil pendant les premières secondes du chargement ; test volontairement non modifié). Le même commit l'a passé sur l'autre événement, et cette branche ne touche ni la suite Q ni l'appli.
  - Tête finale (+ ce compte rendu) : voir le message final.
- **Conflits** : `git merge-tree --write-tree` contre `origin/correctif/compte` (`031b6cc`) et `origin/outillage/webkit-8` (`954480f`) : **code 0, aucun conflit**, aucun fichier modifié en commun.

### `git diff --stat c171e5e` (avant ce commit de compte rendu)
```
 tests/suiteA.mjs | 96 +++++++++++++++++++++++++++++++++++++++++++-------------
 1 file changed, 74 insertions(+), 22 deletions(-)
```
Plus ce fichier (`docs/OUTILLAGE-7-COMPTE-RENDU.md` : § 1, § 2.4 et cette section).

### Ce qui n'a pas pu être vérifié
- Toujours **aucun vrai iPhone** (inchangé, § 5).
- A3 : pas de mutation qui fasse échouer `dialog.dismiss()` (il faudrait modifier Playwright).
- La CI `push` de `81a370d` est rouge sur Q7 (voir ci-dessus) ; je ne l'ai pas relancée (pas de commit vide, pas de relance pour forcer le vert).

### Fichiers à refaire relire (modifiés depuis `c171e5e`)
1. `tests/suiteA.mjs` : bloc A6 (l. 82 à 197).
2. `docs/OUTILLAGE-7-COMPTE-RENDU.md` : § 1 (précision AB12), § 2.4 (phrase corrigée), et cette section.
