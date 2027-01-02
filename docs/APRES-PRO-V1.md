# ClimPilot — liste « APRÈS PRO v1 » (les idées de Gabriel, datées : rien n'est perdu)

> Créée le 25/10/2026 (relecture P10) à partir du TOPO du 24/10 (§ 11), de l'analyse fonctionnelle du 25/10 (§ 6) et de l'étude RGE du 25/10 (§ 6).
> **Règle (TOPO § 6)** : aucune de ces idées n'entre dans le code avant le palier « PRO v1 ». Ce n'est pas un refus : c'est l'ordre.
> Les **BUGS** trouvés par l'analyse fonctionnelle ne sont PAS ici : ils sont à corriger avant PRO v1 (`docs/MISSION-AF-CORRECTIONS.md`, « AF » = analyse fonctionnelle).
> On relit cette liste au point de décision de **fin février 2027** et on choisit l'ordre ensemble.
> Colonne « État » : ce qui existe déjà dans le code (certain, d'après les comptes rendus) ; « Prérequis » : ce qui doit être fait avant.

## 1. Idées de Gabriel (28/09 → 24/10/2026)

| Date | Idée | État réel | Prérequis | Quand (proposition) |
|---|---|---|---|---|
| 28/09 | Assistant vocal complet : dicter devis, notes, rappels, réponses clients, rapports d'intervention ; il pose des questions quand un point est flou ; notes et tâches enregistrées seules, le reste validé ; plafond API 5 €/mois | partiel (`next-assistant.js` : notes, tâches, machines) | P2 (moteur de devis isolé) | après P2 |
| 28/09 | Signature en ligne des devis par le client | **fait** (en production depuis 1.10) | — | — |
| 28/09 | Fiche fluide Cerfa remplie toute seule depuis la photo de la plaque, autres Cerfa | partiel (mode guidé, lecture de plaque Tesseract) ; PDF jugé « pas bon » → **traité comme BUG** (corrections C1-C3) | décision « Cerfa fidèle » | bug : avant PRO v1 ; le reste après |
| 29/09 | Devis par nature de chantier (clim, gainable, chambre froide, dépannage, entretien…), multi-lots, main-d'œuvre en heures, fiche de visite technique | **fait** (v2, `next-mod-*`) | choisir le moteur par défaut (P4) | P4 |
| 29/09 | PAC air-eau et ballon thermodynamique en deux modules séparés | non | P2 ; RGE (étude P9) | après PRO v1 |
| 30/09 | Grand catalogue de références de pièces avec leurs fournisseurs | non | tes prix pro | après PRO v1 |
| 30/09 | Tarification dépannage : forfait déplacement normal / urgence, minimum facturé | partiel | — | à vérifier dans l'usage |
| 01/10 | Facture électronique en production (Super PDP), Factur-X PDF/A-3, e-reporting B2C | bac à sable OK ; production impossible sans SIRET | SIRET, mission P6 (règle `env`), mission S | après la création de l'entreprise, **avant le 01/09/2027** |
| 19/10 | Planning : « jamais deux clients en même temps », synchro Google Agenda toutes les 15 min, rappels clients automatiques (veille, entretien à renouveler, demande d'avis), SMS, tournée en 1 clic, pointage du temps réel, alerte matériel à commander, acompte → créneau ferme | partie B de M0 (agenda) prête, non déployée (voulu) ; SMS non | partie B avec le site ; SMS : prix à vérifier | partie B : avec le site ; SMS : après PRO v1 |
| 23/10 | Créer un nouveau client depuis la lecture de plaque ; t éq. CO₂ mise à jour quand tu ajoutes du gaz ; mémoire des machines et de leurs interventions à partir de la plaque ; SIRET et infos entreprise remplis seuls à chaque nouveau client ; envoi des Cerfa à un organisme | non (recherche SIREN existe : `next-siren.js`) | module clients/machines/fluides | **premier module après PRO v1** |
| 24/10 | Module « Aides » (RGE, MaPrimeRénov', CEE), compta, paperasse | non | étude P9 faite le 25/10 ; RGE obtenu | après PRO v1 (détail § 3) |
| M0 | Partie B : migration + fonction `agenda` + site « Réserver » | prête, non déployée (voulu) | mission S (réservation qui n'écrase pas une fiche), hébergement (M4 C8) | avec le site |

## 2. Envies relevées par l'analyse fonctionnelle du 25/10 (ordre proposé par Opus : 1, 2, 3 d'abord)

| # | Envie | Réf. analyse |
|---|---|---|
| 1 | Planning : un chantier sur plusieurs créneaux (demi-journées, jours), conflit vérifié sur chacun | T1 |
| 2 | Compte rendu d'entretien à « Visite faite » (fait, mesures, photos, signature) et historique des visites | T14 |
| 3 | Liaison parc ↔ contrat ↔ fiche fluide (le parc du contrat et l'équipement posé alimentent la fiche) | T9, T10 |
| 4 | PRP et périodicité automatiques sur la fiche fluide | T11 |
| 5 | Majoration soir / samedi / férié proposée d'après la date et l'heure | M5 |
| 6 | Contrôles d'une pose split pré-cochés (réglable) ; temps d'entretien par unité | M7, M8 |
| 7 | Fluides du froid commercial (R404A, R452A, R449A…) dans le catalogue pièces et l'équipement posé | T13 |
| 8 | Livre des recettes par mois / trimestre ; pack comptable dans « Gestion » avec les PDF des factures | T15 |
| 9 | État « facturé / soldé » dans la liste des devis | T16 |
| 11 | Suivi des relances de factures (dates, nombre, escalade) | T7 |
| 12 | Contrôle de cohérence volume de chambre / groupe choisi | K8 |
| 13 | Bons de commande par fournisseur, numéro unique par bon | K10 |
| 14 | Rappel « fiche d'intervention » à la mise en service (obligation à vérifier d'abord) | J1 |
| 15 | Signature tactile sur place sans réseau | J1 |
| 16 | Date de début des travaux reprise sur le devis quand elle est connue | C9 |

> **Retirée le 25/12/2026** : n° 10, indicateur « hors ligne / à synchroniser » (T17). Gab l'a mise dans l'exception au gel (mission AF1-B1b, question Q7) ; elle est faite sur la branche `correctif/af1b1b-attente`.

### Ajouts du 03/11/2026 (mission AF1, hors de sa liste — rien n'est codé)

| Date | Idée | D'où elle vient |
|---|---|---|
| 03/11 | ~~**Devis signé ou accepté que le client abandonne**~~ — **fait le 03/11 en AF1-bis** (bouton « Annuler le devis », motif obligatoire dont « rétractation dans les 14 jours », état « annulé » tracé au journal, hors du chiffre signé ; refusé tant qu'une facture vivante existe) | AF1 D0, décision 1 → AF1-bis point 2 |
| 03/11 | **Rappel « refais la fiche »** après l'annulation d'une fiche fluide (une fiche annulée est une erreur de saisie : l'intervention reste sans fiche valable tant qu'une nouvelle n'est pas faite) | relecture AF1 (Opus, 03/11), hors périmètre d'AF1-bis |
| 03/11 | **Message quand le téléphone (ou le mail) d'un devis diffère de la fiche client** : depuis A-N5, un téléphone corrigé sur un devis ne corrige plus la fiche client ; proposer « mettre la fiche client à jour ? » au lieu de rester muet | relecture AF1 (Opus, 03/11), hors périmètre d'AF1-bis |
| 03/11 | **Défaut de synchro D1 (famille P3)** : une version modifiée sur un appareil pas à jour peut gagner à la fusion (vu une fois en suite Q : note de la fiche client du téléphone perdue par l'enregistrement d'un devis sur le PC) ; le verrou d'un devis n'existe que sur l'appareil qui a la copie à jour | AF1 constat 2.10, AF1-bis § 10 → P3 |
| 04/11 | ~~**États terminaux dans la fusion entre appareils**~~ — **fait le 06/11 en P3** (branche `correctif/p3-fusion-etats`, `docs/P3-COMPTE-RENDU.md`) : « remplacé », « annulé », « signé » et « facturé » gagnent la fusion quel que soit l'appareil, fiches fluides et encaissements compris, garde à la réception et à la restauration ; golden `fusion-empreinte` régénéré avec l'accord de Gabriel | relecture AF1-bis (Opus, 04/11), constat 2 → P3 |
| 06/11 | **Prévention côté serveur de deux factures dans un même arbre** (original / avenants) : `cp_emettre_document` refuse une 2e facture vivante **par devis** (migration du 21/10), pas par arbre ; deux appareils peuvent donc facturer chacun un devis du même chantier (AE4 de la suite AE le reproduit). P3 signale le cas (journal, message « deux factures… fais un avoir ») et `cpRefusFacture` refuse toute 3e facture ; l'empêcher demande que le serveur connaisse `avenantDe` | P3 (dossier § 2.7, § 3.5 cas 7) |
| 06/11 | **Fusion champ par champ des champs de suivi changés des deux côtés** (correction générale de D1) : P3 reprend les champs de suivi (notes internes, planification, matériel réservé, heures et achats réels, relances) du côté qui perd quand lui seul les a changés ; changés des deux côtés, « l'appareil actuel gagne » reste la règle (suite U, cas figés). Les **notes d'une intervention** ne sont pas reprises (seul le groupe d'encaissement est fusionné) | P3 (dossier § 3.4) |
| 06/11 | **Numéros de fiches fluides et de locations en double** entre deux appareils hors ligne (D4 / R2, suite V3 « échec attendu, connu ») : P3 empêche le compteur `cp2_fluseq` de reculer à la fusion, pas le doublon lui-même ; il faut d'abord choisir une façon de numéroter (préfixe par appareil, ou numéro donné par le serveur) | P3 (dossier § 2.7, § 5.7) |
| 09/11 | **Doubles écritures de `figEnv` au démarrage** (hors P3, constat d'Opus à la relecture de P3-bis) : à chaque rechargement, l'appli pose `figEnv` (montant figé d'un devis envoyé, `next-fiabilite`) et `cpnext_objsuivi` (`next-objectifs`), ce qui marque « à envoyer » et provoque une écriture serveur de plus par appareil et par rechargement — sans changer aucun champ d'état. À regarder avec P11 (journal, exports) : n'écrire que si la valeur change | relecture C5 d'Opus (09/11) → P3-ter |
| 06/11 | **`window.__nxFusionReparee`** (`next-emission.js`, `protegerFusion`) : écrit à chaque réparation de facture, lu nulle part ; à remplacer par une ligne au journal, comme les arbitrages de P3 | P3 (dossier § 2.3) |
| 03/11 | **Écran du journal** : les refus (enregistrement ou suppression d'un devis verrouillé) sont notés dans `cpnext_journal` (200 lignes) mais aucun écran ne les montre ; une carte « Journal » dans Gestion suffirait | AF1 D0 |
| 03/11 | **Fiche fluide signée à corriger** : aujourd'hui « Annuler la fiche » (motif) + nouvelle fiche ; une vraie « fiche rectificative » liée à l'ancienne (numéro, renvoi croisé) serait plus lisible pour le détenteur et l'organisme | AF1 D2 / D6, décision 2 |

### Ajouts du 10/11/2026 (mission S, hors de sa liste — rien n'est codé)
| Date | Idée | État réel | Prérequis | Quand (proposition) |
|---|---|---|---|---|
| 10/11 | **Une seule fonction d'échappement partout** : 20 couches non touchées par S gardent leur copie complète de `esc` (cinq caractères) ; les remplacer par `window.cpEsc` et retirer `'unsafe-inline'` de la CSP avec les `onclick` | partiel (cœur + 12 couches en S) | P4 (retrait des attributs `on*`) | P4 |
| 10/11 | **Empreinte des fichiers de la lecture de plaque vérifiée dans l'appli** (worker, moteurs WASM, langues : le navigateur ne vérifie `integrity` que sur les balises `<script>`) : lecture, SHA-384, comparaison à `vendor/LISEZMOI.md` avant de lancer le moteur | non (empreintes contrôlées par la batterie seulement) | décision de Gab (`docs/S-COMPTE-RENDU.md` § 0 ligne 6) | petite mission à part |
| 10/11 | **Textes libres des Paramètres** (pied de page des factures, note de bas de devis) affichés tels que tapés : les échapper changerait le rendu si Gab y a mis de la mise en forme | non | décider s'ils doivent rester du texte brut | avec P4 |

### Ajouts du 11/11/2026 (S-bis, relecture P10 de S — hors périmètre, pour P4 ; rien n'est codé)
| Date | Idée | État réel | Prérequis | Quand (proposition) |
|---|---|---|---|---|
| 11/11 | **Identifiants encore recopiés dans le code de boutons**, dans des endroits que S et S-bis n'ont pas touchés (numéros de ligne relevés par la relecture sur `c99dc00`) : `next-addons.js` (l. 500), `index.html` (l. 2915-2922), `next-journee.js` (l. 64, 66), `next-objectifs.js` (l. 485, 505, 529, 530, 535), `next-flubilan.js` (l. 147, 227), `next-rentab.js` (l. 193), `next-mobile.js` (l. 246), `next-adresse.js` (l. 290), `next-signature.js` (l. 278) ; même méthode que S (`data-*` lu par `this.dataset`) | non (S et S-bis valident les identifiants des sept listes principales et des articles, au chargement et à l'import ; pas ceux des autres données) | P4 (retrait des attributs `on*`) | P4 |
| 11/11 | **CSV de la déclaration annuelle des fluides** (`next-flubilan.js`, l. 116) : seul export qui ne passe pas par `cpCsvTexte` (cellules de texte commençant comme une formule) | non | aucun | P4, ou petite mission à part |
| 11/11 | **Lecteur Excel embarqué `xlsx` 0.18.5** : version visée par l'avis public CVE-2023-30533 (relevé par la relecture ; la version corrigée et sa source sont à vérifier avant de décider) ; garder, remplacer ou changer de source | non | **décision de Gab** | à décider |
| 12/11 | **Mot de passe oublié par e-mail** (lien de réinitialisation envoyé depuis l'écran de connexion) : idée de l'ancienne branche `claude/login-password-issue-f7cidd` (28/08), hors des 4 points de COMPTE (Q11, accord de Gab du 11/11) | **fait le 02/01/2027** (PETITS-4, lot 4, `docs/PETITS4-COMPTE-RENDU.md` ; exception au gel accordée par Gab ; sur la branche `correctif/petits-4`, en ligne après la fusion). Par un lien, pas par un code : l'offre gratuite ne permet pas de changer le texte des e-mails | limites d'envoi d'e-mails du serveur (non lues) ; la suppression de l'ancienne branche est un geste de Gab | après PRO v1 |
| 12/11 | **Code redemandé avant chaque facture** (variante C du dossier COMPTE § 4 : double authentification récente exigée par le serveur pour émettre) **ou Face ID** au moment de facturer | non (écarté pour l'instant par Gab le 11/11) | la règle serveur de base (variante B : `aal2` pour les factures) prévue dans la mission FACT, avant la première vraie facture | à rediscuter après FACT |
| 12/11 | **Double authentification exigée par le serveur pour tout** (variante D du dossier COMPTE § 4 : un appareil resté sans code ne synchronise plus) | non (écarté pour l'instant par Gab le 11/11) | variante B (mission FACT) ; plus grosse migration | après PRO v1 |
| 12/11 | **Durée des sessions limitée** (durée maximale, inactivité, une seule session) et **protection contre les mots de passe divulgués** : réglages Supabase réservés au plan Pro (dossier COMPTE § 1.4 c et § 2.4 ; Q3) | non : sessions sans limite (jeton de 1 h renouvelé), seul choix du plan gratuit | passage au plan Pro (juin 2027, geste de Gab) | juin 2027 |

## 3. Module « Aides » (étude P9 du 25/10, § 6 — rien à coder avant PRO v1)

1. Référentiel daté des aides (une ligne par version de fiche CEE, date d'effet, date de fin, source et date de consultation ; test par date de bascule).
2. Fiche RGE de l'entreprise (qualification, numéro, dates, audits, décennale, attestation de capacité) avec alertes d'échéance.
3. Éligibilité indicative par devis (jamais une promesse), alerte si le RGE est absent ou expiré à la date prévue de signature.
4. Chronologie verrouillée du dossier (visite, offre de l'obligé, dépôt MaPrimeRénov', signature, acompte, travaux, facture, attestation) : alerte bloquante si l'ordre est faux.
5. Mentions automatiques sur devis et facture selon l'aide (RGE, date de visite, performances, ligne « CEE », clause auditeur à partir du 01/03/2027, sous-traitant).
6. Pièces à collecter, rangées par chantier ; 7. dossier « prêt à contrôler » en un clic ; 8. prime = celle de l'offre de l'obligé, saisie, jamais calculée de mémoire ; 9. sous-traitance (rang, RGE des deux, part sous-traitée) ; 10. données personnelles minimales (catégorie de revenus seulement) ; 11. veille : date de dernière vérification de chaque règle.

## 4. Comment une idée sort de cette liste
1. Au point de février (ou plus tôt si PRO v1 est atteint), Gabriel choisit l'ordre.
2. Chaque idée retenue devient un dossier de mission écrit (comportement attendu, tests à écrire d'abord, décisions), validé par Gabriel avant tout code.
3. Une branche par idée, tests d'abord, golden identiques, relecture par l'autre modèle, fusion par Gabriel.
