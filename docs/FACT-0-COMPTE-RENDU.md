# ClimPilot — Mission FACT-0 : de quoi installer la fonction `superpdp` sur le projet TEST — compte rendu

> Rédigé le 18/11/2026 par Claude (Opus 5.5), **exécutant** de la mission. Relecture à faire par l'autre modèle (Fable 5.1, skill `relecture-p10`).
> **Complété le 04/12/2026 par FACT-0-bis** (Opus 5.5, exécutant, même branche) : corrections de la relecture de FACT-0, § 10. Les § 0 à 9 sont mis à jour en conséquence (nombre de « OK », gestes, périmètre).
> Branche **`outillage/fact-pdp-test`**, partie de `origin/main` = `93efedd`. Demande de fusion **en brouillon** : voir § 4.3. **Tests et scripts SQL seulement** : aucun fichier de l'appli, aucune fonction, aucune migration, rien de déployé, **rien écrit sur Supabase** (ni réel ni TEST).
> Dossier de la mission : `docs/MISSION-FACT.md` § 1.5, 1.6, 2.1, 5.1 à 5.4, 5.6.
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-FACT-0-compte-rendu.md` (avec le relevé détaillé du réel) **n'est pas faite** ; son texte est remis à Gab hors dépôt (message de fin de session). La mission n'en dépendait pas.
> **Lecture en ligne** (connecteur Supabase, requêtes `select` uniquement, le 18/11/2026) : sur TEST et sur le réel, structure, règles et droits seulement ; aucune ligne de données lue, rien lu dans le coffre.
> Certitude : **certain** (lu ou exécuté ici), **probable** (déduit), **hypothèse**. Journaux rouge / vert et copies mutées : **hors dépôt** (dossier de travail de la session, effacé avec elle) ; les chiffres utiles sont recopiés ici.

## Ce que Gab décide / fait (dans l'ordre)

1. Relecture par **Fable 5.1** (`relecture-p10`, fichiers § 9), puis fusion de la demande de fusion (en brouillon). Rien à faire sur les appareils.
2. **Geste 3** — Supabase **TEST** › SQL Editor : coller tout `tests/supabase-test/8-pdp-TEST.sql` › Run. Attendu : **15 lignes, toutes « OK »** (liste § 2.1). Un « STOP » : rien n'a été modifié, s'arrêter, noter le message.
3. **Geste 4a** — vérifier d'abord que le projet ouvert est ClimPilot-TEST ; TEST › Authentication › Users : copier l'identifiant **du compte de TEST** (pas celui du réel) ; Edge Functions › Secrets : `ALLOWED_USER_IDS` = cet identifiant (§ 2.2).
4. **Geste 4b** — vérifier d'abord que le projet ouvert est ClimPilot-TEST ; TEST › Edge Functions : déployer `superpdp` (tout `supabase/functions/superpdp/index.ts` de `main`), vérification du jeton activée. Attendu dans la copie d'essai : « 🔌 Connecter SUPER PDP » (§ 2.2, messages possibles et quoi faire).
5. **Geste 5** — vérifier d'abord que la copie d'essai pointe vers TEST (§ 2.3) ; copie d'essai › Facture électronique : connecter le **bac à sable** ; attendu « 🧪 Connecté — compte de TEST ». Puis, en lecture seule sur TEST : `select env, company->>'env_brut' as env_brut, updated_at from public.climpilot_pdp;` → `sandbox`, `sandbox` (§ 2.3).
6. Facultatif, quand tu veux : sur le **réel**, `tests/supabase-test/8-REEL-pdp-lecture.sql` (lecture seule) → **14 « OK » et le n° 8 « À REVOIR »** (§ 2.4) : écart connu, voulu par ta décision du 04/12 (TEST plus strict que le réel ; alignement du réel : FACT-A, § 11).
7. Retour arrière sur TEST si besoin : `8-pdp-retour-arriere.sql` (4 « OK ») ; il **refuse** tant qu'une connexion est enregistrée : « Déconnecter » d'abord (§ 6). Garde-fou voulu.
8. Copier le texte remis hors dépôt dans le Project (`claude/ClimPilot-FACT-0-compte-rendu.md`) : l'outil manquait ici.
9. Lignes proposées pour `docs/FILE-DES-MISSIONS.md` et `docs/ESSAIS-SUPABASE-TEST.md` (non touchés, interdit ici) : § 8.
10. Décision prise le 04/12 (FACT-0-bis) : sur TEST, l'appli connectée n'a **que** la lecture de sa propre ligne (ni REFERENCES, ni TRIGGER, ni MAINTAIN, qui restent sur le réel) ; reports à FACT-A : § 11.

---

## 1. Constat (lecture seule en ligne du 18/11/2026)

### 1.1 Projet TEST (certain)
- Marqueur `public.climpilot_marqueur_test` : **présent**. Registre `climpilot_documents` : présent.
- Table `climpilot_pdp` : **absente**. Fonctions `pdp_cred_set`, `pdp_cred_get`, `pdp_cred_delete` (et toute fonction `pdp…`) : **absentes**. Le constat du dossier (§ 1.6, « probable pour le projet ») est confirmé : **certain**.
- Coffre de Supabase (Vault) : **présent** (extension `supabase_vault` 0.3.1 ; `vault.create_secret`, `vault.update_secret`, `vault.secrets`, `vault.decrypted_secrets`) ; le rôle `postgres` (celui du SQL Editor) peut s'en servir ; le visiteur non connecté et l'appli connectée n'y ont pas accès. Aucune valeur rangée.
- Pas de déclencheur qui active seul la protection par compte sur une nouvelle table (le réel en a un) : le script l'active lui-même.
- Droits par défaut des nouvelles tables et fonctions du schéma `public` : les mêmes que sur le réel (tout pour `anon`, `authenticated`, `service_role`) : le script les retire lui-même.

### 1.2 Projet réel, comparé à `supabase/schema.sql` (certain)
- **Fonctions** : texte complet (`pg_get_functiondef`) relevé ; mêmes corps que `supabase/schema.sql` (prouvé par le test 07 : les trois fonctions du fichier donnent la même empreinte que le réel). Propriétaire `postgres`, `security definer`, `search_path` = `public, vault`, exécution par **`service_role` seulement** (rien pour `public`, `anon`, `authenticated`).
- **Table** : 6 colonnes (`user_id`, `client_id`, `secret_id`, `env`, `company`, `updated_at`), clé `user_id` liée au compte, protection par compte activée, une seule règle (chacun lit sa propre ligne), aucun droit pour le visiteur non connecté, l'appli connectée en lecture seule, `service_role` lit et écrit. `supabase/schema.sql` ne donne qu'un résumé en commentaire (pas les « non nul », le défaut de date ni l'effacement avec le compte) : **pas contradictoire**, moins précis. Le script TEST suit le réel.
- **Écart de droits sur le réel** : **aucun** dans le périmètre lu. Relevé détaillé : compte rendu du Project (à copier, ligne 8).
- Le coffre du réel : même version et mêmes droits que sur TEST.

### 1.3 Une information, pas une décision
La consigne de la mission dit « droits : rien pour public, anon, authenticated ; exécution pour service_role seulement ». Pour les **trois fonctions**, c'est exactement le réel et le script. Pour la **table**, le réel laisse à l'appli connectée la lecture de **sa propre ligne** (règle « lecture si propriétaire » du dossier § 5.3) et rien d'autre d'utile ; le script TEST fait pareil (copie conforme, le réel fait foi). L'appli ne lit pas cette table aujourd'hui (seule la fonction serveur la lit, avec `service_role`) : **certain** (recherche dans tout le code). Si tu préfères que TEST soit plus strict que le réel, c'est une ligne du script à changer ; je ne l'ai pas fait. **Décidé le 04/12/2026 (FACT-0-bis) : TEST plus strict** ; sur TEST, l'appli connectée ne garde que la lecture de sa ligne (§ 10.1, point 3).

## 2. Tes gestes, pas à pas (libellés du tableau de bord Supabase : **hypothèse**, ils changent souvent)

### 2.1 Geste 3 — le script sur TEST (≈ 3 min)
1. supabase.com › projet **ClimPilot-TEST** › **SQL Editor** › nouvelle requête. **Vérifie que le projet ouvert est ClimPilot-TEST** (nom en haut à gauche, et la référence du projet dans l'adresse : `…/project/<référence>/…`, la même que dans l'adresse `url` de ta copie d'essai).
2. Ouvre `tests/supabase-test/8-pdp-TEST.sql` sur GitHub (branche `main` après la fusion) › bouton « Raw » › tout copier › coller dans l'éditeur › **Run**.
3. Attendu : un tableau de **15 lignes** (colonnes `n`, `controle`, `etat`), `etat` = **OK** partout, dans cet ordre. Le script fait tout dans **une seule transaction** : si un seul contrôle n'est pas « OK », **tout est annulé** et tu vois un STOP qui donne les numéros en échec, pas le tableau.

| # | contrôle | attendu |
|---|---|---|
| 1 | coffre (Vault) : présent, utilisable par le propriétaire des fonctions (postgres), fermé à anon et authenticated | OK |
| 2 | table climpilot_pdp présente | OK |
| 3 | climpilot_pdp : colonnes conformes au réel | OK |
| 4 | climpilot_pdp : clé user_id, liée au compte (effacée avec lui) | OK |
| 5 | climpilot_pdp : protection par compte activée | OK |
| 6 | climpilot_pdp : une seule règle, chacun lit sa propre ligne (authenticated) | OK |
| 7 | climpilot_pdp : aucun droit, même sur une colonne, pour le visiteur non connecté (anon) ni pour public | OK |
| 8 | climpilot_pdp : appli connectée (authenticated) en lecture seule, aucun autre droit, même sur une colonne | OK |
| 9 | climpilot_pdp : service_role lit et écrit | OK |
| 10 | pdp_cred_set : présente, copie conforme du réel | OK |
| 11 | pdp_cred_get : présente, copie conforme du réel | OK |
| 12 | pdp_cred_delete : présente, copie conforme du réel | OK |
| 13 | table et trois fonctions : propriétaire postgres | OK |
| 14 | trois fonctions : exécutables seulement par leur propriétaire et service_role (aucun autre rôle, ni public) | OK |
| 15 | trois fonctions : exécutables par service_role | OK |

4. **Sinon** :
   - message « STOP : pas de marqueur… » : tu n'es pas sur le projet TEST → ne rien faire d'autre ;
   - « STOP : coffre de Supabase (Vault) absent… », « …ne peut pas se servir du coffre… » ou « …le coffre (Vault) n'est pas fermé à anon et authenticated… » : rien n'a été créé ; transmets le message ;
   - « STOP : à exécuter avec le rôle postgres… » : l'éditeur n'est pas sur le rôle `postgres` (sélecteur de rôle de l'éditeur, s'il existe) ;
   - « STOP : déjà présent(s) sur ce projet avec un autre propriétaire ou une autre définition : … » : une table ou une fonction du même nom existe déjà autrement ; rien n'a été modifié ; transmets le message (ne rien supprimer toi-même) ;
   - « STOP : contrôle(s) en échec : … TOUT est annulé » : rien n'a été modifié ; ne pas passer au geste 4, transmets le message ;
   - après un STOP, si l'éditeur affiche ensuite « current transaction is aborted » : colle `rollback;` seul › Run (cela ne fait que refermer la transaction annulée), puis continue.
5. Recoller le script plus tard ne change rien (rejouable), même après le geste 5 : une installation conforme (même propriétaire, même définition) est acceptée.

### 2.2 Geste 4 — le secret, puis la fonction (≈ 10 min). **Dans cet ordre.**
**4a. Le secret `ALLOWED_USER_IDS`**
0. **Vérifie que le projet ouvert est ClimPilot-TEST** (nom en haut à gauche, et la référence du projet dans l'adresse, comme au geste 3).
1. TEST › **Authentication** › **Users** : repère le compte avec lequel tu te connectes dans la **copie d'essai** (colonne e-mail), ouvre-le, copie son identifiant (« User UID », 36 caractères `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`). Ce n'est **pas** le même que sur le réel.
2. TEST › **Edge Functions** › **Secrets** › « Add new secret » : nom `ALLOWED_USER_IDS`, valeur = l'identifiant copié (sans espace, sans guillemets) › Save. S'il existe déjà : le modifier.
3. Attendu : `ALLOWED_USER_IDS` dans la liste, valeur masquée.

**4b. La fonction `superpdp`**
0. **Vérifie que le projet ouvert est ClimPilot-TEST** (nom en haut à gauche, et la référence du projet dans l'adresse). Un déploiement sur le réel ici serait un déploiement en production.
1. Sur GitHub, `main` › `supabase/functions/superpdp/index.ts` › « Raw » › tout copier (1re ligne : `// ClimPilot — Edge Function « superpdp »`).
2. TEST › **Edge Functions** › « Deploy a new function » › « Via Editor » ; nom : **`superpdp`** (exactement, en minuscules) ; remplace tout le code d'exemple par le texte copié › « Deploy ».
3. Réglages de la fonction : vérification du jeton (« Verify JWT ») **activée** (valeur par défaut).
4. Attendu : `superpdp` dans la liste, avec la date du jour. Une erreur au déploiement : copier le message, s'arrêter.
5. Contrôle dans la copie d'essai (connecté au cloud avec le compte de TEST) › **⚡ Facture électronique**. Attendu : **« 🔌 Connecter SUPER PDP »** et les champs `client_id` / `client_secret`. Autres affichages :

