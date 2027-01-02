# ClimPilot — Mission AF5-B : compte rendu

> Rédigé le 01/01/2027 par Claude (Opus 5.6), **exécutant** ; complété le 02/01/2027 par les retouches après relecture (§ 12), acceptées par Gab. Huit petits lots, rien d'autre. Accord écrit de Gab dans le prompt : questions 5 à 8 du dossier (11/11/2026), exception au gel pour le lot 1, T7 et lot 8 (01/01/2027).
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche**, `correctif/af5b-ecrans`, demande de fusion [#44](https://github.com/gablry8/cp-gl2607/pull/44) en brouillon, base `main` (1150 : AF5-A y est). Rien en ligne (main). Aucune base Supabase lue ni écrite, aucun script à coller.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture des retouches** par l'autre modèle (§ 12 : code du commit `e47b01d`).
2. **Essai** avec le **nouveau zip 1151** (jette l'ancien) : `docs/ESSAI-AF5B-TEST.md`. **Trois étapes pour toi** sur l'iPhone, 16 pour Claude sur le site d'essai.
3. **Fusion**, puis **F5** (iPhone : fermer et rouvrir) sur chaque appareil le même jour : cache 1151.
4. **Ce qui change pour toi** : touche « Facturé — en attente » et tu vois qui te doit quoi, avec « ✉️ Relancer ». Le menu « Registre des documents » ouvre toujours le registre entier.
5. **À trancher** : le mail « Confirmation de location » écrit encore ses dates à l'envers chez le client (§ 9, point 8). Je propose de le corriger dans la prochaine mission. Oui ou non ?
6. **Pour ta comptable, si tu passes à la TVA** : la liste et les mails de relance des interventions, locations et contrats diraient le montant **HT**, pas le TTC à payer (§ 9, point 2). Sans effet tant que tu es en franchise.
7. **Vérifie « Nom et prénom de l'entrepreneur »** dans Paramètres : c'est lui qui signe maintenant tes mails et SMS de signature et tes demandes de prix.
8. **Garde le même nom de client** : si tu en renommes un, ses devis, interventions et contrats ne sont plus reliés à sa fiche (§ 8).

---

## 1. Lot 1 — « Qui me doit quoi » (`index.html`, `next-addons.js`, `next-einvoice.js`)
- **Constat** (certain, exécuté) : la tuile ne se touchait pas. Dans le Registre, l'affichage était coupé à 200 lignes **avant** le tri : le tri choisi ne changeait pas l'ordre, et au-delà de 200 documents les mauvaises lignes étaient montrées.
- **Correction** :
  - la tuile est un vrai bouton (souris, doigt, clavier) ;
  - elle ouvre le Registre sur un filtre « À encaisser », toutes années, la plus ancienne d'abord : client, numéro, reste dû, « depuis N jours », « ✉️ Relancer » et « Ouvrir » ;
  - le total est en tête. Le nombre et le total viennent de `allImpayes()`, comme la tuile. Pas de deuxième calcul ;
  - le Registre trie d'abord, coupe ensuite.
- `mailRelancePaiement` n'a pas changé dans ce lot (sa date est corrigée au § 12). Pas de bouton « Payée », pas de trace des relances, comme demandé.
- **Trace des relances, « relancée le … »** (certain, lu) :
  - le type `note` du journal `climpilot_doc_events` **suffirait pour l'enregistrer, sans migration**. Le serveur l'accepte déjà avec un contenu libre, et la file d'attente `evenement()` garde l'événement sans réseau puis l'envoie une seule fois ;
  - **pour la relire, il manque tout** : l'appli ne lit ce journal que pour l'export complet. Et une fois l'événement parti, l'appareil n'en garde rien. Il faudrait lire les notes au démarrage et en garder une petite copie sur l'appareil ;
  - limites : une facture d'essai ou ancienne, absente du registre du serveur, ne peut pas avoir de note. Et l'appli sait que Mail s'est ouvert, pas que le message est parti.
- **Rouge** 25 échecs ; **vert** 35 contrôles (AQ1).

## 2. Lot 2 — T7 (`next-objectifs.js`, `next-journee.js`)
- **Constat** (certain, exécuté) : les deux boutons ouvraient « Recettes », où rien ne se relance.
- **Correction** : « Voir les factures » (Objectifs) et la puce de « Ma journée » ouvrent la liste du lot 1. « Mon relevé » et le bloc « Factures en retard (+30 j) » n'ont pas bougé.
- **Rouge** 4 ; **vert** 10 (AQ2).

## 3. Lot 8 — trois petits restes
**a) « Vide ta tête »** (`next-journee.js`)
- **Constat** (certain, exécuté) : pointage en cours, le texte tapé s'effaçait chaque minute.
- **Correction** : la carte reste en place dans la page, le reste est redessiné autour. Texte, curseur et champ actif restent, la durée avance. Le texte survit aussi à « Matin » puis « Soir ».
- **Limite** (certain, lu) : il n'est gardé qu'en mémoire. Fermer l'appli sans « Enregistrer pour demain » le perd, comme avant.

**b) Trois tests fragiles** : tests seulement, **l'appli n'est pas en cause**.
| Essai | Cause | Preuve |
|---|---|---|
| AG7, pas connecté | l'appli ouvre « Ma journée » d'elle-même 1,4 s après son démarrage ; sur une machine lente, cela passait après le « tableau de bord » du test | (certain) ancien test rouge en Chromium ralenti 4 fois ; nouveau : vert ralenti 6 fois (2 passages) et en WebKit (2) |
| AK1d | `next-avoir.js` pas encore chargé | (certain) fichier retardé de 1,2 s : ancien rouge, nouveau vert |
| AO4, déconnexion | la déconnexion recharge la page ; 700 ms fixes ne suffisaient pas | (certain) page ralentie de 4,5 s : ancien rouge, nouveau vert |

