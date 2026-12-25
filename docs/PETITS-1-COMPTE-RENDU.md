# ClimPilot — Mission CORRECTIF-PETITS-1 : compte rendu

> Rédigé le 25/12/2026 par Claude (Opus 5.6), **exécutant**. Accord écrit de Gab du 25/12/2026 : quatre lots, exception au gel, cache 1144 → 1145.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/petits-1`, demande de fusion [#37](https://github.com/gablry8/cp-gl2607/pull/37) en brouillon. Rien en ligne (main), rien sur TEST, aucune base lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), ton essai (§ 7, 10 minutes), puis ta fusion et F5 sur chaque appareil (cache 1145).
2. **Lot A : la correction prévue avait un trou, bouché ici.** Seule, elle pouvait ressortir le numéro d'une facture **annulée** : réponse perdue, avoir total, puis « Facturer » sans rouvrir l'appli (§ 2.2).
3. **À confirmer** : sur iPhone, le rappel d'export s'affiche sur le tableau de bord et « Ma journée » seulement, comme la carte du PC, et il n'a **pas** de bouton « Plus tard ». Il part quand l'export est fait.
4. **À décider** : deux autres endroits proposent encore la sauvegarde **partielle** à un appareil connecté (§ 6). Je conseille de les corriger, c'est le même piège.
5. **Alerte « copie quotidienne »** : après la mise à jour, elle se tait jusqu'au premier envoi qui change vraiment quelque chose. C'est voulu.
6. **Suivantes** : AF1-B1b (pastille « pas encore envoyé »), puis AF1-B2 (option (a), avec migration), **avant ta première vraie facture**.
7. Lance les prochaines sessions sur l'environnement « Climpilot » : celle-ci n'y était pas, Chromium 141 était bloqué. Fait avec Chrome 159 ; la CI, elle, a le 141.

---

## 1. Ce que ça change pour toi
- Une facture dont la réponse s'est perdue au mauvais moment retrouve son PDF à l'ouverture suivante.
- Sur l'iPhone, tu ne peux plus prendre la sauvegarde partielle du tableau de bord pour l'export complet, et le rappel se voit.
- Plus d'alerte « aucune nouvelle copie quotidienne » quand tu n'as rien changé.

## 2. Lot A — PDF d'une facture oublié (`next-emission.js`, commit `99ad747`)
### 2.1 Constat, rouge, vert
- **Certain (rejoué)** : le rapprochement passé entre l'enregistrement et la réponse perdue effaçait la demande. Après réouverture : la facture, mais ni PDF, ni XML, ni alerte. Pareil pour devis, intervention, location et contrat.
- **Certain (rejoué)** : fichiers différents déjà au serveur → « PDF refusé par le serveur » à chaque ouverture, sans fin.
- **Rouge** sur `main` : 8 échecs sur 33. **Vert** : 33 / 33. Suite AK entière : **163 / 0**.
### 2.2 Correction
- La demande reste en attente tant que l'émission est en cours, avec le numéro vu au registre. À la réouverture : PDF et XML refabriqués et déposés, demande retirée.
- **Trou bouché** : une demande déjà servie par une facture annulée depuis ne ressert plus. Un nouveau numéro sort.
- Le menu ne dit plus « en attente d'émission » pour une facture déjà au registre. Émission normale : la demande est toujours retirée, un seul dépôt, une seule facture.
- Fichiers déjà au serveur : sa copie remplace celle de l'appareil. Si elle ne se lit pas, **rien n'est touché ici**, ce sera refait à l'ouverture suivante.
### 2.3 Les trois essais qui manquaient
| Essai | Défaut remis exprès | Résultat |
|---|---|---|
| 401 puis 503 au dépôt : réessayé, jamais « refusé » | 401 et 5xx retirés de la liste des pannes passagères | rouge (2 échecs) |
| Contenu du serveur différent, PDF identique : rien de refabriqué | comparaison du contenu retirée | rouge (1 échec) |
| Avoir perdu, refait le lendemain : date et contenu du serveur | reprise du contenu du serveur retirée | rouge (2 échecs) |

## 3. Lot B — export complet sur l'iPhone (commit `990db4e`)
- **Rouge** sur `main` : 25 échecs dans la suite AG, 1 dans la suite R. **Vert** : 0.
- **a)** Connecté : la carte « Télécharger la sauvegarde (JSON) » n'apparaît plus, pas même une seconde à l'ouverture. Sans réseau mais avec ta session gardée : pas de carte non plus. Pas connecté : inchangée.
- **b)** Téléphone et tablette au doigt : rappel visible si l'export date de plus de 7 jours ou n'a jamais été fait, bouton de 44 px. Il attend la première lecture du serveur : un export fait sur le PC ne donne pas de fausse alerte. PC : la carte seule.
- **c)** Le message de fin reste jusqu'à « Compris ». **Défaut de ma première version, corrigé** : sur iPhone, il couvrait la barre « Enregistrer » des Paramètres.
- **d)** « ⤓ Sauvegarde » (Outils) : même fichier ; l'infobulle et le message disent « données de l'appareil seulement : pas les signatures ni le registre des factures ».
- **Suite R** : son contrôle du rappel lisait un texte jamais affiché. Il exige maintenant qu'il soit vu.
- L'appli n'a pas d'onglets en bas : « rien ne couvre les onglets du bas » est vérifié sur les barres fixes (Paramètres, devis) et le bouton « Assistant ».

## 4. Lot C — fausse alerte de copie quotidienne (commit `0f00730`)
- **Rouge** sur `main` : 5 échecs, dont l'envoi identique 8 jours après la dernière copie. **Vert** : 0.
- **Correction** : `cpEnvoiChange` compare ce qui part à `cp2_sync_base`, sans tenir compte de l'ordre des clés. Contenu changé **et** envoi réussi → `dernierEnvoiChange` dans `cpnext_sante`. L'alerte se base dessus.
- La règle d'envoi est la même : l'essai vérifie qu'un état identique part toujours.
- Version du serveur inconnue ou illisible : rien n'est noté, donc pas d'alerte.
- **Temps ajouté à un envoi**, état de 255 Ko, 40 mesures : **2 ms** (5 au pire) ; processeur ralenti 4 fois : **12 ms** (18 au pire). Sous la limite de 50 ms.

## 5. Lot D — essais seulement (commits `9a22bc6` et `e965cd8`)
- **Suite AJ** : fiche existante, « Tout afficher », client effacé, « Enregistrer » → fiche inchangée au caractère près. Vert d'emblée. Contre-épreuve demandée (`if(r===false) return r;`) : rouge, 2 échecs.
- **Suite AG, « heure corrigée en arrière »** : attend la fin de l'envoi du suivi mensuel. **Dix fois sur dix**, dont cinq au ralenti × 4. L'ancien essai n'a pas échoué ici non plus (3 fois au ralenti) : sa fragilité n'a pas été reproduite sur cette machine.

## 6. Vu en passant, non corrigé
- **Certain** : « À faire » propose « Faire une sauvegarde JSON » (sauvegarde partielle) même connecté.
- **Certain** : à chaque ouverture, le temps que la session soit lue, le bandeau « Sauvegarde : jamais faite — tes devis… ne vivent que sur cet ordinateur » s'affiche avec un bouton de sauvegarde partielle. Sans réseau, il reste.
- **Lu dans le code** : réponse perdue, appli pas encore rouverte, le registre dit « PDF pas encore sur le serveur (émise sur un autre appareil) ». Le mot est faux jusqu'à la réouverture.
- **Suite AK, essai AK1e** (AF1-B1a, non modifié ici) : rouge une fois sous WebKit, vert sur l'autre passage du même code. **Probable** : il attend 2,5 s fixes, l'appli n'avait pas fini de démarrer. À reprendre comme au lot D.

## 7. Ton essai (≈ 10 min, copie d'essai, base TEST)
Construis la copie depuis cette branche (`bash tools/essai/construire-copie-essai.sh`, `essai-config.js` rempli avec TEST).
1. **iPhone, connecté**, tableau de bord. Attendu : pas de carte « Télécharger la sauvegarde (JSON) ». Si le dernier export a plus de 7 jours : un encadré orange « Export complet : … » avec un bouton noir.
2. Touche ce bouton. Attendu : un fichier `ClimPilot_export_complet_<date>.json`, et un message vert qui **reste**.
3. Avec ce message affiché, ouvre Paramètres. Attendu : la barre « Enregistrer » du bas est libre.
4. Touche « Compris ». Attendu : le message part, l'encadré orange aussi.
5. Outils › « ⤓ Sauvegarde ». Attendu : le message dit « données de l'appareil seulement : pas les signatures ni le registre des factures ».
6. **PC**, F5. Attendu : ni carte bleue ni encadré orange, l'export vient d'être fait sur l'iPhone.
7. Paramètres › « Sauvegardes ». Attendu : pas d'alerte « aucune nouvelle copie quotidienne ».
8. Facture un contrat, puis fais un avoir total, puis facture-le de nouveau. Attendu : un **nouveau** numéro, avec son PDF.

La réponse perdue (lot A) ne se provoque pas à la main : elle n'est vérifiée que par les tests.

## 8. Preuves
| Contrôle | Résultat |
|---|---|
| Témoin : batterie complète de `main` (`1585d0c`), cette machine | 2 213 / 0 / 2 SKIP connus, comme la CI |
| Essais neufs sur le code de `main` | suite AK partie 4 : 25 / **8** ; suite AG : 105 / **30** ; suite R : 41 / **1**. Journaux gardés hors dépôt |
| Batterie complète de la branche (`9a22bc6`) | **2 314 / 0 / 2 SKIP connus**, les 5 « À TRANCHER » habituels |
| Dont les suites demandées | AK 163, AG 135, AI 94, AJ 118, AH 101, I 43, N 37, R 42, H 46, E 19, Q 64, U 90, W 64, X 8, Y 21, Z 55 : 0 échec |
| Contre-épreuves | 18 défauts remis exprès, tous attrapés (7 au lot A, 5 au lot B, 4 au lot C, 2 au lot D). Un du lot B ne l'était pas au premier passage : essai ajouté |
| Suite Q | **64 / 64** trois fois : une dans la batterie, deux à part sur `e965cd8` |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 | suites AK, AG, AJ, AI : **0 échec** aux trois dates |
| Copie d'essai, automatisée (adresse fictive, serveur simulé) | 32 écrans sur PC et sur iPhone : aucun vide, rien ne dépasse, 0 erreur JavaScript, 0 refus de la CSP. Suites AG, AK et AJ jouées **sur la copie** : un échec, dû à l'essai (délai fixe), corrigé depuis |
| Golden | `git diff --stat origin/main -- tests/golden supabase` : **vide** |
| Contrôle des secrets | avant chaque commit et chaque push : rien signalé, aucune dérogation |
| CI | « batterie complète » **verte sur les deux événements**, première tentative, sur `9a22bc6` puis sur `e965cd8` : 2 314 / 0 / 2 SKIP connus (Chromium 141). Ensuite, seuls des documents ont changé. WebKit (indicatif, ne bloque rien) : deux passages verts, deux rouges d'un seul contrôle chacun. Sur `9a22bc6`, mon essai, corrigé dans `e965cd8` ; sur `e965cd8`, voir § 6 (AK1e) |

`git diff --stat origin/main` (hors `docs/` et `tests/LISEZMOI.md`) :
```
 index.html                  |  32 ++++++++----
 next-assistant.js           |  49 +++++++++++--------
 next-documents.js           |   9 +++-
 next-emission.js            |  23 +++++++--
 next-fiabilite.js           |  14 ++++--
 sw.js                       |   2 +-
 tests/banc-appareils.mjs    |  14 ++++--
 tests/suiteAG-p11-sante.mjs | 117 ++++++++++++++++++++++++++++++++++++++++----
 tests/suiteAJ-fluides.mjs   |   8 +++
 tests/suiteAK-factures.mjs  |  76 ++++++++++++++++++++++++++++
 tests/suiteR-fiabilite.mjs  |  13 +++--
 11 files changed, 298 insertions(+), 59 deletions(-)
```
`VERSION` et `NX_VERSION` inchangés. Aucune enveloppe ajoutée, aucun `catch` vide ajouté, aucune clé dans `SYNC_KEYS`, CSP inchangée. Aucun montant, arrondi ni mention changé.
Retour arrière : annuler la fusion ; aucune donnée à remettre en état.

## 9. Pas vérifié
- Un vrai iPhone : écran simulé de 390 × 664. En particulier, ce que Safari fait au moment du téléchargement.
- Le vrai serveur : tout est joué sur un serveur simulé. La base réelle n'a pas été lue ; le constat du lot C vient de ton prompt.
- Chromium 141 sur cette machine (téléchargement bloqué) : Chrome 159 ici, sans l'isolation du noyau. La CI fait foi.
