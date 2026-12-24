# ClimPilot — Mission CORRECTIF-FLUIDES : compte rendu

> Rédigé le 24/12/2026 par Claude, **exécutant**. Accords écrits de Gab : G1 à G8 du 23/12/2026.
> **Pas d'outil Projects dans cette session** : la copie dans le Project n'est pas faite. La mission n'en dépendait pas.
> Tout est **sur une branche** : `correctif/fluides`, demande de fusion [#35](https://github.com/gablry8/cp-gl2607/pull/35) en brouillon. Rien en ligne (main), rien sur TEST, aucune base lue ni écrite.

## Ce que Gab décide / fait (dans l'ordre)
1. **Relecture** par l'autre modèle (`relecture-p10`), ton essai (§ 8), puis ta fusion et F5 sur chaque appareil.
2. **Tes fiches déjà enregistrées ne sont pas réécrites.** Si tu as supprimé un détecteur, puis rouvert et réenregistré une fiche : vérifie le détecteur (cadre 5). Pareil pour un fluide devenu vide.
3. **Début janvier 2027** : regarde si un nouveau Cerfa ou un décret est sorti. Rien trouvé au 24/12, mais je n'ai pas pu ouvrir les pages officielles (§ 1).
4. **À décider** : « Mise en service » avec du fluide récupéré est refusé en mode guidé, mais accepté en « Tout afficher », où la case se voit. Je conseille de garder.
5. **À décider plus tard** : le code UN tapé pour le fluide « Autre » est reproposé pour tous les « Autre ». Non corrigé (§ 7).
6. **Blocages voulus**, pas des pannes : pas de réponse au contrôle ; « non réalisé » sur une fiche de contrôle ; recharge sur fuite non réparée sans observation ; quantité cachée par la nature.
7. Lance les prochaines sessions sur l'environnement « Climpilot » : celle-ci tournait sur « Default », tout était à réinstaller.

---

## 1. Règles relues (consultées le 24/12/2026)
**Lues par des extraits de recherche** : EUR-Lex, Légifrance et AIDA ne s'ouvrent pas depuis cette session. Les textes affichés restent donc **neutres** : « usage réglementé, vérifie avant de charger », sans article ni date.

| Règle | Ce que disent les extraits | Source | Niveau | Dans l'appli |
|---|---|---|---|---|
| Contrôle d'étanchéité | HFC : dès **5 t éq. CO₂**. Équipement hermétique étiqueté : sous 10 t, dispensé. HFO : dès 1 kg | règlement (UE) 2024/573, art. 5 | probable | seuils et textes déjà présents dans les contrats d'entretien, non modifiés |
| Fluide vierge à PRP élevé | PRP **≥ 2 500** interdit pour l'entretien : réfrigération depuis le 01/01/2025, climatisation et pompes à chaleur depuis le 01/01/2026. Exception pour le régénéré et le recyclé (jusqu'en 2030 ; 2032 pour la climatisation) | même règlement, art. 13 | probable | seuil 2 500, alerte à confirmer. Pas de différence réfrigération / climatisation |
| Recharge d'un équipement qui fuit | interdite si le défaut d'étanchéité est identifié. Exception : climatisation automobile (art. R543-90) | code de l'environnement, art. R543-89 | probable | refus sans observation, puis confirmation |
| Nouveau Cerfa ou décret au 01/01/2027 | toujours 15497\*04. Un projet de décret a été en consultation à l'été 2026 ; **publication non trouvée** | formulaires.service-public.gouv.fr, consultations du ministère | non trouvé, à revérifier | pas d'arrêt de la mission |

## 2. Lot 1 — la fiche garde son détecteur
- **Constat (certain, exécuté)** : la fiche retenait la **position** du détecteur dans ta liste. Supprimer le premier faisait passer la fiche au suivant, avec la date de l'ancien.
- **Rouge** : 21 échecs sur 30 (témoins compris). **Vert** : 30 / 0.
- **Correction** : le détecteur est retrouvé par son numéro et son modèle. Supprimé de ta liste, il reste affiché, « (enregistré sur la fiche) ». « Aucun » l'enlève vraiment.
- Le détecteur par défaut n'est proposé que si un contrôle est fait, et il suit son détecteur après une suppression.
- **Trouvé en chemin, corrigé** : la corbeille d'un détecteur pouvait supprimer la mauvaise ligne si une ligne au-dessus était vide.

