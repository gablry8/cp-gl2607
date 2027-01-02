// Suite AO — CORRECTIF-PETITS-3 (27/12/2026) : cinq petits défauts connus (docs/PETITS-3-COMPTE-RENDU.md).
//  AO1 (lot 1) : une autre intervention ouverte pendant l'attente de « Facturer » : deux appels, puis démonstration ; témoin avec la fonction en un seul appel. AO2 (lot 1) : PDF impossible à fabriquer, message vrai.
//  AO3 (lot 2) : fiche client enregistrée sans perdre la zone ; deux appareils. AO4 (lot 3) : « Sécurité des données » dit la même chose que la barre du haut.
//  AO5 (lot 4) : article dicté. AO6 (lot 4) : photo de plaque, galerie permise. AO7 (lot 5, M1) : « À commander » sans les chantiers soldés. AO8 (lot 5, M2) : intervention faite, pas facturée.
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Horloge de la page : REF.horloge. PC 1300 px et iPhone 390 × 664. Données fictives. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import { serveurCommun, appareil, calme, lire, jsonb, rouvrir, couper, retablir, fermerNavigateur } from './banc-appareils.mjs';
const G = 'Petits défauts (PETITS-3)', j = (o) => JSON.stringify(o), AN = REF.an, HEURE = 3600000;
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AO_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AO_PARTIES=1,2
const V1 = new Date(Date.parse(REF.horloge) - HEURE).toISOString(), plat = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
const jour = (n) => new Date(Date.parse(REF.jour + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), frDate = (iso) => iso.split('-').reverse().join('/');
const F1 = 'F-' + AN + '-001', T1 = 'TEST-F-' + AN + '-001', AV1 = 'AV-' + AN + '-001';

/* ---------- données de départ, fabriquées une fois par l'appli elle-même ---------- */
const ENTREPRISE = { nom: 'Froid Essai (fictif)', siret: '12345678900012', adresse: "1 rue de l'Exemple", cp: '60000', ville: 'Beauvais', natureChantier: 'S', assurance: 'Assureur fictif n° 0001', assuranceZone: 'France métropolitaine', mediateur: 'Médiateur fictif' };
const K = await (async () => {
  const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge }); await A.p.evaluate(SEED);
  const k = await A.p.evaluate((E) => {
    const d = DEVIS.find((x) => x.lots[0].module === 'pac'); Object.assign(d, { id: 'dv-pac', num: 'DV-ESSAI-AO', statut: 'accepte', acompteOn: true, acomptePct: 30, cNom: 'Boulangerie Dupré', cType: 'Professionnel' }); delete d.conclusion; DEVIS = [d]; save(LS.devis, DEVIS);
    const dep = (id, nom, heures) => DEP.push({ id, num: 'I-' + id, created: Date.now(), cNom: nom, cTel: 'tel-fictif-00', cMail: '', cType: 'Professionnel', cAdr: '5 Rue de la Gare', cVille: '60600 Clermont', cSiren: '', date: todayISO(), statut: 'brouillon', facNum: '', itype: 'dep', mode: 'forfaitH', heures, rateChoice: String(P.dep.taux), rateCustom: P.dep.taux, zone: '0-10 km', maj: '0', pieces: [], desc: 'Dépannage ' + nom, notes: 'Notes ' + nom });
    dep('dep-1', 'Client Un', 2); dep('dep-2', 'Client Deux', 5); save(LS.dep, DEP);
    CLIENTS.push({ id: 'cZ', nom: 'Mme Zone', tel: 'tel-fictif-01', mail: 'zone@exemple.invalid', type: 'Particulier', adr: '3 rue Fictive', ville: '60000 Beauvais', notes: 'Portail bleu', lastZone: '10-30 km', source: 'Recommandation', siren: '' }); save(LS.clients, CLIENTS);
    Object.assign(P.entreprise, E); const ov = load(LS.over, {}); ov.entreprise = Object.assign({}, ov.entreprise || {}, P.entreprise); save(LS.over, ov);
    const sans = cpLocalData(); nxEmisDemarrer(todayISO(), {}); return { sans, avec: cpLocalData(), zones: Object.keys(P.zone) };
  }, ENTREPRISE); await A.ctx.close(); return k;
})();

/* fausse boîte de réception (table climpilot_inbox), gardée d'un rechargement à l'autre ; le banc commun ne garde pas les écritures de cette table */
const BOITE = () => {
  const lireB = () => JSON.parse(sessionStorage.getItem('__boite') || '[]'), ecrireB = (L) => sessionStorage.setItem('__boite', JSON.stringify(L));
  function Q() { this.f = []; this.maj = null; }
  ['select', 'order', 'limit', 'gte', 'lte', 'range'].forEach((m) => { Q.prototype[m] = function () { return this; }; });
  Q.prototype.eq = function (k, v) { this.f.push((x) => String(x[k]) === String(v)); return this; }; Q.prototype.in = function (k, L) { this.f.push((x) => L.includes(x[k])); return this; };
  Q.prototype.update = function (o) { this.maj = o; return this; };
  Q.prototype.then = function (ok, ko) { return new Promise((fin) => setTimeout(fin, 20)).then(() => { if (window.__boiteCoupee) return { data: null, error: { message: 'TypeError: Failed to fetch' }, status: 0 };
    const L = lireB(), T = L.filter((x) => this.f.every((g) => g(x))); if (this.maj) { T.forEach((x) => Object.assign(x, JSON.parse(JSON.stringify(this.maj)))); ecrireB(L); const h = JSON.parse(sessionStorage.getItem('__boiteEcrit') || '[]'); T.forEach((x) => h.push(x.id + ':' + (this.maj.statut || ''))); sessionStorage.setItem('__boiteEcrit', JSON.stringify(h)); }
    return { data: JSON.parse(JSON.stringify(T)), count: T.length, error: null }; }).then(ok, ko); };
  const de = Object.getOwnPropertyDescriptor(window, 'supabase'); let fait = null;
  Object.defineProperty(window, 'supabase', { configurable: true, get() { const b = de.get(); return { createClient() { const c = b.createClient.apply(b, arguments); if (c && fait !== c) { fait = c; const f = c.from; c.from = (t) => (t === 'climpilot_inbox' ? new Q() : f.call(c, t)); } return c; } }; }, set() {} });
};

