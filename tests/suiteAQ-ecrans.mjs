// Suite AQ — AF5-B (01/01/2027) : « qui me doit quoi » et sept petits lots d'écran (docs/AF5B-COMPTE-RENDU.md ; points T5, T7, K1, K5, K13, A11 de docs/MISSION-AF5.md).
//  AQ1 : la tuile « Facturé — en attente » ouvre le registre sur « À encaisser » (allImpayes() seule source) ; tris du registre. AQ2 (T7) : « Objectifs » et « Ma journée » ouvrent cette liste.
//  AQ3 (T5) : « ＋ Créer » se referme. AQ4 (K1) : textes « Notion » selon le mode. AQ5 (K5) : signature avec le nom des Paramètres. AQ6 (K13) : rien sous « Assistant » en bas de page.
//  AQ7 (A11) : montants de « Facturation réelle ». AQ8 : « Vide ta tête » survit au redessin ; client enregistré avec un espace à la fin du nom.
//  Le numéro est celui du lot. La lettre AF est libre, mais « AF » est le nom des missions : AQ évite la confusion.
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Horloge tirée de REF (jamais la vraie date). PC 1300 px et iPhone 390 × 664. Données fictives. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import { serveurCommun, appareil, calme, lire, jsonb, couper, retablir, fermerNavigateur } from './banc-appareils.mjs';
const G = 'Écrans (AF5-B)', j = (o) => JSON.stringify(o), HEURE = 3600000;
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AQ_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AQ_PARTIES=1,8
const plat = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
const jour = (n) => new Date(Date.parse(REF.jour + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), frDate = (iso) => iso.split('-').reverse().join('/');
const a = (n, h) => jour(n) + 'T' + String(h).padStart(2, '0') + ':00:00+02:00'; // heure d'été de Paris, comme REF
/* « < » devant une lettre est déjà remplacé à l'enregistrement (nxClean, index.html) : le piège est donc « &lt;b&gt; », des guillemets et une apostrophe */
const PIEGE = 'Mme "L\'Ancienne" &lt;b&gt;', LOCAUX = { mode: 'locaux', date: REF.jour, preuve: { type: 'papier', ref: 'devis signé' }, urgence: false, remise: { type: 'papier', date: REF.jour, pieces: ['contrat'], accuseSigne: true } };

/* ---------- données de départ, fabriquées une fois par l'appli elle-même ---------- */
const K = await (async () => {
  const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge }); await A.p.evaluate(SEED);
  const k = await A.p.evaluate((LOCAUX) => {
    const pose = JSON.parse(JSON.stringify(DEVIS.find((x) => x.lots[0].module === 'pac').lots[0])), d = NXD2.newDevis('pac', {}); pose.id = 'lot-pose'; d.lots = [pose];
    Object.assign(d, { id: 'dv-modele', num: 'DV-modele', cNom: 'Client Modèle', cTel: '', cMail: 'client@exemple.invalid', cType: 'Professionnel', cAdr: '3 rue Fictive', cVille: '60000 Beauvais', statut: 'envoye', sentAt: Date.now(), conclusion: LOCAUX }); NXD2.derive(d);
    DEVIS = []; save(LS.devis, DEVIS); CTR = []; save('cp2_contrats', CTR); DEP = []; save(LS.dep, DEP); LOC = []; save('cp2_loc', LOC); CLIENTS = []; save(LS.clients, CLIENTS); FLU = []; save('cp2_fluides', FLU);
    Object.assign(P.entreprise, { nom: 'Froid Essai (fictif)', nomEntrepreneur: '', siret: '12345678900012', adresse: "1 rue de l'Exemple", cp: '60000', ville: 'Beauvais', tel: 'tel-fictif', natureChantier: 'S', assurance: 'Assureur fictif', assuranceZone: 'France', mediateur: 'Médiateur fictif' }); const ov = load(LS.over, {}); ov.entreprise = Object.assign({}, P.entreprise); save(LS.over, ov);
    const dep = { id: 'dep-modele', num: 'I-1', created: Date.now(), cNom: 'Garage Récent', cTel: '', cMail: 'garage@exemple.invalid', cType: 'Professionnel', cAdr: '5 Rue de la Gare', cVille: '60600 Clermont', cSiren: '', date: todayISO(), statut: 'brouillon', facNum: '', itype: 'dep', mode: 'forfaitH', heures: 2, rateChoice: String(P.dep.taux), rateCustom: P.dep.taux, zone: '0-10 km', maj: '0', pieces: [], desc: 'Dépannage', notes: '' };
    return { data: cpLocalData(), devis: d, dep, montantDep: Math.round(computeDep(dep).totalHT * 100) / 100, cleLoc: Object.keys(cpLocalData()).filter((x) => /loc/i.test(x)) };
  }, LOCAUX); await A.ctx.close(); return k;
})();
const copie = (o) => JSON.parse(j(o));
const devis = (id, nom, o) => Object.assign(copie(K.devis), { id, num: 'DV-' + id, cNom: nom }, o || {});
const dep = (id, nom, o) => Object.assign(copie(K.dep), { id, cNom: nom }, o || {});
const client = (id, nom, o) => Object.assign({ id, nom, tel: '', mail: '', type: 'Particulier', adr: '', ville: '', notes: '', siren: '' }, o || {});
const contrat = (o) => Object.assign({ id: 'ctr-1', clientNom: 'Mme Contrat', type: 'Climatisation', prix: 180, visites: 1, prochaineVisite: jour(200), actif: true, facs: [], conclusion: LOCAUX }, o);
const location = (o) => Object.assign({ id: 'loc-1', num: 'L-' + REF.an + '-001', created: Date.parse(REF.horloge), statut: 'encours', cNom: 'Atelier Loué', cTel: '', cMail: '', cType: 'Professionnel', cAdr: '', cVille: '', dateDebut: jour(-20), dateFin: jour(20), items: [], livraison: 640, reprise: 0, nettoyage: 0, caution: 0 }, o);

