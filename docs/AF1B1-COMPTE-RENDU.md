# ClimPilot — Mission AF1-B1a (factures) : compte rendu

> Rédigé le 24/12/2026 par Claude, **exécutant**. Accords écrits de Gab : Q1 à Q4 du 11/11/2026, B1 à B6 du 23/12/2026.
> **Pas d'outil Projects dans cette session** : la copie dans le Project (`claude/ClimPilot-AF1B1-compte-rendu.md`) n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/af1b1-factures`, demande de fusion [#36](https://github.com/gablry8/cp-gl2607/pull/36) en brouillon. Rien en ligne (main), rien sur TEST, aucune base lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), ton essai (§ 7, 10 minutes), puis ta fusion et F5 sur chaque appareil.
2. **Blocages voulus**, pas des pannes : pendant les premières secondes, « Facturer » et « Avoir » refusent ; une fois la facturation réelle commencée, un appareil pas connecté ou sans SIRET ne facture plus du tout, même en TEST.
3. **À confirmer** : une vraie facture existe et la date de démarrage affichée sur l'appareil est dans le futur → je bloque aussi (B4 parlait seulement d'une décision introuvable).
4. **À confirmer** : deux défauts voisins trouvés et corrigés ici, parce que B6 et le lot 3 ne tenaient pas sans eux (§ 4.3) : une facture identique prise pour « modifiée », et un **2ᵉ avoir** créé après une réponse perdue.
5. **Cas sans solution pour l'instant** : réponse perdue, puis chantier modifié. La facture est bonne, mais son PDF n'est fait nulle part : l'alerte reste sur l'appareil jusqu'à un avoir total. La vraie réponse est l'option (a), mission AF1-B2.
6. **Suivantes** : AF1-B1b (la pastille « pas encore envoyé », T17), puis AF1-B2 (option (a), avec une migration).

---

