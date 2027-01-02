#!/usr/bin/env bash
# Lance toute la batterie ClimPilot HORS RÉSEAU et écrit un rapport (rapport.md / rapport.json).
#
#   tests/run-all.sh
#
# Isolation (voir tests/LISEZMOI.md, « Isolation réseau ») :
#  1. noyau : le script se relance dans un espace réseau neuf (unshare -n) où seule la boucle locale existe ;
#     tous les processus (navigateur, service worker, WebSockets, Node, Python, libpq) y sont enfermés.
#     Sans unshare (droits insuffisants), il s'arrête, sauf avec CP_SANS_NETNS=1 (le rapport le signale).
#  2. gardes comptées : Node (NODE_OPTIONS --import), Python (sitecustomize), navigateur (mandataire « refus »
#     + règles de résolution), PostgreSQL (tests/sql/cible_locale.py : banc local marqué climpilot-test).
#
# Variables : CP_TEST_OUT (sortie, défaut : dossier temporaire daté), CHROMIUM_PATH, PLAYWRIGHT_MODULE,
#   EN16931_XSLT et BRFR_DIR (validateurs, facultatifs : sinon SKIP), PGHOST et PGPORT (tests SQL,
#   facultatifs : sinon NON EXÉCUTÉ), CP_SUITES (liste réduite de suites, pour le débogage).
set -u
ICI=$(cd "$(dirname "$0")" && pwd); RACINE=$(cd "$ICI/.." && pwd)
export CP_TEST_OUT=${CP_TEST_OUT:-${TMPDIR:-/tmp}/climpilot-tests-$(date +%Y%m%d-%H%M%S)}

if [ "${CP_DANS_NETNS:-}" != 1 ] && [ "${CP_SANS_NETNS:-0}" != 1 ]; then
  if unshare -n true 2>/dev/null; then
    exec unshare -n env CP_DANS_NETNS=1 bash "$0" "$@"
  fi
  echo "unshare -n indisponible : impossible d'isoler le réseau au niveau du noyau."
  echo "Relancer avec CP_SANS_NETNS=1 pour n'utiliser que les gardes logicielles (le rapport l'indiquera)."
  exit 2
fi

mkdir -p "$CP_TEST_OUT/isolation" "$CP_TEST_OUT/journaux"
if [ "${CP_DANS_NETNS:-}" = 1 ]; then
  python3 "$ICI/isolation/boucle_locale.py" > "$CP_TEST_OUT/isolation/interfaces.txt" || { echo "boucle locale non activée"; exit 2; }
fi
# aucun mandataire hérité : rien ne doit pouvoir sortir par un autre chemin
unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy ALL_PROXY all_proxy NO_PROXY no_proxy
export CP_GARDE_RESEAU=1 PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1
export NODE_OPTIONS="--import $ICI/isolation/garde-reseau.mjs${NODE_OPTIONS:+ $NODE_OPTIONS}"
export PYTHONPATH="$ICI/isolation${PYTHONPATH:+:$PYTHONPATH}"
cd "$RACINE"

python3 -m http.server 8765 --bind 127.0.0.1 --directory "$RACINE" > "$CP_TEST_OUT/journaux/serveur-8765.log" 2>&1 &
SERVEUR=$!
trap 'kill $SERVEUR 2>/dev/null' EXIT
for _ in $(seq 50); do python3 -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8765/index.html',timeout=1)" 2>/dev/null && break; sleep 0.2; done

