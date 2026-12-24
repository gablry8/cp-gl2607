# ClimPilot : projet Supabase en pause ou perdu, que faire

> Écrit le 23/12/2026 (mission P11-A). À relire une fois par an, et après chaque nouvelle migration.
> Dépôt public : aucun mot de passe, aucune clé, aucune donnée de client ici, et jamais dans une demande à Claude.
> **Certain** = lu dans le code ou essayé sur un serveur simulé. **Probable** = déduit. Rien n'a été essayé sur un vrai projet Supabase.

## 1. La base est EN PAUSE (le cas courant)

1. **N'efface rien** : ni l'appli, ni les données du navigateur, sur aucun appareil. Ne te déconnecte pas.
2. Ouvre supabase.com sur le PC, puis ton organisation, puis le projet ClimPilot (le réel, pas ClimPilot-TEST).
3. Touche **« Resume project »** et confirme. Les données et les réglages reviennent tels quels.
4. Attends que le projet soit de nouveau actif (quelques minutes, probable).
5. Rouvre l'appli sur l'appareil où tu as travaillé en dernier. Si le bandeau est là : « Réessayer ».
6. Attends **« ✓ synchronisé »**, puis fais pareil sur **chaque** appareil, un par un.
7. Si un appareil demande le mot de passe, connecte-toi : ce qui n'était pas parti part à ce moment-là.
8. Compare le nombre de devis et de clients avec ce que tu connais.
9. Sur le PC, fais un **export complet** et range-le sur une clé USB ou un disque à part.
10. Pas d'import après une pause : rien n'est perdu, et une vieille copie n'a rien à y faire.

Supabase met en pause un projet gratuit peu utilisé pendant 7 jours. Il envoie un e-mail environ une semaine avant, puis un autre à la pause.
Délai pour le relancer : **1 an** selon la documentation lue le 23/12/2026 (elle disait 90 jours le 06/11/2026). N'attends pas pour autant.
Passé ce délai, le tableau de bord propose encore de télécharger la sauvegarde du projet.
Source : supabase.com/docs, pages « Project Pausing » et « Upgrading ».

## 2. La base est PERDUE (projet supprimé, ou impossible à relancer)

**Avec Claude, pas seul.** Jamais essayé en vrai.

### 2.1 Avant tout
1. Vérifie que c'est bien perdu : le bon compte Supabase, la bonne organisation, le projet seulement en pause (partie 1). Écris au support de Supabase.
2. **N'efface rien sur tes appareils** : chacun garde une copie de tes données.
3. Sur chaque appareil, fais un export complet. Il sera marqué « INCOMPLET » (plus de serveur), c'est normal : il contient les données de l'appareil.
4. Retrouve ton dernier `ClimPilot_export_complet_AAAA-MM-JJ.json` **réussi**. C'est le seul endroit où restent le registre des factures et les signatures.
5. **N'émets aucune facture** jusqu'au § 2.4.

### 2.2 Ce que contient l'export complet (certain)
| Partie du fichier | Contenu | L'appli sait la relire ? |
|---|---|---|
| `etat.all` | toutes les données de l'appareil : clés `cp2_…` et `cpnext_…` (`nxBackupKeys`), dont devis, clients, interventions, contrats, fiches fluides, réglages, et la copie des factures gardée par l'appli (`cp2_docs`) | **oui**, bouton « Importer » (`importJSON`) |
| `serveur.climpilot_documents` | registre des factures et avoirs | **non** |
| `serveur.climpilot_doc_events` | paiements et statuts des factures | **non** |
| `serveur.climpilot_signatures` | demandes de signature et preuves | **non** |

**Absents du fichier** : le compteur des numéros (`climpilot_seq`), les copies quotidiennes (`climpilot_backups`), la boîte de réception (`climpilot_inbox`), les demi-journées occupées (`climpilot_busy`), le suivi du coût de l'assistant, la connexion à Super PDP, ton compte et ta double authentification, le code d'accès de l'appareil.

Le fichier `ClimPilot_sauvegarde_AAAA-MM-JJ.json` (autre bouton) ne contient **que** les données de l'appareil : ni registre, ni signatures.