## 1. Ce que ça change pour toi
- Un clic trop tôt ne sort plus de faux numéro ni de mauvais montant (315 € au lieu de 273 € dans l'exemple).
- Une fois la facturation réelle commencée, un appareil déconnecté ne fabrique plus de fausse facture « TEST » pour un vrai client.
- Le PDF d'une vraie facture n'est plus oublié : il repart tout seul, et un bandeau le dit tant qu'il n'est que sur l'appareil.

## 2. Lot 1 — « Facturer » pendant le démarrage (Q7)
- **Constat (certain, exécuté)** : avant le branchement de `next-emission.js`, les boutons appelaient les fonctions du cœur, qui donnaient `F-AAAA-001` sur l'appareil, sans registre.
- **Rouge** sur `main` : 25 échecs sur 35. **Vert** : 35 / 35.
- **Correction** : une seule garde, `cpFactureAttend` (`index.html`), en première ligne des quatre fonctions de facturation ; `nextFacNum` lève une erreur ; `printFacture` sort sans imprimer ; même garde pour l'avoir. Le repère « branché » est posé à la fin de `envelopper()`, seulement si tout est branché.
- `next-emission.js` introuvable (404) : l'appli démarre, facturer reste refusé avec le message.

## 3. Lot 2 — pas connecté, SIRET manquant, décision introuvable (C-N3)
- **Constat (certain, exécuté)** : ces appareils repassaient en démonstration. Et avec un SIRET vide **et** une connexion, une vraie facture sortait sans SIRET.
- **Rouge** sur `main` : 26 échecs sur 40. **Vert** : 40 / 40.
- **Correction** : `raisonBlocage()` donne la raison (« cloud », « siret », « decision »). L'émission s'arrête dessus **avant** toute question et tout appel au serveur (0 appel vérifié). Un message propre à chaque cas.
- Avoir d'un document d'essai : numéro `TEST-AV`, rien au serveur (B3). Confirmation avant un document TEST si pas connecté avec un SIRET (Q4).
- **Suite H** : son document de démonstration est fabriqué avant le démarrage. Ce qu'elle vérifie n'a pas changé.

## 4. Lot 3 — PDF et XML jamais oubliés (C-N2, option (b))
### 4.1 Constat, rouge, vert
- **Constat (certain, exécuté)** : un dépôt sans réponse ne laissait aucune marque, le PDF n'était jamais renvoyé. Un appareil connecté plus de 2,5 s après l'ouverture n'était jamais rapproché du registre.
- **Rouge** sur `main` : 33 échecs sur 57. **Vert** : 58 / 58.
### 4.2 Correction
- La copie porte la marque « à déposer » **avant** l'appel. Elle part après un dépôt réussi.
- Reprises : à chaque connexion, au retour du réseau, après un envoi accepté, et toutes les 2 minutes tant qu'un fichier attend. Un seul rapprochement par connexion.
- Anciennes copies sans marque : déposées si le serveur n'a rien. Copies venues du serveur : marquées, jamais renvoyées.
- Refus du serveur : un essai par ouverture, le bandeau dit « refusé ». « Réessayer » le retente.
- Bandeau (B5) : après un échec ou 30 s ; ordre rouge, « connexion fermée », PDF, orange. Un appel sans réponse est abandonné à 25 s (délai existant), le bandeau peut donc venir à 25 s.
- Registre des documents : « PDF pas encore sur le serveur (émise sur un autre appareil) ». Rien de nouveau dans les données synchronisées. Un premier jet n'affichait pas la ligne si l'écran était déjà ouvert : vu par le passage WebKit de la CI, corrigé (`85289e7`), avec son test.
- Réponse perdue (B6) : PDF et XML refabriqués seulement si le contenu du serveur est celui que l'appareil avait envoyé **et** si le PDF ressort pareil. Vérifié pour les quatre sortes de factures : **identiques au caractère près** à une émission normale.
### 4.3 Deux défauts trouvés en route, corrigés
- **Facture identique prise pour « modifiée » (certain)** : PostgreSQL range les clés du contenu dans un autre ordre (vérifié sur la version 16 locale), et l'appli comparait texte à texte. Après une réponse perdue, le même clic affichait à tort « modifié depuis » et ne faisait pas de PDF. Comparaison refaite sans tenir compte de l'ordre.
- **2ᵉ avoir (certain)** : avoir enregistré au serveur, réponse perdue, appli rouverte → la demande était oubliée et le même formulaire créait un deuxième avoir. La demande reste maintenant en attente, le même formulaire reprend le premier.

## 5. Vu en passant, non corrigé
- Un **paiement noté pendant le démarrage** n'est jamais envoyé au journal du serveur.
- Enregistrer un **devis ouvert pendant cette même fenêtre** passe par l'ancien formulaire.
- L'étiquette du menu « facture(s) en attente d'émission » compte aussi un avoir en attente : le mot est faux dans ce cas.
- Une facture émise ici dont la copie a été effacée de l'appareil s'affiche « émise sur un autre appareil » : l'appli ne peut pas faire la différence.
- **Suite AG, essai « heure corrigée en arrière »** : rouge sous WebKit 2 fois sur 3 sur cette branche, vert 8 fois sur 8 juste avant.
  - **Certain** : l'essai est fragile, sur `main` aussi. À chaque ouverture, l'appli enregistre son suivi mensuel vers 2 s, puis l'envoie 4 s après. L'essai n'attend que 6 s avant de refermer. En réduisant cette attente à 4,9 ou 5,2 s (Chromium), `main` et la branche donnent la même trace que le rouge : 2 envois, un rechargement, puis la carte.
  - **Probable** : même cause sous WebKit, sur une machine lente. Pas rejoué sous WebKit, absent de cette session.
  - **À faire** (outillage) : attendre la fin de l'envoi au lieu de 6 s fixes.

## 6. Pas vérifié
- Le vrai serveur : tout est joué sur un serveur simulé. Ton essai (§ 7) est le premier passage sur la base TEST.
- Un vrai iPhone : seulement un écran simulé de 390 × 664.
- Le mode « Résultat inconnu » (réponse perdue) ne se provoque pas à la main : il n'est vérifié que par les tests.

## 7. Ton essai (≈ 10 min, copie d'essai, base TEST)
**Avant** : construis la copie depuis cette branche (`bash tools/essai/construire-copie-essai.sh`, `essai-config.js` rempli avec TEST). Il faut le SIRET fictif d'essai, la facturation réelle démarrée sur TEST, et trois chantiers pas encore facturés.
1. Déconnecte-toi, puis « Continuer sans connexion ». Touche 🧾 sur un contrat. Attendu : « Facture NON émise… », aucun numéro, le contrat reste à facturer.
2. Regarde le bas du menu. Attendu : « Facturation bloquée : pas connecté ».
3. Reconnecte-toi, attends 5 secondes, touche 🧾 sur le même contrat. Attendu : **une** facture `F-…`, son PDF s'ouvre.
4. Facture le deuxième chantier et coupe le réseau **dès que le PDF s'affiche**. Attendu : le PDF était souvent déjà parti, donc rien. Sinon, sous 30 secondes : « F-… : PDF pas encore sauvegardé sur le serveur ».
5. Remets le réseau. Attendu : le bandeau disparaît en quelques secondes.
6. Ferme et rouvre l'appli, et touche 🧾 sur le troisième chantier **le plus vite possible**. Attendu : soit « ClimPilot finit de démarrer… » et rien d'émis, soit une facture normale au bon montant. Jamais un numéro sans PDF.
7. Fais un avoir total sur la facture de l'étape 3. Attendu : `AV-…`, et le contrat redevient facturable.

## 8. Preuves
| Contrôle | Résultat |
|---|---|
| Suite AK, nouvelle | **131 / 0** ; rouge sur `main` : 25 échecs sur 35 (lot 1), 26 sur 40 (lot 2), 33 sur 57 (lot 3) |
| Contre-épreuves | 10 corrections retirées une par une, toutes attrapées (2 à 23 échecs). Pour le SIRET, il faut retirer les deux arrêts : l'un couvre l'autre |
| Suites voisines (toutes sauf Q), code du lot 3 | aucun échec dû au code. La suite D (vitesse) a échoué une fois, machine surchargée ; rejouée au calme : 18 / 0 |
| Essai automatisé de la copie d'essai (adresse fictive, serveur simulé) | avant la dernière correction (`85289e7`) : 13 / 13 sur PC et au format iPhone ; 32 écrans, 0 erreur JavaScript, 0 ligne « Content Security Policy » |
| Suite Q, cinq fois | **64 / 64** à chaque passage (sur `0d0d888`) |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 | suites AK, C, AD, E, G, H, I, N, P, U, V, W, Y, Z : **0 échec** aux trois dates ; AK rejouée après la dernière correction : 131 / 0 trois fois |
| Batterie complète, cette machine | `13d278f` : **2 216 / 0, 0 SKIP**, les 5 « À TRANCHER » connus. `85289e7` : **2 217 / 0, 0 SKIP**, les mêmes 5 (un contrôle de plus) |
| CI, « batterie complète » | `13d278f` : **verte sur les deux événements**, 2 212 / 0 / 2 SKIP connus. `85289e7` : **verte sur les deux événements**, 2 213 / 0 / 2 SKIP connus. Seuls des documents ont changé après `85289e7` |
| CI, WebKit (indicatif, le moteur de l'iPhone) | `13d278f` : rouge, 7 échecs non classés : 5 sont le bruit connu du géocodage coupé par le banc (maintenant classé), 1 était le défaut du registre ci-dessus, 1 est dans la suite AG, non modifiée. `85289e7` : **vert** sur le push ; **rouge** sur la demande de fusion pour un seul contrôle, celui de la suite AG (§ 5). Ce travail ne bloque rien |
| Golden | `git diff --stat origin/main -- tests/golden` : **vide** |
| Contrôle des secrets | rien signalé, aucune dérogation |

`git diff --stat origin/main` (hors `docs/`) :
```
 index.html                  |  45 ++++--
 next-addons.js              |   7 +-
 next-avoir.js               |   1 +
 next-devis2.js              |   2 +-
 next-emission.js            | 206 +++++++++++++++++++++----
 next-theme.css              |   2 +-
 sw.js                       |   2 +-
 tests/LISEZMOI.md           |  12 ++
 tests/banc-appareils.mjs    |  25 ++-
 tests/isolation/rapport.mjs |   2 +-
 tests/run-all.sh            |   3 +-
 tests/suiteAK-factures.mjs  | 367 ++++++++++++++++++++++++++++++++++++++++++++
 tests/suiteH-superpdp.mjs   |   9 +-
 tests/webkit/classement.mjs |   3 +-
 14 files changed, 625 insertions(+), 61 deletions(-)
```
`VERSION` et `NX_VERSION` inchangés, cache 1143 → 1144. Aucune enveloppe ajoutée, aucun `catch` vide ajouté, aucune clé dans `SYNC_KEYS`, rien dans `supabase/`. Aucun montant, arrondi ni mention changé.
**Banc de test** : `calme()` attend que l'émission soit branchée (suite Q, partie 7), et le serveur simulé rend les contenus comme PostgreSQL. Détail dans `tests/LISEZMOI.md`.
