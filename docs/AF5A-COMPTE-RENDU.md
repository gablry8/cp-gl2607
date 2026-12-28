# ClimPilot — Mission AF5-A : compte rendu

> Rédigé le 28/12/2026 par Claude (Opus 5.6), **exécutant**. Points T2, T3, T4, T6 et T8 de `docs/MISSION-AF5.md`, rien d'autre. Accord écrit de Gab dans le prompt : départ de `correctif/petits-3`, passage avant le reste d'AF2, décisions du 11/11 (questions 1, 2, 4 et 8 : oui).
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas (le dossier est dans le dépôt).
> Tout est **sur une branche** : `correctif/af5a-terrain`, demande de fusion [#42](https://github.com/gablry8/cp-gl2607/pull/42) en brouillon, base `correctif/petits-3`. Rien en ligne (main). Aucune base Supabase lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), avant mardi si possible.
2. **Mardi 29/12, un seul essai et un seul zip, le 1150** : il contient les trois branches. `docs/ESSAI-REGROUPE-TEST.md`, étapes 1 à 19 comme prévu, puis 20 à 24 (« AF5-A »).
3. **Fusion**, dans l'ordre : #40, #41, puis #42. Avant chacune, vérifie que sa base est devenue `main` (bouton « Edit » à côté du titre sinon).
4. **F5** (iPhone : fermer et rouvrir) sur chaque appareil le même jour : cache 1150.
5. **Ce qui change pour toi** : un contrat signé sans date te le rappelle au lieu d'inventer « dans 30 jours » ; il se facture sans te reposer la question déjà réglée sur le devis ; « ■ Terminer » est là toute la journée ; le mode de conclusion se précise avant d'enregistrer ; un client ne reçoit plus deux messages pour la même visite.
6. **Tes contrats déjà créés gardent leur date**, même si c'est un « + 30 jours » inventé. L'appli ne peut pas les distinguer : regarde l'écran « Entretien » une fois.
7. **« ▶ Commencer » reste introuvable après 14 h** sans toucher « Matin ». Constat, pas corrigé, comme demandé. Dis si tu le veux dans AF5-B.
8. **Quatre petits défauts trouvés dans l'appli, pas corrigés** : § 8. Le plus gênant : pendant un pointage, le texte tapé dans « Vide ta tête » s'efface chaque minute.
9. **Avant de revenir en arrière** sur cette version : fixe d'abord la date des contrats « à fixer ». L'ancienne version ne les rappelle pas.

---

## 1. T4 — « ■ Terminer » à toute heure (`next-terrain.js`, `next-journee.js`)
- **Constat** (certain, exécuté à 15 h) : pointage en cours, ni la carte ni le bouton.
- **Correction** : carte « Pointage en cours — (intervention) depuis (durée) » avec « ■ Terminer », en tête de « Ma journée », en Matin comme en Soir, sans réseau aussi. La « Tournée du jour » reste réservée au matin.
- Si l'intervention pointée a été supprimée, on peut quand même arrêter le pointage.
- **Rouge** 9 échecs ; **vert** 15 contrôles (AP4).

## 2. T3 — mode de conclusion du contrat (`next-particuliers.js`, `next-mod-entretien.js`)
- **Constat** (certain) : devis « Dans les locaux », contrat bloqué par « Mode de conclusion du contrat à préciser ».
- **Correction** : à la création, le contrat recopie la conclusion du devis (mode, date, preuve, urgence, remise de l'exemplaire). Un contrat plus ancien **lit** celle de son devis ; rien n'est réécrit dans ses données (vérifié au caractère près).
- Devis « à préciser » : contrat bloqué, **même message**. Si tu précises le devis après, le contrat le sait.
- Délai de 7 jours : même date et même texte que sur le devis (vérifié). Un contrat saisi à la main, ou dont le devis a disparu, reste bloqué comme avant.
- **Limite** (certain) : si tu corriges le mode sur le devis **après** la création du contrat, la copie du contrat ne suit pas.
- **Rouge** 9 échecs ; **vert** 18 contrôles (AP3).

## 3. T2 — contrat créé à l'acceptation (`index.html`, `next-mod-entretien.js`, `next-addons.js`, `next-journee.js`, `next-signature.js`)
- **Constat** (certain) : date inventée à + 30 jours, et devis compté « à planifier », « Urgent », dans les quatre listes.
- **Correction** :
  - « Première visite prévue » vide : contrat « 1re visite : à fixer ». Remplie : reprise telle quelle ;
  - un devis qui ne contient que des contrats quitte les quatre listes. À la place : « 🤝 Contrat (client) : fixer la 1re visite », sans « Urgent », qui ouvre le contrat. Dans le bandeau du tableau de bord, c'est un compte ;
  - un devis contrat + pose reste « à planifier », et son contrat a son propre rappel ;
  - signé en ligne : le contrat et le rappel existent tout de suite, sans changer d'écran.
- **Ajout nécessaire** (certain) : la fiche du contrat ne connaissait que 1 ou 2 visites par an. Ouvrir un contrat à 4 visites pour fixer sa date le ramenait à 1. Défaut ancien, mais T2 t'aurait fait passer par là à chaque fois. Corrigé.
- Les lignes de PETITS-3 (chantiers soldés, interventions pas facturées) sont inchangées.
- **Rouge** 17 échecs ; **vert** 32 contrôles (AP2).

## 4. T6 — devis jamais enregistré (`next-particuliers.js`)
- **Constat** (certain) : « Préciser / modifier » répondait « Document introuvable » ; « Exemplaire papier remis » ne faisait rien.
- **Correction** : les deux fenêtres s'ouvrent sur le devis ouvert. L'information part avec lui à l'enregistrement ; d'ici là, la barre dit « non enregistré » et le message le rappelle. Le brouillon automatique la garde aussi.
- « Document introuvable » reste, s'il n'y a ni devis enregistré ni devis ouvert.
- **Rouge** 12 échecs ; **vert** 17 contrôles (AP6).

## 5. T8 — une visite, un message (`next-messages.js`)
- **Constat** (certain) : visite demain, deux messages au même client : « je vous confirme mon passage » et « votre visite approche, vos disponibilités ? ».
- **Correction** : la veille remplace l'autre pour la même visite et la même date. Vrai aussi le vendredi et le samedi pour le lundi. Message de la veille déjà envoyé : le second ne revient pas, ni le soir, ni le jour même.
- Visite plus lointaine ou en retard : comme avant. Messages « veille » matin et soir : comme avant (question 4).
- **Rouge** 9 échecs ; **vert** 19 contrôles (AP8).

## 6. Vérifications
| Quoi | Résultat |
|---|---|
| Suite AP (neuve), code de la branche de départ | **43 / 56** : rouge (journal gardé hors dépôt) |
| Suite AP, branche | **101 / 0** |
| Défauts remis exprès | **25 sur 25 attrapés** (T2 : 9, T3 : 4, T4 : 4, T6 : 3, T8 : 5) |
| Suites demandées (J, L, O, P, S, T, AB, AD, AE, AK, AL, AM, AN, AO, U à Z) | **0 échec** |
| Suite Q, deux fois | **64 / 0** les deux fois |
| Batterie complète | commit `170d685` : **2952 / 0**, code 0. Les 5 « À TRANCHER » de la suite Y sont les mêmes que sur la branche de départ |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 | 19 suites à chaque date (AP, AO, AN, AM, AL, AK, AD, AB, J, L, O, P, R, S, T, U, W, Y, Z). Samedi et 05/01 : **0 échec**. Dimanche : **1 échec dans la suite AO** (celle de PETITS-3), qui ne revient pas : § 8, point 5 |
| Copie d'essai 1150, robot (serveur simulé) | **28 / 28** : les 19 étapes d'avant, puis 20 à 24. Zip envoyé à Gab dans la conversation, même contenu |
| Golden | tous identiques, **aucune régénération** |
| Règles | aucune enveloppe, aucune clé synchronisée, aucun `catch` vide en plus ; CSP, `VERSION`, `NX_VERSION` inchangés ; cache 1149 → 1150, une fois ; rien dans `supabase/` |
| Test corrigé en route | le premier passage WebKit de la CI a montré deux contrôles de la suite AP qui dépendaient de la vitesse du navigateur. Corrigés dans le test ; le code de l'appli n'a pas bougé depuis `170d685`, celui de la batterie et du zip |
| Contrôle des secrets | avant chaque commit et chaque push, aucune dérogation |
| CI | commit `5a815a0` : « batterie complète » **verte sur les deux événements** (push et demande de fusion), 2948 réussis, 0 échec, 2 SKIP connus. WebKit (indicatif) : aucun rouge nouveau. Le résultat du dernier commit (documents seuls) est sur la demande #42 |

**Les 19 premières étapes de l'essai** : rejouées par le robot avec cette branche. **Aucun texte attendu ne change.** Une précision ajoutée à l'étape 8 : il y a maintenant deux boutons « ■ Terminer » en « Matin » (carte du haut et tournée), les deux font pareil. Le zip et la branche citée dans la préparation sont ceux d'AF5-A.

`git diff --stat` contre la branche de départ (`8aa21a6`), documents compris :
```
 docs/AF5A-COMPTE-RENDU.md   | 115 +++++++++++++++++++++++++++++++++++++++++++++++++++++++
 docs/ESSAI-REGROUPE-TEST.md |  29 ++++++++++----
 docs/FILE-DES-MISSIONS.md   |   5 ++-
 index.html                  |  25 +++++++++---
 next-addons.js              |   9 +++--
 next-journee.js             |   5 ++-
 next-messages.js            |  14 +++----
 next-mod-entretien.js       |   7 +++-
 next-particuliers.js        |  39 +++++++++++--------
 next-signature.js           |   1 +
 next-terrain.js             |   4 ++
 sw.js                       |   2 +-
 tests/LISEZMOI.md           |   8 ++++
 tests/isolation/rapport.mjs |   2 +-
 tests/run-all.sh            |   3 +-
 tests/suiteAP-terrain-2.mjs | 154 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 tests/webkit/classement.mjs |   3 +-
 17 files changed, 376 insertions(+), 49 deletions(-)
```

## 7. Ce que tu dois savoir
1. **Le nombre rouge de « À faire »** compte aussi le rappel du contrat (certain).
2. **Contrat saisi à la main sans date** : pas de rappel, comme avant (certain).
3. **« Visite faite » (✅)** sur un contrat sans date ne fait rien et ne dit rien (certain, lu). Fixe d'abord la date.

## 8. Trouvé, pas corrigé (hors du prompt)
1. **« ▶ Commencer » après 14 h** : absent tant qu'on ne touche pas « Matin » (certain, exécuté).
2. **« Vide ta tête » effacé** : pointage en cours, en « Soir », l'écran se redessine chaque minute et efface le texte pas encore enregistré (certain, exécuté). Ça existait avant.
3. **Contrat mis « dans un devis séparé »** : le nouveau devis ne reprend pas le mode de conclusion (certain, exécuté). Il est donc à préciser : une question de trop, jamais un paiement trop tôt.
4. **Annuler un pointage** lancé par erreur : le bouton n'existe que le matin, et seulement si le pointage porte sur une intervention hors tournée (certain, lu).

5. **Essai « AO4 — déconnexion » fragile** (suite de PETITS-3) : échec une fois au 27/12. Le test ouvre un écran pendant que la page se recharge (certain, lu dans le journal). Rejoué à la même date : 6 fois sur 6 cet essai, puis la suite entière 143 / 0. Ni la date, ni AF5-A. Le test est à corriger dans une prochaine mission.

## 9. Ce qui n'a pas pu être vérifié
- **iPhone réel** : tests dans Chromium au format iPhone (390 × 664). WebKit en CI est indicatif.
- **Une vraie signature en ligne** : la réponse du serveur est simulée.
- **Le serveur TEST** : rien n'y a été joué.
- **Probable, à confirmer par le relecteur** : juridiquement, le contrat d'entretien est conclu par l'acceptation de ce devis, donc avec le même mode de conclusion. C'est l'hypothèse du dossier (T3).
