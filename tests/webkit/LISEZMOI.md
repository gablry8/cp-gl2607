# Batterie WebKit (indicative) — OUTILLAGE-8, 20/12/2026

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
  (option `proxy`), le service worker **bloqué** (les routes de Playwright ne voient pas ses requêtes hors Chromium), et, dans l'espace
  réseau isolé, un état « en ligne » rétabli sans protocole DevTools. Sans la variable, rien ne change.
- `tests/webkit/classement.mjs` : suites retenues, non applicables (X), non retenues (F, Q), et échecs déjà examinés (cause « banc » ou « appli »).
- Rapport : chaque suite est VERTE, ROUGE À CAUSE DU BANC, ROUGE À CAUSE DE L'APPLI (défaut probable sur Safari) ou ROUGE NON CLASSÉ.
- Codes de sortie : 0 = rien de nouveau (vert, ou rouges déjà classés) ; 1 = échec non classé ou suite plantée ; 2 = lancement impossible.
- CI : travail séparé « webkit (indicatif) » (`.github/workflows/tests.yml`), jamais bloquant ; rapport dans le contrôle « rapport — webkit (indicatif) ».
- Détails, preuves et décisions : `docs/OUTILLAGE-8-COMPTE-RENDU.md`.