: > "$CP_TEST_OUT/codes.txt"
etape() { # etape <nom> <commande…> : journal dans journaux/<nom>.log, code de sortie dans codes.txt
  local nom=$1; shift
  printf '%-22s ' "$nom"
  local debut=$SECONDS
  "$@" > "$CP_TEST_OUT/journaux/$nom.log" 2>&1
  local code=$?
  echo "$nom $code $((SECONDS-debut))" >> "$CP_TEST_OUT/codes.txt"
  echo "code $code ($((SECONDS-debut)) s) — PASS $(grep -c '^PASS' "$CP_TEST_OUT/journaux/$nom.log"), autres $(grep -cE '^(FAIL|SKIP)' "$CP_TEST_OUT/journaux/$nom.log")"
  # S (10/11/2026) : une étape qui plante (code ≠ 0) montre la fin de son journal ici même, pour que la sortie de la CI dise la cause sans l'artefact
  if [ "$code" != 0 ]; then echo "  --- fin du journal de $nom (code $code) ---"; tail -n 40 "$CP_TEST_OUT/journaux/$nom.log" | cut -c1-300 | sed 's/^/  | /'; echo "  --- fin ---"; fi
}

etape autotest-isolation node "$ICI/isolation/autotest.mjs"
# P0 (21/10/2026) : nouvelles suites U V W X Y Z (fusion, numérotation, enveloppes, mise à jour, golden documents/XML, golden calculs).
# C1 (21/10/2026) : suite AA (registre des factures illisible / lent, refus du serveur, mode démonstration — deux appareils).
# C3 (30/10/2026) : suite AC (article absent de la base de prix : compté 0 € mais signalé — calcul, documents, écran, envoi, Base de prix, assistant, restauration).
# AF1 (03/11/2026) : suite AD (zéro perte de données : devis signé verrouillé, fiche fluide conservée 5 ans et rouverte sans perte, garde des Paramètres, coordonnées du détenteur, lieu / urgence, fiche client).
# COMPTE (12/11/2026) : suite AH (mot de passe, double authentification, appareils : carte « Mon compte », 2e étape de connexion, session fermée pendant l'usage, démarrage hors ligne, banc deux appareils).
# CORRECTIF-PANNE (22/12/2026) : suite AI (panne de la synchro visible sur tous les écrans : bandeau rouge / orange, explication, vrai supabase-js).
# P11-A (23/12/2026) : suite AG (export complet hebdomadaire proposé sur ordinateur, bloc « Sauvegardes » des Paramètres, vrai supabase-js).
# CORRECTIF-FLUIDES (24/12/2026) : suite AJ (fiche d'intervention fluides : détecteur, contrôle d'étanchéité, PRP, fluide vierge, recharge sur fuite, code UN, deux modes).
# AF1-B1a (24/12/2026) : suite AK (« Facturer » pendant le démarrage, appareil pas connecté ou SIRET manquant, PDF et XML jamais oubliés).
# AF1-B1b (25/12/2026) : suite AL (« pas encore envoyé » : barre du haut, compte des modifications, export complet proposé).
# PETITS-2 (25/12/2026) : suite AM (une modification faite sur un appareil n'est plus effacée par un autre qui n'y a pas touché ; « À faire » suit la barre du haut).
# AF1-B2 (26/12/2026) : suite AN (numéro, facture, PDF et XML dans un seul appel ; repli en deux appels ; réponse perdue).
# PETITS-3 (27/12/2026) : suite AO (PDF de la bonne intervention, fiche client, ligne « Cloud », article dicté, photo de plaque, chantiers soldés, interventions à facturer).
# AF5-A (28/12/2026) : suite AP (contrat « 1re visite : à fixer », mode de conclusion lu sur le devis, « Terminer » à toute heure, devis jamais enregistré, une visite = un message).
# AF5-B (01/01/2027) : suite AQ (« qui me doit quoi » : tuile et liste « À encaisser », tris du registre ; « Voir les factures », « ＋ Créer », textes Notion, signatures, bas de page, « Vide ta tête », nom avec espace).
# PETITS-4 (02/01/2027) : suite AR (écran ouvert en haut, avoir partiel, dates, mention, client renommé, mot de passe oublié, lecture de plaque).
# S (10/11/2026) : suite AB (sécurité : textes libres jamais exécutés, boutons avec apostrophe ou guillemet, réservation qui ne remplace plus, CSV, CSP, bibliothèques embarquées, lecture de plaque locale).
# Suite Q (recette deux appareils) : BLOQUANTE comme les autres, en CI aussi (M3 C5, 21/10/2026). Ses deux contrôles qui étaient enregistrés « INSTABLE »
# (« acompte » en Q7, « voile » en Q10 : défauts du test, pas de l'appli) sont de nouveau bloquants depuis P0-suite (24/10/2026) : course retirée de chacun
# (registre du téléphone coupé pendant l'émission du PC, repos du PC attendu) — plus aucun contrôle INSTABLE ; le statut reste géré par rapport.mjs, inutilisé.
# CP_SANS_Q=1 (débogage local seulement) la retire de ce passage : le rapport est alors « PARTIEL » (code 3).
# Indépendance du jour réel (R12, 24/10/2026) : faketime '2027-01-05 10:00:00' bash tests/run-all.sh doit rester vert (date de référence : REF dans tests/lib.mjs).
SUITES_DEFAUT="suiteA suiteB suiteC suiteD-memoire suiteE-avoirs suiteF-einvoice suiteG-virgule suiteH-superpdp suiteI-emission suiteJ-particuliers suiteK-fiscal suiteL-documents suiteM-adresse-copie suiteN-passage-reel suiteO-objectifs suiteP-ameliorations suiteQ-recette suiteR-fiabilite suiteS-planning suiteT-terrain suiteU-fusion suiteV-numerotation suiteW-enveloppes suiteX-mise-a-jour suiteY-golden-docs suiteZ-golden suiteAA-registre-illisible suiteAC-articles-absents suiteAD-af1-pertes suiteAE-p3-fusion suiteAB-securite suiteAH-compte suiteAI-panne suiteAG-p11-sante suiteAJ-fluides suiteAK-factures suiteAL-attente suiteAM-deux-appareils suiteAN-un-seul-appel suiteAO-petits-3 suiteAP-terrain-2 suiteAQ-ecrans suiteAR-petits-4"
if [ "${CP_SANS_Q:-0}" = 1 ]; then SUITES_DEFAUT=${SUITES_DEFAUT/suiteQ-recette /}; echo "suiteQ-recette" > "$CP_TEST_OUT/separees.txt"; echo "suiteQ-recette         ÉCARTÉE (CP_SANS_Q=1, débogage local : rapport PARTIEL, code 3)"; fi
# CP_SUITES (liste réduite, débogage) : les suites non demandées sont notées « non jouées dans ce passage » ; le rapport est PARTIEL (code 3), pas « COMPLET »
if [ -n "${CP_SUITES:-}" ]; then for s in $SUITES_DEFAUT; do case " $CP_SUITES " in *" $s "*) ;; *) echo "$s" >> "$CP_TEST_OUT/separees.txt";; esac; done; fi
for s in ${CP_SUITES:-$SUITES_DEFAUT}; do
  etape "$s" timeout 1200 node "$ICI/$s.mjs"
done
etape fn-signature node "$ICI/functions/test-signature.mjs"
etape fn-liste-blanche node "$ICI/functions/test-liste-blanche.mjs"
etape fn-superpdp-envoi node "$ICI/functions/test-superpdp-envoi.mjs"
etape fn-agenda node "$ICI/functions/test-agenda.mjs"
etape fn-apps-script node "$ICI/functions/test-apps-script.mjs"
if [ -n "${PGHOST:-}" ]; then
  etape sql python3 -m pytest -q -p no:cacheprovider --junitxml="$CP_TEST_OUT/sql-junit.xml" "$ICI/sql"
else
  echo "sql                    NON EXÉCUTÉ (PGHOST absent)"
fi
etape apercu-construction bash "$RACINE/tools/apercu/build.sh" "$CP_TEST_OUT/apercu"
etape apercu-test node "$RACINE/tools/apercu/test-apercu.mjs" "$CP_TEST_OUT/apercu"

kill $SERVEUR 2>/dev/null
node "$ICI/isolation/rapport.mjs"
