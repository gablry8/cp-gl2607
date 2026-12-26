// Suite AM — CORRECTIF-PETITS-2 (25/12/2026) : une modification faite sur un appareil n'est plus effacée par un autre appareil qui n'y a pas touché.
//  Cause : l'écran « Clients » rangeait deux nombres calculés (_ca, _n) dans chaque fiche, et l'appli complète en mémoire les champs absents ; à l'enregistrement,
//  la fusion (cpMergeArr) croyait tous les éléments modifiés ici, et « l'appareil actuel gagne ». Une seule règle maintenant (cpMemeFiche), partagée avec le compte « pas encore envoyé ».
//  AM1 (Node) : cpMerge, fonctions EXTRAITES d'index.html au moment du test ; ce qui est ignoré, ce qui ne l'est pas, et le compte d'accord avec la fusion.
//  AM2 à AM6 (banc deux appareils) : l'histoire de la relecture, avec et sans l'écran « Clients », dans les deux sens ; client supprimé ; devis neuf ; même client des deux côtés ; anciens _ca / _n.
//  AM7 : tous les écrans ouverts, chaque liste comparée à la base. AM8 (lot 2) : le compte. AM9 (lot 3) : la ligne de « À faire » suit la barre du haut.
// Banc : tests/banc-appareils.mjs. Horloge : REF.horloge (tests/lib.mjs). Données fictives. Aucun réseau.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import { serveurCommun, appareil, calme, pret, lire, jsonb, couper, retablir, revenir, fermerNavigateur } from './banc-appareils.mjs';
const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), G = 'Deux appareils (PETITS-2)', j = (o) => JSON.stringify(o), cl = (o) => JSON.parse(j(o));
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AM_PARTIES || '').split(',').filter(Boolean), partie = (n) => !PARTIES.length || PARTIES.includes(String(n)); // débogage : CP_AM_PARTIES=1,2
const H = Date.parse(REF.horloge), HEURE = 3600000, V1 = new Date(H - HEURE).toISOString();