/* o : tel, reel (défaut oui), S (serveur déjà ouvert), sansComplet, change (fonction sur les données), boite, sansSession, horsReseau */
async function ouvrir(nom, o = {}) {
  const donnees = JSON.parse(j(o.reel === false ? K.sans : K.avec)); if (o.change) o.change(donnees);
  const S = o.S || serveurCommun(REF.horloge); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 }; if (o.sansComplet) S.sansComplet = true; if (o.horsReseau) S.coupe[nom] = true;
  const local = Object.assign({}, donnees, { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees });
  const avant = async (p, ctx) => { await p.addInitScript((L) => { if (!localStorage.getItem('__ao')) { localStorage.setItem('__ao', '1'); Object.entries(L).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); } }, local); if (o.boite) await p.addInitScript(BOITE); };
  const A = await appareil(S, nom, { mobile: !!o.tel, connecte: !o.sansSession, horloge: REF.horloge, attente: 1500, avant, contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : {}) });
  A.S = S; if (!o.sansSession && !o.horsReseau) for (let i = 0; i < 60 && !S.journal.some((x) => x.dev === A.dev && x.nom === 'climpilot_documents'); i++) await A.p.waitForTimeout(150);
  await calme(S, A, o.horsReseau || o.sansSession ? 4000 : 10000); await noterImpressions(A); return A;
}
async function clic(A, sel, max = 3000) { const l = A.p.locator(sel).locator('visible=true').first(); try { if (A.mobile) await l.tap({ timeout: max }); else await l.click({ timeout: max }); return ''; } catch (e) { return 'clic impossible (' + sel + ') : ' + String(e.message).split('\n')[0]; } }
const ecran = async (A, v) => { await lire(A.S, A, (x) => { if (window._curView === x) go('nx_docs'); go(x); }, v); await A.p.waitForTimeout(250); };
const fermerPdf = (A) => A.p.evaluate(() => { const c = document.getElementById('nx-pdf-close'); if (c) c.click(); });
const messages = (A) => A.dialogues.map((d) => d.msg);
const fini = async (A) => { await A.p.waitForTimeout(700); await calme(A.S, A); };
const FIC = (A) => A.p.evaluate(() => JSON.parse(localStorage.getItem('cpnext_docs_fichiers') || '{}'));
/* l'appli remplace window.print par son aperçu (next-pdf.js) : on note le document juste avant */
const noterImpressions = (A) => A.p.evaluate(() => { window.__imp = []; if (window.print._ao) return; const f = window.print; window.print = function () { window.__imp.push(document.getElementById('devisDoc').innerHTML); return f.apply(this, arguments); }; window.print._ao = true; });
const envoyer = async (S, A) => { await A.p.evaluate(async () => { clearTimeout(_pushT); if (localStorage.getItem('cp2_dirty')) await pushState(); }); await calme(S, A); };

const taches = [], auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (n, nom, f) => { if (!PARTIES.length || PARTIES.includes(String(n))) taches.push(async () => { const L = [];
  try { await auPlus(f(async (dev, o) => { const A = await ouvrir(dev, o); L.push(A); return A; }), 120000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 500)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); }); };

/* ================= AO1 — lot 1 : une autre intervention ouverte pendant l'attente ================= */
const ouvrirDep = async (A, id) => { await ecran(A, 'dep'); const e = await clic(A, `[onclick*="openDep('${id}')"]`); await A.p.waitForTimeout(350); return e; };
const etatDep = (A) => A.p.evaluate(() => ({ vue: window._curView, curDep: curDep && curDep.id, curFac: (curDep && curDep.facNum) || '', nom: document.getElementById('dp_cNom').value, notes: document.getElementById('dp_notes').value, heures: document.getElementById('dp_heures').value, titre: document.getElementById('depTitle').textContent,
  deps: DEP.map((x) => [x.id, x.facNum || '', x.statut, x.cNom, x.notes].join('|')) }));
/* « Facturer » sur la 1, la réponse attend ; la 2 est ouverte et on y tape une note ; la réponse arrive */
async function pendantLAttente(A, demo) {
  const S = A.S, dev = A.dev; let lacher, e = await ouvrirDep(A, 'dep-1'); A.dialogues.length = 0;
  if (demo) S.latence[dev] = 2500; else S.retenirEmission[dev] = new Promise((x) => { lacher = x; });
  e += await clic(A, 'button:has-text("Facturer (n° définitif)")'); if (!demo) for (let i = 0; i < 60 && !S.docs.length; i++) await A.p.waitForTimeout(100);
  e += await ouvrirDep(A, 'dep-2'); await A.p.fill('#dp_notes', 'Note tapée pendant l\'attente'); const avant = await etatDep(A);
  if (demo) { for (let i = 0; i < 80 && !(await A.p.evaluate(() => DEP.some((x) => x.facNum))); i++) await A.p.waitForTimeout(100); S.latence[dev] = null; } else { lacher(); }
  await fini(A); S.retenirEmission[dev] = null; await fermerPdf(A); return { e, avant, apres: await etatDep(A) };
}
for (const [cas, dev, o, num] of [['réel, serveur sans la fonction', 'pc', { sansComplet: true }, F1], ['réel, serveur sans la fonction', 'tel', { sansComplet: true, tel: true }, F1], ['démonstration', 'pc', { reel: false }, T1], ['démonstration', 'tel', { reel: false, tel: true }, T1], ['témoin, un seul appel', 'pc', {}, F1]])
  essai(1, `AO1 — ${cas}, ${dev}`, async (O) => {
    const A = await O(dev, o), x = await pendantLAttente(A, o.reel === false), f = (await FIC(A))[num] || {}, h = f.html || '', b = x.apres, imp = await A.p.evaluate(() => window.__imp);
    const bon = h.includes(num) && h.includes('Client Un') && !h.includes('Client Deux') && h.length > 500, nom = `AO1 — ${cas}, ${dev} : `;
    r(nom + 'autre intervention ouverte pendant l\'attente : le PDF est celui de la première', !x.e && bon && imp.length === 1 && imp[0] === h, { e: x.e, taille: h.length, un: h.includes('Client Un'), deux: h.includes('Client Deux'), imp: imp.length });
    if (o.reel !== false) { const d = A.S.docs[0] || {}; r(nom + 'le même PDF est au serveur, une seule facture', A.S.docs.length === 1 && d.html === h && h.length > 500 && !!d.fichiers_hash, { n: A.S.docs.length, serveur: (d.html || '').length }); }
    r(nom + 'aucune question, aucun numéro sur la deuxième', !messages(A).length && b.deps[0].startsWith('dep-1|' + num + '|facturee|Client Un') && b.deps[1].startsWith('dep-2||brouillon|Client Deux'), { m: messages(A), deps: b.deps });
    r(nom + 'l\'écran montre toujours la deuxième, la note en cours de frappe comprise', b.vue === 'depform' && b.curDep === 'dep-2' && b.curFac === '' && b.nom === 'Client Deux' && b.heures === '5' && b.titre === x.avant.titre && b.notes === 'Note tapée pendant l\'attente', b);
    r(nom + 'les notes de la première ne sont pas remplacées par celles de la deuxième', b.deps[0].endsWith('|Notes Client Un'), b.deps);
  });
