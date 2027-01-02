# ClimPilot — ESSAI PETITS-4 sur la copie d'essai (base ClimPilot-TEST)

> Écrit le 02/01/2027. Zip : `ClimPilot-ESSAI-1152-production.zip`, branche `correctif/petits-4`. Aucun script SQL à coller.
> Deux listes : **trois gestes pour Gab** sur son iPhone, tout le reste pour Claude dans un navigateur PC.
> Tout se passe sous le **bandeau rouge « VERSION D'ESSAI »**. Pas de bandeau rouge = ferme, c'est la vraie appli.

## Le réglage Supabase à faire une fois (Gab)
Sans lui, le lien « mot de passe oublié » ramène au mauvais endroit.

**Maintenant, sur ClimPilot-TEST** (vérifie le nom du projet en haut à gauche) :
1. Supabase › projet **ClimPilot-TEST** › Authentication › URL Configuration.
2. « Site URL » : l'adresse de ton **site d'essai** Netlify. Enregistre.
3. « Redirect URLs » › « Add URL » : la même adresse, puis la même suivie de `/**`. Enregistre.

**Plus tard, sur la vraie base, seulement APRÈS la fusion** : les trois mêmes étapes, avec l'adresse de la **vraie appli** (`https://gablry8.github.io/cp-gl2607/`, puis la même suivie de `**`). Jamais l'adresse du site d'essai dans la vraie base.

**À savoir** :
- l'envoi d'e-mails gratuit de Supabase n'écrit **qu'aux membres de ton organisation Supabase** (documentation lue le 02/01) : le compte d'essai doit utiliser la même adresse e-mail que ton compte Supabase ;
- il n'envoie que **quelques e-mails par heure**. « Trop de demandes » = attends une heure ;
- l'e-mail est en anglais (« Reset password ») : normal sur l'offre gratuite.

## Préparation (Gab, une fois)
1. Décompresse le zip. Reprends le `essai-config.js` de ta copie précédente (adresse et clé **anon** du projet **TEST**).
2. Netlify › ton site d'essai › Deploys › glisse le dossier. Jamais sur `github.io`.
3. iPhone : ouvre le site d'essai, ferme-le, rouvre-le une fois (version 1152).

## iPhone de Gab : trois étapes

| # | Ce que tu fais | Ce que tu dois voir | Sinon |
|---|---|---|---|
| G1 | Paramètres › Mon compte › « Déconnexion ». Écran de connexion : tape ton adresse, touche **« Mot de passe oublié ? »**. Ouvre le lien reçu dans Mail. **Recharge la page une fois**, puis choisis un nouveau mot de passe (12 caractères, deux fois). | « Si un compte existe… un e-mail vient de partir ». Le lien ouvre « Nouveau mot de passe », **jamais tes données**, même après avoir rechargé. Puis « ✓ Mot de passe changé ». Ferme cette page, ouvre l'appli d'essai depuis l'écran d'accueil : le nouveau mot de passe marche. | Message « Supabase réclame aussi l'ancien » : c'est l'hypothèse du lot 4. Ton mot de passe n'a pas changé. Dis-le-moi, avec une photo. |
| G2 | Fais défiler les Paramètres jusqu'en bas, puis ouvre le Tableau de bord. Ouvre « Clients », descends, ouvre une fiche, reviens à « Clients ». | Le Tableau de bord s'ouvre **en haut**. La liste des clients revient **là où tu l'avais laissée**. | Dis quel écran. |
| G3 | Ouvre la fiche d'un client d'essai qui a un **devis en brouillon**, « Modifier », change son nom, enregistre. | Une seule question, avec les nombres. Réponds **OK**. La fiche montre toujours **tous** ses devis, et le brouillon porte le nouveau nom. | Une photo de la fiche. |

Les trois sont bons, et la liste de Claude aussi : la branche peut être fusionnée.

## Claude, site d'essai : navigateur PC, base TEST
N'envoyer aucun mail, aucun SMS. Ne jamais taper ni noter le mot de passe de Gab : C12 à C14 se font sans lui.

| # | Geste | Résultat attendu | Si la base TEST ne s'y prête pas |
|---|---|---|---|
| C1 | Bas des Paramètres, puis Tableau de bord, Registre, Planning, Objectifs. | Chaque écran s'ouvre en haut. | |
| C2 | Registre : descendre, recliquer « Registre » dans le menu. | Rien ne bouge. | |
| C3 | Listes des devis, des interventions, des clients : descendre, ouvrir une ligne, revenir par le menu. Puis passer par un autre écran avant de revenir. | Même endroit au retour direct. En haut après un autre écran. | Il faut une liste plus haute que l'écran : réduire la fenêtre. |
| C4 | Tableau de bord › tuile « Facturé — en attente », alertes d'un devis, « Retour SAV », Objectifs. | Chacun s'ouvre sur l'endroit prévu, comme avant. | |
| C5 | Fenêtre étroite (390 px) : dans un devis, descendre, changer d'onglet. | L'onglet s'ouvre en haut. | |
| C6 | Une facture › « Avoir » › « Partiel », puis « Total ». Fermer sans émettre. | En partiel, la case « Refaire ensuite une facture corrigée » a disparu. En total, elle est là. | |
| C7 | Location › mail de confirmation (regarder le lien, ne rien envoyer). Fiche complète d'un client avec interventions et locations. Devis facturé et payé › « Facturation du chantier ». | Dates « 02/01/2027 », jamais « 2027-01-02 ». | Une location sans date : pas de « du … au … » bancal. |
| C8 | Un devis et une location datés d'aujourd'hui : récapitulatif, écran « Location », mail de confirmation (ne rien envoyer). Puis un devis daté de décembre 2026. | 2027 : « art. L. 233-3 du CIBS » partout, mail compris. 2026 : « art. 293 B du CGI ». | |
| C9 | Paramètres, taux horaire par défaut. Ouvrir un devis, liste des taux. | L'aide cite les mêmes taux que la liste, sans doublon. | |
| C10 | Renommer un client qui a un devis accepté, une facture, un contrat, une machine : « Annuler » à la question. Puis l'inverse, « OK », sur un autre. | « Annuler » : rien n'est réécrit, la fiche montre tout. « OK » : brouillon, intervention, contrat et machine au nouveau nom ; devis accepté, facture et registre à l'ancien. | Laisse des noms d'essai changés : sans gravité. |
| C11 | Deux navigateurs connectés : renommer dans l'un pendant que l'autre, hors ligne, ajoute un devis au même client. Remettre en ligne. | Les deux ont le nouveau nom et le nouveau devis. | |
| C12 | Écran de connexion (fenêtre privée) : « Mot de passe oublié ? » sans adresse, puis hors ligne avec `personne@exemple.invalid`. | Deux messages différents, rien n'est parti. | |
| C13 | Fenêtre privée, ouvrir l'adresse d'essai suivie de `#error=access_denied&error_code=otp_expired`. | Écran de connexion, « Ce lien a expiré ou a déjà servi », et comment en demander un autre. | |
| C14 | Rouvrir le lien de Gab **déjà utilisé** (il le colle lui-même dans sa fenêtre). | Même message que C13. | À faire avec Gab, ou sauter. |
| C15 | « Scanner la plaque » avec une image fabriquée : `MODEL NAME: RXM35`, `REFRIGERANT R-32 0.85 kg`. | Modèle `RXM35`, fluide `R32`, charge 0,85. | |

**Ce que ces listes ne montrent pas** : la double authentification sur le lien (à essayer seulement si elle est active sur le compte d'essai) et le refus « mot de passe actuel demandé ». La suite AR joue les deux sur un serveur simulé.