/* ================= AM1 — la fusion, dans Node ================= */
const src = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const fonction = (nom) => { const i = src.indexOf('\nfunction ' + nom + '('); if (i < 0) return ''; const f = src.slice(i + 1).search(/\n(?:async function |function |let |const |var |\/\*|\(function)/); return src.slice(i + 1, i + 1 + f); };
const bloc = (debut, fin) => { const a = src.indexOf(debut); if (a < 0) return ''; const b = src.indexOf(fin, a); return src.slice(a, b < 0 ? undefined : b); };
const FN = new Function([bloc('\nconst CP_ID_OK', '\n/* S : texte venu'), bloc('\nfunction cpIdDerive(', '\nfunction cpIdsValider('), ...['cpMemeContenu', 'cpStable', 'cpSame', 'cpIdArr', 'cpChampCalcule', 'cpChampVide', 'cpChampDefaut', 'cpMemeFiche', 'cpMergeArr', 'cpMerge', 'cpFusionEtats'].map(fonction),
  bloc('\nconst CP_ATT_CLES', '\n/* P3 (06/11/2026) — seconde passe')].join('\n') + '\nreturn {cpMerge,cpNbAttente};')();
const D = (id, x) => Object.assign({ id, num: 'D-' + id, statut: 'envoye', cNom: 'Client Essai', nbMach: 2, notes: '', machines: [{ marque: 'M', ref: 'R' }] }, x), C = (id, x) => Object.assign({ id, nom: 'Client ' + id, tel: '0300000001' }, x);
const ELEC = { elecMode: 'auto', breakerManual: 'Disjoncteur 20A', breakerQte: 2, differential: false, diffQte: 1, proximity: false, machines: [{ marque: 'M', ref: 'R', breaker: '', maxCurrent: 0 }] };
const FUS = (k, b, l, d) => { const M = FN.cpMerge(b == null ? null : { [k]: b }, { [k]: cl(l) }, { [k]: cl(d) }); return M[k]; };
if (partie(1)) {
  /* [nom, liste, base, ce que CET appareil a écrit seul] : la modification de l'autre appareil est gardée, sa suppression aussi */
  const seul = [
    ['nombres calculés par l\'écran « Clients » (_ca, _n)', 'cp2_clients', C('1'), C('1', { _ca: 1200, _n: 3 })],
    ['anciens _ca / _n encore au serveur, retirés ici', 'cp2_clients', C('1', { _ca: 1200, _n: 3 }), C('1')],
    ['champs vides d\'un client complétés, type « Particulier »', 'cp2_clients', C('1'), C('1', { mail: '', adr: '', ville: '', siren: '', notes: '', type: 'Particulier' })],
    ['six champs électriques d\'un devis, et ceux de ses machines', 'cp2_devis', D('1'), D('1', ELEC)],
    ['champs vides d\'une intervention', 'cp2_dep', { id: '1', num: 'I-1', cNom: 'A' }, { id: '1', num: 'I-1', cNom: 'A', cTel: '', cMail: '', cAdr: '', cVille: '', cSiren: '', notes: '' }],
    ['champs vides d\'une location', 'cp2_loc', { id: '1', cNom: null }, { id: '1', cNom: '', cTel: '', notes: '' }],
    ['champs vides d\'un contrat', 'cp2_contrats', { id: '1', prix: 150 }, { id: '1', prix: 150, clientNom: '', type: '' }],
    ['champs vides d\'une machine', 'cp2_equip', { id: '1', client: 'A' }, { id: '1', client: 'A', marque: '', serie: '' }],
    ['quantités absentes d\'une fiche fluide, mises à 0', 'cp2_fluides', { id: '1', num: 'FI-1', qrec: '' }, { id: '1', num: 'FI-1', desc: '', qv: 0, qrec: 0, charge: 0 }],
  ];
  for (const [nom, k, b, l] of seul) {
    const autre = Object.assign(cl(b), { obs: 'fait ailleurs' }), m = FUS(k, [b, { id: 'z', nom: 'témoin' }], [l, { id: 'z', nom: 'témoin' }], [autre, { id: 'z', nom: 'témoin' }]);
    r('AM1 — ' + nom + ' : la modification de l\'autre appareil est gardée', m.length === 2 && j(m[0]) === j(autre), m);
    r('AM1 — ' + nom + ' : supprimé sur l\'autre appareil → reste supprimé', FUS(k, [b], [l], []).length === 0, FUS(k, [b], [l], []));
    r('AM1 — ' + nom + ' : supprimé ici, seulement complété ailleurs → reste supprimé', FUS(k, [b], [], [l]).length === 0, FUS(k, [b], [], [l]));
    const n = FN.cpNbAttente({ [k]: [b] }, { [k]: [l] }, H).n; r('AM1 — ' + nom + ' : le compte « pas encore envoyé » dit la même chose (0)', n === 0, { n });
  }
  /* [nom, liste, base, geste fait ici] : une vraie modification compte toujours, l'appareil actuel gagne (vert avant comme après) */
  const SIG = { at: REF.horloge, nom: 'M. Essai' }, FAC = { num: 'TEST-F-1', montant: 10, payeLe: null };
  const geste = [
    ['un champ vidé', 'cp2_clients', C('1'), C('1', { tel: '' })], ['un téléphone changé', 'cp2_clients', C('1'), C('1', { tel: '0300000009', _ca: 5, _n: 1 })], ['un client passé « Professionnel »', 'cp2_clients', C('1'), C('1', { type: 'Professionnel' })],
    ['montant envoyé retenu (figEnv)', 'cp2_devis', D('1'), D('1', { figEnv: { bill: 100 } })], ['contrat noté « créé » (ctrFaits)', 'cp2_devis', D('1'), D('1', { ctrFaits: ['a'] })], ['le statut', 'cp2_devis', D('1'), D('1', { statut: 'refuse' })],
    ['la signature', 'cp2_devis', D('1'), D('1', { signature: SIG })], ['la signature en attente', 'cp2_devis', D('1'), D('1', { signatureEnAttente: SIG })], ['une facture', 'cp2_devis', D('1'), D('1', { facSolde: FAC })],
    ['un disjoncteur choisi', 'cp2_devis', D('1'), D('1', { breakerManual: 'Disjoncteur 32A' })], ['un disjoncteur de plus', 'cp2_devis', D('1'), D('1', { breakerQte: 3 })], ['le disjoncteur d\'une machine', 'cp2_devis', D('1'), D('1', { machines: [{ marque: 'M', ref: 'R', breaker: 'Disjoncteur 16A' }] })],
    ['le calcul figé d\'une intervention (facFig)', 'cp2_dep', { id: '1', facNum: 'F-1' }, { id: '1', facNum: 'F-1', facFig: { mo: 1 } }], ['une quantité de fluide', 'cp2_fluides', { id: '1' }, { id: '1', qv: 1.2 }], ['une quantité remise à 0', 'cp2_fluides', { id: '1', qv: 1.2 }, { id: '1', qv: 0 }],
    ['un champ « _ca » ailleurs que chez un client', 'cp2_devis', D('1'), D('1', { _ca: 5 })],
  ];
  for (const [nom, k, b, l] of geste) { const autre = Object.assign(cl(b), { obs: 'fait ailleurs' }), m = FUS(k, [b], [l], [autre]), s = FUS(k, [b], [l], []);
    /* le contenu écrit ici est toujours là ; les états terminaux passent ensuite par la seconde passe, inchangée */
    const garde = (x) => !!x && Object.keys(l).every((c) => j(x[c]) === j(l[c])); r('AM1 — un vrai changement ici reste un changement : ' + nom, m.length === 1 && garde(m[0]) && s.length === 1 && garde(s[0]), { m, s }); }
  /* même élément changé des deux côtés, états terminaux : comme avant */
  const m1 = FUS('cp2_clients', [C('1')], [C('1', { tel: 'ici' })], [C('1', { tel: 'ailleurs', _ca: 1 })]); r('AM1 — même client changé des deux côtés : l\'appareil actuel gagne, comme avant', m1.length === 1 && m1[0].tel === 'ici', m1);
  for (const [nom, x, ok] of [['signé', { statut: 'accepte', signature: SIG }, (d) => d.statut === 'accepte' && !!d.signature], ['facturé', { statut: 'accepte', facSolde: FAC }, (d) => !!d.facSolde], ['annulé', { statut: 'annule', annulation: { at: H, motif: 'abandon' } }, (d) => d.statut === 'annule' && !!d.annulation]]) {
    const a = FUS('cp2_devis', [D('1')], [D('1', Object.assign({ notes: 'écrit ici' }, ELEC))], [D('1', x)])[0], b = FUS('cp2_devis', [D('1')], [D('1', x)], [D('1', { notes: 'écrit ailleurs' })])[0], c = FUS('cp2_devis', [D('1')], [D('1', ELEC)], [D('1', x)])[0];
    r('AM1 — devis ' + nom + ' d\'un côté, modifié ou seulement complété de l\'autre : l\'état gagne, comme avant', ok(a) && ok(b) && ok(c), { a, b, c }); }
  r('AM1 — premier passage (pas de base) : l\'appareil actuel gagne, comme avant', FUS('cp2_clients', null, [C('1', { _ca: 5 })], [C('1', { tel: 'ailleurs' })])[0].tel === '0300000001', '');
}

/* ================= banc : données fabriquées par l'appli ================= */
let K = null;
if (!PARTIES.length || PARTIES.some((n) => +n > 1)) { const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge }); await A.p.evaluate(SEED);
  K = await A.p.evaluate(() => { const jour = todayISO(); CLIENTS.push({ id: 'cA', nom: 'Client Alpha' }, { id: 'cB', nom: 'Client Beta', tel: '0300000002' }, { id: 'cC', nom: 'Client Gamma', tel: '0300000003' }); save(LS.clients, CLIENTS);
    /* un devis de l'ancien formulaire, sans protections électriques */
    DEVIS.push({ id: 'vieux', num: 'DV-VIEUX', created: Date.now(), statut: 'accepte', type: 'Monosplit', nbMach: 1, nbSplit: 1, cNom: 'Client Alpha', cType: 'Professionnel', machines: [{ marque: 'M', ref: 'R', achat: 100, marge: 35 }], splits: [{ puiss: 3.5, liaison: 'Liaison 1/4 - 3/8', long: 5, cableInter: 'Câble 5G1,5' }], goulottes: [], extras: [], heures: 4, moMode: 'forfait', rateChoice: String(P.defaultRate), zone: '0-10 km', mes: 'Monosplit', tests: '0', acces: '0', support: 'Aucun', pompeType: 'Aucune' }); save(LS.devis, DEVIS);
    DEP.push({ id: 'dep1', num: 'I-1', cNom: 'Client Alpha', date: jour, statut: 'brouillon', itype: 'dep', heures: 2, pieces: [] }, { id: 'dep2', num: 'I-2', cNom: 'Client Beta', date: jour, statut: 'facturee', facNum: 'TEST-F-1', facDate: jour, itype: 'mes', heures: 1, pieces: [] }); save(LS.dep, DEP);
    LOC.push({ id: 'loc1', num: 'L-1', cNom: 'Client Alpha', date: jour, statut: 'brouillon' }); save(LS.loc, LOC); CTR.push({ id: 'ctr1', clientNom: 'Client Alpha', prix: 150, visites: 1, prochaineVisite: jour, actif: true, facs: [] }); save('cp2_contrats', CTR);
    EQUIP.push({ id: 'eq1', client: 'Client Alpha', modele: 'X1', fluide: 'R32', charge: 1.2 }); save('cp2_equip', EQUIP); FLU.push({ id: 'flu1', num: 'FI-1', date: jour, client: 'Client Alpha', fluide: 'R32', nature: 'mise en service', charge: 1.2 }); save('cp2_fluides', FLU);
    localStorage.setItem('cpnext_tasks', JSON.stringify([{ id: 't1', title: 'Appeler', done: false }])); return cpLocalData(); });
  await A.ctx.close();
  /* comme des fiches écrites avant ces champs : tout ce qui est vide ou au réglage de départ est absent */
  const vide = (v) => v == null || v === '' || v === false || v === 0 || (typeof v === 'object' && !Object.keys(v).length);
  ['cp2_clients', 'cp2_devis', 'cp2_dep', 'cp2_loc', 'cp2_contrats', 'cp2_equip', 'cp2_fluides'].forEach((k) => (K[k] || []).forEach((o) => { Object.keys(o).forEach((c) => { if (c !== 'id' && vide(o[c]) && !/^(facs|goulottes|extras|pieces)$/.test(c)) delete o[c]; }); delete o._ca; delete o._n;
    if (k === 'cp2_devis') ['elecMode', 'breakerManual', 'breakerQte', 'differential', 'diffQte', 'proximity'].forEach((c) => delete o[c]); })); }