essai(1, 'AO1 — sans rien ouvrir', async (O) => { /* témoin : le geste d'aujourd'hui */
  const A = await O('pc', { sansComplet: true }); let e = await ouvrirDep(A, 'dep-1'); e += await clic(A, 'button:has-text("Facturer (n° définitif)")'); await fini(A); await fermerPdf(A); const b = await etatDep(A), h = ((await FIC(A))[F1] || {}).html || '';
  r('AO1 — témoin : sans rien ouvrir pendant l\'attente, la facture sort et reste à l\'écran avec son numéro', !e && h.includes('Client Un') && b.curDep === 'dep-1' && b.curFac === F1 && b.titre.includes('Client Un') && A.S.docs.length === 1, b); });
essai(1, 'AO1 — la même rouverte', async (O) => { /* la MÊME intervention rouverte pendant l'attente : l'écran doit reprendre le numéro, sinon « Enregistrer » l'effacerait de la fiche */
  const A = await O('tel', { sansComplet: true, tel: true }), S = A.S; let lacher; await ouvrirDep(A, 'dep-1'); A.dialogues.length = 0; S.retenirEmission.tel = new Promise((x) => { lacher = x; }); await clic(A, 'button:has-text("Facturer (n° définitif)")'); for (let i = 0; i < 60 && !S.docs.length; i++) await A.p.waitForTimeout(100);
  await ouvrirDep(A, 'dep-1'); lacher(); await fini(A); S.retenirEmission.tel = null; await fermerPdf(A); const b = await etatDep(A), h = ((await FIC(A))[F1] || {}).html || ''; await A.p.evaluate(() => saveDep()); const c = await etatDep(A);
  r('AO1 — la même intervention rouverte pendant l\'attente : un seul numéro, à l\'écran aussi, et « Enregistrer » ne l\'efface pas', h.includes('Client Un') && b.curFac === F1 && c.deps[0].startsWith('dep-1|' + F1 + '|facturee') && S.docs.length === 1 && !messages(A).length, { b, c: c.deps, m: messages(A) }); });
essai(1, 'AO1 — le dessin plante', async (O) => {
  const A = await O('pc', { sansComplet: true }), S = A.S; let lacher; await ouvrirDep(A, 'dep-1'); S.retenirEmission.pc = new Promise((x) => { lacher = x; }); await clic(A, 'button:has-text("Facturer (n° définitif)")'); for (let i = 0; i < 60 && !S.docs.length; i++) await A.p.waitForTimeout(100);
  await ouvrirDep(A, 'dep-2'); await A.p.evaluate(() => { const f = window.docTop; window.docTop = function () { window.docTop = f; throw new Error('panne provoquée'); }; }); lacher(); await fini(A); S.retenirEmission.pc = null; const b = await etatDep(A);
  r('AO1 — le dessin de la facture plante : l\'écran revient quand même à la deuxième, sans numéro', b.vue === 'depform' && b.curDep === 'dep-2' && b.curFac === '' && b.nom === 'Client Deux' && b.deps[1].startsWith('dep-2||brouillon'), b); });

/* ================= AO2 — lot 1 : PDF impossible à fabriquer ================= */
const FAUX = /bien enregistré sur le serveur, avec son PDF/, VRAI = /PDF n'a pas pu être fabriqué.*[Rr]éimprime/;
for (const [cas, dev, o, num] of [['réel', 'pc', { sansComplet: true }, F1], ['démonstration', 'tel', { reel: false, tel: true }, T1]]) essai(2, `AO2 — ${cas}`, async (O) => {
  const A = await O(dev, o); await ouvrirDep(A, 'dep-1'); await A.p.evaluate(() => { const f = window.printFacture; window.__vraiPF = f; const v = () => { document.getElementById('devisDoc').innerHTML = ''; }; v._nxem = true; window.printFacture = v; });
  A.dialogues.length = 0; await clic(A, 'button:has-text("Facturer (n° définitif)")'); await fini(A); const m = messages(A).map(plat);
  r(`AO2 — ${cas}, intervention, PDF vide : le message dit la vérité (pas fabriqué, réimprime), jamais « enregistré, avec son PDF »`, m.some((x) => x.includes(num) && VRAI.test(x)) && !m.some((x) => FAUX.test(x)), m);
  await A.p.evaluate(() => { window.printFacture = window.__vraiPF; window.__imp = []; printFacture(); }); await fini(A); const i = (await A.p.evaluate(() => window.__imp)).pop() || ''; r(`AO2 — ${cas} : réimprimer le document donne bien la facture, comme le dit le message`, i.includes(num) && i.includes('Client Un'), i.slice(0, 200)); });
essai(2, 'AO2 — avoir', async (O) => {
  const A = await O('pc', { sansComplet: true }); await ouvrirDep(A, 'dep-1'); await clic(A, 'button:has-text("Facturer (n° définitif)")'); await fini(A); await fermerPdf(A);
  await A.p.evaluate(() => { const v = () => { document.getElementById('devisDoc').innerHTML = ''; }; v._nxem = true; window.nxPrintAvoir = v; }); A.dialogues.length = 0; await A.p.evaluate((n) => nxavOpen(n), F1); await A.p.waitForTimeout(200); await clic(A, '#mAvoir button:has-text("Émettre")'); await fini(A); const m = messages(A).map(plat);
  r('AO2 — avoir, PDF vide : même message vrai', m.some((x) => x.includes(AV1) && VRAI.test(x)) && !m.some((x) => FAUX.test(x)), m); });
essai(2, 'AO2 — témoin', async (O) => { /* le PDF est VRAIMENT au serveur, sa copie est illisible à ce moment : l'ancien message reste */
  const A = await O('pc'), S = A.S; const f0 = S.appel; S.appel = async (...x) => { const q = await f0(...x); if (x[1] === 'rpc' && x[2] === 'cp_emettre_document_complet' && q.data) { q.data.doc.fichiers_hash = 'autre'; delete q.data.html; } if (x[1] === 'from' && x[2] && x[2].t === 'climpilot_documents' && x[2].mode === 'maybeSingle') return { data: null, error: { message: 'illisible' } }; return q; };
  await ouvrirDep(A, 'dep-1'); A.dialogues.length = 0; await clic(A, 'button:has-text("Facturer (n° définitif)")'); await fini(A); const m = messages(A).map(plat); S.appel = f0;
  r('AO2 — témoin : fichiers venus du serveur mais illisibles ici, le message « bien enregistré, avec son PDF » reste', m.some((x) => FAUX.test(x)) && !m.some((x) => VRAI.test(x)), m); });

