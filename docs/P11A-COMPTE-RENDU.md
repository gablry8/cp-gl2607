# ClimPilot — Mission P11-A : compte rendu

> Rédigé les 23 et 24/12/2026 par Claude, **exécutant**. Accords écrits de Gab : lot 0 du 23/12/2026, le reste du 11/11/2026.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/p11a-export`, demande de fusion [#34](https://github.com/gablry8/cp-gl2607/pull/34) en brouillon. Rien en ligne (main), rien sur TEST, aucune base lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** de #34 par l'autre modèle (`relecture-p10`), essai § 7, puis ta fusion et F5 sur chaque appareil.
2. **Regarde sur ton Drive le nom du fichier du 22/12.** `ClimPilot_sauvegarde_…` : ce n'est **pas** un export complet, il n'a ni le registre des factures ni les signatures (§ 4). Refais un export complet sur le PC dans tous les cas.
3. **À décider** : sur iPhone, le bouton visible sur le tableau de bord est celui de la sauvegarde partielle. Le remplacer par l'export complet ? Je le conseille.
4. **À décider** : la ligne « dernier export il y a N jours » est **invisible depuis toujours**, sur tous les appareils (§ 5). L'afficher sur iPhone ? Je le conseille.
5. **À décider** : sur iPhone, le message de fin d'export disparaît en 4 secondes, même quand l'export est incomplet. Le garder jusqu'à « Compris », comme sur PC ? Je le conseille.
6. **Base perdue : le registre des factures ne se reconstruit pas aujourd'hui.** À prévoir dans AF1-B, avant tes premières vraies factures (`docs/PROCEDURE-REPRISE.md` § 2.5).
7. La carte s'affiche aussi sur « Ma journée », pas seulement sur le tableau de bord : l'appli s'ouvre là.
8. Base en pause : elle ne te déconnecte plus. Supabase laisse maintenant **1 an** pour la relancer (90 jours en novembre).

---

## 1. Lot 0 — base en pause (commit `7aca9b9`)
- **Constat (certain, exécuté)** : Supabase répond 540 quand le projet est en pause. Si le jeton de connexion a expiré, la bibliothèque ne sait pas que c'est passager : elle efface la session, et l'écran de connexion recouvre l'appli.
- **Correction** : `cpFetchPause` (`index.html`), passée à `createClient`, change une réponse 540 en 503. Les autres réponses ne sont pas touchées.
- **Preuve** : suite AI, contrôle AI13, iPhone et PC, avec et sans modification à envoyer. Ancien code : **80 réussis, 14 échoués**. Nouveau : **94 / 0**. Quand le serveur revient, tout repart seul.
- **Test de connexion instable (suite AH)** : les tests attendent que le curseur soit dans le champ avant de taper. Deux passages d'affilée, puis un troisième avec les autres suites : **101 / 0** à chaque fois.

## 2. Export complet chaque semaine, sur ordinateur (commits `6a5c51d` et `cd5f7f6`)
- **Quand** : ordinateur (pointeur fin et fenêtre d'au moins 900 px, donc un iPad avec trackpad), connecté, serveur lu depuis l'ouverture, dernier export de **plus de 7 jours** ou inexistant. Un export fait sur n'importe quel appareil compte.
- **« Plus tard »** : plus de carte aujourd'hui, sur cet appareil. Clé `cpnext_export_reporte`, ni synchronisée ni sauvegardée.
- **Fin d'export** : message avec le nom du fichier et où le ranger. Il reste jusqu'à « Compris », même si l'appli se recharge. Un export incomplet donne un message orange et la carte reste.
- **Attente voulue** : la carte n'apparaît qu'après la première lecture du serveur. Sinon elle proposerait un export déjà fait ailleurs, ou un export incomplet.
- **Défaut de ma première version, trouvé par la CI et corrigé** (`cd5f7f6`) : si l'heure de l'ordinateur reculait un peu pendant l'ouverture, la carte pouvait manquer. Le passage Safari (WebKit) était rouge par moments ; reproduit ensuite sous Chromium. Un repère en mémoire remplace la comparaison d'heures. Test : 67 / 1 avant, 68 / 0 après. Que ce soit bien la cause sous WebKit est **probable** (même relevé, horloge jamais mesurée là-bas).
- **Pas d'enveloppe nouvelle** : branchement dans celle de `checkBackup` (`next-fiabilite.js`) et dans `next-assistant.js`.

## 3. Bloc « Sauvegardes » (Paramètres, tous les appareils)
- Trois lignes en lecture seule : Supabase (texte fixe), copies ClimPilot dans Supabase, copie hors Supabase. Un bouton mène à l'export. Aucun bouton « Restaurer ».
- **Écart au dossier (AG6)** : l'alerte « aucune nouvelle copie quotidienne » demande une condition de plus : des données envoyées plus de 24 h après la dernière copie. Le serveur ne copie que s'il y a un changement : sans cela, trois jours sans travailler donnaient une fausse alerte.

## 4. Ton export du 22/12 sur iPhone
Essais sur le code en ligne, profil iPhone simulé. **Certain** pour les essais ; **je n'ai pas lu ton Drive**.

| Cas | Fichier | Date notée | Date au serveur |
|---|---|---|---|
| Export complet réussi, appli laissée ouverte | complet | oui | oui |
| Export complet, appli fermée en moins de 4 s | complet | oui, sur l'iPhone | **seulement à la prochaine ouverture** |
| Base en pause, jeton encore valable | **incomplet** | non (essai incomplet noté) | au retour de la base |
| Base en pause, jeton expiré (déconnecté) | **incomplet** | non | rien avant de se reconnecter |
| Bouton « Télécharger la sauvegarde (JSON) » du tableau de bord | **sauvegarde partielle** | **jamais** | **jamais** |

- **Explication la plus probable** : le dernier cas. C'est le seul bouton de sauvegarde visible sur le tableau de bord de l'iPhone. Le nom du fichier le dira.
- **Deuxième piste** (hypothèse) : la base était en pause à ce moment-là. Le lot 0 corrige la déconnexion ; l'export reste incomplet tant que la base dort, c'est normal.
- **Non corrigé** : le cas des 4 secondes. Envoyer tout de suite pourrait recharger l'appli pendant le téléchargement. La date part à l'ouverture suivante.

## 5. Trouvé en chemin, non corrigé
- **Ligne de rappel d'export invisible (certain)** : le code l'écrit dans la page, mais `.syncbanner{display:none}` la cache, sur PC comme sur iPhone. Les tests ne le voyaient pas. Je n'y ai pas touché : « Téléphone : rien de nouveau ».
- **Deux messages possibles sur PC** avant le premier export : la carte et l'ancien bandeau « ClimPilot 1.10 ». L'ancien part après un export complet.

## 6. Preuves
| Contrôle | Résultat |
|---|---|
| Suite AG, code de `main` (`36eef59`) | **26 réussis, 42 échoués** (les 26 sont des témoins : « pas de carte », « aucune erreur ») |
| Suite AG, nouveau code | **68 / 0** |
| Suites A, Q, R, U, W, X, Y, Z, AB, AH, AI | 0 échec ; golden W, Y, Z identiques, suite U inchangée |
| Contre-épreuves | 7 défauts mis exprès dans l'appli (hors dépôt, suite AG alors à 66 contrôles), tous attrapés : pointeur 65 / 1, seuil 65 / 1, première lecture 64 / 2, « Plus tard » sauvegardé 64 / 2, message de fin 62 / 4, fausse alerte 65 / 1, réponse 540 (suite AI) 80 / 14 |
| Batterie complète | en session sur `cd5f7f6` : **1 970 / 0, 0 SKIP**, 5 « À TRANCHER » connus. Ensuite, une seule ligne de test a changé : suite AG rejouée, 68 / 0 |
| `faketime` sur AG : samedi 26/12, dimanche 27/12, 05/01/2027 | 68 / 0 aux trois dates (suite AI : 94 / 0) |
| Copie d'essai, automatisée (adresse fictive, serveur simulé) | **12 / 12** : carte, export téléchargé, relu et réimporté, bloc Sauvegardes, 33 écrans sur PC et sur iPhone, 0 erreur JavaScript, 0 refus de la CSP. Captures regardées. |
| Reprise sur une base vide simulée | données remontées à l'identique, avec import et sans import ; numéro de la dernière facture retrouvé |
| Contrôle des secrets | rien signalé, aucune dérogation |
| CI | « batterie complète » **verte sur les deux événements**, première tentative, sur `cd5f7f6` : 1 966 / 0 / 2 SKIP connus (runs 51485511558 et 51485521258). WebKit (indicatif, non bloquant) : un passage vert, un rouge dû au test seul (relecture pendant un rechargement), corrigé ensuite. Tête finale : contrôles de la demande #34 |

`git diff --stat origin/main` :
```
 docs/FILE-DES-MISSIONS.md   |   7 +-
 docs/P11A-COMPTE-RENDU.md   | 103 +++++++++++++++++++++++++++++
 docs/PROCEDURE-REPRISE.md   |  82 +++++++++++++++++++++++
 index.html                  |  14 ++--
 next-assistant.js           |  91 ++++++++++++++++++++++++--
 next-fiabilite.js           |   1 +
 sw.js                       |   2 +-
 tests/LISEZMOI.md           |  14 ++++
 tests/banc-appareils.mjs    |   5 ++
 tests/isolation/rapport.mjs |   2 +-
 tests/run-all.sh            |   3 +-
 tests/suiteAG-p11-sante.mjs | 227 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 tests/suiteAH-compte.mjs    |   3 +-
 tests/suiteAI-panne.mjs     |  19 ++++++
 tests/webkit/classement.mjs |   2 +-
 15 files changed, 559 insertions(+), 16 deletions(-)
