# ClimPilot — Mission CORRECTIF-PANNE : compte rendu

> Rédigé le 22/12/2026 par Claude, **exécutant** de la mission. Accord écrit de Gab du 22/12/2026 : quatre lots, un commit par lot.
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-CORRECTIF-PANNE-compte-rendu.md` dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/panne`, demande de fusion [#33](https://github.com/gablry8/cp-gl2607/pull/33) en brouillon. Rien en ligne (main), rien sur TEST.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** de #33 par l'autre modèle (`relecture-p10`), puis ta fusion. Pas avant.
2. **Menu ☰ sur iPhone** : corrigé. « Synchroniser » et « Déconnexion » sont visibles sans glisser (vu en simulation, pas sur un vrai iPhone).
3. **Panne visible** : bandeau rouge ou orange dans la barre du haut, sur téléphone et PC. Un toucher explique quoi faire.
4. **À savoir** : sur téléphone, la barre du haut défile avec la page (c'était déjà le cas). Le bandeau se voit en haut de chaque écran, pas au milieu d'une longue liste. Dis si tu veux qu'il reste collé en haut (§ 2.5).
5. **Relevé bancaire sur Safari** : corrigé. Mesuré par la CI avec WebKit, le moteur de Safari : 1 px de débordement au plus, contre 50 avant (§ 3).
6. **Suite O** : la cause du rouge en CI est trouvée et corrigée, dans le test seulement.
7. **À décider** : le test de la connexion (suite AH) échoue parfois, sur `main` aussi. Ce n'est pas un défaut de l'appli. Correction d'une ligne proposée, non appliquée (§ 6).
8. **Essai iPhone de 5 minutes** : § 7, après la fusion.
9. **Première ouverture après la fusion** : aucune alerte, même si une panne dure. L'appareil commence à compter à ce moment-là ; l'alerte peut venir 24 h plus tard.

---

## 1. Lot 1 — menu ☰ (commit `6b7f2cd`)
- **Constat (certain, code lu)** : le menu faisait `100vh`. Safari compte cette hauteur barres repliées : le pied passait sous la barre du bas.
- **Correction** : `next-theme.css`, `.side` sous 860 px : `height:100dvh` juste après `height:100vh`. Un vieux navigateur garde l'ancienne valeur.
- **Test** : `A6_DEFAUT_CONNU=false`, les 4 contrôles bloquent. Trou bouché : un lien doit aussi être visible (`checkVisibility`) et touchable (`pointer-events`).
- **Contre-épreuves (hors dépôt)**, un défaut ajouté au CSS à chaque fois :

| Défaut ajouté | Avant la correction (réussis / échoués / « À TRANCHER ») | Après |
|---|---|---|
| aucun | 24 / 0 / 4 | 28 / 0 / 0 |
| `visibility:hidden` | 24 / 3 / 1 | 25 / 3 / 0 |
| `opacity:0` | 24 / 3 / 1 | 26 / 2 / 0 |
| `pointer-events:none` | 24 / 3 / 1 | 25 / 3 / 0 |

## 2. Lot 2 — panne visible (commit `75cdf2e`)
### 2.1 Ce qui s'affiche
Une seule alerte à la fois, dans cet ordre :
1. **Rouge** : « Non envoyé depuis N jour(s) : ces données ne sont que sur cet appareil ». Une modification attend depuis plus de 24 h.
2. **« Connexion fermée »** : le bandeau de la mission COMPTE, inchangé.
3. **Orange** : « Serveur injoignable depuis le JJ/MM ». Aucun échange réussi depuis plus de 24 h.

### 2.2 Pas de fausse alerte
- Rien ne s'affiche tant qu'un essai de **cette ouverture** n'a pas échoué, ou n'est pas resté 30 s sans réponse.
- « Ouverture » = lancement, ou retour à l'écran après plus de 2 minutes. Les échecs d'avant sont alors oubliés. Le seuil de 2 minutes est mon choix.
- Sans réseau (cave, réveil du téléphone) : 30 s de patience.
- La bibliothèque réessaie seule pendant environ 7 s avant d'annoncer un échec : l'alerte peut donc arriver quelques secondes après l'ouverture.

### 2.3 L'explication au toucher
Réseau, connexion à refaire, projet Supabase en pause (« Resume project »). Boutons « Réessayer » et « Export complet » (la fonction existante). Le bandeau part au premier échange réussi ; pour le rouge, quand les données sont vraiment parties.

### 2.4 Ce qui change aussi
- « Tout est noté. Tu peux décrocher. » est masqué quand le bandeau rouge est là.
- **Quand le serveur revient, ce qui attendait part tout seul** (dans la minute). Avant, si l'échec était vu par la vérification de chaque minute, il fallait attendre un autre déclencheur.
- Les deux dates sont dans `cpnext_sante`, sur l'appareil seulement : ni synchronisées, ni dans la sauvegarde. Rien n'est noté sur un appareil jamais connecté au cloud.
- Aucune enveloppe nouvelle : les fonctions sont modifiées sur place (`index.html`).

### 2.5 Limite sur téléphone
La barre du haut défile avec la page sur téléphone : comportement d'avant, non modifié. Sur PC, elle reste en haut, et le bandeau avec elle. Coller le bandeau sur téléphone est possible, mais prendrait environ 50 px en permanence pendant une panne.

### 2.6 Preuves
- **Ancien code : 38 réussis, 34 échoués. Nouveau code : 72 réussis, 0 échec** (suite `suiteAI-panne`, vraie bibliothèque supabase-js, iPhone 390 × 664 et PC). Les 38 verts sur l'ancien code sont les témoins : « aucun bandeau », « aucune erreur ».
- **Six contre-épreuves (hors dépôt)** : six défauts mis exprès dans l'appli, tous attrapés (de 1 à 12 échecs chacun).

## 3. Lot 3 — relevé bancaire sur Safari (commit `9a45f92`)
- **Correction** : `contain:paint` sur la seule liste « Facture » (`next-banque.js`). La liste « Mode de règlement » n'est pas touchée.
- WebKit est absent de la machine de travail : seule la CI mesure. Avant : débordement de 50 px.
- **Après (certain)** : suite P 138 / 0 en WebKit, sans tolérance, travaux WebKit réussis sur les deux événements. Le contrôle exige **0 ou 1 px**.
- La valeur exacte (0 ou 1) n'a pas été lue : elle est dans l'artefact de la CI, que le réseau de la session bloque. La tolérance « 2 à 60 px » est retirée ; l'essai sur « Mode de règlement » n'a pas été nécessaire.

## 4. Lot 4 — suite O (commit `36c550f`, test seulement)
Le téléphone relisait le serveur alors que son envoi précédent n'était pas fini. Le test attend maintenant la fin de cet envoi (10 s, sinon échec).

| Réponse à l'envoi du téléphone retardée de | Sans l'attente | Avec l'attente |
|---|---|---|
| 0 ms | — | 78 / 0 |
| 400 ms | **77 / 1**, valeur `{"decl":"2027-11-12","envoi":"2027-11-12"}` (celle de la CI) | 78 / 0 |
| 2 000 ms | — | 78 / 0 |

Même résultat à 400 ms avec l'appli de `main` : c'est bien le test. **À savoir** : le retard est mis sur l'envoi seul. En retardant toutes les réponses du téléphone, le rouge n'apparaît pas.

## 5. Vérifications
- **Batterie complète locale**, 42 étapes en quatre lots parallèles : **1 879 réussis, 1 échec, 0 non exécuté**. L'échec est AH24 (suite AH), une course du test qui existe aussi sur `main` (§ 6) ; la suite AH rejouée ensuite trois fois sur la branche : 101 / 0 à chaque fois.
- **Golden W, Y et Z** : identiques à `main` (aucun fichier de `tests/golden` modifié). Les 5 « À TRANCHER » de la suite Y sont ceux d'avant.
- **Dates simulées** (samedi 26/12/2026, dimanche 27/12/2026, 05/01/2027) sur les suites touchées A, AI, O et P : 28, 72, 78 et 138 réussis, 0 échec, aux trois dates.
- **CI** : **verte sur les deux événements, première tentative** (commit `d113765`, runs 288 et 289). Rapport : 1 876 réussis, 0 échec, 2 non exécutés connus, 5 « À TRANCHER » connus. WebKit : 1 441 réussis, 9 échecs tous déjà classés « banc », 0 côté appli. Le commit suivant ne change que des documents.
- `sw.js` : `const C=` 1140 → 1141, une seule fois. `VERSION` et `NX_VERSION` inchangés. CSP inchangée. Rien dans `supabase/`.

## 6. Trouvé en chemin, non corrigé (hors des quatre lots)
**Suite AH (COMPTE) : échec rare du test, sur `main` aussi. Certain (mesuré).**
- L'écran de connexion remet le curseur dans « e-mail » 80 ms après son ouverture. Si le test remplit les champs à ce moment-là, le mot de passe part dans le champ « e-mail ».
- Mesure : 2 saisies ratées sur 186 avec `main`, 3 sur 186 avec cette branche.
- Suite entière rejouée trois fois de chaque côté : branche 101 / 0 trois fois ; `main` 101 / 0 deux fois et 99 / 2 une fois (AHB1, AHB3).
- Pour toi : aucun effet attendu, personne ne tape un mot de passe dans les 80 ms.
- Correction proposée, dans `seConnecterCode` et `seConnecter` (tests) : attendre que le curseur soit dans « e-mail » avant de taper. À ajouter à la prochaine mission OUTILLAGE.

## 7. Essai sur ton iPhone (5 minutes, après la fusion)
1. Ferme complètement ClimPilot, rouvre-le deux fois. **Attendu** : « Synchronisé » dans le pied du menu ☰.
2. Dans Safari, barres du navigateur affichées, touche ☰. **Attendu** : « ⟳ Synchroniser » et « Déconnexion » visibles sans glisser. Ne touche pas « Déconnexion ».
3. Ouvre le relevé bancaire et charge un relevé. **Attendu** : la fenêtre ne dépasse pas à droite, la liste « Facture » est lisible.
4. Touche la liste « Facture » et choisis une ligne au doigt. **Attendu** : le choix s'ouvre et reste affiché. Ferme **sans valider**.
5. Regarde la barre du haut. **Attendu** : aucun bandeau.

## 8. Ce qui n'a pas pu être vérifié
- Un vrai iPhone : tout est vu en simulation (Chromium ; WebKit en CI).
- Une vraie pause Supabase : la réponse « projet en pause » (code 540) est imitée.
- La copie du compte rendu dans le Project (outil absent).
