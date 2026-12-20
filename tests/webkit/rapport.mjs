// OUTILLAGE-8 (20/12/2026) — rapport de la batterie WebKit INDICATIVE (tests/webkit/lancer.sh) : rapport-webkit.md et rapport-webkit.json
// dans CP_TEST_OUT. Mêmes règles que tests/isolation/rapport.mjs : un résultat absent n'est jamais compté réussi ; « INSTABLE » et
// « À TRANCHER » restent non bloquants et listés. En plus : chaque échec est rapproché de tests/webkit/classement.mjs (banc / appli),
// sinon il est « NON CLASSÉ ». Facultatif : CP_RAPPORT_CHROMIUM = chemin d'un rapport.json de run-all.sh (même commit), pour dire
// si le même contrôle échoue aussi en Chromium. Ne contient que des noms de suites, de contrôles, des comptes et des noms d'hôtes.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { out, OUT, RACINE } from '../env.mjs';
import { RETENUES, NON_APPLICABLES, NON_RETENUES, CONNUS } from './classement.mjs';

const sh = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (_) { return null; } };
const lire = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { return null; } };
const lignes = (canal) => { try { return fs.readFileSync(out('isolation', canal + '.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (_) { return []; } };
const fichierRes = (s) => s === 'autotest-isolation' ? 'resIsolation.json' : 'res' + s.replace(/^suite/, '').split('-')[0] + '.json';
const NON_BLOQUANTS = ['INSTABLE', 'À TRANCHER'];

const sha = sh('git', ['-C', RACINE, 'rev-parse', 'HEAD']), branche = sh('git', ['-C', RACINE, 'rev-parse', '--abbrev-ref', 'HEAD']);
const sale = sh('git', ['-C', RACINE, 'status', '--porcelain', '--untracked-files=no']);
const nav = lire(out('isolation', 'versions-navigateur.json')) || {};
const codes = Object.fromEntries((fs.existsSync(out('codes.txt')) ? fs.readFileSync(out('codes.txt'), 'utf8').trim().split('\n').filter(Boolean) : []).map((l) => { const [n, c, d] = l.split(' '); return [n, { code: +c, duree: +d }]; }));
const chromium = process.env.CP_RAPPORT_CHROMIUM ? lire(process.env.CP_RAPPORT_CHROMIUM) : null;
const echecChromium = (suite, nom) => { if (!chromium) return 'non comparé'; const e = (chromium.etapes || []).find((x) => x.etape === suite); if (!e) return 'suite absente du rapport Chromium'; return e.echecs.includes(nom) ? 'ÉCHOUE AUSSI en Chromium' : 'vert en Chromium'; };
/* un détail est découpé en parties (« | ») ; les rapports tronquent le détail à 400 caractères : une dernière partie coupée n'est pas jugée */
const partiesDetail = (d) => { const p = String(d || '').split(' | '); if (String(d || '').length >= 395 && p.length > 1) p.pop(); return p; };
const classer = (suite, nom, detail) => CONNUS.find((c) => c.suite === suite && (c.plantage ? nom === null : c.motif.test(nom || ''))
  && (!c.detail || (nom !== null && partiesDetail(detail).every((x) => c.detail.test(x.trim()))))) || null;

const jouees = Object.keys(codes);
const tableau = jouees.map((suite) => {
  const c = codes[suite], r = lire(out(fichierRes(suite)));
  const e = { suite, code: c.code, duree_s: c.duree, PASS: 0, FAIL: 0, SKIP: 0, NON_BLOQUANT: 0, echecs: [], non_bloquants: [], classe: '' };
  if (!r) { const k = classer(suite, null); e.echecs.push({ nom: '(plantage : pas de résultat, code ' + c.code + ')', cause: k ? k.cause : 'non classé', raison: k ? k.raison : 'voir journaux/' + suite + '.log', chromium: '—' }); e.FAIL = 1; }
  else for (const t of r) {
    if (t.ok === 'PASS') e.PASS++;
    else if (t.ok === 'SKIP') e.SKIP++;
    else if (NON_BLOQUANTS.includes(t.ok)) { e.NON_BLOQUANT++; e.non_bloquants.push(t.ok + ' : ' + t.name); }
    else { e.FAIL++; const k = classer(suite, t.name, t.detail); e.echecs.push({ nom: t.name, detail: String(t.detail || '').slice(0, 300), cause: k ? k.cause : 'non classé', raison: k ? k.raison : '', chromium: echecChromium(suite, t.name) }); }
  }
  if (r && c.code !== 0 && !e.FAIL) { const k = classer(suite, null); e.FAIL = 1; e.echecs.push({ nom: '(code de sortie ' + c.code + ' sans échec écrit)', cause: k ? k.cause : 'non classé', raison: k ? k.raison : 'voir journaux/' + suite + '.log', chromium: '—' }); }
  e.classe = !e.FAIL ? (e.SKIP ? 'VERTE (avec SKIP)' : 'VERTE')
    : e.echecs.some((x) => x.cause === 'non classé') ? 'ROUGE NON CLASSÉ (à examiner)'
    : e.echecs.some((x) => x.cause === 'appli') ? "ROUGE À CAUSE DE L'APPLI (défaut probable sur Safari)"
    : 'ROUGE À CAUSE DU BANC (partie Chromium seulement)';
  return e;
});
const absentes = RETENUES.filter((s) => !jouees.includes(s));
const n = (re) => tableau.filter((e) => re.test(e.classe)).length;
const total = tableau.reduce((t, e) => ({ PASS: t.PASS + e.PASS, FAIL: t.FAIL + e.FAIL, SKIP: t.SKIP + e.SKIP, NON_BLOQUANT: t.NON_BLOQUANT + e.NON_BLOQUANT }), { PASS: 0, FAIL: 0, SKIP: 0, NON_BLOQUANT: 0 });
const nonClasses = tableau.flatMap((e) => e.echecs.filter((x) => x.cause === 'non classé').map((x) => e.suite + ' : ' + x.nom));
const verdict = nonClasses.length ? `NOUVEAU ROUGE NON CLASSÉ (${nonClasses.length}) — à examiner`
  : n(/APPLI/) ? `rouges déjà classés seulement (${n(/APPLI/)} suite(s) « appli », ${n(/BANC/)} « banc »)`
  : n(/BANC/) ? `vert, sauf rouges « banc » déjà classés (${n(/BANC/)} suite(s))` : 'tout vert';
const iso = { noyau: process.env.CP_DANS_NETNS === '1' ? 'OUI (unshare -n)' : 'NON (CP_SANS_NETNS=1 : gardes logicielles seulement)',
  mandataire: lignes('navigateur-mandataire').length, playwright: lignes('navigateur-requetes').length, node: lignes('node').length, python: lignes('python').length };
const rapport = { date: new Date().toISOString(), commit: sha, branche, arbre_modifie: !!sale, sortie: OUT, navigateur: 'webkit', webkit: nav.chromium || null, // autotest.mjs écrit la version du navigateur lancé sous la clé « chromium »
  verdict, total, suites: tableau, retenues_non_jouees: absentes, non_applicables: NON_APPLICABLES, non_retenues: NON_RETENUES, non_classes: nonClasses, comparaison_chromium: process.env.CP_RAPPORT_CHROMIUM || null, isolation: iso };
fs.writeFileSync(out('rapport-webkit.json'), JSON.stringify(rapport, null, 1));

const md = ['# Rapport WebKit ClimPilot (INDICATIF — ne bloque rien)', '',
  `- Commit testé : \`${sha}\` (branche ${branche})${sale ? ' — ATTENTION : arbre de travail modifié' : ' — arbre propre'}`, `- Date : ${rapport.date}`,
  `- Moteur : WebKit ${rapport.webkit || '(version non relevée)'} de Playwright (profil « iPhone 13 » de tests/lib.mjs) — **ce n'est pas le Safari d'un iPhone**`,
  `- Verdict : **${verdict}** — ${total.PASS} réussis, ${total.FAIL} échoués, ${total.SKIP} SKIP, ${total.NON_BLOQUANT} non bloquants`,
  `- Suites : ${n(/^VERTE/)} vertes, ${n(/BANC/)} rouges « banc », ${n(/APPLI/)} rouges « appli », ${n(/NON CLASSÉ/)} rouges non classées${absentes.length ? ` ; retenues non jouées dans ce passage : ${absentes.join(', ')}` : ''}`,
  `- Comparaison avec Chromium : ${chromium ? `\`${process.env.CP_RAPPORT_CHROMIUM}\` (commit ${chromium.commit || '?'})` : 'non faite (CP_RAPPORT_CHROMIUM absent)'}`, '',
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
  '- En WebKit, le service worker est bloqué dans les suites (tests/env.mjs) ; seul l\'autotest d\'isolation l\'autorise.');
fs.writeFileSync(out('rapport-webkit.md'), md.join('\n') + '\n');
console.log('\n' + md.join('\n'));
process.exitCode = nonClasses.length ? 1 : 0;