/* o : tel, horloge, S (serveur déjà ouvert), change (fonction sur les données), local (clés de l'appareil seulement) */
async function ouvrir(nom, o = {}) {
  const H = o.horloge || REF.horloge, V1 = new Date(Date.parse(H) - HEURE).toISOString(), donnees = copie(K.data); if (o.change) o.change(donnees);
  const S = o.S || serveurCommun(H); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 };
  const local = Object.assign({}, donnees, { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees }, o.local || {});
  const avant = async (p) => { await p.addInitScript((L) => { if (!localStorage.getItem('__aq')) { localStorage.setItem('__aq', '1'); Object.entries(L).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }
    /* mails : l'appli clique un lien « mailto: » ; il est noté, rien ne s'ouvre */
    window.__mails = []; document.addEventListener('click', (e) => { const l = e.target && e.target.closest && e.target.closest('a[href^="mailto:"],a[href^="sms:"]'); if (l) { e.preventDefault(); window.__mails.push(decodeURIComponent(l.getAttribute('href'))); } }, true); }, local); };
  const A = await appareil(S, nom, { mobile: !!o.tel, connecte: true, horloge: H, attente: 1500, avant, contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : {}) });
  A.S = S; await calme(S, A);
  await A.p.waitForFunction(() => typeof window.nxmsgCandidats === 'function' && typeof window.nxtrTournee === 'function' && window.nxjAjouts && window.nxjAjouts.length >= 4 && window.nxd2 && window.nxd2.save._nxen && typeof window.nxavOpen === 'function' && window._curView === 'nx_journee', null, { timeout: 15000 });
  return A;
}
async function clic(A, sel, max = 3000) { const l = A.p.locator(sel).locator('visible=true').first(); try { if (A.mobile) await l.tap({ timeout: max }); else await l.click({ timeout: max }); return ''; } catch (e) { return 'clic impossible (' + sel + ') : ' + String(e.message).split('\n')[0]; } }
const ecran = async (A, v) => { await lire(A.S, A, (x) => { if (window._curView === x) go(x === 'dash' ? 'clients' : 'dash'); go(x); }, v); await A.p.waitForTimeout(250); };
const vue = (A) => A.p.evaluate(() => window._curView);
const debord = (A) => A.p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const mails = (A) => A.p.evaluate(() => window.__mails.splice(0));

const essais = [], auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (n, nom, f) => { if (!PARTIES.length || PARTIES.includes(String(n))) essais.push(async () => { const L = [];
  try { await auPlus(f(async (dev, o) => { const A = await ouvrir(dev, o); L.push(A); return A; }), 120000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 500)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); }); };