## 3. Lot 2 — contrôle d'étanchéité et PRP
- **Constat (certain)** : « Non requis (charge < seuil) » était coché d'office. Rien ne comparait la charge au seuil.
- **Rouge** : 28 échecs. **Vert** : 0.
- **Correction** : plus de réponse par défaut, elle est obligatoire. Nouveau libellé « Non réalisé lors de cette intervention », aussi au registre et dans le CSV, à l'affichage seulement.
- « Non réalisé » sur une nature « Contrôle d'étanchéité » : refusé. Au-dessus du seuil calculé : alerte, par exemple 6,26 t pour 3 kg de R410A. PRP ou charge absents : « calcul impossible ».
- En « Tout afficher », l'alerte est dans la barre des boutons, qui reste collée en bas sur téléphone : ailleurs, on pouvait enregistrer sans la voir.
- **PRP** : changer de fluide vide le PRP et les t éq. CO₂, par la liste, le parc, une référence connue ou la plaque. Un PRP fourni avec le nouveau fluide reste.
- **Trouvé en chemin, corrigé** : la mémoire des références gardait le PRP de l'ancien fluide. Et un enregistrement refusé (client vide) écrivait quand même une partie de la fiche.

## 4. Lot 3 — fluide vierge à PRP élevé
- **Constat (certain)** : aucune alerte sur du R404A vierge en dépannage, y compris après une dictée.
- **Rouge** : 8 échecs. **Vert** : 0.
- **Correction** : question à confirmer, dans les deux modes. « Annuler » ramène à la fiche, rien n'est enregistré. Pas d'alerte pour du régénéré, du R32, une mise en service ou un assemblage.
- PRP absent : seul le nom R404A alerte. **Un R507A ou un R422D sans PRP saisi ne déclenche rien** : c'est la limite de « pas de table de PRP ».

## 5. Lot 4 — recharge avec une fuite non réparée
- **Constat (certain)** : simple remarque en mode guidé, rien en « Tout afficher ».
- **Rouge** : 10 échecs. **Vert** : 0.
- **Correction** : refus tant que les observations sont vides, puis question à confirmer. Une ancienne fiche dans ce cas s'ouvre ; le refus vient au réenregistrement.

## 6. Lot 5 — code UN, quantités cachées, fluide hors liste
- **Rouge** : 17 échecs. **Vert** : 0.
- **Code UN** : le code proposé suit le fluide. Seul un code que tu tapes est retenu, après un enregistrement accepté. Avant, le code du R32 était appris pour le R404A.
- **Quantités cachées** (mode guidé) : 0,9 kg récupéré puis « Mise en service » s'enregistrait en silence, avec « Récupéré : non » à l'écran. Maintenant : refus avec message, rien d'effacé.
- **Fluide hors liste** : une fiche en R407F rouverte puis enregistrée **perdait son fluide**. Il est maintenant ajouté à la liste.

## 7. Trouvé, non corrigé
- **Pour AF3 (certain, lu dans le code)** : une fiche signée se réimprime avec tes Paramètres **d'aujourd'hui** (nom, SIRET, attestation), sous l'empreinte du document signé.
- **Pour AF3 (certain, lu dans le code)** : une fiche modifiée après l'envoi du lien reçoit quand même la signature du détenteur.
- **Code UN du fluide « Autre »** : un seul code retenu pour tous les fluides rangés dans « Autre ».

## 8. Ton essai (≈ 10 min, sur la copie d'essai)
Prépare dans Fluides › « Mon matériel fluides » trois détecteurs : AAA n° 111, BBB n° 222, CCC n° 333, dates différentes.
1. **Détecteur.** Nouvelle fiche, contrôle « Réalisé — pas de fuite », détecteur BBB, enregistre. Supprime AAA dans ton matériel. Rouvre la fiche, enregistre, imprime. Attendu : cadre 5, BBB n° 222, sa date.
2. **« Aucun ».** Rouvre la fiche, choisis « aucun / non utilisé », enregistre, imprime. Attendu : cadre 5 « — ».
3. **Contrôle obligatoire.** Nouvelle fiche R410A, 3 kg, PRP 2088, sans répondre au contrôle. Enregistre. Attendu : refus, message rouge.
4. **Seuil.** Même fiche, « Non réalisé lors de cette intervention ». Attendu : alerte avec 6,26 t ; l'enregistrement passe.
5. **Nature.** Nature « Contrôle d'étanchéité périodique » avec « Non réalisé ». Attendu : refus.
6. **PRP.** Fluide R32, PRP 675, puis change pour R404A. Attendu : PRP et t éq. CO₂ vides.
7. **Fluide vierge.** R404A, 5 kg, PRP 3922, nature dépannage, contrôle fait, 2 kg vierge. Enregistre, puis « Annuler ». Attendu : une question, et tu reviens sur la fiche, rien d'enregistré.
8. **Fuite.** Contrôle « Fuite détectée NON réparée », 0,5 kg chargé, observations vides. Attendu : refus. Écris une observation : une question, puis l'enregistrement.
9. **Quantité cachée.** Mode guidé, dépannage, « récupéré : oui », 0,9 kg, puis nature « Mise en service ». Enregistre. Attendu : refus qui cite 0,9 kg.
10. **Registre.** Regarde une ancienne fiche « Non requis ». Attendu : « Non réalisé lors de cette intervention », le reste identique.

