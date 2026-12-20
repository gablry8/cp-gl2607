// OUTILLAGE-8 (20/12/2026) — rapport de la batterie WebKit INDICATIVE (tests/webkit/lancer.sh) : rapport-webkit.md et rapport-webkit.json
// dans CP_TEST_OUT. Mêmes règles que tests/isolation/rapport.mjs : un résultat absent n'est jamais compté réussi ; « INSTABLE » et
// « À TRANCHER » restent non bloquants et listés. En plus : chaque échec est rapproché de tests/webkit/classement.mjs (banc / appli),
// sinon il est « NON CLASSÉ ». Facultatif : CP_RAPPORT_CHROMIUM = chemin d'un rapport.json de run-all.sh (même commit), pour dire
// si le même contrôle échoue aussi en Chromium. Ne contient que des noms de suites, de contrôles, des comptes et des noms d'hôtes.
// Relecture du 20/12/2026 (règles, toutes vers « NON CLASSÉ » ou le code 1, jamais vers « classé ») :
//  - un échec n'est « connu » que si son NOM et sa SIGNATURE (motif sur le détail, au besoin sur le journal du mandataire) correspondent
//    exactement à une entrée de classement.mjs ; le détail jugé est le détail ENTIER (details-complets/, écrit pendant le passage par
//    tests/lib.mjs) ; à défaut, un détail de plus de 395 caractères (coupé, ou qui a pu l'être) n'est pas jugé. Aucune partie n'est retirée ;
//  - une étape attendue (attendues.txt, écrit par lancer.sh) sans résultat, avec un résultat vide ou illisible, ou un code de sortie
//    anormal (124 compris) donne le code 1, même si un échec connu est écrit ; un journal d'isolation absent, illisible ou avec une ligne
//    JSON invalide est une anomalie écrite dans le rapport (code 1), jamais un tableau vide.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { out, OUT, RACINE } from '../env.mjs';
import { RETENUES, NON_APPLICABLES, NON_RETENUES, CONNUS, verifierConnus } from './classement.mjs';

const sh = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (_) { return null; } };
const lireJSON = (f) => { if (!fs.existsSync(f)) return { etat: 'absent' }; try { return { etat: 'lu', v: JSON.parse(fs.readFileSync(f, 'utf8')) }; } catch (e) { return { etat: 'illisible', erreur: String(e.message).split('\n')[0].slice(0, 120) }; } };
const lire = (f) => { const r = lireJSON(f); return r.etat === 'lu' ? r.v : null; };
const ANOMALIES = []; // anomalies du passage, hors suites : chacune donne le code 1
/* journal JSONL : null si absent ou illisible ; une ligne invalide est notée (la ligne n'est pas comptée, le journal est marqué) */
function lireJsonl(f, nom) {
  if (!fs.existsSync(f)) return { lignes: null, anomalie: nom + ' absent' };
  let t; try { t = fs.readFileSync(f, 'utf8'); } catch (e) { return { lignes: null, anomalie: nom + ' illisible (' + String(e.message).split('\n')[0].slice(0, 80) + ')' }; }
  const lignes = [], mauvaises = [];
  t.split('\n').forEach((l, k) => { if (!l.trim()) return; try { lignes.push(JSON.parse(l)); } catch (_) { mauvaises.push(k + 1); } });
  return { lignes, anomalie: mauvaises.length ? nom + ' : ligne(s) JSON invalide(s) n° ' + mauvaises.slice(0, 5).join(', ') : null };
}
const JOURNAUX = ['navigateur-mandataire', 'navigateur-requetes', 'node', 'python']; // tous écrits par l'autotest d'isolation, joué à chaque passage
const journal = Object.fromEntries(JOURNAUX.map((c) => { const j = lireJsonl(out('isolation', c + '.jsonl'), 'journal isolation/' + c + '.jsonl'); if (j.anomalie) ANOMALIES.push(j.anomalie); return [c, j]; }));
const fichierRes = (s) => s === 'autotest-isolation' ? 'resIsolation.json' : s === 'autotest-en-ligne' ? 'resEnLigne.json' : 'res' + s.replace(/^suite/, '').split('-')[0] + '.json';
const NON_BLOQUANTS = ['INSTABLE', 'À TRANCHER'];
verifierConnus(); // chaque entrée « connue » a un motif de nom ET une signature sur le détail (sinon : arrêt, code 1)