/* ================= AQ1 — « QUI ME DOIT QUOI » ================= */
const F = (n) => 'F-' + REF.an + '-' + String(n).padStart(3, '0'), VIEILLE = 'F-' + (REF.annee - 1) + '-001';
const fac = (num, age, montant, o) => Object.assign({ num, date: jour(-age), montant, payeLe: '', echeance: '' }, o || {});
const avoir = (num, sur, montant, total) => ({ id: 'av-' + num, num: 'AV-' + REF.an + '-00' + num, date: jour(-1), facNum: sur, kind: 'devis', refId: 'x', which: 'solde', montant, total: !!total, cli: { nom: 'x' }, motif: 'essai' });
/* ancienne (année d'avant), acompte de 45 jours, solde avec avoir PARTIEL, contrat, location, intervention de 5 jours, + ce qui ne doit PAS sortir : avoir TOTAL, essai, payée */
const DUS = (D) => {
  D.cp2_devis = [devis('v', 'Client Ancien', { statut: 'accepte', facSolde: fac(VIEILLE, 314, 500) }), devis('a', PIEGE, { statut: 'accepte', facAcompte: fac(F(1), 45, 300) }), devis('b', 'Mairie Partielle', { statut: 'accepte', facSolde: fac(F(2), 20, 1000) }),
    devis('c', 'Client Annulé', { statut: 'accepte', facSolde: fac(F(3), 60, 800) }), devis('d', 'Client Payé', { statut: 'accepte', facSolde: fac(F(4), 50, 900, { payeLe: jour(-2), mode: 'Virement' }) }), devis('e', 'Essai', { statut: 'accepte', facSolde: fac('ESSAI-F-' + REF.an + '-009', 90, 777) })];
  D.cp2_avoirs = [avoir(1, F(2), 250), avoir(2, F(3), 800, true)];
  D.cp2_contrats = [contrat({ facs: [fac(F(5), 12, 180, { annee: REF.annee })] })]; D[CLE_LOC] = [location({ fac: fac(F(6), 8, 640) })];
  D[CLE_DEP] = [dep('dep-1', 'Garage Récent', { statut: 'facturee', facNum: F(7), facDate: jour(-5) })]; };
