# ClimPilot — ESSAI AF5-B sur la copie d'essai (base ClimPilot-TEST)

> Écrit le 01/01/2027. Zip : `ClimPilot-ESSAI-1151-production.zip`, branche `correctif/af5b-ecrans`. Aucun script SQL à coller.
> Deux listes : **trois gestes pour Gab** sur son iPhone, tout le reste pour Claude dans un navigateur PC.
> Tout se passe sous le **bandeau rouge « VERSION D'ESSAI »**. Pas de bandeau rouge = ferme, c'est la vraie appli.
> Les deux listes ont été jouées par un robot sur ce zip, avec un serveur simulé (`docs/AF5B-COMPTE-RENDU.md` § 10).

## Préparation (Gab, une fois)
1. Décompresse le zip. Reprends le `essai-config.js` de ta copie précédente (adresse et clé **anon** du projet **TEST**).
2. Netlify › ton site d'essai › Deploys › glisse le dossier. Jamais sur `github.io`.
3. iPhone : ouvre le site d'essai, ferme-le, rouvre-le une fois (version 1151).
4. Il faut au moins **une facture non payée** dans la base TEST (il y en a après l'essai regroupé) et **une intervention datée du jour**.

## iPhone de Gab : trois étapes

| # | Ce que tu fais | Ce que tu dois voir | Sinon |
|---|---|---|---|
| G1 | « Ma journée » › « Matin » › « ▶ Commencer » sur une intervention. Touche « Soir ». Dans « Vide ta tête », écris une phrase, **laisse le clavier ouvert et attends deux minutes**. Écris encore un mot. Puis « ■ Terminer ». | Le clavier reste ouvert, la phrase reste, le mot s'écrit à la suite. En haut, la durée du pointage a avancé. | Clavier fermé ou texte effacé : dis lequel des deux. |
| G2 | Tableau de bord › touche la tuile **« Facturé — en attente »**. Sur la première ligne, « ✉️ Relancer ». **N'envoie pas le mail.** | La liste « À encaisser » s'ouvre, le total en haut, la facture la plus ancienne en premier. L'application **Mail** s'ouvre avec l'adresse du client, le numéro et le montant. | Mail ne s'ouvre pas : regarde d'abord si la fiche du client a une adresse. |
| G3 | « ＋ Créer » › « Nouveau devis », puis ✕. Ouvre « Objectifs », fais défiler **au doigt jusqu'en bas**. | Le menu « ＋ Créer » est refermé derrière la fenêtre. Tout en bas, rien n'est caché par « Assistant ». | Une photo de l'écran. |

Les trois sont bons, et la liste de Claude aussi : la branche peut être fusionnée.

## Claude, site d'essai : navigateur PC, base TEST

Préparation : Paramètres › « Nom et prénom de l'entrepreneur » = `Prénom Essai`, enregistrer. Noter l'ancienne valeur et la **remettre à la fin**. N'envoyer aucun mail.

| # | Geste | Résultat attendu | Si la base TEST ne s'y prête pas |
|---|---|---|---|
| C1 | Tableau de bord : noter le nombre et le total de « Facturé — en attente ». Cliquer la tuile. | « À encaisser », même nombre, même total, « toutes années confondues, la plus ancienne d'abord ». Sur chaque ligne : client, numéro, reste dû, « depuis N jours », « ✉️ Relancer », « Ouvrir ». | |
| C2 | Revenir au tableau de bord. Aller sur la tuile avec Tab, appuyer sur Entrée. | Même liste. | |
| C3 | « Ouvrir » sur une ligne. Revenir à la liste, « ✉️ Relancer » (regarder le lien, ne rien envoyer). | Le document de cette facture. Un mail pour ce client, avec ce numéro et ce montant. | |
| C4 | Registre, type « Tous les types », toutes les années : « plus récents », « montant », puis « n° croissant ». | L'ordre affiché suit le tri choisi, dès la première ligne. | |
| C5 | Faire un avoir **partiel** de 10 € sur une facture de la liste. Revenir à la liste, puis au tableau de bord. | La ligne baisse de 10 € et dit « avoir de 10,00 € déduit ». Total de la liste = tuile. | Laisse un vrai numéro `AV-` dans la base TEST : sans gravité. |
| C6 | « Objectifs » : bouton « Voir les factures » de la carte des factures en retard. « Ma journée » : puce « factures impayées depuis +30 j ». | Les deux ouvrent « À encaisser ». | Il faut une facture de plus de 30 jours. Sinon ni bouton ni puce : normal. |
| C7 | « ＋ Créer », et chaque bouton l'un après l'autre. | Le menu se referme à chaque fois, « Nouveau devis » compris. | |
| C8 | Tableau de bord, « Objectifs », « Clients » : défiler tout en bas. | Rien sous « Assistant ». | |
| C9 | Paramètres, « Base de prix », ancien formulaire de devis (« 💡 Rien n'est ajouté d'office… »). | « prix embarqués », jamais « Notion ». Étiquettes « embarqué » dans la base de prix. | |
| C10 | Devis avec un client › « Faire signer en ligne » : regarder les liens « Envoyer par mail » et « SMS ». Même devis › « Demande de prix fournisseur ». | Les trois finissent par `Prénom Essai` et le téléphone des Paramètres (le mail fournisseur ajoute le nom de l'entreprise). | Annuler ensuite le lien de signature. |
| C11 | Le client enregistré avec un espace à la fin du nom (vu le 01/01) : « Nouveau dépannage », taper le début du nom, le choisir. Puis « Clients ». | Téléphone, adresse et « Professionnel » se remplissent. Dans « Clients », ses devis sont comptés. | Fiche déjà corrigée à la main : sans objet. |
| C12 | « Ma journée », « Commencer » une intervention, « Soir », écrire dans « Vide ta tête », attendre deux minutes, continuer à écrire, « Terminer ». | Texte et curseur restent, la durée avance. | |
| C13 | Navigateur **hors ligne** (outils de développement), cliquer la tuile. | La liste s'affiche, même nombre et même total. Remettre en ligne. | |

**Ce que ces listes ne montrent pas** : les montants de la carte « Facturation réelle » (lot 7). Elle n'affiche les anciennes factures que **tant que la facturation réelle n'est pas démarrée**, et elle l'est sur TEST. La suite AQ le prouve (AQ7).