const sha = sh('git', ['-C', RACINE, 'rev-parse', 'HEAD']), branche = sh('git', ['-C', RACINE, 'rev-parse', '--abbrev-ref', 'HEAD']);
const sale = sh('git', ['-C', RACINE, 'status', '--porcelain', '--untracked-files=no']);
const nav = lire(out('isolation', 'versions-navigateur.json')) || {};
const codes = Object.fromEntries((fs.existsSync(out('codes.txt')) ? fs.readFileSync(out('codes.txt'), 'utf8').trim().split('\n').filter(Boolean) : []).map((l) => { const [n, c, d] = l.split(' '); return [n, { code: +c, duree: +d }]; }));
const chromium = process.env.CP_RAPPORT_CHROMIUM ? lire(process.env.CP_RAPPORT_CHROMIUM) : null;
const echecChromium = (suite, nom) => { if (!chromium) return 'non comparé'; const e = (chromium.etapes || []).find((x) => x.etape === suite); if (!e) return 'suite absente du rapport Chromium'; return e.echecs.includes(nom) ? 'ÉCHOUE AUSSI en Chromium' : 'vert en Chromium'; };
/* étapes attendues de CE passage (lancer.sh) ; fichier absent : anomalie, et liste par défaut */
const AUTOTESTS = ['autotest-isolation', 'autotest-en-ligne'];
const attendues = (() => { try { const l = fs.readFileSync(out('attendues.txt'), 'utf8').split(/\s+/).filter(Boolean); if (l.length) return l; } catch (_) { /* absent : noté ci-dessous */ }
  ANOMALIES.push('attendues.txt absent ou vide (liste des étapes du passage) : liste par défaut (autotests + suites retenues)'); return [...AUTOTESTS, ...RETENUES]; })();

/* détails ENTIERS des échecs (tests/lib.mjs, CP_DETAILS_COMPLETS) : <suite>.mjs.jsonl, une ligne { i, name, detail } par contrôle non réussi */
const complets = {};
const detailsComplets = (suite) => {
  if (complets[suite]) return complets[suite];
  const j = lireJsonl(out('details-complets', suite + '.mjs.jsonl'), 'details-complets/' + suite + '.mjs.jsonl');
  if (j.anomalie && j.lignes !== null) ANOMALIES.push(j.anomalie); // absent : normal (aucun échec, ou suite sans tests/lib.mjs) ; invalide : anomalie
  return (complets[suite] = j.anomalie ? null : new Map(j.lignes.map((x) => [x.i, x])));
};
const SEUIL_COUPE = 395; // les détails des résultats sont coupés à 400 caractères : au-delà de 395, le détail a pu être coupé
const LONGUEUR_CONSOLE = 'CONSOLE '.length + 200; // tests/banc-appareils.mjs coupe chaque message console à 200 caractères
/* signature d'une entrée connue : null si elle correspond, sinon la raison (écrite dans le rapport) */
function ecartSignature(c, texte) {
  if (c.parties) {
    const p = texte.split(' | ');
    if (c.plafondParties && p.length >= c.plafondParties) return `${p.length} erreurs : la suite n'en garde que ${c.plafondParties}, d'autres ont pu être retirées`;
    const coupee = p.find((x) => x.startsWith('CONSOLE ') && x.length === LONGUEUR_CONSOLE);
    if (coupee) return 'message console coupé à 200 caractères : non jugé';
    const autre = p.find((x) => !c.detail.test(x.trim()));
    if (autre !== undefined) return 'partie hors signature : ' + autre.slice(0, 120);
  } else if (typeof c.detail === 'function' ? !c.detail(texte) : !c.detail.test(texte)) return 'détail hors signature';
  if (c.journal) {
    const j = journal[c.journal.canal];
    if (!j || j.anomalie) return 'journal ' + c.journal.canal + ' absent ou illisible : preuve impossible';
    if (!j.lignes.some((l) => Object.entries(c.journal.ligne).every(([k, v]) => l[k] === v))) return 'aucune ligne ' + JSON.stringify(c.journal.ligne) + ' dans le journal ' + c.journal.canal;
  }
  return null;
}
/* échec → { k: entrée connue | null, pourquoi } ; i = rang du contrôle dans le fichier de résultats */
function classer(suite, i, t) {
  const cands = CONNUS.filter((c) => c.suite === suite && c.nom.test(t.name || ''));
  if (!cands.length) return { k: null, pourquoi: '' };
  const comp = detailsComplets(suite), x = comp && comp.get(i);
  let texte;
  if (x && x.name === t.name) texte = String(x.detail);
  else if (String(t.detail || '').length > SEUIL_COUPE) return { k: null, pourquoi: `nom connu, mais détail coupé (plus de ${SEUIL_COUPE} caractères) et détail complet absent : non jugé` };
  else texte = String(t.detail || '');
  const ecarts = [];
  for (const c of cands) { const e = ecartSignature(c, texte); if (!e) return { k: c, pourquoi: '' }; ecarts.push(e); }
  return { k: null, pourquoi: 'nom connu, signature différente : ' + ecarts.join(' ; ') };
}
/* code de sortie normal d'une étape : 0 ; l'autotest d'isolation sort à 1 quand il a ÉCRIT au moins un échec (tests/isolation/autotest.mjs,
   dernière ligne, après l'écriture de ses résultats) : 1 avec un échec écrit est donc son code normal ; tout autre code est anormal */