const CLE_LOC = Object.keys(K.data).find((x) => /^cp2_loc/.test(x)), CLE_DEP = Object.keys(K.data).find((x) => /^cp2_dep(s|annages)?$/.test(x));
const ATTENDU = [[VIEILLE, 'Client Ancien', 500, 314], [F(1), PIEGE, 300, 45], [F(2), 'Mairie Partielle', 750, 20], [F(5), 'Mme Contrat', 180, 12], [F(6), 'Atelier Loué', 640, 8], [F(7), 'Garage Récent', K.montantDep, 5]], TOTAL = ATTENDU.reduce((s, x) => s + x[2], 0);
const eur = (n) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n).replace(/\s/g, ' ') + ' €', eur0 = (n) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n).replace(/\s/g, ' ') + ' €';
const TUILE = '#dashKpis .kpi:has-text("Facturé — en attente")';
const tuile = (A) => A.p.evaluate(() => { const t = [...document.querySelectorAll('#dashKpis .kpi')].find((x) => /Facturé — en attente/.test(x.textContent)); return { balise: t.tagName, val: t.querySelector('.val').textContent.replace(/\s+/g, ' ').trim(), texte: t.textContent.replace(/\s+/g, ' ').trim() }; });
const liste = (A) => A.p.evaluate(() => { const q = (e, s) => { const x = e.querySelector(s); return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; }, h = document.getElementById('nxDocs'); return { vue: window._curView, total: q(h, '#nxDuTotal'), lignes: [...h.querySelectorAll('.nxdu')].filter((l) => l.offsetParent).map((l) => ({ num: l.dataset.num, t: l.textContent.replace(/\s+/g, ' ').trim(), b: [...l.querySelectorAll('button')].map((b) => b.textContent.replace(/[^A-Za-zÀ-ÿ ]/g, '').trim()) })), vide: q(h, '.next-empty') }; });
const conforme = (x) => x.lignes.length === ATTENDU.length && ATTENDU.every(([n, c, m, d], i) => { const l = x.lignes[i]; return l.num === n && l.t.includes(c) && l.t.includes(n) && l.t.includes(eur(m)) && l.t.includes('depuis ' + d + ' jours') && j(l.b) === j(['Relancer', 'Ouvrir']); });
for (const tel of [false, true]) essai(1, 'AQ1 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const N = `AQ1 — ${tel ? 'iPhone' : 'PC'} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: DUS }); await ecran(A, 'dash');
  const t = await tuile(A); r(N + 'la tuile « Facturé — en attente » est un vrai bouton, avec le nombre de factures', t.balise === 'BUTTON' && t.val === eur0(TOTAL) && t.texte.includes(ATTENDU.length + ' factures'), t);
  const d0 = await debord(A), e = await clic(A, TUILE); await A.p.waitForTimeout(250); const x = await liste(A);
  r(N + 'elle ouvre la liste « À encaisser » : 5 jours et 45 jours y sont, la plus ancienne d\'abord, toutes les années', !e && x.vue === 'nx_docs' && conforme(x), { e, x }); r(N + 'acompte, contrat, location comptés ; avoir partiel déduit ; avoir total, essai et facture payée absents', !/Client Annulé|Client Payé|ESSAI/.test(j(x)) && /avoir de 250,00 € déduit/.test((x.lignes[2] || {}).t), x);
  r(N + 'en tête : même nombre et même total que la tuile', x.total.startsWith(ATTENDU.length + ' factures · ' + t.val), { total: x.total, tuile: t.val });
  const d1 = await debord(A); r(N + 'aucun débordement horizontal (tableau de bord, liste)', x.lignes.length > 0 && d0 <= 0 && d1 <= 0, [d0, d1]);
  if (tel) { const h = await A.p.evaluate(() => ['#nxDuTotal', '.nxdu .row-actions'].map((s) => { const l = document.querySelector(s); return l ? Math.round(l.getBoundingClientRect().top) : 9999; })); r(N + 'le total et les boutons de la première facture sont visibles sans défiler (la liste s\'ouvre en haut)', h[0] > 0 && h[1] > h[0] && h[1] < 590, h); }
  else { const L = []; for (const k of ['Enter', 'Space']) { await ecran(A, 'dash'); await A.p.evaluate(() => { const b = [...document.querySelectorAll('#dashKpis .kpi')].find((y) => /Facturé — en attente/.test(y.textContent)); b.focus(); }); await A.p.keyboard.press(k); await A.p.waitForTimeout(200); L.push(await vue(A)); } r(N + 'au clavier : Entrée et Espace ouvrent la liste', j(L) === j(['nx_docs', 'nx_docs']), L); }
  /* les deux boutons */
  await ecran(A, 'dash'); await clic(A, TUILE); await mails(A); const re = await clic(A, `.nxdu[data-num="${F(7)}"] button:has-text("Relancer")`); await A.p.waitForTimeout(200); const m = await mails(A); r(N + '« ✉️ Relancer » : le mail de relance habituel, pour la bonne facture', !re && m.length === 1 && m[0].startsWith('mailto:garage@exemple.invalid?subject=Rappel — facture ' + F(7) + ' en attente de règlement') && plat(m[0]).includes(eur(K.montantDep)) && await vue(A) === 'nx_docs', { re, m });
  const V = []; for (const [n] of ATTENDU) { await ecran(A, 'dash'); await clic(A, TUILE); const k = await clic(A, `.nxdu[data-num="${n}"] button:has-text("Ouvrir")`); await A.p.waitForTimeout(150); V.push(k || await vue(A)); } r(N + '« Ouvrir » : le devis, le contrat, la location, l\'intervention', V.length === 6 && V.slice(0, 3).every((v) => v === 'nx_devis2' || v === 'wizard') && V[3] === 'contrats' && V[4] === 'loc' && V[5] === 'depform', V); });