/* un appareil connecté, à jour avec le serveur */
async function ouvrir(S, dev, o = {}) { const donnees = cl(o.donnees || K); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 };
  const A = await appareil(S, dev, { mobile: !!o.tel, connecte: true, horloge: REF.horloge, attente: 1200, contexte: { serviceWorkers: 'block' }, avant: async (p) => { await p.addInitScript(([L, v, h]) => {
    if (!localStorage.getItem('__am')) { localStorage.setItem('__am', '1'); Object.entries(L).forEach(([k, x]) => localStorage.setItem(k, JSON.stringify(x))); localStorage.setItem('cp2_sync_base', JSON.stringify(L)); localStorage.setItem('cp2_sync', JSON.stringify({ lastRemote: v })); localStorage.setItem('cpnext_sante', JSON.stringify({ derniereSynchroOk: h })); }
    window.print = function () {}; }, [donnees, V1, H - HEURE]); if (o.avant) await o.avant(p); } });
  A.S = S; await A.p.waitForFunction(() => window.nxStore && nxStore.ready, null, { timeout: 15000 }); await A.p.waitForTimeout(300); await pret(S, A); return A; }
/* envoi tout de suite, au lieu d'attendre 4 s, puis calme (rechargement compris) */
const envoyer = async (S, A) => { for (let i = 0; i < 4; i++) { await calme(S, A); const sale = await lire(S, A, async () => { if (!localStorage.getItem('cp2_dirty')) return false; clearTimeout(_pushT); await pushState(); return true; }).catch(() => true); if (!sale) return; } };
const srv = (S, k, id) => ((S.etat.data[k]) || []).find((x) => x.id === id);
const ecran = (A, v) => lire(A.S, A, (x) => { go(x); }, v).then(() => A.p.waitForTimeout(150));
/* la fiche client, par le vrai formulaire */
const modifClient = (A, id, champ, v) => lire(A.S, A, ([i, c, x]) => { editClient(i); document.getElementById('mc_' + c).value = x; saveClient(); return CLIENTS.find((y) => y.id === i)[c]; }, [id, champ, v]);
const enMemoire = (A, id) => lire(A.S, A, (i) => { const c = CLIENTS.find((x) => x.id === i); return c ? { tel: c.tel, notes: c.notes, _ca: c._ca, _n: c._n } : null; }, id);
const calculesAuServeur = (S) => { const V = Object.values(S.etat.data.cp2_clients || {}); return V.filter((c) => '_ca' in c || '_n' in c).length; };
const taches = [], essai = (n, nom, f) => { if (partie(n)) taches.push(async () => { const L = [], t0 = Date.now(); let m;
  try { await Promise.race([f(async (S, dev, o) => { const A = await ouvrir(S, dev, o); L.push(A); return A; }), new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de 150 s')), 150000); })]); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 380)); } finally { clearTimeout(m); }
  const errs = L.flatMap((A) => A.errs).filter((x) => !(/^AM7/.test(nom) && /^PAGEERR (TypeError: )?Failed to fetch$/.test(x))); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); console.log('INFO  ' + nom + ' : ' + Math.round((Date.now() - t0) / 1000) + ' s'); }); };

/* ---------- AM2 : l'histoire de la relecture ---------- */
/* COMPLET : fiches clients sans aucun champ vide à compléter, donc le témoin est vert avant comme après ; K : fiches incomplètes (seconde cause) */
const COMPLET = K && Object.assign(cl(K), { cp2_clients: K.cp2_clients.map((c) => Object.assign({ tel: '', mail: '', adr: '', ville: '', siren: '', notes: '', type: 'Particulier' }, c)) });
for (const [sens, coupeEstTel] of [['téléphone sans réseau, PC en ligne', true], ['PC sans réseau, téléphone en ligne', false]]) for (const [cas, clients, donnees] of [['écran « Clients » ouvert', true, COMPLET], ['sans l\'écran « Clients » (témoin)', false, COMPLET], ['fiches incomplètes, sans l\'écran « Clients »', false, K]])
  essai(2, `AM2 — ${sens}, ${cas}`, async (O) => {
    const nom = `AM2 — ${sens}, ${cas}`, S = serveurCommun(REF.horloge), X = await O(S, 'coupe', { tel: coupeEstTel, donnees }), Y = await O(S, 'enligne', { tel: !coupeEstTel, donnees });
    await couper(S, X); if (clients) await ecran(X, 'clients');
    if (clients) await modifClient(X, 'cA', 'notes', 'écrit sans réseau'); else await lire(S, X, () => { CLIENTS.find((c) => c.id === 'cA').notes = 'écrit sans réseau'; save(LS.clients, CLIENTS); });
    await modifClient(Y, 'cB', 'tel', '0399999999'); await envoyer(S, Y); const avant = (srv(S, 'cp2_clients', 'cB') || {}).tel, c0 = S.conflits;
    await retablir(S, X); await envoyer(S, X); await revenir(S, Y); await envoyer(S, Y);
    const s = { A: srv(S, 'cp2_clients', 'cA'), B: srv(S, 'cp2_clients', 'cB') }, x = await enMemoire(X, 'cB'), y = await enMemoire(Y, 'cB'), ya = await enMemoire(Y, 'cA');
    r(nom + ' : le nouveau numéro de B est gardé partout, la note de A aussi', avant === '0399999999' && S.conflits > c0 && s.B.tel === '0399999999' && x.tel === '0399999999' && y.tel === '0399999999' && s.A.notes === 'écrit sans réseau' && ya.notes === 'écrit sans réseau', { avant, conflits: S.conflits - c0, serveur: s, x, y, ya });
    r(nom + ' : aucun nombre calculé n\'arrive au serveur', calculesAuServeur(S) === 0, { n: calculesAuServeur(S) }); });

/* ---------- AM3 : client supprimé ---------- */
essai(3, 'AM3 — suppression', async (O) => {
  const S = serveurCommun(REF.horloge), T = await O(S, 'tel', { tel: true }), P = await O(S, 'pc'); await couper(S, T); await ecran(T, 'clients'); await modifClient(T, 'cA', 'notes', 'écrit sans réseau');
  P.reponses.push(true); await lire(S, P, () => { go('clients'); delClient('cC'); }); await envoyer(S, P); const parti = !srv(S, 'cp2_clients', 'cC');
  await retablir(S, T); await envoyer(S, T); await revenir(S, P); await envoyer(S, P); const t = await enMemoire(T, 'cC'), p = await enMemoire(P, 'cC');
  r('AM3 — client C supprimé sur le PC, téléphone qui a seulement ouvert « Clients » et modifié A : C reste supprimé partout, A est gardé', parti && !srv(S, 'cp2_clients', 'cC') && t === null && p === null && srv(S, 'cp2_clients', 'cA').notes === 'écrit sans réseau', { parti, serveur: srv(S, 'cp2_clients', 'cC'), t, p });
  /* témoin : supprimé sur le PC, VRAIMENT modifié sur le téléphone → gardé, comme avant */
  await couper(S, T); await modifClient(T, 'cB', 'notes', 'vraie modification'); P.reponses.push(true); await lire(S, P, () => { delClient('cB'); }); await envoyer(S, P); await retablir(S, T); await envoyer(S, T);
  r('AM3 — témoin : client supprimé sur le PC mais vraiment modifié sur le téléphone → gardé, comme avant', (srv(S, 'cp2_clients', 'cB') || {}).notes === 'vraie modification', srv(S, 'cp2_clients', 'cB')); });

/* ---------- AM4 : devis neuf fait par le nouveau formulaire ---------- */
essai(4, 'AM4 — devis neuf', async (O) => {
  const S = serveurCommun(REF.horloge), P = await O(S, 'pc'), T = await O(S, 'tel', { tel: true });
  const id = await lire(S, P, async () => { const W = (ms) => new Promise((z) => setTimeout(z, ms)), n = NXD2.newDevis('depannage', { client: 'Client Beta' }); n.cNom = 'Client Beta'; NXD2.derive(n); DEVIS.push(n); save(LS.devis, DEVIS); openDevis(n.id); await W(200); nxd2.save(); await W(100); nxd2.close(); go('tous'); return n.id; }); await envoyer(S, P);
  const neuf = srv(S, 'cp2_devis', id), sansElec = !!neuf && neuf.elecMode === undefined; await revenir(S, T); await envoyer(S, T); const recu = await lire(S, T, (i) => { const d = DEVIS.find((x) => x.id === i); return d && { elec: d.elecMode }; }, id);
  r('AM4 — mise en place : devis neuf envoyé sans protections électriques, reçu et complété en mémoire par le téléphone', sansElec && recu && recu.elec === 'auto', { neuf: neuf && Object.keys(neuf), recu });
  const autre = await lire(S, T, () => DEVIS.find((d) => d.v === 2 && d.statut === 'brouillon' && d.cNom !== 'Client Beta').id); await couper(S, T);
  await lire(S, T, (i) => { DEVIS.find((d) => d.id === i).notes = 'écrit sans réseau'; save(LS.devis, DEVIS); }, autre);
  const okPC = await lire(S, P, async (i) => { const W = (ms) => new Promise((z) => setTimeout(z, ms)); openDevis(i); await W(200); NXD2.api.cur().notes = 'modifié sur le PC'; const ok = nxd2.save(); await W(100); nxd2.close(); go('tous'); return ok; }, id); await envoyer(S, P); const c0 = S.conflits;
  await retablir(S, T); await envoyer(S, T); await revenir(S, P); await envoyer(S, P); const t = await lire(S, T, ([a, b]) => [a, b].map((i) => (DEVIS.find((d) => d.id === i) || {}).notes), [id, autre]), p = await lire(S, P, ([a, b]) => [a, b].map((i) => (DEVIS.find((d) => d.id === i) || {}).notes), [id, autre]), att = j(['modifié sur le PC', 'écrit sans réseau']);
  r('AM4 — devis neuf modifié sur le PC, un AUTRE devis modifié sur le téléphone sans réseau : les deux gardés, partout', okPC !== false && S.conflits > c0 && j([srv(S, 'cp2_devis', id).notes, srv(S, 'cp2_devis', autre).notes]) === att && j(t) === att && j(p) === att, { conflits: S.conflits - c0, serveur: [srv(S, 'cp2_devis', id).notes, srv(S, 'cp2_devis', autre).notes], t, p }); });

/* ---------- AM5 : même client changé des deux côtés ---------- */
essai(5, 'AM5 — même client', async (O) => {
  const S = serveurCommun(REF.horloge), T = await O(S, 'tel', { tel: true }), P = await O(S, 'pc'); await couper(S, T); await ecran(T, 'clients'); await modifClient(T, 'cB', 'tel', '0311111111'); await modifClient(P, 'cB', 'tel', '0322222222'); await envoyer(S, P); await retablir(S, T); await envoyer(S, T);
  r('AM5 — même client changé des deux côtés : celui qui fusionne gagne, comme avant', srv(S, 'cp2_clients', 'cB').tel === '0311111111' && (await enMemoire(T, 'cB')).tel === '0311111111', srv(S, 'cp2_clients', 'cB')); });

/* ---------- AM6 : _ca et _n déjà enregistrés ---------- */
essai(6, 'AM6 — anciens nombres', async (O) => {
  const donnees = cl(K); donnees.cp2_clients.forEach((c) => { c._ca = 1000; c._n = 2; }); const S = serveurCommun(REF.horloge), A = await O(S, 'pc', { donnees }); await ecran(A, 'clients');
  const e = await lire(S, A, () => ({ restent: CLIENTS.filter((c) => '_ca' in c || '_n' in c).length, n: cpNbAttente(JSON.parse(localStorage.getItem('cp2_sync_base')), cpLocalData()).n }));
  r('AM6 — _ca et _n déjà enregistrés : retirés des fiches à l\'ouverture, sans compter comme une modification', e.restent === 0 && e.n === 0, { restent: e.restent, n: e.n });
  await couper(S, A); await modifClient(A, 'cA', 'notes', 'un geste'); const n = await lire(S, A, () => cpNbAttente(JSON.parse(localStorage.getItem('cp2_sync_base')), cpLocalData()).detail); r('AM6 — puis un client modifié : « 1 client »', j(n) === j(['1 client']), n);
  await retablir(S, A); await envoyer(S, A); r('AM6 — envoyé : le serveur n\'a plus ces nombres', calculesAuServeur(S) === 0, { n: calculesAuServeur(S) });
  /* sauvegarde à l'ancien format : appliquée sans recharger la page, donc sans repasser par la lecture au démarrage */
  A.reponses.push(true); const imp = await lire(S, A, async (clients) => { importJSON({ value: '', files: [new File([JSON.stringify({ clients })], 'ancienne.json', { type: 'application/json' })] }); await new Promise((z) => setTimeout(z, 500));
    return { n: CLIENTS.length, vus: CLIENTS.some((c) => c.nom === 'Venu du fichier'), restent: CLIENTS.concat(JSON.parse(localStorage.getItem(LS.clients))).filter((c) => '_ca' in c || '_n' in c).length }; }, [{ id: 'cA', nom: 'Venu du fichier', _ca: 5, _n: 1 }]);
  r('AM6 — ancienne sauvegarde importée : ces nombres n\'entrent pas', imp.n === 1 && imp.vus && imp.restent === 0, imp); });
essai(6, 'AM6 bis — affichage', async (O) => {
  const S = serveurCommun(REF.horloge), A = await O(S, 'pc'); const e = await lire(S, A, () => { go('clients'); const lig = [...document.querySelectorAll('#clientTable tbody tr')].map((t) => [t.querySelector('b').textContent, t.children[4].textContent, t.children[5].textContent]);
    return { lig, att: CLIENTS.map((c) => { const D = DEVIS.filter((d) => d.cNom === c.nom); return [c.nom, String(D.length), eur(D.filter((d) => d.statut === 'accepte').reduce((s, d) => s + compute(d).totalHT, 0))]; }) }; });
  r('AM6 bis — l\'écran « Clients » affiche toujours le nombre de devis et le montant accepté de chacun', e.lig.length >= 6 && j(e.lig) === j(e.att) && e.lig.some((x) => x[1] !== '0') && e.lig.some((x) => /[1-9]/.test(x[2])), e);
  const f = await lire(S, A, () => { document.getElementById('csrch').value = 'beta'; renderClients(); const n = document.querySelectorAll('#clientTable tbody tr').length; document.getElementById('csrch').value = ''; renderClients(); return n; }); r('AM6 bis — la recherche filtre toujours', f === 1, { f }); });

/* ---------- AM7 : tous les écrans ---------- */
/* écrits par l'appli seule et PAS ignorés par la fusion (consigne : ni figEnv, ni signature, ni statut, ni facture) ; le risque est écrit dans docs/PETITS-2-COMPTE-RENDU.md */
const CONNUS = ['cp2_devis.figEnv', 'cp2_dep.facFig', 'cp2_devis.ctrFaits'];
for (const tel of [true, false]) essai(7, 'AM7 — ' + (tel ? 'iPhone' : 'PC'), async (O) => {
  const S = serveurCommun(REF.horloge), A = await O(S, 'dev', { tel }); await A.p.waitForTimeout(3500);
  const m = await A.p.evaluate(async (B) => { const W = (ms) => new Promise((z) => setTimeout(z, ms)), ko = {}, L = [...new Set([...document.querySelectorAll('.view')].map((v) => v.id.replace(/^v-/, '')).filter(Boolean))];
    const M = () => ({ cp2_clients: CLIENTS, cp2_devis: DEVIS, cp2_dep: DEP, cp2_loc: LOC, cp2_contrats: CTR, cp2_equip: EQUIP, cp2_fluides: FLU, cp2_prix_custom: load(LS.custom, []), cpnext_tasks: load('cpnext_tasks', []) });
    const regarder = (ou) => { const Z = M(); for (const k in Z) { const b = new Map((B[k] || []).map((x) => [x.id, x])); JSON.parse(JSON.stringify(Z[k])).forEach((y) => { const x = b.get(y.id); if (!x) return; new Set([...Object.keys(x), ...Object.keys(y)]).forEach((c) => { const u = { id: 1 }, v = { id: 1 }; if (x.nbMach !== undefined) u.nbMach = v.nbMach = x.nbMach;
      if (x[c] !== undefined) u[c] = x[c]; if (y[c] !== undefined) v[c] = y[c]; const n = typeof cpMemeFiche === 'function' ? (cpMemeFiche(k, u, v) ? 0 : 1) : (cpSame(u, v) ? 0 : 1); if (n && !ko[k + '.' + c]) ko[k + '.' + c] = ou; }); }); } };
    regarder('ouverture'); for (const v of L) { go(v); await W(90); regarder('écran ' + v); }
    const ouvrir = async (nom, f) => { try { f(); } catch (e) { ko['ouvrir ' + nom] = e.message; } await W(120); regarder(nom); document.querySelectorAll('.modal.on').forEach((x) => x.classList.remove('on')); try { nxd2.close(); } catch (e) { console.info('nxd2.close : ' + e.message); } go('dash'); };
    for (const c of CLIENTS.slice()) { await ouvrir('fiche complète', () => openClient360(c.id)); await ouvrir('fiche client', () => editClient(c.id)); } for (const d of DEVIS.slice()) await ouvrir('devis ' + (d.v === 2 ? d.lots[0].module : 'ancien formulaire'), () => openDevis(d.id));
    for (const d of DEP.slice()) await ouvrir('intervention', () => openDep(d.id)); await ouvrir('location', () => openLoc('loc1')); await ouvrir('contrat', () => openCtr('ctr1')); await ouvrir('machine', () => openEquip('eq1')); await ouvrir('fiche fluide', () => openFlu('flu1')); return { n: L.length, ko }; }, K);
  const autres = Object.keys(m.ko).filter((k) => !CONNUS.includes(k)); console.log('INFO  AM7 — écrits seuls, connus : ' + Object.keys(m.ko).filter((k) => CONNUS.includes(k)).map((k) => k + ' (' + m.ko[k] + ')').join(', ')); r(`AM7 — ${tel ? 'iPhone' : 'PC'}, tous les écrans et toutes les fiches ouverts : aucun champ écrit seul par l'appli ne passe pour une modification (sauf ceux écrits dans le compte rendu)`, m.n >= 30 && autres.length === 0, { n: m.n, autres: autres.map((k) => k + ' (' + m.ko[k] + ')'), connus: Object.keys(m.ko).filter((k) => CONNUS.includes(k)) }); });

/* ---------- AM8 (lot 2) et AM9 (lot 3) : la barre du haut et « À faire » ---------- */
const lireDeux = () => { const b = document.getElementById('cpPanne'), T = document.getElementById('nxTasks'), l = [...document.querySelectorAll('#nxTasks .next-task')].find((x) => x.querySelector('[onclick*="auto-sync"]')); return { rang: !!l, barre: b ? b.innerText.replace(/\s+/g, ' ').replace(' ›', '').trim() : '', type: b ? b.className : '', ligne: l ? l.querySelector('b').textContent : '', vieille: /Données non synchronisées/.test(T ? T.innerText : ''), sale: !!localStorage.getItem('cp2_dirty'), badge: +(document.getElementById('nxTaskBadge') || {}).textContent, lignes: document.querySelectorAll('#nxTasks .next-task').length, faites: document.querySelectorAll('#nxTasks input:checked').length }; };
const attendre = async (A, f, ms = 9000) => { const fin = Date.now() + ms; let e; do { e = await lire(A.S, A, lireDeux); if (f(e)) return e; await A.p.waitForTimeout(100); } while (Date.now() < fin); return e; };
essai(8, 'AM8 — compte', async (O) => {
  const S = serveurCommun(REF.horloge), A = await O(S, 'tel', { tel: true }); await couper(S, A); await ecran(A, 'clients'); await modifClient(A, 'cA', 'notes', 'un seul geste'); const e = await attendre(A, (x) => x.barre);
  r('AM8 (lot 2) — écran « Clients » ouvert, UN client modifié sans réseau : « 1 modification »', e.barre === 'Hors ligne : 1 modification pas encore envoyée', e); });
essai(9, 'AM9 — À faire', async (O) => {
  const S = serveurCommun(REF.horloge), A = await O(S, 'tel', { tel: true }); await ecran(A, 'nx_tasks'); await couper(S, A);
  /* l'appli a écrit seule : quelque chose à envoyer, mais rien de Gab */
  await lire(S, A, () => { save(LS.clients, CLIENTS); save(LS.devis, DEVIS); }); await A.p.waitForTimeout(2600); await ecran(A, 'nx_tasks'); const e0 = await lire(S, A, lireDeux);
  r('AM9 — l\'appli a écrit seule, sans réseau : ni barre, ni ligne dans « À faire »', e0.sale && !e0.barre && !e0.rang && !e0.ligne && !e0.vieille, e0);
  await modifClient(A, 'cA', 'notes', 'un geste'); const e1 = await attendre(A, (x) => x.barre && x.ligne);
  r('AM9 — un geste : la ligne apparaît d\'elle-même, écran « À faire » déjà ouvert, avec le texte et le nombre de la barre ; le compteur suit', e1.type === 'attente' && e1.barre === 'Hors ligne : 1 modification pas encore envoyée' && e1.ligne === e1.barre && !e1.vieille && e1.badge === e1.lignes - e1.faites, e1);
  await modifClient(A, 'cB', 'notes', 'un autre'); const e2 = await attendre(A, (x) => /: 2 /.test(x.barre) && /: 2 /.test(x.ligne)); r('AM9 — deux gestes : « 2 » des deux côtés', /: 2 modifications/.test(e2.barre) && e2.ligne === e2.barre, e2);
  const c = await lire(S, A, async () => { let n = 0; const f = window.cpNbAttente; window.cpNbAttente = function () { n++; return f.apply(this, arguments); }; await new Promise((z) => setTimeout(z, 2200)); _cpNonEnv.ecr = -1; n = 0; for (let i = 0; i < 20; i++) { updateBadges(); nxAFaireMaj(); } const r = n; window.cpNbAttente = f; return r; });
  r('AM9 — vingt rafraîchissements du compteur « À faire » : aucun calcul de plus', c === 0, { c });
  await A.p.locator('#nxTasks .next-task', { hasText: 'pas encore envoyée' }).locator('button').click({ timeout: 3000 }).catch((x) => console.log('INFO  ' + x.message.split('\n')[0])); const f = await lire(S, A, () => { const m = document.getElementById('mPanne'); const o = m && m.classList.contains('on') ? { t: document.getElementById('cpPanneTitre').textContent, d: [...document.querySelectorAll('#cpPanneDetail li')].map((x) => x.textContent) } : null; if (o) closeModal('mPanne'); return o; });
  r('AM9 — la toucher ouvre la même fenêtre que la barre', !!f && f.t === 'Pas encore envoyé' && j(f.d) === j(['2 clients']), f);
  await lire(S, A, (h) => { const s = JSON.parse(localStorage.getItem('cpnext_sante')); s.nonEnvoyeDepuis = Date.now() - h; localStorage.setItem('cpnext_sante', JSON.stringify(s)); }, 25 * HEURE); await A.p.clock.fastForward(35000); const e3 = await attendre(A, (x) => x.type === 'rouge' && /^Non envoyé/.test(x.ligne));
  r('AM9 — barre rouge (plus de 24 h) : la ligne dit la même chose', e3.type === 'rouge' && /^Non envoyé depuis 1 jour/.test(e3.barre) && e3.ligne === e3.barre, e3);
  await retablir(S, A); await envoyer(S, A); await ecran(A, 'nx_tasks'); const e4 = await attendre(A, (x) => !x.barre && !x.ligne); r('AM9 — tout est parti : ni barre, ni ligne', !e4.barre && !e4.rang && !e4.ligne && !e4.vieille && !e4.sale, e4); });
essai(9, 'AM9 bis — part toute seule', async (O) => {
  const S = serveurCommun(REF.horloge), A = await O(S, 'pc'); await couper(S, A); await ecran(A, 'nx_tasks'); await modifClient(A, 'cA', 'notes', 'un geste'); const e1 = await attendre(A, (x) => x.ligne); await retablir(S, A); const e2 = await attendre(A, (x) => !x.barre && !x.ligne && !x.sale);
  r('AM9 bis — « À faire » ouvert, réseau revenu : la ligne part toute seule', !!e1.ligne && !e2.rang && !e2.ligne && !e2.barre && e2.badge === e2.lignes - e2.faites, { e1, e2 }); });

const file = async () => { while (taches.length) await taches.shift()(); }; await Promise.all([file(), file(), file()]);
await fermerNavigateur();
ecrireResultats('resAM.json', RES);
[...RES].sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
