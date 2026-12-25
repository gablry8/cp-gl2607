# ClimPilot — Mission AF1-B1b : compte rendu

> Rédigé le 25/12/2026 par Claude (Opus 5.6), **exécutant**. Accord écrit de Gab du 25/12/2026 : quatre lots, Q5 à Q7 = oui, cache 1145 → 1146.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/af1b1b-attente`, demande de fusion [#38](https://github.com/gablry8/cp-gl2607/pull/38) en brouillon. Rien en ligne (main), rien sur TEST, aucune base lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), puis ta fusion et F5 sur chaque appareil (cache 1146).
2. **Ce que tu verras** : une barre grise en haut, « Hors ligne : 2 modifications pas encore envoyées ». Ce n'est pas une panne. Elle part toute seule quand c'est envoyé.
3. **À savoir** : un pointage terminé compte 2 (l'intervention et les pointages). Un réglage changé compte 1, quel que soit le nombre de champs.
4. **À savoir** : une facture déjà enregistrée au serveur ne compte pas, même si ton chantier n'est pas encore renvoyé. Son encaissement, lui, compte.
5. **À décider (petit)** : la liste « À faire » garde sa ligne « Données non synchronisées », qui s'allume encore quand l'appli écrit toute seule (§ 7). Je conseille de l'aligner sur la barre grise.
6. **Essai** (§ 6, 5 minutes) : à ajouter à ton essai regroupé après AF1-B2.
7. **Suivante** : AF1-B2 (option (a), avec migration), **avant ta première vraie facture**.

---

## 1. Lot 1 — « pas encore envoyé » (T17)
### 1.1 Constat, rouge, vert
- **Certain** : hors ligne ou envoi en échec, l'information n'était écrite que dans le pied du menu, caché sur téléphone.
- **Rouge** sur `main` (`388e585`) : 34 échecs. **Vert** : 0.
### 1.2 Ce qui est fait
- Un **état de plus** dans le bandeau unique, pas un second bandeau. Ordre : rouge (24 h), connexion fermée, PDF, **pas encore envoyé**, orange.
- Il s'allume si le contenu diffère vraiment du serveur, **et** que l'appareil est hors ligne, pas connecté, en échec d'envoi, ou attend depuis plus de 30 s.
- Au toucher : le détail par sorte, les factures en attente d'émission, les paiements pas encore au journal, « Réessayer » et l'export.
- Appareil jamais connecté au cloud : aucune barre.
### 1.3 Ce que l'appli écrit seule (ne compte pas)
La liste est écrite au-dessus de `cpNbAttente` dans `index.html`. Chaque ligne a son essai, et un geste voisin de Gab qui, lui, compte. **Tout ce qui n'est pas dans la liste compte.**

| Sorte | Écritures | Pourquoi |
|---|---|---|
| Copies calculées | tarif de départ, catalogue de l'assistant, positions des adresses | refaites par l'appli, rien à perdre |
| Ajouts | relevé mensuel des objectifs, articles de départ jamais retouchés, contrat et tâche tirés d'un devis accepté, document déjà au registre du serveur | créés sans geste, ou déjà au serveur |
| Retraits | corbeille arrivée à échéance, article en double, vieux relevé mensuel | ménage automatique |
| Champs | montant retenu, contrat déjà créé, devis remplacé, réponse du client signée en ligne, facture remise dans son chantier, anciens états et anciens numéros convertis, identifiant réparé, champs vides complétés | complétés à l'ouverture, ou venus du serveur |
| Réglages | repère « articles de départ ajoutés », point de départ déduit de l'adresse, liste des anciens numéros d'essai | déduits par l'appli |

- **Trouvé par l'essai, pas à la lecture** : à l'ouverture, l'appli complète les protections électriques de **tous** les devis. Sans cette ligne, la barre disait « 12 modifications » sans que tu aies rien touché.
- Les demandes dictées à l'assistant et reçues sur l'appareil **comptent** : elles viennent de toi.
### 1.4 Défaut de ma première version, corrigé
Après un envoi, l'ancien nombre réapparaissait un instant à la modification suivante. Trouvé par une contre-épreuve, corrigé, essai ajouté.
### 1.5 Vitesse
2 016 objets (1,25 Mo), processeur ralenti 4 fois, trois essais de front. Borne : 50 ms.

| Calcul | Médiane de 9 | Maximum |
|---|---|---|
| Lecture de la version du serveur (une fois par envoi) | 16 ms | 29 ms |
| Premier compte | 37 ms | 51 ms |
| Comptes suivants | 30 ms | 69 ms |

La médiane tient la borne. **Des passages isolés la dépassent.** L'essai juge le meilleur des 9, sinon il serait rouge au hasard sur une machine chargée. Au plus un compte toutes les 2 s, aucun pendant la frappe.

## 2. Lot 2 — sauvegarde partielle proposée à un appareil connecté
- **Rouge** sur `main` : 8 contrôles. **Vert** : 0 échec.
- « À faire » : connecté, « Faire l'export complet » s'il a plus de 7 jours ou n'existe pas. Pas connecté : comme avant.
- Bandeau « Sauvegarde » : rien tant que la session n'est pas lue ou que la connexion attend le réseau. Il revient dès que l'on sait que l'appareil n'est pas connecté.
- « Appareil vide » : inchangé, même pendant la lecture de la session.
- Aide : « export complet (Réglages › Sécurité & corbeille) » dans les deux fiches.

## 3. Lot 3 — mot faux au registre
- **Rouge** sur `main` : 2 échecs (PC et téléphone). **Vert** : 0.
- Le registre dit « réponse perdue : le PDF sera refait à la prochaine ouverture ».
- **Pas changé** : un **avoir** dont la réponse s'est perdue dit encore « émise sur un autre appareil ». Son PDF n'est pas refait à l'ouverture, le nouveau texte serait faux pour lui.

## 4. Lot 4 — essai AK1e
- Il attend que l'appli soit prête. **Dix fois de suite vert**, dont cinq processeur ralenti 4 fois.
- **Pas reproduit** : l'ancien essai est resté vert sous Chromium, même ralenti 12 fois. Son rouge n'a été vu que sous WebKit. La cause reste **probable**.

## 5. Vérifications
| Quoi | Résultat |
|---|---|
| Batterie de `main` (témoin) | 2 318 / 0 |
| Batterie complète de la branche (`0a9ad81`) | **2 455 / 0**, complète (Chromium 141, PostgreSQL 16, validateurs). Ensuite, seule la suite AL a changé ; rejouée : 135 / 0 |
| Suite AL (neuve) | 135 / 0 |
| Suite Q, trois fois | 64 / 64 trois fois (une dans la batterie, deux à part) |
| Contre-épreuves | 18 défauts remis exprès. 15 attrapés au premier passage ; 3 ne l'étaient pas : essais ajoutés, tous attrapés ensuite |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 (suites AL, AI, AG, AK, R) | **0 échec** aux trois dates. Au premier passage, AL13 s'est bloqué : le ralentissement du processeur fige Chromium sous `faketime`, même sur une page vide. AL13 joue alors à vitesse normale |
| Copie d'essai, automatisée (adresse fictive, serveur simulé, connecté) | 32 écrans sur PC et sur iPhone : aucun vide, rien ne dépasse, 0 erreur JavaScript, 0 refus de la CSP ; suites AL, AK et AG jouées **sur la copie** : 0 échec (pour AG, le nom de session du vrai projet, écrit en dur dans l'essai, a été remplacé dans la copie) |
| Golden | `git diff --stat origin/main -- tests/golden supabase` : **vide** |
| Clés synchronisées | 51, comme avant ; règle d'envoi et `cpMerge` inchangées ; aucune enveloppe nouvelle ; aucun `catch` vide ajouté |
| Contrôle des secrets | avant chaque commit et chaque push : rien signalé, aucune dérogation |
| CI | « batterie complète » **verte sur les deux événements** sur `0a9ad81` puis sur `e9f92e9` (`0a9ad81` : 2 451 / 0 / 2 SKIP connus). WebKit (indicatif) : rouge sur `0a9ad81` à cause de mes essais (lignes « aucune erreur JavaScript » mal classées), **vert** sur `e9f92e9`. Ensuite, seuls des documents ont changé |

`git diff --stat origin/main` (hors `docs/` et `tests/LISEZMOI.md`) :
```
 index.html                  | 142 +++++++++++++++++---
 next-addons.js              |  13 +-
 next-emission.js            |   6 +-
 next-theme.css              |   4 +-
 sw.js                       |   2 +-
 tests/isolation/rapport.mjs |   2 +-
 tests/run-all.sh            |   2 +-
 tests/suiteAK-factures.mjs  |   9 +-
 tests/suiteAL-attente.mjs   | 319 ++++++++++++++++++++++++++++++++++++++++++++
 tests/webkit/classement.mjs |   3 +-
 10 files changed, 473 insertions(+), 29 deletions(-)
