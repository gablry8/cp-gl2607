#!/usr/bin/env bash
# OUTILLAGE-8 (20/12/2026) — batterie WebKit (le moteur de Safari), À TITRE INDICATIF.
#
#   bash tests/webkit/lancer.sh                 # suites retenues (tests/webkit/classement.mjs)
#   CP_SUITES_WEBKIT="suiteB suiteZ-golden" bash tests/webkit/lancer.sh   # liste réduite (débogage)
#
# Ne remplace RIEN : la batterie de référence reste tests/run-all.sh en Chromium (contrôle « batterie complète »).
# Ce lanceur rejoue une partie des suites avec CP_NAVIGATEUR=webkit (tests/env.mjs) et écrit rapport-webkit.md / rapport-webkit.json
# dans CP_TEST_OUT, en classant chaque suite : VERTE en WebKit, ROUGE À CAUSE DU BANC (partie Chromium seulement, expliquée),
# ROUGE À CAUSE DE L'APPLI (défaut probable sur Safari), ou ROUGE NON CLASSÉ (nouveau : à examiner).
# Le WebKit de Playwright n'est PAS le Safari d'un iPhone : un résultat ici est une alerte, pas une preuve.
#
# Même isolation que run-all.sh : espace réseau neuf (unshare -n) si possible, sinon CP_SANS_NETNS=1 (gardes logicielles seules,
# indiqué dans le rapport) ; gardes Node et Python ; mandataire « refus » du navigateur (option proxy de Playwright en WebKit).
# Prérequis : WebKit de Playwright 1.56.1 installé (npx playwright@1.56.1 install --with-deps webkit). WEBKIT_PATH pour un autre exécutable.
#
# Codes de sortie : 0 = chaque suite retenue est verte, ou rouge seulement pour des causes déjà classées (banc ou appli) ;
#   1 = au moins un échec NON CLASSÉ, ou une suite plantée sans résultat ; 2 = lancement impossible (isolation, WebKit absent).
set -u
ICI=$(cd "$(dirname "$0")" && pwd); TESTS=$(cd "$ICI/.." && pwd); RACINE=$(cd "$TESTS/.." && pwd)
export CP_TEST_OUT=${CP_TEST_OUT:-${TMPDIR:-/tmp}/climpilot-webkit-$(date +%Y%m%d-%H%M%S)}

if [ "${CP_DANS_NETNS:-}" != 1 ] && [ "${CP_SANS_NETNS:-0}" != 1 ]; then
  if unshare -n true 2>/dev/null; then
    exec unshare -n env CP_DANS_NETNS=1 bash "$0" "$@"
  fi
  echo "unshare -n indisponible : relancer avec CP_SANS_NETNS=1 (gardes logicielles seulement, le rapport l'indiquera)."
  exit 2
fi

mkdir -p "$CP_TEST_OUT/isolation" "$CP_TEST_OUT/journaux"
if [ "${CP_DANS_NETNS:-}" = 1 ]; then
  python3 "$TESTS/isolation/boucle_locale.py" > "$CP_TEST_OUT/isolation/interfaces.txt" || { echo "boucle locale non activée"; exit 2; }
fi
unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy ALL_PROXY all_proxy NO_PROXY no_proxy
# PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS n'est lu que par le code Chromium de Playwright : sans effet ici (posé pour rester comme run-all.sh)
export CP_NAVIGATEUR=webkit CP_GARDE_RESEAU=1 PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1
export NODE_OPTIONS="--import $TESTS/isolation/garde-reseau.mjs${NODE_OPTIONS:+ $NODE_OPTIONS}"
export PYTHONPATH="$TESTS/isolation${PYTHONPATH:+:$PYTHONPATH}"
cd "$RACINE"

# WebKit présent ? (sinon : code 2, rien n'est compté)
if ! node --input-type=module -e "import('$TESTS/env.mjs').then(async (m) => { const b = await m.lancerNavigateur(); console.log('WebKit ' + b.version()); await b.close(); process.exit(0); }).catch((e) => { console.log(String(e.message).split('\n')[0]); process.exit(1); })" > "$CP_TEST_OUT/journaux/webkit-present.log" 2>&1; then
  echo "WebKit introuvable ou impossible à lancer :"; cat "$CP_TEST_OUT/journaux/webkit-present.log"; exit 2
fi
cat "$CP_TEST_OUT/journaux/webkit-present.log"

python3 -m http.server 8765 --bind 127.0.0.1 --directory "$RACINE" > "$CP_TEST_OUT/journaux/serveur-8765.log" 2>&1 &
SERVEUR=$!
trap 'kill $SERVEUR 2>/dev/null' EXIT
for _ in $(seq 50); do python3 -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8765/index.html',timeout=1)" 2>/dev/null && break; sleep 0.2; done

: > "$CP_TEST_OUT/codes.txt"
etape() { # etape <nom> <commande…> : journal dans journaux/<nom>.log, code de sortie dans codes.txt (comme run-all.sh)
  local nom=$1; shift
  printf '%-28s ' "$nom"
  local debut=$SECONDS
  "$@" > "$CP_TEST_OUT/journaux/$nom.log" 2>&1
  local code=$?
  echo "$nom $code $((SECONDS-debut))" >> "$CP_TEST_OUT/codes.txt"
  echo "code $code ($((SECONDS-debut)) s) — PASS $(grep -c '^PASS' "$CP_TEST_OUT/journaux/$nom.log"), autres $(grep -cE '^(FAIL|SKIP)' "$CP_TEST_OUT/journaux/$nom.log")"
}

# autotest d'isolation en WebKit : service worker autorisé (CP_WEBKIT_SW=allow) pour vérifier aussi les requêtes parties de lui
etape autotest-isolation env CP_WEBKIT_SW=allow node "$TESTS/isolation/autotest.mjs"
RETENUES=$(node --input-type=module -e "import('$ICI/classement.mjs').then((m) => console.log(m.RETENUES.join(' ')))")
for s in ${CP_SUITES_WEBKIT:-$RETENUES}; do
  etape "$s" timeout 900 node "$TESTS/$s.mjs"
done

kill $SERVEUR 2>/dev/null
node "$ICI/rapport.mjs"