### 2.3 Étapes
| # | Étape | Qui |
|---|---|---|
| 1 | Créer un nouveau projet Supabase, région Union européenne. Mot de passe de la base dans ton gestionnaire de mots de passe. | Gab |
| 2 | Créer la **structure de départ** (tables, règles d'accès, fonctions, déclencheurs). Elle n'est pas prête à coller : voir § 2.5, manque n° 1. | Claude prépare, Gab colle |
| 3 | Passer les fichiers de `supabase/migrations/` **dans l'ordre de leur nom** : `20261002120000_documents_emis`, `20261020120000_agenda`, `20261021180000_une_facture_par_source`, `20261031120000_droits_anon`, `20261115120000_preuve_signature`, puis les suivants s'il y en a. S'arrêter à la première erreur. | Gab |
| 4 | Créer ton compte (Authentication › Users), puis fermer les inscriptions. | Gab |
| 5 | Mettre l'adresse et la clé **publique** du nouveau projet dans l'appli : `SUPA_URL` et `SUPA_KEY` (`index.html`), `FN` et `KEY` (`signer.html`), et le numéro de cache (`sw.js`). Jamais la clé de service. | Claude prépare la branche, Gab fusionne |
| 6 | **Premier appareil : celui qui a les données les plus récentes.** F5, puis connexion. La base est vide : l'appareil envoie ses données **tout seul, sans import**. Attendre « ✓ synchronisé ». | Gab |
| 7 | Si **aucun** appareil n'a gardé les données : sur un PC connecté, « Importer » le dernier export complet, puis attendre « ✓ synchronisé ». | Gab |
| 8 | Vérifier (§ 2.4), puis seulement connecter les autres appareils, **un par un**. Un appareil sans modification en attente prend les données du serveur : d'où l'ordre. | Gab |
| 9 | Redéployer les fonctions `assistant`, `signature`, `superpdp`, `agenda` (`signature` et `agenda` sans vérification JWT) et remettre leurs secrets : `ANTHROPIC_API_KEY`, `ALLOWED_USER_IDS`, `OWNER_USER_ID`, `AGENDA_CLE`, `SITE_ORIGINS`, `AGENDA_FERME`. **Ton identifiant de compte a changé** : `ALLOWED_USER_IDS` et `OWNER_USER_ID` aussi. | Claude prépare, Gab déploie |
| 10 | Remettre l'adresse de la fonction `agenda` dans le script Google Agenda (`docs/AGENDA.md`) et sur le site, réactiver la double authentification, reconnecter Super PDP. | Gab |

Étapes 6 et 7 **essayées le 23/12/2026** sur un serveur simulé, avec des données fictives (un client, un devis, une facture) : dans les deux cas, tout ce qui se synchronise est remonté à l'identique et la dernière facture connue est retrouvée. Pas essayé sur un vrai projet, ni avec tes données.

### 2.4 Vérifications
1. Même nombre de devis, clients, interventions, contrats et fiches fluides qu'à l'écran d'import, ou que sur l'appareil d'origine.
2. Paramètres : entreprise, taux, objectifs.
3. Un devis signé et une facture s'ouvrent et montrent les bons montants.
4. « ✓ synchronisé » sur chaque appareil, puis une modification faite sur le téléphone arrive sur le PC.
5. Paramètres › « Sauvegardes » : une copie quotidienne apparaît après les premières modifications.
6. Un nouvel export complet réussi.
7. **Avant la première nouvelle facture** : Claude compare le dernier numéro du dernier export (`serveur.climpilot_documents`) avec la dernière facture envoyée à un client, et ta comptable dit comment traiter la suite.

### 2.5 Ce qui n'est PAS possible aujourd'hui
| # | Manque (certain) | Conséquence | Proposé, non codé |
|---|---|---|---|
| 1 | Aucun script ne recrée la base depuis zéro. `supabase/schema.sql` est une copie de lecture (tables en commentaire). `tests/sql/01_base_actuelle.sql` ne crée que 3 tables, pour les essais ; il manque la boîte de réception, le suivi de l'assistant, le catalogue et la connexion Super PDP. Une fois ces tables là, les migrations s'enchaînent dans l'ordre (certain : essais SQL sur PostgreSQL 16, la production est en 17). | Étape 2 à écrire dans l'urgence | **P11-B** : relevé complet de la structure du réel (sans données), essayé sur une base vide |
| 2 | **Le registre serveur des factures ne se reconstruit pas.** Le fichier garde les lignes, mais rien ne les remet dans `climpilot_documents`. La fonction d'import des anciennes factures les marquerait « reconstituées » : ce ne serait plus l'original. | Factures lisibles dans le fichier et dans l'appli, mais registre vide sur le nouveau serveur. La règle « une seule facture par chantier » ne voit plus les anciennes. | **AF1-B** : remise en place du registre depuis un export, à l'identique, empreintes vérifiées |
| 3 | Le compteur des numéros n'est pas dans l'export. | L'appli transmet le dernier numéro **qu'elle connaît** : la suite continue si `cp2_docs` est à jour. Une facture émise après le dernier export et absente des appareils laisserait son numéro être redonné. | **AF1-B** : compteur dans l'export, contrôle avant la première facture |
| 4 | Paiements, statuts et preuves de signature ne se réimportent pas. | Consultables seulement dans le fichier. **Garde-le.** Les liens de signature déjà envoyés ne marchent plus : à renvoyer. | **AF1-B**, avec le n° 2 |
| 5 | Tout ce qui a été fait après le dernier export et n'est sur aucun appareil est perdu. | D'où l'export chaque semaine sur le PC | P11-A (fait) |

Lire le fichier sans l'appli : c'est du texte (JSON). Claude peut en sortir la liste des factures. Il contient des données de clients : ne l'envoie nulle part ailleurs.
