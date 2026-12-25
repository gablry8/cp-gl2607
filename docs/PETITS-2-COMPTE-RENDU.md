# ClimPilot — Mission CORRECTIF-PETITS-2 : compte rendu

> Rédigé le 25/12/2026 par Claude (Opus 5.6), **exécutant**. Accord écrit de Gab du 25/12/2026 : quatre lots, un seul fichier de référence régénéré, cache 1146 → 1147.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/petits-2`, demande de fusion [#39](https://github.com/gablry8/cp-gl2607/pull/39) en brouillon. Rien en ligne (main), rien sur TEST, aucune base lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), puis ta fusion.
2. **F5 sur chaque appareil le même jour** (cache 1147). Un appareil resté sur l'ancienne version peut encore effacer ce que l'autre a changé.
3. **Ce qui change** : tu modifies un client sur le PC, le téléphone sans réseau en modifie un autre. Les deux modifications restent.
4. **Ce qui ne change pas** : le **même** client modifié des deux côtés. L'appareil qui se synchronise en dernier gagne, l'autre modification est perdue.
5. **« À faire »** : la ligne « Données non synchronisées » est remplacée par le texte de la barre du haut, avec le même nombre. Pas de barre, pas de ligne.
6. **Rien à décider.** Quatre risques rares restent, écrits au § 1.4. Je conseille de ne pas les traiter maintenant.
7. **Essai** (§ 6, 5 minutes) : à ajouter à ton essai regroupé après AF1-B2.
8. **Suivante** : AF1-B2 (option (a), avec migration), **avant ta première vraie facture**.

---

## 1. Lot 1 — la modification effacée par un appareil qui n'y a pas touché
### 1.1 Constat (certain, reproduit)
Deux causes, la même conséquence : la fusion croyait tout modifié ici, et « l'appareil actuel gagne ».
- L'écran « Clients » rangeait dans chaque fiche le nombre de devis et le montant accepté (`_n`, `_ca`).
- L'appli complète seule les champs vides : clients, devis, interventions, locations, contrats, machines, fiches fluides.

### 1.2 Rouge, puis vert
| Essai (deux appareils, serveur simulé) | Code en ligne | Branche |
|---|---|---|
| Client B changé sur l'un, client A sur l'autre, écran « Clients » ouvert (deux sens) | numéro de B **perdu** | gardé partout |
| Le même, fiches incomplètes, sans ouvrir « Clients » (deux sens) | **perdu** | gardé |
| Le même, fiches complètes, sans ouvrir « Clients » (témoin) | gardé | gardé |
| Client supprimé sur le PC | il **revient** | il reste supprimé |
| Devis neuf modifié sur le PC, un autre devis sur le téléphone | modification **perdue** | les deux gardées |
| Même client changé des deux côtés | l'appareil actuel gagne | **pareil** |
| Client supprimé d'un côté, vraiment modifié de l'autre | gardé | **pareil** |

Suite AM entière : **55 réussis / 52 échecs** sur `main` (`2ff1bc7`), **107 / 0** sur la branche.

### 1.3 Ce qui est fait
- Les deux nombres sont calculés à l'affichage. L'écran « Clients » est identique.
- Ceux déjà enregistrés sont retirés à la lecture, sans compter comme une modification et sans envoi. Une ancienne sauvegarde importée ne les ramène pas.
- **Une seule règle**, `cpMemeFiche`, pour les trois comparaisons de la fusion et pour le compte « pas encore envoyé ». Les copies du compte sont supprimées.
- Elle ignore `_ca`, `_n`, et un champ absent ou vide complété par sa valeur par défaut. **Rien d'autre.** Un champ que tu vides compte toujours.
- Inchangés : la seconde passe (signé, facturé, annulé), la règle d'envoi, les suppressions vraies.

### 1.4 Les autres champs que l'appli range seule (point d)
33 écrans et toutes les fiches ouverts, sur PC et iPhone : seuls `figEnv` et `facFig` sont écrits seuls et comptent encore pour la fusion. Les deux dernières lignes viennent de la lecture du code. **Aucun n'a été touché**, comme demandé.

| Champ | Quand | Risque | Niveau |
|---|---|---|---|
| Montant envoyé retenu (`figEnv`) | ancien devis envoyé sans ce montant ; nouveau lien de signature | un appareil l'écrit seul pendant que l'autre modifie **ce même devis** : la modification de l'autre peut se perdre | certain (écriture vue), rare |
| Calcul figé (`facFig`) | ancienne intervention facturée, une seule fois | pareil, sur cette intervention | certain (écriture vue), rare |
| Contrat déjà créé (`ctrFaits`), devis remplacé, réponse du client signée en ligne, facture remise dans son chantier | à l'ouverture ou à la réception | pareil. La seconde passe protège la signature, la facture et l'annulation, pas une note écrite ailleurs au même moment | probable (lu) |
| Quantité écrite en texte dans une ancienne fiche fluide (« 1.2 » devient 1,2) | anciennes fiches seulement | pareil, sur cette fiche | probable (lu) |

- **Pourquoi ne pas les ignorer** : ce sont des montants et des preuves. Les ignorer pourrait effacer un vrai changement.

## 2. Lot 2 — le compte
« Clients » ouvert, un seul client modifié sans réseau : « 6 modifications » sur le code en ligne (6 clients d'essai), **« 1 modification »** sur la branche. Essai gardé (AM8).

## 3. Lot 3 — « À faire »
- La ligne a le texte et le nombre de la barre, grise ou rouge. Elle apparaît et part toute seule, même écran ouvert.
- La toucher ouvre la même fenêtre que la barre. Avant, elle lançait un envoi : « Réessayer » est dans la fenêtre.
- Aucun calcul de plus : le texte de la barre est gardé en mémoire (vérifié sur vingt rafraîchissements).

## 4. Lot 4 — essai seulement
Signature changée seule, sans lien en ligne : compte 1. **Vert aussi sur `main`** : le code était juste, il manquait l'essai.

## 5. Vérifications
| Quoi | Résultat |
|---|---|
| Batterie complète de la branche (`d99cd2e`) | **2 563 / 0**, complète (Chromium 141, PostgreSQL 16, validateurs). 5 « À TRANCHER » connus, inchangés |
| Premier passage de la batterie (`4f8a631`) | 2 562 / 1 : la suite AB garde une empreinte approuvée de chaque fichier de référence. Mise à jour pour `fusion-empreinte.txt` **seulement**, avec ton accord du 25/12 |
| Suites demandées | AM 107, U 90, AE 26, AD 148, AL 136, AI 94, AK 165, AG 135, R 42, AA 16, W 64, X 8, Y 21, Z 55 : 0 échec |
| Suite Q, trois fois | 64 / 64 trois fois (deux dans les batteries, une à part) |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 (suites AM, U, AL, AI, AG, AK, AD, AE, AA, R) | **0 échec** aux trois dates |
| Copie d'essai, automatisée (adresse fictive, serveur simulé, connecté) | 33 écrans sur PC et sur iPhone : rien ne dépasse, 0 erreur JavaScript, 0 refus de la CSP ; suites AM et AL jouées **sur la copie** : 0 échec |
| Golden | un seul changé (ci-dessous) ; W, Y et Z identiques, sans régénération. `supabase/` : rien |
| Règles | aucune clé synchronisée nouvelle, aucune enveloppe nouvelle, aucun `catch` vide ajouté, CSP, `VERSION` et `NX_VERSION` inchangés |
| Contrôle des secrets | avant chaque commit et chaque push : rien signalé, aucune dérogation |
| CI | « batterie complète » **verte sur les deux événements** sur `d99cd2e` : 2 559 / 0 / 2 SKIP connus. Ensuite, seuls des documents ont changé |
| WebKit (indicatif, même commit, deux passages) | un vert, un rouge. Le rouge est un essai d'AF1-B1a (AK2f) : l'appli répondait encore « finit de démarrer » au moment du clic. Hors mission, pas touché ; lenteur de la machine **probable** |

**Fichier de référence régénéré, un seul** : `tests/golden/fusion-empreinte.txt`, `76e10290` → `56e8158`. C'est l'empreinte du **texte** des fonctions de fusion. Les 90 contrôles de la suite U passent, aucun cas n'a changé de résultat.

**Contre-épreuves** : 20 défauts remis exprès, **20 attrapés**, dont tes quatre (`_ca` réécrit dans la fiche, règle étendue à `figEnv`, règle étendue au statut, suppression qui revient). Au premier passage, 2 ne l'étaient pas (ligne vide dans « À faire », ancienne sauvegarde importée) : essais renforcés.

`git diff --stat origin/main` (hors `docs/` et `tests/LISEZMOI.md`) :
```
 index.html                        |  54 ++++++----
 next-addons.js                    |   3 +-
 sw.js                             |   2 +-
 tests/golden/fusion-empreinte.txt |   2 +-
 tests/isolation/rapport.mjs       |   2 +-
 tests/run-all.sh                  |   4 +-
 tests/suiteAB-securite.mjs        |   4 +-
 tests/suiteAL-attente.mjs         |   3 +-
 tests/suiteAM-deux-appareils.mjs  | 203 ++++++++++++++++++++++++++++++++++++++
 tests/suiteU-fusion.mjs           |   2 +-
 tests/webkit/classement.mjs       |   3 +-
 11 files changed, 253 insertions(+), 29 deletions(-)
