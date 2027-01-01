# ClimPilot — ESSAI REGROUPÉ sur la copie d'essai (base ClimPilot-TEST)

> Écrit le 26/12/2026 (mission AF1-B2). **Remplace** les essais en attente : AF1B1 § 7, PETITS-1 § 7, AF1B1B § 6, PETITS-2 § 6, et celui d'AF1-B2.
> **Complété le 27/12/2026** (mission PETITS-3) : les 14 étapes ne changent pas, les étapes 15 à 19 « PETITS-3 » sont à la suite. Un seul essai pour les deux branches.
> **Complété le 28/12/2026** (mission AF5-A) : les 19 étapes et leur numéro ne changent pas, les étapes 20 à 24 « AF5-A » sont à la suite. Un seul essai pour les **trois** branches, avec **un seul zip (1150)**.
> **24 étapes, environ 45 minutes** (estimation, non chronométrée), sans compter la préparation. Il te faut le **PC** et l'**iPhone**.
> À faire **après** la relecture des branches `correctif/af1b2-fichiers`, `correctif/petits-3` et `correctif/af5a-terrain`, **avant** de coller le script sur le réel et de fusionner.
> Tout se passe dans la copie au **bandeau rouge « VERSION D'ESSAI »**. Pas de bandeau rouge = ferme, tu es dans la vraie appli.

## Préparation (une fois, environ 15 minutes)
**A. La base TEST**
1. supabase.com › projet **ClimPilot-TEST**. S'il est en pause : « Restore », attends qu'il soit actif.
2. Sur GitHub, branche `correctif/af5a-terrain` (elle contient tout `correctif/af1b2-fichiers` et `correctif/petits-3`) › `tests/supabase-test/9-emission-avec-fichiers-TEST.sql` › bouton « Copy raw file ».
3. Supabase › SQL Editor › nouvelle requête › colle **tout** › Run. Tu dois voir **8 lignes, toutes « OK »**. Un message « STOP » ou autre chose : arrête, envoie-moi le texte affiché.

**B. La copie d'essai**
1. Récupère `ClimPilot-ESSAI-1150-production.zip` (**1150**, pas 1149 ni 1148) : Claude te l'envoie dans la conversation. Si la relecture a changé le code, demande un zip neuf : « fabrique la copie d'essai de la branche et envoie-moi le zip ».
   Le zip n'est jamais dans le dépôt.
2. Décompresse-le. Ouvre `essai-config.js` avec le Bloc-notes. Mets l'adresse et la clé **anon** du projet **TEST** (Supabase › TEST › Settings › API). Enregistre. Le plus simple : reprends le `essai-config.js` de ta copie précédente, s'il est rempli.
3. Netlify › ton site d'essai › Deploys › glisse le **dossier** décompressé et rempli. Jamais sur `github.io`.
4. PC et iPhone : ouvre l'adresse du site d'essai, connecte-toi avec ton compte du projet **TEST**. Ferme et rouvre une fois sur l'iPhone.

**C. Les données**
1. Paramètres : un SIRET **fictif** de 14 chiffres, et la facturation réelle **démarrée** (carte « Facturation réelle »). Jamais ton vrai SIRET ici.
2. « Entretien » : **quatre contrats** avec un prix, pour des clients **professionnels**, pas encore facturés cette année (bouton 🧾 visible). On les appelle 1, 2, 3 et 4.
   Avec un particulier, l'appli demande d'abord comment le contrat a été conclu : c'est voulu, mais ça rallonge l'essai.
3. « Clients » : deux clients, A et B, **professionnels**. « Interventions » : une intervention **datée du jour de l'essai**, pour le client **A**, pas pointée.
4. Attends que le menu dise « ✓ synchronisé » sur les deux appareils.

## L'essai

