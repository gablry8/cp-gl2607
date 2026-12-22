# Batterie WebKit (indicative) — OUTILLAGE-8, 20/12/2026 (corrigée après la relecture du 20/12)

Rejoue une partie des suites dans **WebKit** (le moteur de Safari, version de Playwright 1.56.1), pour repérer tôt les défauts propres à Safari.
**Indicatif** : ne bloque rien. La batterie de référence reste `tests/run-all.sh` en Chromium (contrôle « batterie complète »).
Le WebKit de Playwright n'est **pas** le Safari d'un iPhone : un rouge ici est une alerte à vérifier sur l'appareil, pas une preuve.

```bash
npx playwright@1.56.1 install --with-deps webkit     # une fois
bash tests/webkit/lancer.sh                          # puis lire $CP_TEST_OUT/rapport-webkit.md
CP_SUITES_WEBKIT="suiteB suiteP-ameliorations" bash tests/webkit/lancer.sh       # liste réduite
CP_RAPPORT_CHROMIUM=<sortie de run-all.sh>/rapport.json bash tests/webkit/lancer.sh  # dit si chaque échec existe aussi en Chromium
```

- `CP_NAVIGATEUR=webkit` (posé par le lanceur) : `tests/env.mjs` lance WebKit au lieu de Chromium, avec le même mandataire « refus »
  (option `proxy`), et, dans l'espace réseau isolé, un état « en ligne » rétabli sans protocole DevTools (un seul script d'init, qui lit
  l'état courant ; une page non mise à jour fait échouer `setOffline`). Sans la variable, rien ne change.
- **Service worker bloqué dans les suites WebKit, autorisé seulement dans l'autotest d'isolation ; cache, mise à jour et hors ligne de la
  PWA : Chromium seulement.** (Les routes de Playwright ne voient pas les requêtes du service worker hors Chromium.) `CP_WEBKIT_SW` est
  remis à vide par le lanceur pour toutes les étapes sauf l'autotest d'isolation.
- `tests/webkit/classement.mjs` : suites retenues, non applicables (X : **refusée** par le lanceur, même dans `CP_SUITES_WEBKIT`), non
  retenues (F, Q, AA), et échecs déjà examinés (cause « banc » ou « appli »). Un échec n'est classé que si son **nom** ET sa **signature**
  (le détail exact observé, au besoin le journal du mandataire) correspondent ; toute autre valeur est NON CLASSÉE.
- Détails : le classement juge le détail **entier** (écrit pendant le passage dans `$CP_TEST_OUT/details-complets/`, jamais publié ni mis
  dans l'artefact CI) ; un détail coupé, ou qui a pu l'être, sans détail entier, n'est pas jugé (NON CLASSÉ).
- `tests/webkit/autotest-en-ligne.mjs` (joué à chaque passage) : trois fois hors ligne → en ligne → rechargement, sur deux pages.
- Rapport : chaque suite est VERTE, ROUGE À CAUSE DU BANC, ROUGE À CAUSE DE L'APPLI (défaut probable sur Safari) ou ROUGE NON CLASSÉ.
- Codes de sortie : 0 = rien de nouveau (vert, ou rouges déjà classés) ; 1 = échec non classé, ou étape attendue sans résultat, avec un
  résultat vide ou illisible, ou un code de sortie anormal (124 = délai dépassé compris), **même si un échec connu est écrit**, ou journal
  d'isolation absent ou illisible ; 2 = lancement impossible (isolation, WebKit absent, suite inconnue ou non applicable).
- CI : travail séparé « webkit (indicatif) » (`.github/workflows/tests.yml`), jamais bloquant ; rapport dans le contrôle « rapport — webkit
  (indicatif) » (failure si le rapport est absent ou illisible ; un échec de publication est écrit dans le résumé du travail).
- Détails, preuves et décisions : `docs/OUTILLAGE-8-COMPTE-RENDU.md`.