/* ================= AO3 — lot 2 : fiche client ================= */
const fiche = (A, id) => A.p.evaluate((i) => JSON.parse(localStorage.getItem('cp2_clients') || '[]').find((c) => c.id === i) || null, id);
const modifFiche = async (A, champs, id = 'cZ') => { await ecran(A, 'clients'); let e = await clic(A, `[onclick*="editClient('${id}')"]`); await A.p.waitForTimeout(150); for (const [k, v] of Object.entries(champs)) if (k === 'source') await A.p.selectOption('#mc_source', v); else await A.p.fill('#mc_' + k, v); e += await clic(A, '#mClient button:has-text("Enregistrer")'); await A.p.waitForTimeout(150); return e; };
for (const tel of [false, true]) essai(3, 'AO3 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const N = `AO3 — ${tel ? 'iPhone' : 'PC'} : `, A = await O(tel ? 'tel' : 'pc', { tel }); const z = (await fiche(A, 'cZ')).lastZone;
  const e = await modifFiche(A, { tel: 'tel-fictif-99' }), a = await fiche(A, 'cZ'); r(N + 'téléphone changé, la zone de déplacement est gardée', !e && a.tel === 'tel-fictif-99' && a.lastZone === z && !!z, { e, a });
  r(N + 'les autres champs et la source sont gardés', a.notes === 'Portail bleu' && a.source === 'Recommandation' && a.adr === '3 rue Fictive', a);
  await modifFiche(A, { tel: '', notes: '' }); const b = await fiche(A, 'cZ'); r(N + 'téléphone et notes vidés : ils restent vides, la zone est gardée', b.tel === '' && b.notes === '' && b.lastZone === z, b);
  await modifFiche(A, { source: '' }); const c = await fiche(A, 'cZ'); r(N + 'source vidée puis choisie : elle suit le formulaire', c.source === '' && c.lastZone === z, c);
  await ecran(A, 'clients'); await A.p.evaluate(() => editClient('')); await A.p.fill('#mc_nom', 'Client Neuf'); await clic(A, '#mClient button:has-text("Enregistrer")'); const n = await A.p.evaluate(() => CLIENTS.filter((x) => x.nom === 'Client Neuf').map((x) => ({ id: x.id, zone: x.lastZone })));
  r(N + 'témoin : un client neuf est créé une fois, sans zone', n.length === 1 && !!n[0].id && !n[0].zone, n); });
essai(3, 'AO3 — deux appareils', async (O) => { /* une seule modification à la fois : la règle de conflit entre appareils n'est pas le sujet (suite AM) */
  const S = serveurCommun(REF.horloge), P = await O('pc', { S }), T = await O('tel', { S, tel: true }); await modifFiche(P, { tel: 'tel-fictif-77' }); await envoyer(S, P); await rouvrir(S, T); await calme(S, T);
  const s = (S.etat.data.cp2_clients || []).find((c) => c.id === 'cZ') || {}, t = await fiche(T, 'cZ'); r('AO3 — deux appareils : fiche modifiée sur l\'ordinateur, la zone reste au serveur et sur le téléphone', [s, t].every((c) => c.lastZone === '10-30 km' && c.tel === 'tel-fictif-77' && c.source === 'Recommandation'), { s, t }); });

/* ================= AO4 — lot 3 : « Sécurité des données » ================= */
const nuage = () => { const d = [...document.querySelectorAll('#nxDashPilot div')].find((x) => /^Cloud /.test(x.textContent)), s = d && d.querySelector('span'), b = document.getElementById('cpPanne'); return { t: s ? s.textContent.trim() : null, c: s ? s.className : '', barre: b ? b.textContent.trim() : '', sale: !!localStorage.getItem('cp2_dirty') }; };
const attendreN = async (A, f, ms = 9000) => { const fin = Date.now() + ms; let e; do { e = await lire(A.S, A, nuage); if (f(e)) return e; await A.p.waitForTimeout(100); } while (Date.now() < fin); return e; };
const note = (A, id, v) => lire(A.S, A, ([i, x]) => { const c = CLIENTS.find((y) => y.id === i); c.notes = x; save(LS.clients, CLIENTS); }, [id, v]);
for (const tel of [true, false]) essai(4, 'AO4 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const N = `AO4 — ${tel ? 'iPhone' : 'PC'} : `, S = serveurCommun(REF.horloge), A = await O(tel ? 'tel' : 'pc', { S, tel }); await envoyer(S, A); await ecran(A, 'dash');
  const e0 = await attendreN(A, (x) => x.t === 'synchronisé'); r(N + 'tout est parti : « synchronisé »', e0.t === 'synchronisé' && !e0.barre && /green/.test(e0.c), e0);
  await couper(S, A); await lire(S, A, () => { save(LS.clients, CLIENTS); save(LS.devis, DEVIS); }); await A.p.waitForTimeout(2600); await ecran(A, 'dash'); const e1 = await lire(S, A, nuage);
  r(N + 'l\'appli a seulement écrit seule, sans réseau : plus de « à synchroniser », pas de rouge, comme la barre (rien)', e1.sale && !e1.barre && !!e1.t && !/à synchroniser/.test(e1.t) && !/red/.test(e1.c), e1);
  r(N + 'hors ligne : jamais « synchronisé »', e1.t !== 'synchronisé', e1);
  await note(A, 'cZ', 'un geste'); const e2 = await attendreN(A, (x) => x.barre && x.t === x.barre); r(N + 'un geste sans réseau : la ligne dit la même phrase que la barre, sans changer d\'écran', e2.barre === 'Hors ligne : 1 modification pas encore envoyée' && e2.t === e2.barre, e2);
  await lire(S, A, (h) => { const s = JSON.parse(localStorage.getItem('cpnext_sante')); s.nonEnvoyeDepuis = Date.now() - h; localStorage.setItem('cpnext_sante', JSON.stringify(s)); }, 25 * HEURE); await A.p.clock.fastForward(35000); const e3 = await attendreN(A, (x) => /^Non envoyé/.test(x.barre) && x.t === x.barre); if (tel) { const l = await A.p.evaluate(() => { const e = document.querySelector('[data-nx-cloud]'); e && e.scrollIntoView(); const q = e && e.getBoundingClientRect(); return { page: document.documentElement.scrollWidth - innerWidth, droite: q ? q.right : 999 }; }); r(N + 'la phrase longue tient dans l\'écran', l.page <= 0 && l.droite <= 390, l); } r(N + 'barre rouge : même phrase, en rouge', /^Non envoyé depuis 1 jour/.test(e3.barre) && e3.t === e3.barre && /red/.test(e3.c), e3);
  await retablir(S, A); await envoyer(S, A); await ecran(A, 'dash'); const e4 = await attendreN(A, (x) => x.t === 'synchronisé'); r(N + 'réseau revenu, tout est parti : « synchronisé »', e4.t === 'synchronisé' && !e4.barre && !e4.sale, e4);
  S.latence[A.dev] = 2500; await note(A, 'cZ', 'deuxième geste'); await ecran(A, 'dash'); const e5 = await lire(S, A, nuage); S.latence[A.dev] = null; r(N + 'geste tout juste fait, pas encore parti : pas « synchronisé »', e5.sale && !!e5.t && e5.t !== 'synchronisé', e5);
  const c = await lire(S, A, async () => { let n = 0; const f = window.cpNbAttente, g = window.cpPanneEtat; window.cpNbAttente = function () { n++; return f.apply(this, arguments); }; window.cpPanneEtat = function () { n += 100; return g.apply(this, arguments); }; const q = []; for (let i = 0; i < 20; i++) q.push(nxAFaireMaj()); go('nx_docs'); const m = n; n = 0; go('dash'); const d = n; window.cpNbAttente = f; window.cpPanneEtat = g; return [m, d]; }); r(N + 'rafraîchir ou ouvrir le tableau de bord : aucun calcul de plus', c[0] === 0 && c[1] === 0, c); });