essai(1, 'AQ1 — recherche, retour au registre', async (O) => { const A = await O('pc', { change: DUS }); await ecran(A, 'dash'); await A.p.evaluate(() => { window._nxDocsQ = 'mairie'; }); await clic(A, TUILE); await A.p.waitForTimeout(200); const z = await liste(A); r('AQ1 — une recherche restée d\'avant ne cache rien à l\'ouverture', conforme(z), z);
  await A.p.fill('#nxDocsQ', 'garage'); await A.p.waitForTimeout(400); const x = await liste(A), c = await A.p.evaluate(() => [document.activeElement.id, document.getElementById('nxDocsCompte').textContent].join('|')); r('AQ1 — la recherche filtre la liste, le total en tête reste celui de toutes les factures dues', x.lignes.length === 1 && x.lignes[0].num === F(7) && x.total === z.total && /^nxDocsQ\|1 sur 6 /.test(c), { x, c });
  await A.p.fill('#nxDocsQ', 'introuvable'); await A.p.waitForTimeout(400); const y = await liste(A); r('AQ1 — recherche sans résultat : on ne lit pas « tout est payé »', !y.lignes.length && /ne correspond à ta recherche/.test(y.vide), y); await A.p.fill('#nxDocsQ', ''); await A.p.waitForTimeout(400);
  await A.p.selectOption('#nxDocsType', '').catch(() => 0); const w = await A.p.evaluate(() => ({ lignes: document.querySelectorAll('#nxDocs tbody tr').length, dus: document.querySelectorAll('.nxdu').length, tri: !!document.getElementById('nxDocsTri').offsetParent, an: document.getElementById('nxDocsYear').value, titre: /Registre des documents/.test(document.getElementById('nxDocs').textContent), xml: !!document.getElementById('nxeiCard') })); r('AQ1 — « Tous les types » rend le registre normal (tri, année, tableau, carte « Facture électronique »)', w.lignes > 5 && !w.dus && w.tri && w.an === REF.an && w.titre && w.xml, w); });