Refais les étapes 3, 4, 7 et 8 après avoir touché « Tout afficher » : même résultat attendu.

## 9. Preuves
| Contrôle | Résultat |
|---|---|
| Suite AJ, code de `main` (`b4d1279`) | **30 réussis, 86 échoués** (les 30 sont des témoins) |
| Suite AJ, nouveau code | **116 / 0** ; aussi **116 / 0** sur la copie d'essai construite par `tools/essai` (adresse fictive) |
| Document imprimé (fiche complète, signée, ancienne annulée) | empreintes **identiques** avant et après |
| Contre-épreuves | 9 défauts remis un par un, tous attrapés : détecteur par position 8 échecs, réponse par défaut 5, PRP non vidé 8, seuil débranché 6, vierge 6, fuite 10, code UN 4, quantité cachée 2, fluide hors liste 4 |
| Batterie complète, code de `main`, cette machine | 1 970 / 0, 0 SKIP, 5 « À TRANCHER » connus |
| Batterie complète, branche (`1da793f`) | **2 086 / 0, 0 SKIP**, les mêmes 5 « À TRANCHER » ; l'écart avec `main` = les 116 contrôles de la suite AJ |
| `faketime` : samedi 26/12, dimanche 27/12, 05/01/2027 | suites AJ, C, AD, G, P, U, V, W, Y, Z : **0 échec** aux trois dates |
| Golden | `git diff --stat origin/main -- tests/golden` : **vide** |
| Contrôle des secrets | rien signalé, aucune dérogation |
| CI | « batterie complète » **verte sur les deux événements**, première tentative, sur `4be261f` : 2 082 / 0 / 2 SKIP connus (runs 51633824632 et 51633830786). WebKit (indicatif) : vert, dont AJ 116 / 0. Ensuite, seuls des documents ont changé |

`git diff --stat origin/main` (hors `docs/`) :
```
 index.html                   |  15 ++-
 next-cerfa.js                | 150 +++++++++++++++++++-----
 next-flu-guide.js            |  35 ++++--
 next-mod-entretien.js        |   2 +
 sw.js                        |   2 +-
 tests/LISEZMOI.md            |  10 ++
 tests/isolation/rapport.mjs  |   2 +-
 tests/run-all.sh             |   3 +-
 tests/suiteAD-af1-pertes.mjs |   2 +
 tests/suiteAJ-fluides.mjs    | 271 +++++++++++++++++++++++++++++++++++++++++++
 tests/webkit/classement.mjs  |   2 +-
 11 files changed, 449 insertions(+), 45 deletions(-)
```
`VERSION` et `NX_VERSION` inchangés, cache 1142 → 1143. Aucune enveloppe ajoutée, aucun `catch` vide ajouté, rien dans `supabase/`. Suite AD (T10) : une ligne ajoutée à deux enregistrements (G8), aucun attendu changé.
Retour arrière : annuler la fusion ; aucune donnée à remettre en état.

## 10. Ce qui n'est pas vérifié
- Le texte officiel des règles : lu par extraits, pages non ouvertes (§ 1).
- Un vrai iPhone et une vraie photo de plaque : écran de téléphone simulé, champs de la plaque remplis par le test.
- Deux appareils en même temps, dont un pas encore à jour : le code écrit encore l'ancienne position pour lui (**probable** que ça suffise, pas essayé).
- Tes vraies fiches : je n'ai pas lu ta base. Je ne sais pas si l'une d'elles a déjà pris le mauvais détecteur.