```
`VERSION` et `NX_VERSION` inchangés, cache 1141 → 1142. Rien dans `supabase/`, rien de nouveau dans `SYNC_KEYS`. Retour arrière : annuler la fusion ; aucune donnée à remettre en état.

## 7. Ton essai (≈ 5 min, avant la fusion : copie d'essai ; après : l'appli)
1. **PC**, ouvre l'appli, attends 5 secondes. Attendu : en haut, « Ta dernière copie hors Supabase : aucune. » (ou « date de N jours »).
2. Clique « Plus tard », puis F5. Attendu : pas de carte. Elle revient demain.
3. Menu Réglages › Sécurité & corbeille, lance l'export complet. Attendu : un fichier `ClimPilot_export_complet_<date>.json` et un message vert qui reste jusqu'à « Compris ».
4. Paramètres, bloc « Sauvegardes ». Attendu : trois lignes, la date de ton export, aucun bouton « Restaurer ».
5. **iPhone**, F5. Attendu : pas de carte ; Paramètres › Sauvegardes montre la date de l'export fait sur le PC.
6. Range le fichier sur une clé USB. Attendu : son nom commence par `ClimPilot_export_complet_`.

## 8. Ce qui n'est pas vérifié
- Un vrai projet Supabase en pause : la réponse 540 est imitée.
- Un vrai iPhone et un vrai iPad avec trackpad (iPad simulé : 1024 px, pointeur fin). En portrait sous 900 px, l'iPad n'aura pas la carte.
- La procédure « base perdue » sur un vrai projet : jamais jouée en entier.
- La base réelle : ni lue ni écrite. Le constat « jamais exporté » vient de ton message.