| Affichage | Cause probable | Quoi faire |
|---|---|---|
| « Le service « superpdp » n'est pas installé sur ton serveur ClimPilot… » | fonction absente ou mal nommée | refaire 4b avec le nom `superpdp` |
| « Accès à la plateforme non configuré sur le serveur (ALLOWED_USER_IDS). » | secret absent ou vide | refaire 4a |
| « interdit » | le secret ne contient pas l'identifiant du compte connecté (souvent : celui du réel) | corriger la valeur (4a) ; si rien ne change, redéployer (4b) |
| « Connecte-toi au cloud ClimPilot… » | pas connecté dans la copie d'essai | se connecter |

### 2.3 Geste 5 — le bac à sable depuis la copie d'essai (≈ 5 min)
0. **Avant tout, deux vérifications** :
   - **vérifie que le projet ouvert dans Supabase est ClimPilot-TEST** (nom en haut à gauche, et la référence du projet dans l'adresse) : c'est là que tu feras le contrôle de l'étape 4 ;
   - **vérifie que la copie d'essai pointe vers TEST** : dans le navigateur, ouvre l'adresse de ta copie d'essai suivie de `/essai-config.js`. La ligne `url` doit commencer par `https://<référence>.supabase.co`, avec **la même référence** que dans l'adresse du tableau de bord de ClimPilot-TEST. Une autre référence : STOP, ne connecte rien. (La copie refuse déjà de démarrer si elle pointe vers le réel : c'est une 2e vérification, voulue.)
1. Copie d'essai (bandeau rouge « VERSION D'ESSAI »), connectée au cloud avec le compte de TEST › **⚡ Facture électronique**.
2. Colle le `client_id` et le `client_secret` de ton compte **bac à sable** SUPER PDP › « Connecter ».
3. Attendu : **« 🧪 Connecté — compte de TEST »**, le nom de la société de test, la ligne « Bac à sable : … ».
   - « Enregistrement des identifiants impossible : … » : le geste 3 manque ou n'avait pas 15 « OK » → le refaire, puis « Connecter » de nouveau.
   - « ✅ Connecté — compte réel », ou une ligne « Type de compte annoncé par la plateforme : « … » » : **STOP**, ne rien envoyer, « Déconnecter », transmets la valeur affichée.
   - un refus de la plateforme (identifiants) : vérifie les deux codes dans ton espace SUPER PDP de test.
4. Contrôle en **lecture seule**, TEST › SQL Editor :
   `select env, company->>'env_brut' as env_brut, updated_at from public.climpilot_pdp;`
   Attendu : **1 ligne**, `sandbox`, `sandbox`, la date et l'heure de l'étape 2. Autre valeur : STOP, transmettre. (Point L3 de la liste du 01/06/2027, `docs/MISSION-FACT.md` § 4.1.)
5. Ta copie d'essai doit contenir le `next-superpdp.js` de `main` (règle « bac à sable seulement si `sandbox` », P6+, 03/11/2026). Si elle a été construite avant, la faire reconstruire (`tools/essai/construire-copie-essai.sh`) : **probable** que le résultat attendu soit le même, la plateforme annonçant `sandbox`.

### 2.4 Facultatif — lecture seule sur le réel (≈ 2 min)
supabase.com › projet **réel** › SQL Editor › coller tout `tests/supabase-test/8-REEL-pdp-lecture.sql` › Run. Attendu : **15 lignes, 14 « OK » et le n° 8 « À REVOIR »** (mêmes contrôles que § 2.1). Le n° 8 est l'écart **connu** de ta décision du 04/12 : sur le réel, l'appli connectée garde des droits inutiles sur la table (REFERENCES, TRIGGER, MAINTAIN), à retirer avec FACT-A (§ 11). Toute autre ligne « À REVOIR » : transmets le tableau. Tout le script est dans **une transaction en lecture seule** ouverte dès sa 1re ligne (`begin read only` … `commit`) : une écriture serait refusée par la base. Il s'arrête (« STOP ») s'il voit le marqueur de TEST. Il ne lit ni ligne de la table ni coffre.

## 3. Tests : rouge, puis vert

### 3.1 Le test (`tests/sql/test_pdp_identifiants.py`, PostgreSQL 16 local, marqueur `climpilot-test`) — 31 contrôles pytest
Base neuve à chaque test : Supabase imité **avec un coffre minimal** + base actuelle + toutes les migrations du dépôt.
- Verrous du script TEST : sans marqueur → STOP, rien créé (01) ; coffre absent → STOP, rien créé (02) ; autre rôle que `postgres` → STOP, rien créé (03).
- Script joué deux fois : 15 « OK » à chaque fois, aucune ligne écrite, coffre inchangé, la 2e fois ne change rien (photo du catalogue identique) (04) ; rejoué après une connexion : la ligne et la valeur restent (05).
- Copie conforme : colonnes, clés, protection par compte, règle, propriétaire, empreintes des trois fonctions et droits = relevé du réel du 18/11 (06) ; les trois fonctions de `supabase/schema.sql` = relevé du réel (07).
- Droits : `anon` et `authenticated` ne peuvent appeler aucune des trois fonctions (refus de la base), `service_role` oui (08) ; table : chacun lit sa propre ligne, aucune écriture hors `service_role`, rien pour le visiteur, coffre inaccessible à l'appli (09).
- Enregistrer / relire / remplacer / effacer un identifiant (valeurs fictives) : la table ne garde que la référence du coffre ; une 2e connexion garde la même place dans le coffre ; effacer retire la ligne **et** la valeur ; l'autre compte n'est pas touché (10).
- Retour arrière : refus si la table n'est pas vide, rien retiré (11) ; table vide → 4 « OK », rejouable, puis réinstallation possible (12) ; sans marqueur → STOP (13).
- Script du réel : 15 « OK », rien modifié, lecture seule effective (une écriture ajoutée à la suite est refusée par la base) (14) ; marqueur présent → STOP (15) ; mêmes contrôles, mot pour mot, que le script TEST (16).
- Les contrôles savent dire « À REVOIR » : base sans les objets → 14 « À REVOIR » (le coffre, lui, « OK ») (17) ; 13 dégâts un par un (fonction absente, droit donné à `authenticated` ou `public`, droit retiré à `service_role`, écriture donnée à l'appli, lecture donnée au visiteur, protection retirée, 2e règle, colonne changée, lien au compte retiré, corps de fonction changé, coffre absent) → chacun allume exactement sa ligne (18).
- Garde P6 : après le script, aucun droit pour le visiteur non connecté sur aucun objet de `public` (19).
- `tests/sql/00_supabase_emul.sql` : **ajout seulement** (44 lignes en fin de fichier, 0 retirée) : coffre imité, mêmes noms et signatures que Supabase, droits `service_role` seulement, **aucun chiffrement** (texte encodé, pour voir qu'il n'est pas rangé tel quel).

### 3.2 Rouge sur `main` (certain, journal hors dépôt)
- Scripts absents, imitation de `main` (sans coffre) : **31 échecs / 31**.
- Scripts absents, imitation avec le coffre : **30 échecs, 1 réussi** (le 07, qui compare `supabase/schema.sql` au réel : il ne dépend pas des scripts).

### 3.3 Vert (certain)
- `pytest tests/sql/test_pdp_identifiants.py` : **31 / 31**.
- Mutations des scripts (copies hors dépôt, restaurées) : chaque verrou neutralisé (`if false`) fait échouer **exactement son test** (marqueur TEST → 01, rôle → 03, coffre → 02, marqueur du retour → 13, refus « pas vide » → 11, marqueur du réel → 15) ; retirer une ligne de droits (fonction laissée ouverte, écriture laissée à l'appli, table ouverte au visiteur, protection retirée) → 25 échecs ; retirer « lecture seule » du script du réel → 1 échec (14). Retirer un `grant … to service_role` ne change rien (les droits par défaut de Supabase le donnent déjà) : ligne gardée par prudence.

## 4. Batterie, faketime, CI

### 4.1 Tests SQL complets (certain)
`pytest tests/sql` : **97 / 97** (66 existants + 31 nouveaux), dont `test_p6_14` et `test_p6_15` verts. `faketime` sur `tests/sql` : samedi 21/11/2026 **97 / 97**, dimanche 22/11/2026 **97 / 97**, 05/01/2027 **97 / 97**. Aucun nouveau test ne lit une date.

### 4.2 Batterie complète (un passage, `bash tests/run-all.sh`, isolation du noyau active) — certain
- Arbre testé : celui de `d93d48a` (le passage a commencé sur `159e9fa` + ce compte rendu non encore suivi ; seuls des documents diffèrent).
- Verdict : **ÉCHEC — 1 637 réussis, 1 échoué, 0 SKIP, 5 non bloquants** (les 5 « À TRANCHER » connus de la suite Y, inchangés).
- **Étape `sql` : 97 / 0** (la seule étape que FACT-0 devait faire bouger : 66 → 97). Toutes les autres étapes : mêmes comptes que `main` (A 14, B 54 … AB 86, fonctions serveur 10 / 20 / 30 / 18 / 12), sauf la suite Q.
- **Suite Q** (recette deux appareils, navigateur) : 58 / 1, « Écritures pendant une synchro — essai interrompu — page.evaluate: Execution context was destroyed, most likely because of a navigation ». FACT-0 ne touche aucun fichier que cette suite lit (seulement `tests/sql/` et `tests/supabase-test/`). **Relancée seule** (`CP_SUITES=suiteQ-recette`, code 3 = passage partiel, normal) : **64 / 0**. Classement : instabilité de minutage du test (probable), pas un effet de FACT-0 (certain : aucun fichier commun).

### 4.3 CI et demande de fusion
Demande de fusion **en brouillon** : [gablry8/cp-gl2607#28](https://github.com/gablry8/cp-gl2607/pull/28).
- `159e9fa` (runs 223 et 224) : **annulés** par le push suivant (réglage « cancel-in-progress » du workflow), sans résultat.
- `d93d48a`, événement « demande de fusion » (run 226) : **ÉCHEC — 1 seul contrôle en cause, suite AE (AE5, 2 contrôles)** : « le PC « ancienne version » … renvoie O « accepté » » et « le téléphone (P3) reçoit O « accepté » : il le remet « annulé » … ». **Étape `sql` : 97 / 0.** Isolation du noyau absente sur le runner (2 SKIP connus, comme `main`). AE est une suite navigateur deux appareils, à bornes de minutage (déjà desserrées une fois, `docs/P3-COMPTE-RENDU.md` l. 88) ; FACT-0 ne touche aucun fichier qu'elle lit ; en local, AE 26 / 0. Classement : instabilité du runner (probable). `tests/*.mjs` est hors de mon périmètre : je n'y touche pas.
- `d93d48a`, événement « push » (run 225) : annulé par le push de ce commit-ci.
- **Tête finale** (ce commit) : résultat des deux événements sur la page de #28 et dans le message de fin de session ; s'il reste rouge pour une suite navigateur que FACT-0 ne touche pas, c'est à toi de juger (relance du passage depuis la page des Actions, ou fusion après lecture du rapport).

## 5. Fichiers et branches ouvertes

### 5.1 `git diff --stat origin/main` (tests et scripts, commit `159e9fa` ; plus ce compte rendu) — **périmètre : cinq fichiers ajoutés et un fichier de test complété** (`tests/sql/00_supabase_emul.sql`, ajout en fin de fichier) ; état après FACT-0-bis : § 10.6
```
 tests/sql/00_supabase_emul.sql               |  44 +++
 tests/sql/test_pdp_identifiants.py           | 468 +++++++++++++++++++++++++++
 tests/supabase-test/8-REEL-pdp-lecture.sql   |  90 ++++++
 tests/supabase-test/8-pdp-TEST.sql           | 197 +++++++++++
 tests/supabase-test/8-pdp-retour-arriere.sql |  48 +++
 5 files changed, 847 insertions(+)
```
Aucune ligne retirée. Aucun fichier de la liste interdite (appli, `sw.js`, `supabase/`, `tests/run-all.sh`, `tests/*.mjs`, `tests/LISEZMOI.md`, `.github/`, `CLAUDE.md`, file des missions, essais TEST…). Numéro 8 : libre sur toutes les branches au moment du push (le 7 est pris par PREUVE-SIGNATURE).

### 5.2 Conflits avec les branches ouvertes (certain)
`git merge-tree --write-tree HEAD <branche>` (tête `159e9fa`) : **aucun conflit** avec `origin/correctif/compte`, `origin/outillage/environnement-4` et `origin/correctif/preuve-signature`. Tests SQL rejoués sur chacun des trois arbres fusionnés : COMPTE **97 / 97**, ENVIRONNEMENT-4 **97 / 97**, PREUVE-SIGNATURE **124 / 124** (97 + ses 27). Le nouveau test ne bouge pas quand une autre branche ajoute une migration.

## 6. Retour arrière
- **TEST** : `tests/supabase-test/8-pdp-retour-arriere.sql` (verrou par marqueur) retire les trois fonctions et la table, **seulement si la table est vide**, dans **une seule transaction** où la table est verrouillée **avant** le comptage et jusqu'à la fin des suppressions (FACT-0-bis) : aucune connexion ne peut s'enregistrer entre les deux ; sinon STOP (la valeur rangée dans le coffre resterait sans rien pour la retrouver). Pour vider : copie d'essai › Facture électronique › « Déconnecter » (efface la ligne et la valeur du coffre). Attendu : 4 « OK » ; rejouable. La fonction `superpdp` déployée et le secret se retirent dans Edge Functions (gestes à l'inverse du § 2.2).
- **Réel** : rien à retirer (rien n'y est installé ; le script du réel ne fait que lire).
- **Dépôt** : fusionner ou non cette branche ne change rien à l'appli.

## 7. Ce qui n'a pas pu être vérifié
- Le script sur le **vrai** projet TEST (PostgreSQL 17, rôles réels) : seulement sur PostgreSQL 16 local avec un coffre imité. **Probable** qu'il passe : mêmes signatures du coffre, mêmes droits par défaut, empreintes des fonctions identiques entre le réel (17) et le banc (16) — lu et exécuté. Ton geste 3 le dira.
- Le verrou « le rôle postgres ne peut pas se servir du coffre » : sur le banc, `postgres` est super-utilisateur, ce cas ne se provoque pas (lu sur TEST et le réel : `postgres` peut s'en servir).
- Le déploiement de `superpdp` sur TEST, le secret et la connexion au bac à sable : tes gestes 4 et 5 (aucun déploiement ni écriture en ligne de ma part).
- La valeur exacte de `env` annoncée par SUPER PDP : le contrôle du geste 5.4 la donne.

## 8. Lignes à ajouter (fichiers non touchés, interdit ici)

**`docs/FILE-DES-MISSIONS.md`**, tableau « Outillage » :
| FACT-0 : de quoi installer la fonction `superpdp` sur TEST (table `climpilot_pdp`, trois fonctions, retour arrière, lecture du réel) | `outillage/fact-pdp-test` | **fait le 18/11** (Opus 5.5), demande de fusion en brouillon ; tests SQL 97 / 0 (31 nouveaux, rouges sur `main` 31 / 31) ; batterie et CI : `docs/FACT-0-COMPTE-RENDU.md` § 4 | relecture par Fable 5.1 (`relecture-p10`) ; fusion ; gestes 3 à 5 (§ 2 du compte rendu) | Fable puis Gab |

**`docs/ESSAIS-SUPABASE-TEST.md`**, section « Pas encore essayé » :
- **FACT-0 (18/11/2026)** : script `tests/supabase-test/8-pdp-TEST.sql` à coller (verrou par marqueur, coffre vérifié avant tout, 15 « OK ») ; retour arrière `8-pdp-retour-arriere.sql` (refusé tant qu'une connexion est enregistrée) ; lecture du réel `8-REEL-pdp-lecture.sql` (lecture seule, 15 « OK »). Lecture seule du 18/11 : sur TEST, table et trois fonctions absentes, coffre présent ; sur le réel, conformes au dépôt. Vérifié hors ligne seulement (PostgreSQL 16 local, coffre imité, 31 tests). Ensuite : secret `ALLOWED_USER_IDS`, fonction `superpdp` sur TEST, bac à sable reconnecté (`docs/FACT-0-COMPTE-RENDU.md` § 2).

## 9. Relecture (règle 12) : fichiers à relire
1. `tests/supabase-test/8-pdp-TEST.sql`
2. `tests/supabase-test/8-pdp-retour-arriere.sql`
3. `tests/supabase-test/8-REEL-pdp-lecture.sql`
4. `tests/sql/test_pdp_identifiants.py`
5. `tests/sql/00_supabase_emul.sql` (bloc ajouté en fin de fichier ; inchangé par FACT-0-bis)
6. ce compte rendu (et la copie du Project, quand elle sera faite)

FACT-0-bis : relecture **courte** possible sur les fichiers 1 à 4 et 6 (le § 10 donne ce qui a changé et pourquoi).

## 10. FACT-0-bis (04/12/2026) : corrections de la relecture de FACT-0

> Exécutant : Claude (Opus 5.5), session Claude Code, branche **`outillage/fact-pdp-test`** (demande de fusion #28, **toujours en brouillon**), partie de `c9d11bc`. Tests, scripts SQL et compte rendu **seulement** : aucun fichier de l'appli, aucune fonction, aucune migration, rien déployé, **rien écrit sur Supabase** (ni réel ni TEST ; aucune lecture en ligne non plus). Les trois fonctions `pdp_cred_*` **ne changent pas** : empreintes des contrôles 10 à 12 identiques (`c4dc578e…`, `7e4e584b…`, `e3a97fd4…`).
> Décision prise en cours de mission (question posée à Gab, réponse « TEST plus strict ») : contrôle 8 étendu à TRIGGER et MAINTAIN, l'appli connectée ne garde que la lecture sur TEST ; le script du réel affiche donc le n° 8 « À REVOIR » (écart connu, § 11).
> **Pas d'outil Projects dans cette session** : la copie `claude/ClimPilot-FACT-0-compte-rendu.md` n'est pas mise à jour ; le texte complet est dans le message de fin de session.

### 10.1 Ce qui a changé (certain : lu et exécuté)
1. **Retour arrière** (`8-pdp-retour-arriere.sql`) : une transaction explicite (`begin` … `commit`) ; la table est verrouillée (`lock … in access exclusive mode`) **avant** le comptage et le reste jusqu'au `commit`, après les suppressions. Une connexion en cours d'enregistrement est attendue puis comptée (→ STOP) ; une connexion qui arrive pendant le retour arrière attend, puis échoue (la table n'existe plus) sans rien laisser dans le coffre. Le tableau des 4 contrôles s'affiche après le `commit`.
2. **Coffre** (précontrôle et contrôle n° 1 du script TEST, n° 1 du script du réel) : tous les droits que les trois fonctions utilisent vraiment pour `postgres` (usage du schéma, les deux fonctions du coffre, lecture de `vault.secrets.id` et effacement, lecture de `id` et de `decrypted_secret` dans `vault.decrypted_secrets`) ; et **aucun** droit, table entière ou colonne, pour `anon` et `authenticated` sur `vault.secrets` et `vault.decrypted_secrets` (MAINTAIN compris en PostgreSQL 17).
3. **Droits** : contrôles 7 et 8 étendus aux droits colonne par colonne (`has_any_column_privilege`), à TRIGGER et REFERENCES, et à MAINTAIN quand la version le connaît (≥ 17, lu dans `server_version_num`) ; le 7 regarde aussi les droits donnés à `public` sur une colonne. Le script TEST retire **tous** les droits de l'appli connectée puis lui redonne la seule lecture (décision du 04/12). Contrôle 14 : liste attendue — seuls le propriétaire et `service_role` ont EXECUTE sur les trois fonctions (tout autre rôle, ou `public`, → « À REVOIR »).
4. **Script TEST** : précontrôles d'abord, **avant** la transaction (ils ne modifient rien ; placés avant pour qu'un refus, le cas le plus fréquent, ne laisse pas la session en « transaction annulée »), dont le **refus** d'une table ou d'une fonction déjà présente avec un autre propriétaire ou une autre définition (colonnes, clés, empreinte) : STOP qui nomme les objets. Puis **une seule transaction** : table, droits, fonctions, et les 15 vérifications ; si une seule n'est pas « OK », **tout est annulé** et le STOP liste les contrôles en échec (numéro et libellé). Le tableau s'affiche après le `commit`. **Rejeu sur une installation conforme : toujours 15 « OK »** (testé).
5. **Script du réel** : tout le script dans `begin read only;` … `commit;` (1re instruction) ; il ne lit toujours ni ligne de la table ni coffre. Le tableau s'affiche après le `commit` en relisant le résultat rangé pour la session (réglage `climpilot.pdp_controles`, sans écriture).
6. **Compte rendu** : vérification du projet ouvert avant les gestes 4a, 4b et 5 ; vérification que la copie d'essai pointe vers TEST avant le geste 5 ; périmètre corrigé (§ 5.1) ; § 11 « Reporté à FACT-A ».

Pourquoi le tableau s'affiche **après** le `commit` : le SQL Editor n'affiche que le résultat de la **dernière** instruction (**probable** : comportement de PostgreSQL pour un envoi de plusieurs instructions, confirmé par des retours d'utilisateurs de Supabase ; pas de documentation officielle trouvée). Un `commit` en dernier aurait affiché « Success. No rows returned ». Les tests imitent l'éditeur : seul le résultat de la dernière instruction compte.

**Nombre de « OK » attendus** : `8-pdp-TEST.sql` **15 « OK »** (inchangé, une colonne `n` en plus) ; `8-pdp-retour-arriere.sql` **4 « OK »** (inchangé) ; `8-REEL-pdp-lecture.sql` **14 « OK » + n° 8 « À REVOIR »** (écart connu).

### 10.2 Rouge sur les scripts de FACT-0 (certain ; journaux hors dépôt, dossier de travail de la session)
- Nouveau fichier de tests joué contre les scripts de `c9d11bc` : **40 échecs / 54**.
- Le test à deux sessions (20) échoue **sur le défaut visé** : « ligne supprimée et valeur restée dans le coffre » (1 valeur orpheline). Le 21 (écriture pendant le retour arrière) échoue faute de transaction explicite.
- Refus des objets déjà présents (23, 4 cas), annulation sur contrôle en échec (25), coffre ouvert à l'appli (26) : « DID NOT RAISE » (l'ancien script installait quand même ; il **remplaçait** même en silence une fonction de corps différent).
- Anciens contrôles face aux 11 nouveaux dégâts du test 18 (script à part, hors dépôt) : **10 sur 11 passaient inaperçus** (tout « OK ») — coffre ouvert à `authenticated` ou à `anon` (table ou colonne), lecture d'une colonne par `anon`, REFERENCES d'une colonne donné à `public`, écriture d'une colonne, TRIGGER ou REFERENCES pour `authenticated`, EXECUTE donné à un autre rôle. Le 11e (TRIGGER pour `anon`) était déjà vu : gardé comme non-régression.
- Script du réel : l'écriture ajoutée avant le `commit` n'est pas testable (pas de `commit`) → échec.

### 10.3 Vert (certain)
- `tests/sql/test_pdp_identifiants.py` : **54 / 54** (31 avant, **23 nouveaux** : 14b, 11 cas de plus au 18, 20 à 27 dont 4 cas au 23). Tests à deux sessions rejoués 15 fois : 15 / 15 verts (aucune attente fixe : sondage court de `pg_stat_activity`).
- Mutations (copies restaurées, comparées) : verrou du retour arrière retiré → 20 et 22 échouent ; `begin` retiré → 21 et 22 ; refus des objets déjà présents neutralisé → 23 (4 cas) ; annulation sur contrôle en échec neutralisée → 25 ; précontrôle « coffre fermé » affaibli → 26 (après un test resserré : sans cela, le contrôle n° 1 annulait déjà tout, mais le test ne distinguait pas les deux barrières) ; droits de l'appli non retirés → 42 échecs (le contrôle 8 échoue, tout est annulé, l'installation manque partout) ; `begin read only` remplacé par `begin` → 14.
- Les deux scripts ont **exactement** le même bloc de 15 contrôles (test 16, entre les repères « VÉRIFICATIONS » et « FIN DES VÉRIFICATIONS »).

### 10.4 Tests SQL complets et faketime (certain)
`pytest tests/sql` : **120 / 120** (97 + 23). `faketime` : samedi 12/12/2026 **120 / 120**, dimanche 13/12/2026 **120 / 120**, 05/01/2027 **120 / 120**. Aucun nouveau test ne lit la date.

### 10.5 Batterie complète et CI
- **Batterie complète en session** (un passage, `bash tests/run-all.sh`, isolation du noyau active) — certain : **COMPLET, RÉUSSI — 1 666 réussis, 0 échoué, 0 SKIP, 5 non bloquants** (les 5 « À TRANCHER » connus de la suite Y, inchangés), code 0. **Étape `sql` : 120 / 0** (97 → 120, la seule étape que FACT-0-bis devait faire bouger). Suite Q : 64 / 0. Rapport daté par le script : commit `73ca49d`, arbre propre (le passage a commencé sur `c9d11bc` + les modifications non encore suivies ; seul ce compte rendu a changé ensuite).
- **CI de `73ca49d`** — certain :
  - événement « push » (run 229) : **vert** — COMPLET, RÉUSSI, 1 662 réussis, 0 échoué, 2 SKIP connus (isolation du noyau absente sur le runner, comme `main`), 5 non bloquants ; `sql` 120 / 0 ;
  - événement « demande de fusion » (run 230) : **ÉCHEC, 1 seul contrôle** — suite Q (recette deux appareils, navigateur) : « Filtre et recherche touchés sur le PC (Interventions) : la mise à jour du téléphone arrive quand même, même écran » (63 / 1) ; `sql` 120 / 0. FACT-0-bis ne touche aucun fichier que la suite Q lit (seulement `tests/sql/`, `tests/supabase-test/`, `docs/`) ; le même commit passe Q sur l'autre événement (64 / 0) et en local (64 / 0). Classement : instabilité de minutage de la suite Q sur le runner (**probable**), pas un effet de FACT-0-bis (**certain** : aucun fichier commun). `tests/*.mjs` est hors périmètre : je n'y touche pas.
- **Tête finale** (ce commit, compte rendu seulement) : résultat des deux événements dans le message de fin de session et sur la page de #28.

### 10.6 Fichiers et conflits (certain)
`git diff --stat c9d11bc` (FACT-0-bis) : 5 fichiers, tous dans la liste autorisée — les trois scripts n° 8, `tests/sql/test_pdp_identifiants.py` et ce compte rendu. `tests/sql/00_supabase_emul.sql` et `tests/sql/conftest.py` : **inchangés** (aucune réécriture du banc).
```
 tests/sql/test_pdp_identifiants.py           | 280 ++++++++++++++++++++++++---
 tests/supabase-test/8-REEL-pdp-lecture.sql   | 182 ++++++++++-------
 tests/supabase-test/8-pdp-TEST.sql           | 260 +++++++++++++++++--------
 tests/supabase-test/8-pdp-retour-arriere.sql |  24 ++-
 (+ docs/FACT-0-COMPTE-RENDU.md)
```
Toute la branche contre `origin/main` : cinq fichiers ajoutés (`docs/FACT-0-COMPTE-RENDU.md`, les trois scripts n° 8, `tests/sql/test_pdp_identifiants.py`) et un fichier de test complété (`tests/sql/00_supabase_emul.sql`, 44 lignes ajoutées en fin de fichier, 0 retirée) ; 0 ligne retirée de `main`.
`git merge-tree --write-tree` (tête `ff24f4c`) : **aucun conflit** avec `origin/correctif/compte` (`037f339`), `origin/outillage/environnement-4` (`441c02f`) et `origin/correctif/preuve-signature` (`96c12f4`). Tests SQL rejoués sur chacun des trois arbres fusionnés : COMPTE **120 / 120**, ENVIRONNEMENT-4 **120 / 120**, PREUVE-SIGNATURE **147 / 147** (120 + ses 27).

### 10.7 Ce qui n'a pas pu être vérifié
- Rien n'a été joué sur le vrai projet TEST ni sur le réel (PostgreSQL 17, rôles réels) : seulement PostgreSQL 16 local, coffre imité. Ton geste 3 le dira.
- **MAINTAIN** : PostgreSQL 16 ne le connaît pas ; la branche « ≥ 17 » des contrôles n'est **pas exécutée** sur le banc (**probable** qu'elle marche : même fonction `has_table_privilege`, droit documenté en 17).
- Les droits de `postgres` sur le coffre (précontrôle et contrôle n° 1) : sur le banc, `postgres` est super-utilisateur, le refus ne se provoque pas. Il faudrait un vrai rôle non super-utilisateur dans le banc : réécriture du banc, **non faite** (consigne).
- Sur le vrai Supabase, un droit colonne par colonne d'`anon` ou d'`authenticated` sur le coffre n'a jamais été relu (FACT-0 n'a lu que les droits de table) : **probable** qu'il n'y en ait pas ; s'il y en avait, le geste 3 s'arrêterait (STOP « coffre … pas fermé »), voulu.
- Après un STOP dans une transaction, PostgreSQL laisse la session « transaction annulée » (vu sur le banc). Si le SQL Editor réutilise la même connexion, la requête suivante peut afficher « current transaction is aborted » : `rollback;` seul la referme (**hypothèse** sur le comportement de l'éditeur, consigne écrite aux § 2.1 et en tête des scripts).
- L'affichage du **dernier** résultat seulement par le SQL Editor : **probable** (§ 10.1), non vu dans l'éditeur.
- Le réglage de session `climpilot.pdp_controles` (réglage personnalisé, accepté par PostgreSQL sans droit particulier) : **probable** qu'il soit accepté par Supabase ; sinon les scripts s'arrêtent avec une erreur, sans rien modifier.

## 11. Reporté à FACT-A (deux bases)
- **Retirer le droit de lecture directe de `climpilot_pdp` par `authenticated`** (et, sur le réel, les droits inutiles REFERENCES, TRIGGER, MAINTAIN : contrôle 8 « À REVOIR » sur le réel en attendant). L'appli ne lit pas cette table : la fonction serveur la lit (avec `service_role`) et masque le `client_id`. La règle « lecture si propriétaire » partirait avec. Changement de droits sur les deux bases : migration, donc mission à part.
- **Faire refuser par `superpdp`, sur TEST, un compte dont l'environnement n'est pas le bac à sable, AVANT tout enregistrement** (aujourd'hui, le contrôle se fait par les messages de l'appli et le contrôle en lecture du geste 5.4 ; la fonction serveur n'est pas modifiée ici).