```

## 6. Ton essai (≈ 5 min, copie d'essai, base TEST)
1. **iPhone, connecté**, puis mode avion. N'appuie sur rien. Attendu : aucune barre grise.
2. Pointe une intervention, puis termine. Attendu : « Hors ligne : 2 modifications pas encore envoyées ».
3. Touche la barre. Attendu : « 1 intervention », « les pointages », et deux boutons.
4. Ferme l'appli, rouvre-la, toujours en mode avion. Attendu : la même barre.
5. Coupe le mode avion. Attendu : la barre part, et le menu dit « ✓ synchronisé ».
6. « À faire », connecté. Attendu : « Faire l'export complet » ou rien, plus jamais « Faire une sauvegarde JSON ».

## 7. Ce qui n'est pas vérifié, ce qui reste
- **Pas vérifié** : un vrai iPhone, un vrai réseau de chantier, la vraie base. Tout est joué sur un serveur simulé.
- **Certain (lu)** : « À faire » affiche « Données non synchronisées » dès que l'appli a quelque chose à envoyer, même écrit par elle seule. Hors du prompt, pas touché.
- **Hypothèse** : une écriture automatique rare, absente de mes données d'essai, pourrait encore allumer la barre. Si tu la vois sans avoir rien fait, touche-la et envoie-moi le détail.
- Avoir dont la réponse s'est perdue : § 3.