**c) Client avec un espace à la fin du nom** (12 fichiers, même remplacement)
- **Constat** (certain, exécuté) : fiche pas remplie, professionnel traité en particulier, devis pas comptés. Un contrat de professionnel pouvait même rester bloqué sur « mode de conclusion à préciser ».
- **Correction** : partout où un client est cherché par son nom, la comparaison ignore majuscules, espaces au bord et forme de l'apostrophe (`cpNomCle`). Un nom nouveau est enregistré sans espace au bord.
- Aucune fiche existante réécrite à l'ouverture, aucune fusion.
- **Change un peu** : enregistrer une location ne réécrit plus le nom du client avec la casse que tu viens de taper.
- **Rouge** 26 ; **vert** 38 (AQ8, a et c).

## 4. Lot 3 — T5 (`next-devis2.js`)
- **Constat** (certain, exécuté) : « Nouveau devis » laissait le menu « ＋ Créer » ouvert derrière la fenêtre. Les autres boutons le refermaient déjà.
- **Rouge** 2 ; **vert** 6 (AQ3).

## 5. Lot 5 — K5 (`index.html`, `next-signature.js`, `next-fournisseur.js`, `next-messages.js`)
- **Constat** (certain, exécuté) : nom écrit en dur dans le mail et le SMS de signature (devis **et** fiche fluide) et dans le mail fournisseur.
- **Correction** : « Nom et prénom de l'entrepreneur », sinon le nom de l'entreprise, puis le téléphone. La règle est au même endroit pour tous les messages.
- Rien dans Paramètres : le mail finit par « Bien cordialement, » sans nom inventé. Le nom d'entreprise par défaut n'est pas touché.
- **Rouge** 40 ; **vert** 42 (AQ5).