essai(4, 'AO4 — pas connecté', async (O) => { const A = await O('pc', { sansSession: true }); await A.p.evaluate(() => { try { cpLoginSansConnexion(); } catch (e) { console.info(e.message); } }); await ecran(A, 'dash'); const e = await lire(A.S, A, nuage); await A.p.evaluate(() => { localStorage.removeItem('cp2_dirty'); }); await ecran(A, 'dash'); const f = await lire(A.S, A, nuage);
  r('AO4 — pas connecté, rien à envoyer ou non : jamais « synchronisé »', !!e.t && !!f.t && !/synchronisé/.test(e.t + f.t), { e, f }); });
essai(4, 'AO4 — premier échange en cours', async (O) => { const A = await O('pc'); await envoyer(A.S, A); A.S.latence.pc = 9000; await A.p.reload(); await A.p.waitForTimeout(2500); await A.p.evaluate(() => { go('nx_docs'); go('dash'); }); const e = await A.p.evaluate(nuage); A.S.latence.pc = null; const f = await attendreN(A, (x) => x.t === 'synchronisé', 15000);
  r('AO4 — appli rouverte, serveur pas encore entendu : pas « synchronisé », puis « synchronisé » tout seul', !!e.t && e.t !== 'synchronisé' && f.t === 'synchronisé', { e, f }); });
essai(4, 'AO4 — déconnexion', async (O) => { const A = await O('pc'); await envoyer(A.S, A); await ecran(A, 'dash'); const e = await attendreN(A, (x) => x.t === 'synchronisé');
  /* AF5-B : se déconnecter RECHARGE la page. 700 ms fixes ne suffisaient pas toujours (rouge vu en CI WebKit) : on attend la page neuve et son bouton « sans me connecter » */
  await A.p.evaluate(() => { window.__avantSortie = true; cloudLogout(); }); await A.p.waitForFunction(() => { const b = document.getElementById('logSansCo'); return !window.__avantSortie && window.nxStore && nxStore.ready && !!b && b.getClientRects().length > 0; }, null, { timeout: 15000 }); const k = await clic(A, '#logSansCo'); await A.p.waitForTimeout(300); await ecran(A, 'dash'); const f = await attendreN(A, (x) => x.t !== 'synchronisé');
  r('AO4 — connecté puis « Déconnexion » sans fermer l\'appli : « synchronisé » devient « pas connecté »', e.t === 'synchronisé' && !k && f.t === 'pas connecté', { e, k, f }); });
essai(4, 'AO4 — état inconnu', async (O) => { const A = await O('tel', { tel: true, horsReseau: true }); await A.p.evaluate(() => { localStorage.removeItem('cp2_dirty'); }); await ecran(A, 'dash'); const e = await lire(A.S, A, nuage); r('AO4 — serveur jamais joint depuis l\'ouverture : jamais « synchronisé »', !!e.t && !/synchronisé/.test(e.t), e); });

/* ================= AO5 — lot 4 : article dicté ================= */
const ligne = (id, p, extra) => Object.assign({ id, user_id: 'u', created_at: new Date(Date.parse(REF.horloge) - 60000).toISOString(), kind: 'article', titre: 'Article : ' + p.nom, resume: '', dictee: 'essai', payload: p, statut: 'auto', source: 'micro', traite_at: null }, extra || {});
const poser = (A, L) => A.p.evaluate((x) => { const b = JSON.parse(sessionStorage.getItem('__boite') || '[]'); sessionStorage.setItem('__boite', JSON.stringify(b.concat(x))); sessionStorage.setItem('__boiteEcrit', '[]'); }, L);
const recevoir = async (A) => { await A.p.evaluate(() => nxaRefresh()); await A.p.waitForTimeout(300); };
const boite = (A) => A.p.evaluate(() => ({ L: JSON.parse(sessionStorage.getItem('__boite') || '[]'), e: JSON.parse(sessionStorage.getItem('__boiteEcrit') || '[]') }));
const articles = (A, nom) => A.p.evaluate((n) => { const k = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim(); return { miens: load(LS.custom, []).filter((x) => k(x.nom) === k(n)), tous: PRIX.filter((x) => k(x.nom) === k(n)).map((x) => ({ nom: x.nom, achat: x.achat, marge: x.marge, cat: x.cat, unite: x.unite, src: x.src })), n: load(LS.custom, []).length }; }, nom);
const cartes = async (A) => { await ecran(A, 'nx_assist'); return A.p.evaluate(() => [...document.querySelectorAll('#nxaAValider .nxa-card')].map((x) => ({ id: x.dataset.id, t: x.innerText.replace(/\s+/g, ' ').trim() }))); };
const MIEN = 'Contacteur de puissance', EMB = 'Liaison 1/4 - 3/8', POURQUOI = /existe déjà.*(pas|aucun).*prix.*rien n'a été changé/i;
essai(5, 'AO5a', async (O) => { const A = await O('pc', { boite: true }); const m0 = await articles(A, MIEN), e0 = await articles(A, EMB);
  await poser(A, [ligne('i1', { nom: '  contacteur   DE puissance ' }), ligne('i2', { nom: EMB }), ligne('i3', { nom: MIEN, achat: 0, cat: 'Divers', marge: 35 })]); await recevoir(A); const m1 = await articles(A, MIEN), e1 = await articles(A, EMB), b = await boite(A), c = await cartes(A);
  r('AO5 — article à moi, dicté sans prix : prix, marge et catégorie intacts, rien de créé', j(m1) === j(m0) && m0.miens.length === 1 && m0.miens[0].achat > 0, { m0: m0.miens, m1: m1.miens, n: [m0.n, m1.n] });
  r('AO5 — article des prix embarqués, dicté sans prix : rien de changé ni créé', j(e1) === j(e0) && e0.miens.length === 0 && e0.tous.length === 1, { e0, e1 });
  r('AO5 — les propositions restent « à valider », avec un texte qui dit pourquoi', b.L.every((x) => x.statut === 'a_valider' && !x.traite_at) && ['i1', 'i2', 'i3'].every((i) => c.some((x) => x.id === i && POURQUOI.test(x.t))), { b: b.L.map((x) => x.statut), c });
  const n0 = b.e.length; await recevoir(A); await recevoir(A); await rouvrir(A.S, A); await recevoir(A); const b2 = await boite(A), c2 = await cartes(A), pastille = await A.p.evaluate(() => (document.getElementById('nxaBadge') || {}).textContent);
  r('AO5 — aucune boucle : relue trois fois et appli rouverte, la boîte n\'est plus écrite, le texte est là une fois', b2.e.length === n0 && b2.L.every((x) => x.statut === 'a_valider') && c2.length === 3 && c2.every((x) => x.t.split('rien n\'a été changé').length === 2) && pastille === '3', { n0, n: b2.e, c2, pastille });
  await clic(A, '.nxa-card[data-id="i1"] button:has-text("OK, traité")'); await A.p.waitForTimeout(400); const b3 = await boite(A), m3 = await articles(A, MIEN); r('AO5 — « OK, traité » la range, sans rien changer au prix', b3.L.find((x) => x.id === 'i1').statut === 'valide' && j(m3.miens) === j(m0.miens), b3.L.map((x) => x.statut));
  const tr = await A.p.evaluate(() => { const e = document.querySelector('#nxaTraites [data-id="i1"] .nxa-chip'); return e ? e.textContent : ''; }); r('AO5 — dans « Traité », elle ne prétend pas être ajoutée à la base de prix', tr === 'base de prix inchangée', { tr });
  await A.p.evaluate((n) => { const L = JSON.parse(sessionStorage.getItem('__boite')); L.push({ id: 'c1', created_at: new Date().toISOString(), kind: 'article', titre: 'Article : ' + n, payload: { nom: n }, statut: 'auto', source: 'micro' }); sessionStorage.setItem('__boite', JSON.stringify(L)); sb.functions = sb.functions || {}; sb.functions.invoke = () => Promise.resolve({ data: { type: 'depose', texte: 'C\'est noté.', elements: [{ id: 'c1', kind: 'article', statut: 'auto', titre: 'Article : ' + n }] } }); document.getElementById('nxaQuick').value = 'article'; nxaSend(); }, MIEN); await A.p.waitForTimeout(700);
  const fil = await A.p.evaluate(() => [...document.querySelectorAll('#nxaThread .nxa-it .nxa-chip')].map((x) => x.textContent).join()); r('AO5 — dicté dans l\'appli : la conversation dit « à valider ci-dessous », pas « ajouté »', fil === 'à valider ci-dessous', { fil }); });
