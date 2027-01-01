# ClimPilot — Mission CORRECTIF-PETITS-3 : compte rendu

> Rédigé le 27/12/2026 par Claude (Opus 5.6), **exécutant**. Accord écrit de Gab dans le prompt : départ de `correctif/af1b2-fichiers` et cinq lots.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas (les dossiers sont dans le dépôt).
> Tout est **sur une branche** : `correctif/petits-3`, demande de fusion [#41](https://github.com/gablry8/cp-gl2607/pull/41) en brouillon, base `correctif/af1b2-fichiers`. Rien en ligne (main). Aucune base Supabase lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), avant mardi si possible.
2. **Mardi 29/12, un seul essai** : `docs/ESSAI-REGROUPE-TEST.md`, étapes 1 à 14 comme prévu, puis 15 à 19 (« PETITS-3 »). Prends le zip **1149**, pas 1148.
3. **Fusion** : #40 d'abord, puis #41. Avant de fusionner #41, vérifie que sa base est devenue `main` (bouton « Edit » à côté du titre sinon).
4. **F5** (iPhone : fermer et rouvrir) sur chaque appareil le même jour : cache 1149.
5. **Ce qui change pour toi** : plus de facture au PDF vide ; la zone d'un client n'est plus perdue ; « Données » ne crie plus « à synchroniser » pour rien ; un article redicté ne tombe plus à 0 € ; un chantier soldé quitte « À commander » ; tes interventions oubliées te sont rappelées.
6. **Si tu as de vieilles interventions en brouillon**, elles vont toutes apparaître dans « Ma journée » et « À faire ». C'est voulu. Une visite gratuite ou une facture annulée par un avoir y apparaît aussi : supprime ou refacture (§ 7, points 1 et 2).
7. **M3, M4 et M6 ne sont pas faits**, comme demandé. Ils attendent ton comptable et le choix du statut.
8. **Trois petits défauts trouvés, pas corrigés** (hors du prompt) : § 7, points 3, 4 et 7. Et un contrôle WebKit à surveiller : point 5. À toi de dire si on les ajoute à une prochaine mission.

---

## 1. Lot 1 — facture d'une intervention au PDF vide (`next-emission.js`)
- **Constat** (certain, exécuté) : « Facturer » sur l'intervention 1, l'intervention 2 ouverte pendant l'attente. La facture 1 sort vide, l'appli demande un numéro pour la 2, et la prend si on touche OK.
- **Rouge** : 21 échecs (deux appels et démonstration, PC et iPhone). Avec la fonction en un seul appel, le PDF était bon, mais les notes tapées sur la 2 étaient effacées.
- **Correction** :
  - l'impression dessine l'intervention **facturée**, sur une copie, puis remet l'écran comme il était, même si le dessin plante ;
  - le formulaire n'est rechargé que si l'intervention facturée est celle de l'écran. La saisie en cours sur une autre reste ;
  - la **même** intervention rouverte pendant l'attente reprend son numéro. Sans ça, « Enregistrer » l'aurait effacé de la fiche. Je l'ai ajouté parce que ma correction supprimait la question qui, avant, le signalait.
- **Message** : « … bien enregistré sur le serveur, avec son PDF » seulement si les fichiers viennent du serveur. Sinon : « F-… est bien émis, mais son PDF n'a pas pu être fabriqué. Réimprime le document. » Pareil pour l'avoir.
- En démonstration, un PDF vide passait pour un document (le bandeau « DOCUMENT DE TEST » seul). Corrigé, sinon le message ne sortait jamais.
- **Vert** : 44 contrôles (AO1 et AO2).

## 2. Lot 2 — fiche client (`index.html`, `saveClient`)
- **Constat** (certain) : changer un téléphone effaçait la dernière zone de déplacement.
- **Correction** : une ligne, comme `saveCtr`. Un champ vidé reste vide, la source suit le formulaire.
- **Rouge** 7 échecs ; **vert** 14 contrôles (AO3). La zone reste aussi sur l'autre appareil. Suite AM inchangée.

## 3. Lot 3 — « Sécurité des données » (`index.html`, `next-addons.js`)
- **Correction** : la ligne « Cloud » lit la phrase de la barre du haut, déjà en mémoire. Aucun calcul de plus (vérifié par un compteur : 0). Elle suit la barre sans changer d'écran.
- Sans barre : « synchronisé » seulement si l'appli est connectée, a parlé au serveur depuis l'ouverture et n'a rien à envoyer. Sinon « pas connecté », « état inconnu », « hors ligne, rien à envoyer », « serveur injoignable », « connexion à refaire » ou « envoi en cours… ».
- **Rouge** 11 échecs ; **vert** 27 contrôles (AO4).

## 4. Lot 4 — article dicté et photo de plaque (`next-assistant.js`, `next-addons.js`)
- **Nom connu, sans prix** : rien n'est changé ni créé. La proposition reste « à valider », avec la raison. Elle n'est plus reprise à chaque ouverture (vérifié : trois relectures et une réouverture, aucune écriture de plus). Une coupure à ce moment ne perd rien.
- **Nom connu, avec prix** : le prix change, plus la marge, la catégorie et l'unité si elles sont dictées. L'ancien prix va dans l'historique. Un prix embarqué devient ta version, avec sa catégorie, son unité et sa marge.
- **Article nouveau** : exactement comme avant.
- J'ai aussi corrigé deux libellés qui auraient menti dans ce cas : la conversation et « Traité ces 7 derniers jours » disaient « ajouté à la base de prix ».
- **Limite** (certain) : si l'IA remplit elle-même la catégorie ou la marge sans que tu les aies dites, l'appli ne peut pas le savoir et les applique, avec un prix.
- **Photo** : `capture` retiré des deux champs, même texte sur les deux boutons.
- **Rouge** 13 échecs (article) et 2 (photo) ; **vert** 19 et 3 contrôles (AO5, AO6).

## 5. Lot 5 — AF2, M1 et M2 seulement
- **M1** : une seule fonction, `cpChantiersACommander()`, lue par l'écran, la demande de prix, le bon de commande (et sa liste de réservation) et la tâche automatique. Un acompte qui couvre tout compte comme soldé. Un solde annulé par un avoir total fait revenir le chantier. « Planifier le chantier » n'a pas bougé.
  - « Chantiers signés » devient « Chantiers à approvisionner » ; liste vide : « Aucun chantier en attente de matériel. »
- **M2** : une seule fonction, `cpDepAFacturer()` : brouillon, sans facture, date passée. Ligne dans « Ma journée » (matin et soir) avec « Voir », et une tâche par intervention dans « À faire », avec le client et la date.
- **Rouge** 6 échecs (M1) et 11 (M2) ; **vert** 20 et 16 contrôles (AO7, AO8). M1-1 à M1-8 et M2-1 à M2-5 du dossier sont tous couverts.
- **Suite AD adaptée, deux fois** : elle lisait le compteur par son ancien libellé (motif changé) ; et T15b attendait « compteur = tous les devis acceptés ». Un des 13 acceptés du jeu est soldé, donc M1 le retire : l'attendu devient « acceptés **pas soldés** » (12). C'est l'effet voulu de M1, trouvé par le premier passage de la batterie.
- **Suite AB complétée** (sécurité, noms piégés) : dans son jeu, tous les devis acceptés étaient soldés, donc « À commander » se vidait et le contrôle n'avait plus de nom à lire. J'ai ajouté un devis accepté non soldé par client. Le contrôle lui-même est inchangé : 86 / 0.
- **Pas faits** : M3, M4, M6 (`docs/FILE-DES-MISSIONS.md`).

## 6. Vérifications
| Quoi | Résultat |
|---|---|
| Suite AO (neuve), code de la branche de départ | **72 / 71** : rouge |
| Suite AO, branche | **143 / 0** |
| Défauts remis exprès | **28 sur 28 attrapés** (7, 2, 5, 6 et 8 pour les lots 1 à 5). Deux ne l'étaient pas au premier passage : j'ai ajouté deux essais au lot 3 |
| Batterie complète | 1er passage : 2849 réussis, **2 échoués** (suites AD et AB, § 5), corrigés. 2e passage, commit `c743158` : **2851 / 0**, code 0. Les 5 « À TRANCHER » de la suite Y sont les mêmes que sur la branche de départ |
| Suite Q, deux fois | **64 / 0** les deux fois |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 | **0 échec** aux trois dates, 1756 contrôles à chaque fois (19 suites : AO, AA, AB, AD, AK, AL, AM, AN, E, H, I, J, L, N, P, R, S, T, U) |
| Copie d'essai 1149, robot (serveur simulé) | **23 / 23** : les 14 étapes, puis 15 à 19. Zip envoyé à Gab dans la conversation, même contenu |
| Golden | tous identiques, **aucune régénération** (U, W, Y, Z compris) |
| Règles | aucune enveloppe, aucune clé synchronisée, aucun `catch` vide en plus (un remplacé par une trace dans la console) ; CSP, `VERSION`, `NX_VERSION` inchangés ; cache 1148 → 1149, une fois ; rien dans `supabase/` |
| Contrôle des secrets | avant chaque commit et chaque push. Un blocage : des numéros de téléphone fictifs dans la suite AO, remplacés par « tel-fictif ». Aucune dérogation |
| CI, commit `c743158` | « batterie complète » **verte sur les deux événements** (push et demande de fusion) : 2847 réussis, 0 échec, 2 SKIP connus. Le résultat du dernier commit (documents seuls) est sur la demande #41 |
| WebKit en CI (indicatif, ne bloque pas) | même commit : un passage sans rouge nouveau, un passage avec **un rouge non classé** (§ 7, point 5) |

**Les 14 premières étapes de l'essai** : rejouées par un robot avec cette branche. **Aucun texte attendu ne change.** Deux précisions ajoutées : l'étape 8 (« Matin » après 14 h : le robot confirme que le bouton « ▶ Commencer » n'existe pas en mode « Soir ») et la préparation (l'intervention doit être datée du **jour de l'essai**, sinon elle est comptée comme oubliée).

`git diff --stat` contre la branche de départ (`5e21411`), documents compris :
```
 docs/ESSAI-REGROUPE-TEST.md   |  28 ++++++---
 docs/FILE-DES-MISSIONS.md     |   4 +-
 docs/PETITS-3-COMPTE-RENDU.md | 111 ++++++++++++++++++++++++++++++++++
 index.html                    |  36 ++++++++---
 next-addons.js                |  14 +++--
 next-assistant.js             |  33 +++++++++-
 next-commande.js              |   6 +-
 next-emission.js              |  19 +++---
 next-journee.js               |   9 ++-
 sw.js                         |   2 +-
 tests/LISEZMOI.md             |   8 +++
 tests/isolation/rapport.mjs   |   2 +-
 tests/run-all.sh              |   3 +-
 tests/suiteAB-securite.mjs    |   3 +-
 tests/suiteAD-af1-pertes.mjs  |   8 +--
 tests/suiteAO-petits-3.mjs    | 236 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 tests/webkit/classement.mjs   |   3 +-
 17 files changed, 483 insertions(+), 42 deletions(-)
```

## 7. Ce que tu dois savoir
1. **Visite gratuite passée** laissée en brouillon : elle sera rappelée tant qu'elle est là (certain). Le dossier le prévoit ainsi, sans case « ne pas facturer ».
2. **Intervention dont la facture est annulée par un avoir total** : elle redevient un brouillon, donc elle est rappelée (certain).
3. **Pas corrigé** : si le serveur **refuse** une facture pendant qu'une autre intervention est ouverte, le formulaire est rechargé et ce que tu tapais sur l'autre est perdu (certain, lu dans `relire`). Aucun numéro ni PDF en jeu.
4. **Pas corrigé** : en démonstration, « Réimprime le document » après un PDF non fabriqué donne un « Duplicata reconstitué ». C'est la règle actuelle (certain).
5. **WebKit (moteur de Safari), à surveiller** : dans la suite AK, « Continuer sans connexion, facturer un devis : refusé » a échoué une fois sur deux, sur le même commit. **Cause inconnue** : le détail est dans un fichier que le réseau de cette session refuse d'ouvrir. Ce contrôle passe dans Chromium à chaque passage. L'étape 12 de ton essai le vérifie sur ton vrai iPhone, avec un contrat.
6. **La ligne « Cloud »** suit la barre du haut : jusqu'à 10 secondes de retard si tu restes sur l'écran (certain).
7. **Pas corrigé** : si le dessin du PDF plante au lieu de sortir vide, l'erreur suit l'ancien chemin d'erreur de l'émission, pas le nouveau message (certain, lu dans le code).

## 8. Ce qui n'a pas pu être vérifié
- **iPhone réel** : la photothèque proposée (étape 19) et le vrai rendu Safari. Les tests tournent dans Chromium au format iPhone. WebKit en CI est indicatif.
- **L'assistant IA réel** : la boîte de réception est simulée. Je n'ai pas vu ce que l'IA met vraiment dans « catégorie » et « marge » quand tu ne les dis pas.
- **Le serveur TEST** : rien n'y a été joué. Le robot travaille sur un serveur simulé.
- La copie de ce compte rendu dans le Project.