## 6. Lot 6 — K13 (`next-mobile.js`)
- **Constat** : **toujours vrai sur PC** (certain, exécuté : un bouton du tableau de bord était caché). **Plus vrai sur iPhone** : la marge existe déjà, « Objectifs » compris.
- **Correction** : marge en bas de page sur PC aussi.
- **Rouge** 1 (PC) ; **vert** 4 (AQ6), sur les 32 écrans du menu, un devis, une intervention, une fiche client et la liste du lot 1.

## 7. Lots 7 et 4
- **A11** (`next-emission.js`) : « 1234.50 € » devient « 1 234,50 € » dans « Facturation réelle ». **Rouge** 2 ; **vert** 4 (AQ7).
- **K1** (`index.html`) : textes du tableau du dossier. « prix embarqués » dans ton appli, « Notion » seulement si elle tourne dans Cowork. Aucun « Notion » sur les 32 écrans du menu. Prix et tarifs identiques avant et après. **Rouge** 10 ; **vert** 20 (AQ4).
- Pas dans le tableau, donc pas touchés : deux liens de « Base de prix » (« Tarifs & forfaits ↗ », « Matériel v2 ↗ ») ouvrent toujours Notion, alors qu'y changer un prix ne change rien dans ton appli.

## 8. Client renommé : où le lien se fait par le nom
Certain, lu. Le lien passe par le **nom écrit** sur les devis, interventions, locations, contrats, équipements, fiches fluides, factures et avoirs. Renommer la fiche ne renomme pas ces documents : ses devis ne sont plus comptés, sa fiche complète se vide, la relance d'un contrat perd son adresse mail.
**Ce qu'il faudrait** : un identifiant de client sur chaque document, posé à la création ; une reprise prudente de l'existant (nom exact et unique, sinon question) ; le nom écrit sur une facture émise reste celui du jour de l'émission. C'est une mission à part, à mettre avec le module clients.

## 9. Trouvé, pas corrigé
1. ~~« À encaisser » du Registre~~ : **fait le 02/01** (§ 12, point 3). Il suivait l'année affichée, comptait les factures d'essai et ne déduisait pas les avoirs partiels.
2. **Écart HT / TTC** (certain, exécuté, entreprise à la TVA) : `allImpayes()` rend le HT pour une intervention, une location et un contrat (185 / 640 / 180 €), `nxrgLignesImpayes` le TTC (203,50 / 768 / 198 €). Devis : identiques. Aucun montant changé.
3. **Deux seuils de retard** (certain, lu) : « À faire » et le bandeau comptent dès 30 jours, « Objectifs » et « Ma journée » après 30 jours. Le jour 30, les nombres diffèrent.
4. **« Meilleurs clients » du tableau de bord** (certain, lu) : « Garage » et « Garage␠ » y font encore deux lignes.
5. **Doublons déjà créés** par l'espace : pas fusionnés. Les deux fiches comptent les mêmes devis.
6. **Client d'une location** (certain, lu) : enregistrer une location réécrit les coordonnées de sa fiche, même vides. Ça existait avant.
7. **Onglets d'un devis sur iPhone** (probable, lu) : changer d'onglet demande de remonter en haut d'une façon qui ne marche pas sur téléphone.
8. **Autres dates à l'envers** (certain, lu le 02/01) : le mail « Confirmation de location » écrit « du 2026-10-24 au 2026-11-07 » chez le client. À l'écran seulement : « payée le 2026-10-18 » dans « Facturation du chantier », la fiche complète d'un client (interventions, locations) et l'avertissement de location en conflit. Pas touché : hors des quatre points.
9. ~~La CI rouge toute seule le 01/07/2027~~ (ancien point 8) : **fait le 02/01** (§ 12, point 4).