essai(5, 'AO5b', async (O) => { const A = await O('tel', { tel: true, boite: true }), m0 = (await articles(A, MIEN)).miens[0], e0 = (await articles(A, EMB)).tous[0];
  await poser(A, [ligne('p1', { nom: 'CONTACTEUR de  puissance', achat: 31.5 })]); await recevoir(A); const m1 = (await articles(A, MIEN)).miens;
  r('AO5 — article à moi, prix dicté : seul le prix change, l\'ancien va dans l\'historique', m1.length === 1 && m1[0].achat === 31.5 && ['id', 'nom', 'cat', 'unite', 'marge', 'src', 'verif'].every((k) => m1[0][k] === m0[k]) && (m1[0].hist || []).length === 1 && m1[0].hist[0].achat === m0.achat && m1[0].hist[0].date === REF.jour, { m0, m1 });
  await poser(A, [ligne('p2', { nom: MIEN, achat: 31.5, marge: 50 })]); await recevoir(A); const m2 = (await articles(A, MIEN)).miens; r('AO5 — même prix, marge dictée : la marge change, pas d\'entrée d\'historique en plus', m2.length === 1 && m2[0].marge === 50 && m2[0].achat === 31.5 && m2[0].hist.length === 1 && m2[0].cat === m0.cat, m2);
  await poser(A, [ligne('p3', { nom: EMB.toLowerCase(), achat: 8 })]); await recevoir(A); const e1 = await articles(A, EMB); r('AO5 — article embarqué, prix dicté : sa version à toi garde catégorie, unité et marge, ancien prix dans l\'historique', e1.miens.length === 1 && e1.tous.length === 1 && e1.miens[0].nom === EMB && e1.miens[0].achat === 8 && ['cat', 'unite', 'marge'].every((k) => e1.miens[0][k] === e0[k]) && (e1.miens[0].hist || []).length === 1 && e1.miens[0].hist[0].achat === e0.achat, { e0, e1 });
  const b = await boite(A); r('AO5 — prix dicté : traité tout seul, rien à valider', b.L.every((x) => x.statut === 'valide') && !(await cartes(A)).length, b.L.map((x) => x.statut)); });
essai(5, 'AO5c', async (O) => { const A = await O('pc', { boite: true }); await poser(A, [ligne('n1', { nom: 'Raccord fictif 3/8' }), ligne('n2', { nom: 'Vanne fictive', achat: 12, cat: 'Supports', unite: 'paire', marge: 20 })]); await recevoir(A); const a = (await articles(A, 'Raccord fictif 3/8')).miens, v = (await articles(A, 'Vanne fictive')).miens, f = (x) => x.map(({ id, ...q }) => q);
  r('AO5 — témoin : article vraiment nouveau, comme avant (avec ou sans prix)', j(f(a)) === j([{ nom: 'Raccord fictif 3/8', cat: 'Divers', unite: 'unité', achat: 0, marge: 35, verif: true, src: 'local' }]) && j(f(v)) === j([{ nom: 'Vanne fictive', cat: 'Supports', unite: 'paire', achat: 12, marge: 20, verif: true, src: 'local' }]) && (await boite(A)).L.every((x) => x.statut === 'valide'), { a, v });
  const m0 = await articles(A, MIEN); await poser(A, [ligne('k1', { nom: MIEN })]); await A.p.evaluate(() => { window.__boiteCoupee = false; const f = sb.from; let n = 0; sb.from = function (t) { const q = f.apply(this, arguments); if (t === 'climpilot_inbox') { const u = q.update; q.update = function () { window.__boiteCoupee = true; setTimeout(() => { window.__boiteCoupee = false; sb.from = f; }, 200); return u.apply(this, arguments); }; } return q; }; }); await recevoir(A); await A.p.waitForTimeout(300); await recevoir(A); const m1 = await articles(A, MIEN), b = (await boite(A)).L.find((x) => x.id === 'k1');
  r('AO5 — coupure pendant la mise « à valider » : rien de changé, la proposition n\'est pas perdue et finit « à valider »', j(m1) === j(m0) && b.statut === 'a_valider', b); });