const codeNormal = (suite, code, nbEchecs) => code === 0 || (suite === 'autotest-isolation' && code === 1 && nbEchecs > 0);

const jouees = [...new Set([...attendues, ...Object.keys(codes)])];
const tableau = jouees.map((suite) => {
  const c = codes[suite], lu = lireJSON(out(fichierRes(suite))), r = lu.etat === 'lu' ? lu.v : null;
  const e = { suite, attendue: attendues.includes(suite), code: c ? c.code : null, duree_s: c ? c.duree : null, PASS: 0, FAIL: 0, SKIP: 0, NON_BLOQUANT: 0, echecs: [], non_bloquants: [], anomalies: [], classe: '' };
  if (!c) e.anomalies.push('étape attendue non lancée (absente de codes.txt)');
  if (lu.etat === 'absent') e.anomalies.push('pas de résultat (' + fichierRes(suite) + ' absent)');
  else if (lu.etat === 'illisible') e.anomalies.push('résultat illisible (' + fichierRes(suite) + ' : ' + lu.erreur + ')');
  else if (!Array.isArray(r) || !r.length) e.anomalies.push('résultat vide (' + fichierRes(suite) + ')');
  if (Array.isArray(r)) r.forEach((t, i) => {
    if (t.ok === 'PASS') e.PASS++;
    else if (t.ok === 'SKIP') e.SKIP++;
    else if (NON_BLOQUANTS.includes(t.ok)) { e.NON_BLOQUANT++; e.non_bloquants.push(t.ok + ' : ' + t.name); }
    else { e.FAIL++; const { k, pourquoi } = classer(suite, i, t); e.echecs.push({ nom: t.name, detail: String(t.detail || '').slice(0, 300), cause: k ? k.cause : 'non classé', raison: k ? k.raison : pourquoi, chromium: echecChromium(suite, t.name) }); }
  });
  if (c && !codeNormal(suite, c.code, e.FAIL)) e.anomalies.push('code de sortie ' + c.code + (c.code === 124 ? ' (délai dépassé : arrêt anormal, résultat partiel ou absent)' : ' (anormal)'));
  for (const a of e.anomalies) e.echecs.push({ nom: '(anomalie : ' + a + ')', cause: 'non classé', raison: 'voir journaux/' + suite + '.log ; une anomalie n\'est jamais classée', chromium: '—' });
  e.classe = e.anomalies.length ? 'ROUGE NON CLASSÉ (anomalie : ' + e.anomalies.join(' ; ') + ')'
    : !e.FAIL ? (e.SKIP ? 'VERTE (avec SKIP)' : 'VERTE')
    : e.echecs.some((x) => x.cause === 'non classé') ? 'ROUGE NON CLASSÉ (à examiner)'
    : e.echecs.some((x) => x.cause === 'appli') ? "ROUGE À CAUSE DE L'APPLI (défaut probable sur Safari)"
    : 'ROUGE À CAUSE DU BANC (partie Chromium seulement)';
  return e;
});
const absentes = RETENUES.filter((s) => !jouees.includes(s));
const n = (re) => tableau.filter((e) => re.test(e.classe)).length;
const total = tableau.reduce((t, e) => ({ PASS: t.PASS + e.PASS, FAIL: t.FAIL + e.FAIL, SKIP: t.SKIP + e.SKIP, NON_BLOQUANT: t.NON_BLOQUANT + e.NON_BLOQUANT }), { PASS: 0, FAIL: 0, SKIP: 0, NON_BLOQUANT: 0 });
const nonClasses = tableau.flatMap((e) => e.echecs.filter((x) => x.cause === 'non classé').map((x) => e.suite + ' : ' + x.nom));
const verdict = (nonClasses.length || ANOMALIES.length) ? `NOUVEAU ROUGE NON CLASSÉ (${nonClasses.length})${ANOMALIES.length ? ` ET ANOMALIE(S) DU PASSAGE (${ANOMALIES.length})` : ''} — à examiner`
  : n(/APPLI/) ? `rouges déjà classés seulement (${n(/APPLI/)} suite(s) « appli », ${n(/BANC/)} « banc »)`
  : n(/BANC/) ? `vert, sauf rouges « banc » déjà classés (${n(/BANC/)} suite(s))` : 'tout vert';