## 10. Vérifications
| Quoi | Résultat |
|---|---|
| *Avant les retouches (01/01)* | |
| Suite AQ (neuve), code de départ `db1750c` | **110 échecs**, 47 réussis (journal gardé hors dépôt) |
| Suite AQ, branche | **159 / 0** en Chromium, **159 / 0** en WebKit |
| Défauts remis exprès | **18 sur 18 attrapés**, au moins un par lot |
| Suites demandées | E, H, I, K, L, O, P, S, T, AB, AD, AK, AM, AO, AP, U, W, X, Y, Z : **0 échec** |
| Suite Q, deux fois | **64 / 0** les deux fois |
| Batterie complète | commit `f777805` (même contenu que `84936b9`, après fusion de `main`) : **3111 / 0**, code 0. Les 5 « À TRANCHER » de la suite Y sont les mêmes qu'avant |
| `faketime` | 26 suites à chaque date. Samedi 02/01/2027 et dimanche 03/01/2027 : **2356 / 0**. Mercredi 05/01/2028 : **1 échec, suite K**, le même sur le code de départ : corrigé depuis (§ 12, point 4) |
| Copie d'essai 1151, robot (serveur simulé) | **16 étapes sur 16** (3 + 13), bandeau rouge vu sur les deux formats |
| Golden | tous identiques, **aucune régénération** |
| Règles | aucune enveloppe, aucune clé synchronisée, aucun `catch` vide en plus ; CSP, `VERSION`, `NX_VERSION` inchangés ; cache 1150 → 1151, une fois ; rien dans `supabase/` |
| Contrôle des secrets | avant chaque commit et chaque push, aucune dérogation |
| CI | commit `84936b9` : « batterie complète » **verte sur les deux événements** (push et demande de fusion), 3107 réussis, 0 échec, 2 SKIP connus. WebKit (indicatif) : aucun rouge de l'appli, aucun rouge nouveau ; AG7, AK1d et la déconnexion d'AO4 n'y sont plus rouges. Le résultat du dernier commit (documents seuls) est sur la demande #44 |

Les vérifications des retouches sont au § 12.

`git diff --stat` contre `main`, retouches comprises :
```
 docs/AF5B-COMPTE-RENDU.md   | 183 +++++++++++++++++++++++++++++++++
 docs/ESSAI-AF5B-TEST.md     |  48 +++++++++
 docs/FILE-DES-MISSIONS.md   |   7 +-
 index.html                  | 146 +++++++++++++++-----------
 next-addons.js              |  60 ++++++++---
 next-assistant.js           |   6 +-
 next-avoir.js               |   2 +-
 next-cerfa.js               |   2 +-
 next-devis2.js              |   6 +-
 next-einvoice.js            |   1 +
 next-emission.js            |   2 +-
 next-fournisseur.js         |   3 +-
 next-journee.js             |  21 +++-
 next-messages.js            |   2 +-
 next-mobile.js              |   1 +
 next-mod-depannage.js       |   2 +-
 next-mod-entretien.js       |   4 +-
 next-objectifs.js           |   2 +-
 next-particuliers.js        |   2 +-
 next-raccourcis.js          |   1 +
 next-signature.js           |  10 +-
 next-terrain.js             |   8 +-
 sw.js                       |   2 +-
 tests/LISEZMOI.md           |  15 +++
 tests/isolation/rapport.mjs |   2 +-
 tests/run-all.sh            |   3 +-
 tests/suiteAG-p11-sante.mjs |   4 +-
 tests/suiteAK-factures.mjs  |   4 +-
 tests/suiteAO-petits-3.mjs  |   6 +-
 tests/suiteAQ-ecrans.mjs    | 245 ++++++++++++++++++++++++++++++++++++++++++++
 tests/suiteK-fiscal.mjs     |  10 +-
 tests/webkit/classement.mjs |   3 +-
 32 files changed, 695 insertions(+), 118 deletions(-)
```

## 11. Ce qui n'a pas pu être vérifié
- **Un vrai iPhone** : le clavier, Mail et le défilement au doigt. Ce sont tes trois étapes.
- **Le serveur TEST** : rien n'y a été joué. Les liens de signature et l'avoir de l'essai passent par un serveur simulé.
- **Cowork** : simulé. Les textes « Notion » sont vérifiés, pas la lecture de Notion.

