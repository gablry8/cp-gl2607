# ClimPilot — Mission PETITS-4 : compte rendu

> Rédigé le 02/01/2027 par Claude, **exécutant**. Six petits lots, rien d'autre. Accord écrit de Gab dans le prompt : les six lots, l'exception au gel pour le lot 4, le champ nouveau de la fiche client et la question du lot 3.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche**, `correctif/petits-4`, demande de fusion en brouillon. Rien en ligne (main). Aucune base Supabase lue ni écrite, aucun script à coller.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`).
2. **Réglage Supabase TEST**, une fois : Authentication › URL Configuration, l'adresse du site d'essai (`docs/ESSAI-PETITS4-TEST.md`, en tête).
3. **Essai** avec le zip 1152 : **trois étapes pour toi** sur l'iPhone (mot de passe oublié, défilement, client renommé), 15 pour Claude sur le site d'essai.
4. **Fusion**, puis le **même réglage sur la vraie base**, avec l'adresse de la vraie appli. Puis F5 (iPhone : fermer et rouvrir) sur chaque appareil le même jour : cache 1152.
5. **À savoir** : l'envoi d'e-mails gratuit de Supabase n'écrit qu'aux membres de ton organisation Supabase. Ton compte ClimPilot doit donc avoir la même adresse que ton compte Supabase, sinon aucun lien n'arrive.
6. **À vérifier par l'essai** (hypothèse) : Supabase pourrait refuser le nouveau mot de passe s'il réclame l'ancien. L'appli le dit clairement et rien ne change.
7. **Tu peux renommer un client** : sa fiche garde tout. Une question te propose d'écrire le nouveau nom sur ce qui n'est pas figé.
8. **À trancher** : sur la facture de **location** imprimée, les dates sont encore à l'envers (§ 8, point 1). La corriger change un document figé par les tests. Oui ou non ?

---

## 1. Lot 1 — on arrive en haut de l'écran (`index.html`, `next-devis2.js`, `next-addons.js`)
- **Constat** (certain, exécuté) : `go()` ne touche pas au défilement. Du bas des Paramètres, les écrans s'ouvrent au milieu ou en bas.
- **Correction** : `cpEcranChange`, appelée dans `go()` :
  - écran différent : en haut, sur PC et iPhone. Même écran rouvert ou redessiné : rien ne bouge ;
  - liste → ligne (devis, intervention, fiche client) → même liste : même endroit. En mémoire seulement, oublié dès qu'on passe par un autre écran ;
  - un écran déjà placé sur un endroit précis n'est pas déplacé (Retour SAV, Objectifs, alertes d'un devis, mise à jour reçue d'un autre appareil) ;
  - changer d'onglet dans un devis (`nxd2.tab`) remonte aussi sur iPhone.
- **Rouge** sur main 15 échecs / 25 bons ; **vert** 40 / 0 (AR1).

## 2. Lot 2 — textes et affichage
- **a) Avoir partiel** (`next-avoir.js`) : la case « Refaire ensuite une facture corrigée » est vraiment cachée. Ce que fait l'avoir n'a pas changé.
- **b) Dates** : mail « Confirmation de location », « payée le … », interventions et locations de la fiche d'un client, avertissement de location en conflit. Une date vide donne « à partir du … », « jusqu'au … » ou rien.
- **c) Mention de franchise** : mail de location, récapitulatif d'un devis (ancien et nouveau formulaire), écrans intervention et location. Tous lisent `nxFranchiseMention` (par `cpMentionFranchise`), à la date du document : celle de la facture si elle existe, sinon aujourd'hui.
  - `next-regime.js` ne reconnaissait que l'ancien article : il remplace maintenant aussi la forme 2027 dans le mail d'une entreprise à la TVA. Sans cela, son mail aurait gardé « TVA non applicable ».
- **d) Taux horaire** : l'aide liste les taux réellement proposés, sans doublon. Aucun taux changé.
- **Rouge** 17 / 17 ; **vert** 34 / 0 (AR2).

## 3. Lot 3 — client renommé
- **Constat** (certain, exécuté) : renommer une fiche détachait tous ses documents.
- **Correction** : la fiche garde ses anciens noms (`anciensNoms`, liste sans doublon). **Une seule règle**, `cpClientIndex()` (`index.html`) : le nom actuel gagne ; sinon la fiche qui a porté ce nom ; si deux l'ont porté, aucun lien.
- **La question**, une seule, avec les nombres. Elle n'apparaît pas s'il n'y a rien à changer. « Annuler » = rien n'est réécrit.
- **Mes choix, à connaître** (certain, exécuté) :
  - un devis **déjà envoyé puis remis en brouillon** n'est pas réécrit : le client en a une copie ;
  - un contrat renommé garde l'ancien nom sur ses **factures déjà émises** (champ `client` sur chaque facture) : elles s'impriment comme avant ;
  - deux appareils : les fiches clients se fusionnent maintenant **champ par champ**. Sinon un téléphone changé sur l'un aurait effacé le nouveau nom saisi sur l'autre.
- **Rouge** 26 / 15 ; **vert** 41 / 0 (AR3).

**Les endroits qui passent par cette règle** :

| Fichier | Endroits |
|---|---|
| `index.html` | coordonnées reprises dans un devis, une intervention, une location (`autofillClient…`) ; fiche créée ou complétée (`cpCompleterClient`, `locUpsertClient`) ; liste des clients (devis et CA) ; « Meilleurs clients » ; fiche complète (`renderClient360`, `openClient360FromName`) ; contrat actif (`hasCtrActif`), factures et mails de contrat ; impayés et recettes ; machines et détenteur des fiches fluides, à l'écran et à l'impression ; planning |
| `next-addons.js` | adresse et mail du client, registre des documents (contrats) |
| `next-assistant.js` | client dicté, client déjà connu (deux endroits) |
| `next-avoir.js`, `next-cerfa.js`, `next-regime.js` | client d'une facture, d'une fiche fluide, d'un mail |
| `next-devis2.js`, `next-mod-depannage.js`, `next-mod-entretien.js` | client choisi, zone, machines du client |
| `next-particuliers.js`, `next-signature.js` | particulier ou professionnel, mail et téléphone |
| `next-terrain.js`, `next-adresse.js`, `next-mobile.js` | appel, itinéraire, adresse ; un ancien nom tapé donne le nom actuel |
| `next-objectifs.js`, `next-avis.js`, `next-messages.js` | premier client, demandes d'avis, « plus de messages », coordonnées |

## 4. Lot 4 — mot de passe oublié (`index.html`)
- **Constat** (certain, exécuté avec le vrai supabase-js) : sur main, un lien de réinitialisation fait entrer dans l'appli sans demander de mot de passe.
- **Correction** :
  - « Mot de passe oublié ? » sur l'écran de connexion. La réponse est la même que le compte existe ou non. Messages pour : adresse vide, pas de réseau, trop de demandes ;
  - arrivée par le lien : l'adresse est lue avant `createClient`, puis `PASSWORD_RECOVERY` est écouté. L'écran « Nouveau mot de passe » s'affiche, l'appli n'entre pas, `climpilot_state` n'est ni lu ni envoyé. Avec la double authentification, le code d'abord ;
  - recharger ou fermer ne fait jamais entrer : repère de l'onglet, et la session du lien reste dans l'onglet jusqu'à la réussite ;
  - réussite : « ✓ Mot de passe changé », la consigne iPhone, « Continuer ici » ;
  - lien expiré ou déjà utilisé : écran de connexion, message clair, nouvelle demande possible ;
  - 12 caractères, deux fois : la même règle que Paramètres › Mon compte, écrite une seule fois (`cpMdpRegle`).
- **Mes choix** :
  - « Annuler » ferme la session de **cet appareil** seulement, même s'il était déjà connecté ;
  - fermer l'onglet sans rien choisir : le lien est oublié. Un appareil qui était déjà connecté le reste, avec son ancien mot de passe ;
  - lien expiré ouvert sur un appareil déjà connecté : recharger la page ramène l'appli.
- **Hypothèse**, non vérifiée : le réglage Supabase « mot de passe actuel demandé » pourrait refuser ce changement. La documentation lue le 02/01 ne le dit pas. Un message clair est prévu, l'essai sur TEST tranchera.
- `signer.html` et CSP inchangés. Aucun mot de passe, jeton ni adresse dans la console (contrôlé).
- **Rouge** 61 / 36 ; **vert** 98 / 0 (AR4, dont AR4v avec la vraie bibliothèque).

## 5. Lot 5 — lecture de plaque (`next-addons.js`, `index.html`)
- **Constat** (certain, exécuté) : « MODEL NAME: RXM35 » donnait « NAME » ; « R-32 » et « R 32 » donnaient un fluide vide. Trouvé en plus : « R134a » lu donnait « R134A », absent de la liste, et vidait la case.
- **Correction** : les 15 fluides des listes de l'appli, avec tiret, espace ou collés. Les mots « NAME », « No. » sont sautés. Un modèle ou un numéro de série sans chiffre, une tension, une puissance, ou deux fluides sur la même plaque : **vide**.
- **Rouge** 7 / 4 ; **vert** 11 / 0 (AR5). Les deux plaques déjà bien lues passent des deux côtés.

## 6. Lot 6 — AK2c (test seulement)
- **Cause** (certain, reproduit en retardant `next-emission.js` de 13 s) : les mêmes 4 rouges qu'en CI WebKit. Le test agissait avant que l'émission soit branchée.
- **Correction** : le test attend `cpEmissionBranchee`. Avec le même retard, vert. L'appli n'est pas touchée.

## 7. Vérifications
| Quoi | Résultat |
|---|---|
| Suite AR (neuve), code de `main` (`e04acb0`) | **126 échecs**, 97 réussis (lots 1 à 5, journaux gardés hors dépôt) |
| Suite AR, branche | **224 / 0** |
| Défauts remis exprès | **11 sur 11 attrapés** : lot 1 deux, lot 2 un, lot 3 deux, lot 4 trois, lot 5 deux, lot 6 un |
| Batterie complète | commit `77df8df` (code définitif) : **3388 / 0**, 0 SKIP, code 0. Les 5 « À TRANCHER » de la suite Y sont les mêmes qu'avant. Toutes les suites demandées y sont |
| Première batterie (`e1616cd`) | 3377 / 0, mais l'**outil d'aperçu refusait de se construire** : un de mes commentaires contenait le mot `<body>`, pris pour une balise. Commentaire reformulé, aperçu 11 / 0 |
| Suite Q, deux fois | **64 / 0** les deux fois (une par batterie), et 64 / 0 à chaque date ci-dessous |
| `faketime` | les 28 suites demandées, samedi 09/01/2027, dimanche 10/01/2027, jeudi 01/07/2027 : **2686 / 0** à chaque date |
| Copie d'essai 1152, robot (faux serveur) | bandeau rouge, demande de lien avec la bonne adresse de retour, lien expiré, lien valide, rechargement : bons. Les listes de la fiche d'essai n'ont **pas** été jouées en entier sur le zip |
| Golden | tous identiques, **aucune régénération** |
| Règles | aucune enveloppe, aucune clé synchronisée, aucun `catch` vide en plus ; CSP, `signer.html`, `VERSION`, `NX_VERSION` inchangés ; cache 1151 → 1152, une fois ; rien dans `supabase/` |
| Contrôle des secrets | avant chaque commit et chaque push, aucune dérogation |
| CI | en cours au moment du commit |

Un piège trouvé en route, dans le test seulement : la suite AR ouvrait deux navigateurs à la fois et n'en fermait qu'un, donc elle ne finissait pas toujours. Corrigé.

`git diff --stat` contre `main` :
```
 docs/APRES-PRO-V1.md         |   2 +-
 docs/ESSAI-PETITS4-TEST.md   |  58 +++++++
 docs/FILE-DES-MISSIONS.md    |  11 +-
 docs/PETITS4-COMPTE-RENDU.md | 121 +++++++++++++++
 index.html                   | 321 ++++++++++++++++++++++++++++++--------
 next-addons.js               |  35 +++--
 next-adresse.js              |   2 +-
 next-assistant.js            |   6 +-
 next-avis.js                 |  11 +-
 next-avoir.js                |  10 +-
 next-cerfa.js                |   2 +-
 next-devis2.js               |  10 +-
 next-messages.js             |   8 +-
 next-mobile.js               |   2 +-
 next-mod-depannage.js        |   2 +-
 next-mod-entretien.js        |   4 +-
 next-objectifs.js            |   2 +-
 next-particuliers.js         |   2 +-
 next-regime.js               |   9 +-
 next-signature.js            |   4 +-
 next-terrain.js              |   6 +-
 sw.js                        |   2 +-
 tests/LISEZMOI.md            |  11 ++
 tests/banc-appareils.mjs     |   2 +-
 tests/faux-auth.mjs          |  29 +++-
 tests/isolation/rapport.mjs  |   2 +-
 tests/run-all.sh             |   3 +-
 tests/suiteAK-factures.mjs   |   7 +-
 tests/suiteAR-petits-4.mjs   | 358 +++++++++++++++++++++++++++++++++++++++++++
 tests/webkit/classement.mjs  |   3 +-
 30 files changed, 915 insertions(+), 130 deletions(-)