essai(5, 'AO5d', async (O) => { const A = await O('pc', { boite: true }); const m0 = await articles(A, MIEN), x = await A.p.evaluate((n) => { const q = nxaApply.article({ nom: n }); return String(q); }, MIEN), m1 = await articles(A, MIEN);
  r('AO5 — appelée directement, sans prix : rien ne change non plus', j(m1) === j(m0) && x !== 'true', { x, m1: m1.miens });
  const y = await A.p.evaluate(() => { nxaApply.article({ nom: 'Contacteur de puissance', achat: '22,40' }); return load(LS.custom, []).find((q) => q.nom === 'Contacteur de puissance').achat; }); r('AO5 — prix écrit avec une virgule : lu tel quel', y === 22.4, { y }); });

/* ================= AO6 — lot 4 : photo de plaque ================= */
essai(6, 'AO6', async (O) => { const A = await O('tel', { tel: true }); await A.p.evaluate(() => nxOpenScanner('equip')); await A.p.waitForTimeout(300); const lu = () => A.p.evaluate(() => ['nxCtxOcrFile', 'nxOcrFile'].map((i) => { const e = document.getElementById(i); return e ? { i, capture: e.getAttribute('capture'), accept: e.accept, texte: e.closest('label').querySelector('b').textContent } : { i }; }));
  await A.p.evaluate(() => { try { nxCloseContextScanner(); } catch (e) { console.info(e.message); } }); await ecran(A, 'nx_scan').catch(() => 0); const e = await lu();
  r('AO6 — les deux champs photo laissent choisir une photo de la galerie (plus de « capture »)', e.every((x) => x.capture === null && x.accept === 'image/*'), e);
  r('AO6 — le bouton dit « Prendre ou choisir une photo »', e.every((x) => /Prendre ou choisir une photo/.test(x.texte || '')), e); });

/* ================= AO7 — lot 5, M1 ================= */
const sorties = async (A) => { await lire(A.S, A, () => { cmdView = 'article'; }); await ecran(A, 'commander'); await noterImpressions(A);
  const x = await A.p.evaluate(() => { const b = window.buildMail; let mail = ''; window.buildMail = (a, s, t) => { mail = t; }; try { mailDemandePrix(); } finally { window.buildMail = b; } const k = document.getElementById('cmdKpis').innerText.replace(/\s+/g, ' '), t = document.getElementById('cmdTable'); window.__imp = [];
    return { kpi: (/Chantiers à approvisionner\D*(\d+)/i.exec(k) || [])[1] || null, kpiVieux: /Chantiers signés/i.test(k), vide: /Aucun chantier en attente de matériel/.test(t.innerText), lignes: t.querySelectorAll('tbody tr').length, noms: t.innerText, panneau: [...document.querySelectorAll('#nxcmd .nxresa-row')].map((q) => q.innerText.replace(/\s+/g, ' ')), mail: mail.length, large: document.documentElement.scrollWidth - innerWidth }; });
  await A.p.evaluate(() => { nxBonCommande(); }); await A.p.waitForTimeout(150); x.bon = await A.p.evaluate(() => (window.__imp.pop() || '').includes('Bon de commande')); await fermerPdf(A);
  await ecran(A, 'nx_tasks'); Object.assign(x, await A.p.evaluate(() => { const t = document.getElementById('nxTasks').innerText; return { tache: /article\(s\) à commander/.test(t), planifier: /Planifier le chantier/.test(t) }; })); return x; };
const present = (x, n = 1) => x.kpi === String(n) && x.lignes > 0 && x.panneau.length === n && x.mail > 0 && x.bon && x.tache, absent = (x) => x.kpi === '0' && x.vide && x.lignes === 0 && x.panneau.length === 0 && x.mail === 0 && !x.bon && !x.tache;
const dansLes4 = (x) => x.lignes > 0 && x.panneau.length === 1 && x.mail > 0 && x.bon && x.tache, court = (x) => Object.assign({}, x, { noms: undefined });
const facturer = async (A, w) => { await lire(A.S, A, (q) => { facturerDevis('dv-pac', q); }, w); await fini(A); await fermerPdf(A); };
for (const tel of [false, true]) essai(7, 'AO7 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const N = `AO7 — ${tel ? 'iPhone' : 'PC'} : `, A = await O(tel ? 'tel' : 'pc', { tel });
  const a = await sorties(A); r(N + 'M1-2 témoin, accepté sans facture : présent dans les quatre sorties', dansLes4(a), court(a)); r(N + 'M1-8 le compteur s\'appelle « Chantiers à approvisionner » et compte les chantiers de la liste', a.kpi === '1' && a.panneau.length === 1 && !a.kpiVieux, court(a));
  if (tel) r(N + 'aucun débordement horizontal', a.large <= 0, court(a));
  await facturer(A, 'acompte'); const b = await sorties(A); r(N + 'M1-3 témoin, acompte de 30 % seulement : toujours présent', dansLes4(b), court(b));
  await facturer(A, 'solde'); const c = await sorties(A); r(N + 'M1-1 soldé : absent des quatre sorties, « Aucun chantier en attente de matériel »', absent(c), court(c)); r(N + 'M1-7 témoin : soldé sans date, « Planifier le chantier » est toujours là', c.planifier, court(c));
  const num = await A.p.evaluate(() => DEVIS[0].facSolde.num); await A.p.evaluate((n) => nxavOpen(n), num); await A.p.waitForTimeout(200); await clic(A, '#mAvoir button:has-text("Émettre")'); await fini(A); await fermerPdf(A); const s = await A.p.evaluate(() => { closeModal('mAvoir'); return !!DEVIS[0].facSolde; }), d = await sorties(A);
  r(N + 'M1-4 solde annulé par un avoir total : le chantier revient', !s && dansLes4(d), Object.assign(court(d), { s })); });