essai(1, 'AQ1 — aucune facture due', async (O) => { const A = await O('tel', { tel: true }); await ecran(A, 'dash'); const t = await tuile(A), e = await clic(A, TUILE); await A.p.waitForTimeout(200); const x = await liste(A); r('AQ1 — aucune facture due : la tuile s\'ouvre quand même, phrase claire', !e && t.balise === 'BUTTON' && t.val === '0 €' && /aucune facture/.test(t.texte) && x.vue === 'nx_docs' && !x.lignes.length && /Aucune facture à encaisser : tout est payé/.test(x.total) && /tout est payé/.test(x.vide), { e, t, x }); });
essai(1, 'AQ1 — sans réseau', async (O) => { const A = await O('tel', { tel: true, change: DUS }); await ecran(A, 'clients'); await couper(A.S, A); await A.p.evaluate(() => go('dash')); await A.p.waitForTimeout(200); const e = await clic(A, TUILE); await A.p.waitForTimeout(200); const x = await liste(A); r('AQ1 — sans réseau : la liste s\'affiche, complète', !e && conforme(x), { e, x }); await retablir(A.S, A); });
essai(1, 'AQ1 — cas de dates', async (O) => { const A = await O('pc', { change: (D) => { D.cp2_devis = [devis('a', 'Aujourd\'hui', { facSolde: fac(F(1), 0, 10) }), devis('b', 'Hier', { facSolde: fac(F(2), 1, 20) }), devis('c', 'Sans date', { facSolde: fac(F(3), 0, 30, { date: '' }) }), devis('d', 'Seule', { facSolde: fac(F(4), 31, 40) })]; } }); await ecran(A, 'dash'); await clic(A, TUILE); await A.p.waitForTimeout(200); const x = await liste(A), de = (n) => (x.lignes.find((l) => l.num === F(n)) || {}).t || ''; r('AQ1 — facturée aujourd\'hui, hier (« 1 jour »), sans date (« date inconnue »)', x.lignes.length === 4 && x.lignes[0].num === F(4) && /facturée aujourd'hui/.test(de(1)) && /depuis 1 jour(?!s)/.test(de(2)) && /date inconnue/.test(de(3)), x); });
/* tri puis coupe : 260 factures rangées dans le désordre, plus que la limite d'affichage (200) */
essai(1, 'AQ1 — tris du registre', async (O) => { const n = 260, L = Array.from({ length: n }, (_, i) => { const k = (i * 97) % n; return { num: F(k + 1), age: (k * 37) % 280, montant: 100 + ((k * 53) % n) }; });
  const A = await O('pc', { change: (D) => { D.cp2_devis = L.map((x, i) => devis('t' + i, 'Client ' + i, { facSolde: fac(x.num, x.age, x.montant, { payeLe: jour(0) }) })); } }); await ecran(A, 'nx_docs'); await A.p.selectOption('#nxDocsType', 'Facture'); const parNum = (x, y) => x.num.localeCompare(y.num, undefined, { numeric: true });
  for (const [tri, nom, cmp] of [['num', 'n° croissant', parNum], ['date', 'plus récents', (x, y) => x.age - y.age || parNum(x, y)], ['montant', 'montant ↓', (x, y) => y.montant - x.montant || parNum(x, y)]]) { await A.p.selectOption('#nxDocsTri', tri); await A.p.waitForTimeout(100); const lu = () => A.p.evaluate(() => [...document.querySelectorAll('#nxDocs tbody tr td:first-child')].map((td) => td.textContent)), att = [...L].sort(cmp).map((x) => x.num), v = await lu(); await clic(A, '#nxDocsPlus'); const w = await lu(); await A.p.evaluate(() => { window._nxDocsMax = 0; });
    r(`AQ1 — registre, tri « ${nom} » : les 200 premières lignes sont les bonnes, dans l'ordre, puis les 260`, v.length === 200 && j(v) === j(att.slice(0, 200)) && j(w) === j(att), { n: v.length, vu: v.slice(0, 4), attendu: att.slice(0, 4), m: w.length }); } });
essai(1, 'AQ1 — plus de 200 factures dues', async (O) => { const A = await O('pc', { change: (D) => { D.cp2_devis = Array.from({ length: 230 }, (_, i) => devis('t' + i, 'Client ' + i, { facSolde: fac(F(i + 1), (i * 37) % 230, 10) })); } }); await ecran(A, 'dash'); const t = await tuile(A); await clic(A, TUILE); await A.p.waitForTimeout(200); const x = await liste(A); await clic(A, '#nxDocsPlus'); const y = await liste(A), ages = y.lignes.map((l) => +(/depuis (\d+) jour/.exec(l.t) || [0, 0])[1]); r('AQ1 — 230 factures dues : total sur toutes, 200 affichées (les plus anciennes), puis toutes', x.lignes.length === 200 && /depuis 229 jours/.test(x.lignes[0].t) && x.total.startsWith('230 factures · ' + t.val) && y.lignes.length === 230 && ages.every((v, i) => !i || v <= ages[i - 1]), { n: x.lignes.length, t, total: x.total, m: y.lignes.length }); });

/* ================= AQ2 — T7 : « Voir les factures » ================= */
for (const tel of [false, true]) essai(2, 'AQ2 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const N = `AQ2 — ${tel ? 'iPhone' : 'PC'} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: (D) => { DUS(D); D.cpnext_objectifs = { debut: jour(-200).slice(0, 8) + '01' }; } });
  await ecran(A, 'nx_obj'); const LIGNE = '#nxo_afaire .nxo-c:has-text("impayée(s)")', b = await A.p.evaluate(() => { const l = [...document.querySelectorAll('#nxo_afaire .nxo-c')].find((x) => /impayée\(s\)/.test(x.textContent)); return l ? [...l.querySelectorAll('button')].map((x) => x.textContent.trim()) : null; });
  const e = await clic(A, LIGNE + ' button'); await A.p.waitForTimeout(250); const x = await liste(A); r(N + '« Relancer N factures » (Objectifs) : bouton « Voir les factures », qui ouvre la liste', !e && b && b[0] === 'Voir les factures' && conforme(x), { e, b, x }); r(N + '« Déjà payées ? Mon relevé » est toujours à côté', b && b[1] === 'Déjà payées ? Mon relevé', b);
  await ecran(A, 'nx_journee'); await A.p.evaluate(() => nxjMode('matin')); const e2 = await clic(A, '#nxJournee .nxj-chip:has-text("impayée")'); await A.p.waitForTimeout(250); const y = await liste(A); r(N + 'puce « factures impayées depuis +30 j » (Ma journée) : même liste', !e2 && conforme(y), { e2, y });
  await ecran(A, 'dash'); const z = await A.p.evaluate(() => { const c = document.getElementById('dashFin').textContent.replace(/\s+/g, ' '); return c; }); r(N + 'témoin : le bloc « Factures en retard (+30 j) » du tableau de bord n\'a pas bougé', /Factures en retard/.test(z) && z.includes(F(1)) && z.includes(VIEILLE) && !z.includes(F(7)), z.slice(0, 400)); });

/*__SUITE__*/
await Promise.all([1, 2, 3].map(async () => { while (essais.length) await essais.shift()(); }));
await fermerNavigateur();
ecrireResultats('resAQ.json', RES);
[...RES].sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
