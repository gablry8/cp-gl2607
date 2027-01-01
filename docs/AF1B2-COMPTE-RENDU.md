# ClimPilot — Mission AF1-B2 : compte rendu

> Rédigé le 26/12/2026 par Claude (Opus 5.6), **exécutant**. Accord écrit de Gab : option (a) le 11/11 (Q1), cinq lots acceptés avec le prompt, cache 1147 → 1148.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas (le dossier est dans le dépôt).
> Tout est **sur une branche** : `correctif/af1b2-fichiers`, demande de fusion [#40](https://github.com/gablry8/cp-gl2607/pull/40) en brouillon. Rien en ligne (main). **Rien joué sur une base Supabase**, ni TEST ni réel.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`).
2. **Script TEST** : colle `tests/supabase-test/9-emission-avec-fichiers-TEST.sql` dans ClimPilot-TEST. Attendu : 8 « OK ».
3. **Essai** : `docs/ESSAI-REGROUPE-TEST.md`, 14 étapes, environ 25 minutes. Il remplace tous les essais en attente.
4. **Script RÉEL**, si l'essai est bon : `9-REEL-emission-avec-fichiers.sql`. Attendu : 8 « OK ». Il n'écrit aucune donnée.
5. **Fusion**, puis **F5** (iPhone : fermer et rouvrir) sur les deux appareils le même jour (cache 1148).
6. **Ce qui change** : une facture n'a plus jamais de numéro sans son PDF au serveur, même si le téléphone casse juste après.
7. **Nouveau refus** : un PDF ou un XML de plus de 600 000 caractères est refusé **avant** de prendre un numéro. Avant, la facture partait et son PDF restait refusé. Il faudrait un texte énorme : tes factures d'essai font 4 000 à 5 000 caractères.
8. **L'appli marche avec ou sans le script** : sans lui, elle facture comme aujourd'hui. Mais la protection n'existe qu'avec lui.
9. **À faire avant ta première vraie facture.** Rien d'autre à décider.

---

## 1. Lot 1 — serveur (`6691281`)
- **Fait** : une fonction de plus, `cp_emettre_document_complet`. Elle contrôle les fichiers, appelle `cp_emettre_document` telle quelle, met le vrai numéro dans le PDF et le XML, puis les range. Tout ou rien.
- **Rouge** sans la migration : 37 échecs, 1 vert (le témoin E9). **Vert** : **38 / 0**. Les 196 tests SQL du dépôt passent.
- E1 à E10 du dossier, plus : non connecté, document d'un autre utilisateur, demande rejouée après un dépôt par l'ancien chemin, mot « PROVISOIRE » dans un texte.
- Aucune fonction, table ou donnée existante ne change. Exécution pour les utilisateurs connectés seulement.

## 2. Lot 2 — appli (`939fcea`)
- PDF et XML fabriqués **avant** l'appel avec le numéro provisoire, texte d'exigibilité compris. **Un seul appel.** Ensuite l'appareil compare son empreinte à celle du serveur.
  - Pareil : terminé, pas de second appel.
  - Différent : noté dans la console, et la copie **du serveur** remplace celle de l'appareil. Si elle est illisible à ce moment : un message le dit, et rien de faux n'est rangé.
- Numéro provisoire : toujours 8 lettres ou chiffres, tiré au hasard, avoirs compris.
- PDF ou XML impossible à fabriquer, ou fonction absente au serveur : ancien chemin en deux appels, **même demande**, sans doublon, avec son alerte.
- Rien ne change sur l'appareil avant la réponse. L'avoir provisoire disparaît même si le dessin plante.
- **PDF et XML identiques octet par octet** à ceux de `main` (`5407b2b`), pour les huit documents essayés : acompte, solde, solde après acompte, devis d'un particulier, intervention, location, contrat, avoir (**certain**, exécuté sur les deux codes).

## 3. Lot 3 — réponse perdue (`300a2c9`)
- **Facture** : réponse perdue, puis chantier modifié. L'appli prend le PDF déjà au serveur. Plus d'alerte sans solution.
- **Avoir** : l'appli ne dit plus « émise sur un autre appareil » quand la demande vient d'ici. Elle dit « réponse perdue : refais le même avoir sur cet appareil, il reprendra celui-ci ».
- **À savoir** (certain, exécuté) : un avoir perdu n'est pas encore dans les données de l'appareil, donc il n'a **pas de ligne** au registre tant que tu ne l'as pas refait. Le mot faux était dans le code, mais je n'ai pas trouvé de cas où tu l'aurais vu. L'essai pose la ligne exprès pour lire le texte.

## 4. Lot 4 — scripts (`330c793`)
Trois scripts n° 9 : TEST (STOP sans le marqueur), RÉEL (STOP si le marqueur est là), retour arrière (3 « OK »). Joués **deux fois chacun** sur PostgreSQL local : 11 / 0. Ils s'arrêtent si `cp_emettre_document` ou `cp_document_fichiers` n'est pas celle attendue, sans compter commentaires et espaces.

## 5. Lot 5 — une seule fiche d'essai
`docs/ESSAI-REGROUPE-TEST.md` : 14 étapes. Elle remplace AF1B1 § 7, PETITS-1 § 7, AF1B1B § 6 et PETITS-2 § 6. Rejouée par un robot sur la copie d'essai exacte (adresse fictive, serveur simulé) : **15 / 15**.

## 6. Vérifications
| Quoi | Résultat |
|---|---|
| Suite AN (neuve), code de `main` | **61 / 35** : rouge |
| Suite AN, branche | **96 / 0** |
| Batterie complète (`300a2c9`) | **2 708 / 0**, complète, 0 SKIP (Chromium 141, PostgreSQL 16, validateurs). 5 « À TRANCHER » connus, inchangés |
| Suite Q, trois fois | 64 / 64 trois fois (une dans la batterie, deux à part) |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 | **0 échec** aux trois dates (suites AN, AK, AM, AL, AA, U, I, J, L, N, R, H, E ; les 49 tests SQL neufs aussi) |
| Copie d'essai, automatisée | **15 / 15** ; 33 écrans sur PC et sur iPhone, 0 erreur JavaScript, 0 refus de la CSP |
| Golden | tous identiques, **aucune régénération** (W, Y, Z compris) |
| Règles | aucune enveloppe, aucune clé synchronisée, aucun `catch` vide en plus (deux remplacés par une trace dans la console) ; CSP, `VERSION`, `NX_VERSION` inchangés |
| Contrôle des secrets | avant chaque commit et chaque push : rien signalé, aucune dérogation |
| CI | « batterie complète » **verte sur les deux événements** sur `300a2c9` : 2 704 / 0 / 2 SKIP connus. Ensuite, seuls des documents ont changé |
| WebKit (indicatif, même commit) | vert sur les deux événements ; suite AN 96 / 0 |

**Contre-épreuves : 16 défauts remis exprès, 16 attrapés**, dont tes six.
- Serveur (5) : numéro consommé malgré un fichier refusé ; marqueur pas remplacé dans le XML ; PDF rangé pour une demande dont le contenu a changé ; droit laissé au visiteur ; taille du PDF pas contrôlée.
- Appli (11) : second appel fait quand même ; avoir provisoire resté après un échec ; marqueur pas remplacé dans le XML ; empreinte différente ignorée ; ancien tirage du numéro provisoire ; fichiers refusés renvoyés par l'ancien chemin ; repli avec une autre demande ; PDF du serveur pas repris ; avoir dit « ailleurs » ; exigibilité oubliée ; émission bloquée quand le PDF n'est pas prêt.
- Au premier passage, « marqueur pas remplacé dans le XML », côté appli, **n'était pas attrapé** : la copie du serveur réparait tout, au prix d'une lecture de trop. Contrôle ajouté dans AN1.

## 7. Lignes de test changées (aucun attendu ne change)
| Fichier | Ligne(s) | Changement | Raison |
|---|---|---|---|
| `tests/emission-complete.mjs` | nouveau | règles de la nouvelle fonction, vraie empreinte | une seule écriture pour les cinq faux serveurs |
| `tests/serveur-simule.mjs` | 4-5, 22-41, 47, 50-59 | nouvelle fonction ; règle d'émission sortie dans `emission()` et `perdue()` sans changer ; coupure réseau pour les deux noms ; vraie empreinte | faux serveur des suites I, N, R, AC |
| `tests/banc-appareils.mjs` | 16, 55-56, 71, 84, 141-142 | pareil, et `S.sansComplet` | faux serveur des suites à deux appareils |
| `tests/suiteH-superpdp.mjs` | 5, 8, 12-17 | pareil | son propre faux serveur |
| `tests/suiteJ-particuliers.mjs` | 8, 236-243 | pareil | son propre faux serveur |
| `tests/suiteL-documents.mjs` | 8, 20-26 | pareil | son propre faux serveur |
| `tests/suiteAA-registre-illisible.mjs` | 21 | compteur `=== 'cp_emettre_document'` → `/^cp_emettre_document/` | sinon « aucune émission » serait vrai à tort |
| `tests/suiteJ-particuliers.mjs` | 248 | même compteur | idem |
| `tests/suiteL-documents.mjs` | 147 | même compteur | idem |
| `tests/suiteN-passage-reel.mjs` | 57, 78 | même compteur | idem |
| `tests/suiteR-fiabilite.mjs` | 215, 217, 236, 238 | même compteur | idem |
| `tests/suiteAK-factures.mjs` | 148 | même compteur, dans l'aide `appels()` | idem |
| `tests/suiteAK-factures.mjs` | 46, 79 | parties 3 et 4 jouées sur un serveur **sans** la nouvelle fonction | elles vérifient le chemin en deux appels, gardé comme repli |
| `tests/run-all.sh`, `isolation/rapport.mjs`, `webkit/classement.mjs` | 70 et 77 ; 47 ; 25 et 54 | suite AN inscrite | nouvelle suite |

Suites AG, AH, AI, AL, AM : cherché, aucun usage direct, rien changé.

`git diff --stat origin/main` (hors `docs/` et `tests/LISEZMOI.md`) :
```
 next-addons.js                                                  |   2 +-
 next-emission.js                                                | 133 ++++++++-----
 supabase/migrations/20261226120000_emission_avec_fichiers.sql   |  68 +++++++
 sw.js                                                           |   2 +-
 tests/banc-appareils.mjs                                        |  10 +-
 tests/emission-complete.mjs                                     |  40 ++++
 tests/isolation/rapport.mjs                                     |   2 +-
 tests/run-all.sh                                                |   3 +-
 tests/serveur-simule.mjs                                        |  48 +++--
 tests/sql/test_emission_avec_fichiers.py                        | 380 ++++++++++++++++++++++++++++++++++++++
 tests/sql/test_scripts_emission_avec_fichiers.py                | 141 ++++++++++++++
 tests/suiteAA-registre-illisible.mjs                            |   2 +-
 tests/suiteAK-factures.mjs                                      |   6 +-
 tests/suiteAN-un-seul-appel.mjs                                 | 241 ++++++++++++++++++++++++
 tests/suiteH-superpdp.mjs                                       |  11 +-
 tests/suiteJ-particuliers.mjs                                   |  13 +-
 tests/suiteL-documents.mjs                                      |  11 +-
 tests/suiteN-passage-reel.mjs                                   |   4 +-
 tests/suiteR-fiabilite.mjs                                      |   8 +-
 tests/supabase-test/9-REEL-emission-avec-fichiers.sql           | 140 ++++++++++++++
 tests/supabase-test/9-emission-avec-fichiers-TEST.sql           | 145 +++++++++++++++
 tests/supabase-test/9-emission-avec-fichiers-retour-arriere.sql |  45 +++++
 tests/webkit/classement.mjs                                     |   3 +-
 23 files changed, 1367 insertions(+), 91 deletions(-)
```

## 8. Ce qui n'est pas vérifié
- **Le vrai serveur** : la fonction n'a tourné que sur PostgreSQL 16 local. TEST et le réel sont en 17. L'essai le dira.
- **Les fonctions en ligne** : je n'ai pas relu TEST ni le réel. Ton prompt dit qu'elles ont été lues le 26/12. Si elles ont changé depuis, le script s'arrête sans rien faire.
- **Un vrai iPhone, un vrai réseau** : tout est joué sur un serveur simulé.
- **La durée de l'essai** (25 minutes) : une estimation.