```

## 8. Trouvé, pas corrigé
1. **Facture de location imprimée** (`printFactureLoc`) : dates de location encore à l'envers. Document figé par les golden : il faut ton accord. **Certain.**
2. **Écrans intervention et location, entreprise à la TVA** : ils disent encore « franchise » et la mention qui va avec. Écran seulement, sans effet tant que tu es en franchise. **Certain.**
3. **Totaux imprimés du devis** : « non applicable (293 B) » écrit en dur, ne passe pas au CIBS. Golden. **Certain.**
4. Les mails nouveaux (relance, entretien) saluent le client avec le nom écrit sur le **document**, donc l'ancien s'il n'a pas été réécrit. **Certain.**
5. `next-dim.js` et `next-superpdp.js` lisent seulement le défilement de la fenêtre : sans effet sur iPhone. **Certain** (lu).
6. Les étapes de l'**ancien** formulaire de devis ne remontent pas en haut. **Certain** (lu).
7. D'autres essais de la partie 2 de la suite AK ont la même faiblesse qu'AK2c, si l'émission met plus de 10 s. Jamais vu en CI. **Certain** (15 rouges avec 13 s de retard).

## 9. Ce qui n'a pas pu être vérifié
- L'e-mail réel, le lien réel et le réglage « mot de passe actuel demandé » : essai sur TEST (étape G1).
- Un vrai iPhone : Safari, Mail, l'appli installée. Les essais sont faits à la taille de l'iPhone, sous Chromium.
- Les 15 étapes de Claude sur le site d'essai : le zip n'y est pas encore posé.
- Une vraie photo de plaque : seuls des textes inventés ont été essayés.