```

## 6. Ton essai (≈ 5 min, copie d'essai, base TEST)
1. **PC et iPhone connectés**, F5 sur les deux. Attendu : aucune barre.
2. iPhone en mode avion. Ouvre « Clients », change la note d'un client A. Attendu : « Hors ligne : 1 modification pas encore envoyée ».
3. iPhone, ouvre « À faire ». Attendu : la même phrase. Touche › : la fenêtre « Pas encore envoyé » s'ouvre.
4. PC : change le téléphone d'un **autre** client, B. Attends « ✓ synchronisé ».
5. iPhone : coupe le mode avion. Attendu : la barre et la ligne partent.
6. Regarde A et B sur les deux appareils (F5 sur le PC). Attendu : la note de A **et** le nouveau téléphone de B.

## 7. Ce qui n'est pas vérifié, ce qui reste
- **Pas vérifié** : un vrai iPhone, un vrai réseau, la vraie base. Tout est joué sur un serveur simulé.
- **Certain (exécuté, même résultat en ligne)** : le message d'arbitrage peut citer des champs que tu n'as pas touchés (« écarté ici : elecMode… ») quand un devis change de statut sur l'autre appareil. Rien n'est perdu. Il vient de la seconde passe, à laquelle je ne devais pas toucher.
- **Certain (lu)** : « Sécurité des données » dit encore « à synchroniser » dès que l'appli a écrit seule. Hors du prompt.
- **Certain (lu)** : enregistrer une fiche client efface son dernier type de zone (`lastZone`), noté par l'appli. Constat ancien, pas touché.
- **Pour AF1-B2** : un avoir dont la réponse s'est perdue dit encore « émise sur un autre appareil ».