essai(7, 'AO7 — acompte de 100 %', async (O) => { const A = await O('pc', { change: (D) => { D.cp2_devis[0].acomptePct = 100; } }); await facturer(A, 'acompte'); const f = await A.p.evaluate(() => { const d = DEVIS[0]; return { a: (d.facAcompte || {}).montant, tot: nxBillTotal(d, compute(d)), solde: !!d.facSolde }; }), x = await sorties(A); r('AO7 — M1-5 acompte qui couvre tout le devis : compte comme soldé, absent des quatre sorties', Math.abs(f.a - f.tot) < 0.011 && f.a > 0 && !f.solde && absent(x), Object.assign(court(x), f)); });
essai(7, 'AO7 — avenant', async (O) => { const A = await O('pc', { change: (D) => { const o = D.cp2_devis[0], v = JSON.parse(j(o)); Object.assign(v, { id: 'dv-av', num: 'DV-ESSAI-AV', avenantDe: { id: o.id, num: o.num } }); Object.assign(o, { statut: 'remplace', remplacePar: { id: v.id, num: v.num } }); D.cp2_devis.push(v); } }); const x = await sorties(A); r('AO7 — M1-6 témoin : original remplacé par un avenant : seul l\'avenant est dans la liste', dansLes4(x) && /DV-ESSAI-AV/.test(x.panneau[0]), court(x));
  const u = await A.p.evaluate(() => { if (typeof cpChantiersACommander !== 'function') return 'absente'; const f = window.cpChantiersACommander; window.cpChantiersACommander = () => []; try { let mail = ''; const b = window.buildMail; window.buildMail = (p, q, t) => { mail = t; }; mailDemandePrix(); window.buildMail = b; renderCommander(); return [mail.length, document.querySelectorAll('#cmdTable tbody tr').length, document.querySelectorAll('#nxcmd .nxresa-row').length].join(); } finally { window.cpChantiersACommander = f; } });
  r('AO7 — une seule fonction, lue par l\'écran, la demande de prix et le panneau', u === '0,0,0', { u }); });

/* ================= AO8 — lot 5, M2 ================= */
const avecDeps = (L) => (D) => { D.cp2_dep = L.map((o, i) => Object.assign({}, D.cp2_dep[0], { id: 'dq-' + i, num: 'I-Q' + i, cNom: 'Client ' + i }, o)); };
const journee = async (A, mode) => { await ecran(A, 'nx_journee'); await A.p.evaluate((m) => nxjMode(m), mode); await A.p.waitForTimeout(100); return A.p.evaluate(() => { const h = document.getElementById('nxJournee'), l = [...h.querySelectorAll('.nxj-row, .nxj-chip')].filter((x) => /pas encore facturée/.test(x.innerText)); return { n: l.length, t: l.map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' / '), voir: l.length ? !!l[0].querySelector('button') : false, large: document.documentElement.scrollWidth - innerWidth, zen: /Tout est à jour/.test(h.innerText) }; }); };
const taches2 = async (A) => { await ecran(A, 'nx_tasks'); return A.p.evaluate(() => [...document.querySelectorAll('#nxTasks .next-task b')].map((x) => x.textContent).filter((x) => /Facturer l.intervention/.test(x))); };
for (const tel of [false, true]) essai(8, 'AO8 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const N = `AO8 — ${tel ? 'iPhone' : 'PC'} : `, A = await O(tel ? 'tel' : 'pc', { tel, reel: false, change: avecDeps([{ date: jour(-1), cNom: 'Client <b>Hier</b>' }, { date: jour(0) }, { date: jour(3) }, { date: jour(-5), statut: 'payee', facNum: 'F-' + AN + '-090', facDate: jour(-5) }]) });
  const m = await journee(A, 'matin'), s = await journee(A, 'soir'), t = await taches2(A), att = /1 intervention faite, pas encore facturée/;
  r(N + 'M2-1 intervention d\'hier en brouillon : une ligne dans « Ma journée », matin et soir, avec « Voir »', [m, s].every((x) => x.n === 1 && att.test(x.t) && !/interventions/.test(x.t) && x.voir && /Voir/.test(x.t)), { m, s });
  r(N + 'M2-1 et M2-3 « À faire » : une seule tâche, avec le client et la date (rien pour aujourd\'hui, à venir, payée)', t.length === 1 && /^Facturer l'intervention — Client .b>Hier.\/b> \(/.test(t[0]) && t[0].endsWith('(' + frDate(jour(-1)) + ')'), t); if (tel) r(N + 'M2-5 aucun débordement horizontal', m.n === 1 && m.large <= 0 && s.large <= 0, { m, s });
  await clic(A, '#nxTasks .next-task:has-text("Facturer l\'intervention") button'); await A.p.waitForTimeout(300); const o1 = await A.p.evaluate(() => [window._curView, curDep && curDep.id].join()); await journee(A, 'matin'); const e = await clic(A, '#nxJournee .nxj-row:has-text("pas encore facturée") button:has-text("Voir")'); await A.p.waitForTimeout(300); const o2 = await A.p.evaluate(() => [window._curView, curDep && curDep.id].join());
  r(N + 'M2-1 « Voir » et la tâche ouvrent l\'intervention', !e && o1 === 'depform,dq-0' && o2 === 'depform,dq-0', { e, o1, o2 });
  await clic(A, 'button:has-text("Facturer (n° définitif)")'); await fini(A); await fermerPdf(A); const f = await A.p.evaluate(() => DEP.find((x) => x.id === 'dq-0').facNum), m2 = await journee(A, 'matin'), t2 = await taches2(A); r(N + 'M2-2 facturée (démonstration) : la ligne et la tâche ont disparu', /^TEST-F-/.test(f) && m2.n === 0 && !t2.length, { f, m2, t2 }); });
essai(8, 'AO8 — plusieurs', async (O) => { const A = await O('tel', { tel: true, change: avecDeps([{ date: jour(-1) }, { date: jour(-2) }, { date: jour(-40) }]) }), m = await journee(A, 'matin'), s = await journee(A, 'soir'), t = await taches2(A); await journee(A, 'soir'); const e = await clic(A, '#nxJournee .nxj-row:has-text("pas encore facturées") button:has-text("Voir")'); await A.p.waitForTimeout(300); const v = await A.p.evaluate(() => window._curView);
  r('AO8 — M2-4 trois interventions passées : « 3 interventions faites, pas encore facturées », « Voir » ouvre la liste, trois tâches', [m, s].every((x) => x.n === 1 && /3 interventions faites, pas encore facturées/.test(x.t)) && !e && v === 'dep' && t.length === 3, { m, s, e, v, t });
  await A.p.evaluate(() => { DEP = DEP.slice(1); save(LS.dep, DEP); }); const m2 = await journee(A, 'matin'); r('AO8 — une intervention supprimée ne compte plus', /2 interventions/.test(m2.t), m2); });
essai(8, 'AO8 — témoins', async (O) => { const A = await O('pc', { change: avecDeps([{ date: jour(0) }, { date: jour(1) }, { date: '' }, { date: jour(-9), statut: 'facturee', facNum: 'F-' + AN + '-091', facDate: jour(-9) }]) }), m = await journee(A, 'matin'), s = await journee(A, 'soir'), t = await taches2(A); r('AO8 — M2-3 témoins : du jour, à venir, sans date, facturée : aucune ligne, aucune tâche', m.n + s.n + t.length === 0, { m, s, t }); });

await Promise.all([1, 2, 3].map(async () => { while (taches.length) await taches.shift()(); }));
await fermerNavigateur();
ecrireResultats('resAO.json', RES);
[...RES].sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