const CODE = (nonClasses.length || ANOMALIES.length) ? 1 : 0;
const nbl = (c) => journal[c].lignes === null ? 'ILLISIBLE OU ABSENT' : journal[c].lignes.length + (journal[c].anomalie ? ' (ligne(s) invalide(s))' : '');
const iso = { noyau: process.env.CP_DANS_NETNS === '1' ? 'OUI (unshare -n)' : 'NON (CP_SANS_NETNS=1 : gardes logicielles seulement)',
  mandataire: nbl('navigateur-mandataire'), playwright: nbl('navigateur-requetes'), node: nbl('node'), python: nbl('python') };
const rapport = { date: new Date().toISOString(), commit: sha, branche, arbre_modifie: !!sale, sortie: OUT, navigateur: 'webkit', webkit: nav.chromium || null, // autotest.mjs écrit la version du navigateur lancé sous la clé « chromium »
  verdict, code_sortie: CODE, anomalies: ANOMALIES, attendues, total, suites: tableau, retenues_non_jouees: absentes, non_applicables: NON_APPLICABLES, non_retenues: NON_RETENUES, non_classes: nonClasses, comparaison_chromium: process.env.CP_RAPPORT_CHROMIUM || null, isolation: iso };
fs.writeFileSync(out('rapport-webkit.json'), JSON.stringify(rapport, null, 1));

const md = ['# Rapport WebKit ClimPilot (INDICATIF — ne bloque rien)', '',
  `- Commit testé : \`${sha}\` (branche ${branche})${sale ? ' — ATTENTION : arbre de travail modifié' : ' — arbre propre'}`, `- Date : ${rapport.date}`,
  `- Moteur : WebKit ${rapport.webkit || '(version non relevée)'} de Playwright (profil « iPhone 13 » de tests/lib.mjs) — **ce n'est pas le Safari d'un iPhone**`,
  `- Verdict : **${verdict}** (code ${CODE}) — ${total.PASS} réussis, ${total.FAIL} échoués, ${total.SKIP} SKIP, ${total.NON_BLOQUANT} non bloquants`,
  `- Suites : ${n(/^VERTE/)} vertes, ${n(/BANC/)} rouges « banc », ${n(/APPLI/)} rouges « appli », ${n(/NON CLASSÉ/)} rouges non classées${absentes.length ? ` ; retenues non jouées dans ce passage : ${absentes.join(', ')}` : ''}`,
  `- Comparaison avec Chromium : ${chromium ? `\`${process.env.CP_RAPPORT_CHROMIUM}\` (commit ${chromium.commit || '?'})` : 'non faite (CP_RAPPORT_CHROMIUM absent)'}`, '',
  ...(ANOMALIES.length ? ['## Anomalies du passage (code 1)', '', ...ANOMALIES.map((a) => '- ' + a), ''] : []),
  '## Suites', '', '| Suite | Classement | Réussis | Échoués | SKIP | Non bloquant | Code | Durée |', '|---|---|---:|---:|---:|---:|---:|---:|'];
for (const e of tableau) md.push(`| ${e.suite} | ${e.classe} | ${e.PASS} | ${e.FAIL} | ${e.SKIP} | ${e.NON_BLOQUANT} | ${e.code} | ${e.duree_s} s |`);
for (const [s, r] of Object.entries(NON_APPLICABLES)) md.push(`| ${s} | NON APPLICABLE EN WEBKIT : ${r} | — | — | — | — | — | — |`);
for (const [s, r] of Object.entries(NON_RETENUES)) if (!jouees.includes(s)) md.push(`| ${s} | NON RETENUE dans le passage par défaut : ${r} | — | — | — | — | — | — |`);
const ech = tableau.filter((e) => e.echecs.length);
if (ech.length) {
  md.push('', '## Échecs', '');
  for (const e of ech) for (const x of e.echecs) md.push(`- **${e.suite}** — ${x.nom} — cause : **${x.cause}**${x.raison ? ' (' + x.raison + ')' : ''} — Chromium : ${x.chromium}${x.detail ? '\n  - observé : ' + x.detail.replace(/\s+/g, ' ') : ''}`);
}
const nb = tableau.flatMap((e) => e.non_bloquants.map((x) => `- ${e.suite} : ${x}`));
if (nb.length) md.push('', '## Non bloquants (jamais comptés comme réussis)', '', ...nb);
md.push('', '## Isolation réseau', '', `- Isolation du noyau : ${iso.noyau}`, `- Tentatives arrivées au mandataire « refus » du navigateur (toutes refusées) : ${iso.mandataire}`,
  `- Tentatives vues par Playwright : ${iso.playwright} ; refus de la garde Node : ${iso.node} ; de la garde Python : ${iso.python}`,
  "- Service worker bloqué dans les suites WebKit, autorisé seulement dans l'autotest d'isolation ; cache, mise à jour et hors ligne de la PWA : Chromium seulement.");
fs.writeFileSync(out('rapport-webkit.md'), md.join('\n') + '\n');
console.log('\n' + md.join('\n'));
process.exitCode = CODE;