## 12. Retouches après relecture (02/01/2027)
Quatre points et un contrôle en plus, acceptés par Gab. Même branche, même demande #44, cache toujours **1151** (jamais mis en ligne).

| Point | Constat sur `1433350` (certain, exécuté) | Correction |
|---|---|---|
| **1. Menu › Registre** | la tuile, puis le menu : l'écran restait sur « À encaisser » | le menu ouvre toujours le registre entier : « Tous les types », recherche vidée, contrôle des numéros, export. Les trois entrées (tuile, Objectifs, Ma journée) ouvrent toujours la liste |
| **2. Dates à l'envers** | « la facture F-… du 2026-10-24 » dans le mail au client | « du 24/10/2026 » ; facture sans date : pas de « du ». Le reste du mail est identique, vérifié au mot près |
| **3. « À encaisser » du Registre** | 3 082 €, et le nombre suivait l'année | nombre et total d'`allImpayes()`, toutes années, écrit dans le libellé : 2 555 € comme la tuile. C'est un bouton, il ouvre la liste |
| **4. Test du 01/07/2027** | suite K rouge à cette date | le contrôle « Profil modifié » a sa propre page, à horloge figée. L'appli n'est pas touchée |
| **En plus** | équipements d'un devis d'entretien, client avec un espace : rien ne l'attrapait | contrôle ajouté, dans les deux sens. Le défaut remis exprès est maintenant attrapé aux deux endroits |

**À savoir**
- **Un écart avec le message de Gab** : la liste des locations n'écrit pas « émise le ». Ses dates à l'envers étaient dans la colonne « du → au ». Le deuxième « émise le » est dans « Facturation du chantier » d'un devis (onglet « Récapitulatif »). **Les deux sont corrigés**, avec « Factures en retard ».
- **Redessin** : la liste reste ouverte pendant une recherche, quand l'appli relit les tarifs, et quand une mise à jour de l'autre appareil recharge la page. Ce dernier cas la perdait aussi.
- **Le menu oublie aussi un type choisi à la main** (« Facture », par exemple) et la recherche. L'année et le tri choisis restent.

| Vérification | Résultat |
|---|---|
| Suite AQ, code `1433350` | **30 échecs** (journal gardé hors dépôt), parties 8 et 9 |
| Suite AQ, branche | **212 / 0** (53 contrôles ajoutés) |
| Défauts remis exprès | **14 sur 14 attrapés** |
| Suite K, `faketime` | 30/06/2027, 01/07/2027 et 05/01/2028 : **0 échec**. Sur `1433350` au 01/07/2027 : 1 échec |
| Batterie complète | commit `e47b01d` : **3164 / 0**, code 0, toutes les suites demandées comprises. Les 5 « À TRANCHER » de la suite Y sont les mêmes qu'avant |
| Golden | tous identiques, **aucune régénération** |
| Copie d'essai 1151 reconstruite, robot (serveur simulé) | **19 étapes sur 19** (3 + 16) |
| CI | résultat du dernier commit sur la demande #44, et dans le message de fin |

**Un rouge WebKit (indicatif), pas dû aux retouches** : sur `15d771e`, un passage sur deux a donné 4 rouges dans la suite AK (« AK2c »).
- **Cause** (reproduite **sur `main`**, mêmes quatre messages ; probable pour ce passage-là) : sur une machine lente, le test clique « Facturer » avant que l'émission soit chargée. L'appli refuse (« ClimPilot finit de démarrer »), ce qui est voulu, puis le test continue sans la facture dont il a besoin.
- **Pas corrigé** : hors des quatre points. Il suffirait que le test attende `cpEmissionBranchee`. L'appli n'est pas en cause et ce contrôle ne bloque rien.