| # | Appareil | Ce que tu fais | Ce que tu dois voir | Sinon |
|---|---|---|---|---|
| 1 | iPhone | Ouvre le tableau de bord. Touche le bouton de l'encadré orange « Export complet », puis « Compris ». | Pas de carte « Télécharger la sauvegarde (JSON) ». Un fichier `ClimPilot_export_complet_<date>.json`. Un message vert qui **reste** jusqu'à « Compris ». | Pas d'encadré orange : l'export a moins de 7 jours, passe à la suite. |
| 2 | PC | F5. Regarde le tableau de bord, puis Paramètres › « Sauvegardes ». | Ni carte bleue ni encadré orange d'export. Pas d'alerte « aucune nouvelle copie quotidienne ». | Base TEST en pause ces derniers jours : l'alerte est normale, note-le. |
| 3 | iPhone | « Entretien » › contrat **1** › 🧾. | **Une** facture `F-…`, son PDF s'ouvre. | « Facture NON émise… » : note le texte entier et arrête l'essai. |
| 4 | iPhone | Contrat **2** › 🧾. **Dès que le PDF s'affiche, mode avion.** | Aucun bandeau « PDF pas encore sauvegardé sur le serveur ». La barre grise « Hors ligne : … » est normale. | Le bandeau apparaît : le script de l'étape A n'est pas passé. |
| 5 | PC | F5 (l'iPhone reste en avion), **attends 10 secondes**. « Registre des documents », cherche la facture du contrat 2. Puis « Entretien » › contrat 2 › 🖨️. | La facture est là, **sans** « PDF pas encore sur le serveur ». Le PDF est celui d'origine : pas de cadre « Duplicata reconstitué » en haut. | C'est **le** point de la mission : note ce que dit la ligne et le haut du PDF. |
| 6 | PC | « Avoirs » › facture du contrat **1** › « Faire un avoir » › total. Puis « Entretien » › contrat 1 › 🧾. | `AV-…` avec son PDF. Puis un **nouveau** numéro `F-…`, avec son PDF. | Pas de 🧾 après l'avoir : F5, réessaie une fois. |
| 7 | iPhone | Coupe le mode avion. Attends « ✓ synchronisé » dans le menu. Remets le mode avion. | Aucune barre grise. | Une barre reste : touche-la et note la liste. |
| 8 | iPhone, avion | « Clients » : change la **note** du client **A**. « Ma journée » (après 14 h, touche d'abord « Matin » en haut de Ma journée) : « ▶ Commencer » sur l'intervention, puis « ■ Terminer » (il y en a maintenant deux, en haut et dans la tournée : les deux font pareil). | « Hors ligne : **3** modifications pas encore envoyées ». | Un autre nombre : touche la barre et note la liste. |
| 9 | iPhone, avion | Touche la barre, ferme la fenêtre, puis ouvre « À faire ». | La fenêtre cite 1 client, 1 intervention et les pointages. « À faire » dit la même phrase. Jamais « Faire une sauvegarde JSON ». | Note le texte. |
| 10 | iPhone, avion | Ferme l'appli complètement, rouvre-la. | La même barre, le même nombre. | Note le nombre. |
| 11 | PC | « Clients » : change le **téléphone** du client **B**. Attends « ✓ synchronisé ». Ensuite coupe le mode avion de l'iPhone, et attends. | iPhone : la barre part. Après F5 sur le PC : la note de A **et** le téléphone de B sont là, sur les deux appareils. | Une des deux manque : dis laquelle, et sur quel appareil. |
| 12 | iPhone | Déconnecte-toi, puis « Continuer sans connexion ». Contrat **3** › 🧾. Regarde le bas du menu. | « Facture NON émise… », aucun numéro, 🧾 toujours là. En bas : « Facturation bloquée : pas connecté ». | Un numéro `TEST-…` ou `F-…` apparaît : arrête, dis-le-moi. |
| 13 | iPhone | Reconnecte-toi. Ferme l'appli, rouvre-la et touche 🧾 sur le contrat 3 **le plus vite possible**. | Soit « ClimPilot finit de démarrer… » et rien d'émis (réessaie alors une fois), soit une facture normale, au bon montant, avec son PDF. | Un numéro sans PDF : note-le. |
| 14 | Les deux | « Entretien » ouvert sur les deux. Touche 🧾 sur le contrat **4** **en même temps**. Puis « Registre des documents » sur le PC. | **Un seul** numéro pour le contrat 4, le même des deux côtés. En haut du registre : « Séries de numéros propres ». | Deux numéros : arrête, dis-le-moi. |

### PETITS-3 (à la suite, mêmes données)

| # | Appareil | Ce que tu fais | Ce que tu dois voir | Sinon |
|---|---|---|---|---|
| 15 | PC | « Interventions » › « + Dépannage » : client **B**, date d'**hier**, 1 heure, « Enregistrer ». Ouvre « Ma journée », puis « À faire ». Reviens sur « Ma journée » › « Voir ». | « 1 intervention faite, pas encore facturée », avec « Voir » qui l'ouvre. Dans « À faire » : « Facturer l'intervention — (client B) (date) ». Celle du client A, datée d'aujourd'hui, n'y est pas. | Un nombre plus grand : ta base TEST a de vieux brouillons, « Voir » ouvre alors la liste. C'est normal. |
| 16 | PC | Ouvre l'intervention du client **A** › « Facturer (n° définitif) », et **tout de suite** ouvre celle du client **B**. | Le PDF est celui du client **A**. L'appli ne pose aucune question. L'écran montre B, sans numéro de facture. | Trop lent, le PDF arrive avant : l'essai compte quand même. Une question ou un PDF vide : note le numéro. |
| 17 | PC | « À commander » : note « Chantiers à approvisionner ». Prends un devis **accepté** de la liste (si elle est vide, fais un devis avec un article pour le client B et passe-le « Accepté »). Ouvre-le › « Récapitulatif » › « Facturer la totalité » (ou l'acompte, puis le solde). Reviens sur « À commander ». | Le nombre baisse de 1 et le chantier a quitté la liste. Si c'était le seul : « Aucun chantier en attente de matériel. » | Le chantier reste : note son numéro de devis. |
| 18 | iPhone | **Mode avion.** Change le **téléphone** du client **A**. Tableau de bord, tout en bas, carte « Données », ligne « Cloud ». Ensuite coupe le mode avion et attends. | La ligne « Cloud » dit la même phrase que la barre du haut : « Hors ligne : 1 modification pas encore envoyée ». Puis « synchronisé ». | Note les deux phrases. |
| 19 | iPhone | « Scanner » › « Prendre ou choisir une photo ». Puis, si l'assistant est activé sur TEST, dicte : « article contacteur de puissance », sans prix. | L'iPhone propose la **photothèque** et l'appareil photo. L'article reste « à valider » avec la phrase « rien n'a été changé », et son prix est intact dans « Base de prix ». | Assistant non activé sur TEST : passe la dictée, les tests automatiques la couvrent. |

### AF5-A (à la suite, mêmes données)

| # | Appareil | Ce que tu fais | Ce que tu dois voir | Sinon |
|---|---|---|---|---|
| 20 | PC | Tableau de bord › « Nouveau devis » › « Entretien & contrat ». Client **C**, type **Particulier**, une adresse. Laisse « Première visite prévue » vide (onglet « Lots »). **Sans enregistrer** : « Récapitulatif », tout en bas, « Préciser / modifier » › « Dans les locaux de l'entreprise », date du jour, « Enregistrer ». Puis « Enregistrer » le devis (barre du bas). | La fenêtre s'ouvre. Le cadre dit « Dans les locaux de l'entreprise » et « Paiement possible ». La barre du bas dit « non enregistré », jusqu'à ce que tu enregistres le devis. | « Document introuvable » : note-le, c'est l'ancien défaut. |
| 21 | PC | Même devis : « Accepté », puis « Enregistrer ». Ouvre « Planning », « À faire », puis « Ma journée » (« Matin »). Touche la ligne du contrat, mets la date de **demain**, « Enregistrer ». | « Contrat (client C) : fixer la 1re visite » dans les trois écrans, sans « Urgent », et **pas** « Planifier le chantier (client C) ». Le contrat s'ouvre avec une date **vide**. Une fois la date mise, la ligne disparaît et la visite est au planning. | Une date déjà remplie, dans 30 jours : note-le, c'est l'ancien défaut. |
| 22 | PC | « Entretien » › contrat de **C** › 🧾. | La facture sort avec son PDF, **sans** question sur le mode de conclusion du contrat. | « Mode de conclusion du contrat à préciser… » : vérifie que l'étape 20 a bien été enregistrée, sinon note-le. |
| 23 | iPhone | « Ma journée », carte « Messages à envoyer », en « Matin » puis en « Soir ». N'envoie rien. | **Un seul** message pour C : « je vous confirme mon passage demain… », dans les deux modes. | Un deuxième message « votre visite approche… » pour C : note-le. |
| 24 | iPhone | « Ma journée » › « Matin » : « ▶ Commencer » sur une ligne de la tournée. Touche « Soir ». Touche « ■ Terminer ». | En « Soir », une carte tout en haut : « Pointage en cours — … depuis … », avec « ■ Terminer ». Elle disparaît quand tu termines. | « ▶ Commencer » n'existe qu'en « Matin » : c'est connu, pas corrigé. |

**Tout est bon** : tu peux coller `9-REEL-emission-avec-fichiers.sql` sur le réel (8 « OK »), puis fusionner, dans l'ordre : #40 (AF1-B2), puis #41 (PETITS-3), puis #42 (AF5-A).
**Les étapes 1 à 14 sont bonnes, mais une étape 15 à 19 cloche** : tu peux fusionner #40 seule. Tes appareils auront alors la version 1148, sans PETITS-3 ni AF5-A.
**Les étapes 1 à 19 sont bonnes, mais une étape 20 à 24 cloche** : fusionne #40 puis #41, pas #42. Tes appareils auront la version 1149.
**Quelque chose cloche** : ne colle rien sur le réel, ne fusionne pas. Une photo de l'écran et le numéro de l'étape suffisent.

## Ce que cet essai laisse de côté, et pourquoi
Les tests automatiques le prouvent déjà, et ça ne se provoque pas à la main de façon sûre :
- réponse perdue pendant une facture ou un avoir, chantier modifié ensuite (suites AK et AN) ;
- PDF trop gros, PDF ou XML impossible à fabriquer, double clic, PDF du serveur différent de celui de l'appareil (suite AN) ;
- appli neuve sur une base **sans** le script : elle facture en deux appels, comme aujourd'hui (suite AN) ;
- bandeau « PDF pas encore sauvegardé » et son retour réseau (suite AK) : avec le script, il ne doit plus apparaître ;
- barre « Enregistrer » libre sous le message d'export, texte d'Outils › « ⤓ Sauvegarde » (suites AG et AL) ;
- facture d'une intervention sur un serveur **sans** le script, ou en démonstration, pendant qu'une autre est ouverte (suite AO) : c'est là que le PDF sortait vide ;
- article dicté avec son prix (l'ancien prix va dans l'historique), acompte qui couvre tout, solde annulé par un avoir (suite AO) ;
- contrat d'avant AF5-A qui lit le mode de conclusion de son devis, délai de 7 jours, contrat « à préciser » toujours bloqué (suite AP) ;
- signature en ligne d'un devis d'entretien, contrat à plus de 2 visites par an, contrat supprimé ou inactif, deux appareils (suite AP) ;
- messages un vendredi et un samedi pour une visite le lundi, message de la veille déjà envoyé (suite AP) ;
- même client modifié des deux côtés : le dernier qui se synchronise gagne, c'est connu et voulu (suite AM).
