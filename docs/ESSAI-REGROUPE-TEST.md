# ClimPilot — ESSAI REGROUPÉ sur la copie d'essai (base ClimPilot-TEST)

> Écrit le 26/12/2026 (mission AF1-B2). **Remplace** les essais en attente : AF1B1 § 7, PETITS-1 § 7, AF1B1B § 6, PETITS-2 § 6, et celui d'AF1-B2.
> **14 étapes, environ 25 minutes** (estimation, non chronométrée), sans compter la préparation. Il te faut le **PC** et l'**iPhone**.
> À faire **après** la relecture de la branche `correctif/af1b2-fichiers`, **avant** de coller le script sur le réel et de fusionner.
> Tout se passe dans la copie au **bandeau rouge « VERSION D'ESSAI »**. Pas de bandeau rouge = ferme, tu es dans la vraie appli.

## Préparation (une fois, environ 15 minutes)
**A. La base TEST**
1. supabase.com › projet **ClimPilot-TEST**. S'il est en pause : « Restore », attends qu'il soit actif.
2. Sur GitHub, branche `correctif/af1b2-fichiers` › `tests/supabase-test/9-emission-avec-fichiers-TEST.sql` › bouton « Copy raw file ».
3. Supabase › SQL Editor › nouvelle requête › colle **tout** › Run. Tu dois voir **8 lignes, toutes « OK »**. Un message « STOP » ou autre chose : arrête, envoie-moi le texte affiché.

**B. La copie d'essai**
1. Récupère `ClimPilot-ESSAI-1148-production.zip` : Claude te l'envoie dans la conversation. Si la relecture a changé le code, demande un zip neuf : « fabrique la copie d'essai de la branche et envoie-moi le zip ».
   Le zip n'est jamais dans le dépôt.
2. Décompresse-le. Ouvre `essai-config.js` avec le Bloc-notes. Mets l'adresse et la clé **anon** du projet **TEST** (Supabase › TEST › Settings › API). Enregistre. Le plus simple : reprends le `essai-config.js` de ta copie précédente, s'il est rempli.
3. Netlify › ton site d'essai › Deploys › glisse le **dossier** décompressé et rempli. Jamais sur `github.io`.
4. PC et iPhone : ouvre l'adresse du site d'essai, connecte-toi avec ton compte du projet **TEST**. Ferme et rouvre une fois sur l'iPhone.

**C. Les données**
1. Paramètres : un SIRET **fictif** de 14 chiffres, et la facturation réelle **démarrée** (carte « Facturation réelle »). Jamais ton vrai SIRET ici.
2. « Entretien » : **quatre contrats** avec un prix, pour des clients **professionnels**, pas encore facturés cette année (bouton 🧾 visible). On les appelle 1, 2, 3 et 4.
   Avec un particulier, l'appli demande d'abord comment le contrat a été conclu : c'est voulu, mais ça rallonge l'essai.
3. « Clients » : deux clients, A et B. « Interventions » : une intervention **aujourd'hui**, pas pointée.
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
| 8 | iPhone, avion | « Clients » : change la **note** du client **A**. « Ma journée » : « ▶ Commencer » sur l'intervention, puis « ■ Terminer ». | « Hors ligne : **3** modifications pas encore envoyées ». | Un autre nombre : touche la barre et note la liste. |
| 9 | iPhone, avion | Touche la barre, ferme la fenêtre, puis ouvre « À faire ». | La fenêtre cite 1 client, 1 intervention et les pointages. « À faire » dit la même phrase. Jamais « Faire une sauvegarde JSON ». | Note le texte. |
| 10 | iPhone, avion | Ferme l'appli complètement, rouvre-la. | La même barre, le même nombre. | Note le nombre. |
| 11 | PC | « Clients » : change le **téléphone** du client **B**. Attends « ✓ synchronisé ». Ensuite coupe le mode avion de l'iPhone, et attends. | iPhone : la barre part. Après F5 sur le PC : la note de A **et** le téléphone de B sont là, sur les deux appareils. | Une des deux manque : dis laquelle, et sur quel appareil. |
| 12 | iPhone | Déconnecte-toi, puis « Continuer sans connexion ». Contrat **3** › 🧾. Regarde le bas du menu. | « Facture NON émise… », aucun numéro, 🧾 toujours là. En bas : « Facturation bloquée : pas connecté ». | Un numéro `TEST-…` ou `F-…` apparaît : arrête, dis-le-moi. |
| 13 | iPhone | Reconnecte-toi. Ferme l'appli, rouvre-la et touche 🧾 sur le contrat 3 **le plus vite possible**. | Soit « ClimPilot finit de démarrer… » et rien d'émis (réessaie alors une fois), soit une facture normale, au bon montant, avec son PDF. | Un numéro sans PDF : note-le. |
| 14 | Les deux | « Entretien » ouvert sur les deux. Touche 🧾 sur le contrat **4** **en même temps**. Puis « Registre des documents » sur le PC. | **Un seul** numéro pour le contrat 4, le même des deux côtés. En haut du registre : « Séries de numéros propres ». | Deux numéros : arrête, dis-le-moi. |

**Tout est bon** : tu peux coller `9-REEL-emission-avec-fichiers.sql` sur le réel (8 « OK »), puis fusionner.
**Quelque chose cloche** : ne colle rien sur le réel, ne fusionne pas. Une photo de l'écran et le numéro de l'étape suffisent.

## Ce que cet essai laisse de côté, et pourquoi
Les tests automatiques le prouvent déjà, et ça ne se provoque pas à la main de façon sûre :
- réponse perdue pendant une facture ou un avoir, chantier modifié ensuite (suites AK et AN) ;
- PDF trop gros, PDF ou XML impossible à fabriquer, double clic, PDF du serveur différent de celui de l'appareil (suite AN) ;
- appli neuve sur une base **sans** le script : elle facture en deux appels, comme aujourd'hui (suite AN) ;
- bandeau « PDF pas encore sauvegardé » et son retour réseau (suite AK) : avec le script, il ne doit plus apparaître ;
- barre « Enregistrer » libre sous le message d'export, texte d'Outils › « ⤓ Sauvegarde » (suites AG et AL) ;
- même client modifié des deux côtés : le dernier qui se synchronise gagne, c'est connu et voulu (suite AM).
