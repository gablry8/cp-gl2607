// Suite AK — AF1-B1a (24/12/2026) : « aucune fausse facture, aucun PDF perdu » (docs/MISSION-AF1B.md).
//  AK1 (lot 1, Q7) : « Facturer » et « Avoir » cliqués PENDANT le démarrage de l'appli, avant que next-emission.js soit branché.
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Clics par l'ÉCRAN, couches retenues par une route.
// Horloge de la page : REF.horloge (tests/lib.mjs). Compte, entreprise et clients fictifs. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import { serveurCommun, appareil, calme, lire, jsonb, fermerNavigateur } from './banc-appareils.mjs';
const G = 'Factures sûres (AF1-B1a)', j = (o) => JSON.stringify(o), AN = REF.an;
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AK_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AK_PARTIES=1,2
const partie = (n) => !PARTIES.length || PARTIES.includes(String(n));
const V1 = new Date(Date.parse(REF.horloge) - 3600000).toISOString();
const MSG_DEMARRE = 'ClimPilot finit de démarrer : aucune facture n\'a été émise. Réessaie dans quelques secondes. Si ce message revient, ferme complètement l\'appli et rouvre-la.';

/* ---------- données de départ : fabriquées une fois par l'appli elle-même, puis posées sur chaque appareil avant son premier démarrage ---------- */
const ENTREPRISE = { nom: 'Froid Essai (fictif)', siret: '12345678900012', adresse: "1 rue de l'Exemple", cp: '60000', ville: 'Beauvais', natureChantier: 'S', assurance: 'Assureur fictif n° 0001', assuranceZone: 'France métropolitaine', mediateur: 'Médiateur fictif' };
async function fabriquer() {
  const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge });
  await A.p.evaluate(SEED);
  const K = await A.p.evaluate((E) => {
    const d = DEVIS.find((x) => x.statut === 'accepte' && x.lots[0].module === 'depannage'); d.id = 'devis-273'; d.acompteOn = false; save(LS.devis, DEVIS);
    const jour = todayISO();
    DEP.push({ id: 'dep-ak', num: 'I-AK', cNom: 'Boulangerie Dupré', cType: 'Professionnel', cAdr: '5 Rue de la Gare', cVille: '60600 Clermont', date: jour, statut: 'brouillon', itype: 'dep', heures: 2, zone: 'z1', pieces: [], desc: 'Essai' }); save(LS.dep, DEP);
    LOC.push({ id: 'loc-ak', num: 'L-' + jour.slice(0, 4) + '-001', cNom: "L'Atelier du Froid", statut: 'rendu', dateDebut: jour, dateFin: jour, items: [{ ref: 'Mobile 18 000 m³/h', qte: 1, tarif: 130 }] }); save(LS.loc, LOC);
    CTR.push({ id: 'ctr-ak', clientNom: 'Boulangerie Dupré', type: 'Clim split', prix: 150, visites: 1, prochaineVisite: jour, actif: true, facs: [] }); save('cp2_contrats', CTR);
    Object.assign(P.entreprise, E); const ov = load(LS.over, {}); ov.entreprise = Object.assign({}, ov.entreprise || {}, P.entreprise); save(LS.over, ov);
    const sans = cpLocalData(); nxEmisDemarrer(jour, {}); return { sans, avec: cpLocalData() };
  }, ENTREPRISE);
  await A.ctx.close(); return K;
}
const K = await fabriquer();
r('Mise en place : données fabriquées (devis de 273 €, intervention, location, contrat), avec et sans décision de démarrage', !!K.avec.cp2_facturation && !K.sans.cp2_facturation && K.sans.cp2_devis.some((d) => d.id === 'devis-273') && K.sans.cp2_dep.length === 1, Object.keys(K.avec).join(' '));

/* o : reel (décision de démarrage prise), tel, connecte (défaut : oui), cles (clés posées en plus ; null = retirée), retenir (couche retenue dès l'ouverture), S (serveur déjà ouvert) */
async function ouvrir(nom, o = {}) {
  const donnees = JSON.parse(j(o.reel === false ? K.sans : K.avec)); Object.entries(o.cles || {}).forEach(([k, v]) => { if (v === null) delete donnees[k]; else donnees[k] = v; });
  const S = o.S || serveurCommun(REF.horloge); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 };
  const local = Object.assign({}, donnees, o.jamaisConnecte ? {} : { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees }, o.appareil || {});
  const G2 = { porte: null, absente: o.absente || null };
  const avant = async (p) => {
    await p.route(/\/next-[a-z0-9-]+\.js/, async (x) => { const u = x.request().url(); if (G2.absente && G2.absente.test(u)) return x.fulfill({ status: 404, body: 'absent' }); if (G2.porte && G2.porte.re.test(u)) await G2.porte.attente; await x.continue().catch(() => null); });
    await p.addInitScript((L) => { if (!localStorage.getItem('__ak')) { localStorage.setItem('__ak', '1'); Object.entries(L).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }
      window.__imp = 0; window.print = function () { window.__imp++; }; }, local);
  };
  const retenir = (re) => { let lacher; const attente = new Promise((x) => { lacher = x; }); G2.porte = { re, attente, lacher }; };
  if (o.retenir) retenir(o.retenir);
  const A = await appareil(S, nom, { mobile: !!o.tel, connecte: o.connecte !== false, horloge: REF.horloge, attente: o.attente || 1500, avant, contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : {}) });
  A.S = S; A.G2 = G2;
  /* recharger en retenant une couche : l'écran du cœur est utilisable, l'émission n'est pas branchée */
  A.rechargerEnRetenant = async (re) => { retenir(re); await A.p.reload({ waitUntil: 'commit' }); await A.p.waitForFunction(() => typeof DEVIS !== 'undefined' && typeof facturerDevis === 'function' && document.querySelector('.view.active'), null, { timeout: 10000 }); await A.p.waitForTimeout(700); };
  A.lacher = async () => { if (G2.porte) G2.porte.lacher(); G2.porte = null; await A.p.waitForFunction(() => window.nxStore && nxStore.ready && facturerDevis._nxem === true, null, { timeout: 15000 }); await A.p.waitForTimeout(300); };
  return A;
}
/* un vrai clic, sur le premier bouton visible qui correspond */
async function clic(A, sel, max = 3000) { const l = A.p.locator(sel).locator('visible=true').first(); try { if (A.mobile) await l.tap({ timeout: max }); else await l.click({ timeout: max }); return ''; } catch (e) { return 'clic impossible (' + sel + ') : ' + String(e.message).split('\n')[0]; } }
/* changer d'écran : clic dans le menu (ou go() si l'entrée n'est pas visible : menu replié, téléphone) */
const menu = async (A, v) => { const l = A.p.locator('.side [data-v="' + v + '"]').first(); if (await l.isVisible().catch(() => false)) await l.click({ timeout: 3000 }).catch(() => null); await A.p.waitForTimeout(200); await lire(A.S, A, (x) => { if (window._curView !== x) go(x); }, v); await A.p.waitForTimeout(250); };
const fermerPdf = (A) => A.p.evaluate(() => { const c = document.getElementById('nx-pdf-close'); if (c) c.click(); }).catch(() => null);
/* ce qu'une facturation change : numéros posés, compteurs, registre de l'appareil, registre du serveur, impressions */
const etat = async (A) => Object.assign(await lire(A.S, A, () => { const g = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return 'illisible'; } };
  const D = g('cp2_devis') || [], d = D.find((x) => x.id === 'devis-273') || {}, i = (g('cp2_dep') || []).find((x) => x.id === 'dep-ak') || {}, l = (g('cp2_loc') || []).find((x) => x.id === 'loc-ak') || {}, c = (g('cp2_contrats') || []).find((x) => x.id === 'ctr-ak') || {};
  return { devis: d.facSolde ? d.facSolde.num + ' ' + d.facSolde.montant : null, dep: i.facNum || null, loc: l.fac ? l.fac.num : null, ctr: (c.facs || []).map((f) => f.num).join(), avoirs: (g('cp2_avoirs') || []).map((a) => a.num).join(),
    seq: JSON.stringify([g('cp2_facseq'), g('cp2_avseq'), g('cp2_testseq')]), reg: (g('cp2_docs') || []).map((x) => x.num).join(), imp: window.__imp + (document.getElementById('nx-pdf-close') ? 1 : 0), branche: facturerDevis._nxem === true }; }), { srv: A.S.docs.map((x) => x.num).join() });
const rien = (a, b) => ['devis', 'dep', 'loc', 'ctr', 'avoirs', 'seq', 'reg', 'srv', 'imp'].filter((k) => a[k] !== b[k]);
const messages = (A) => A.dialogues.map((d) => d.msg);
/* essais indépendants (un appareil et un serveur chacun), joués 3 à la fois ; bloqué plus de 90 s (temps réel) = échec */
const taches = [], auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (n, nom, f) => { if (partie(n)) taches.push(async () => { const L = [], t0 = Date.now();
  try { await auPlus(f(async (dev, o) => { const A = await ouvrir(dev, o); L.push(A); return A; }), 90000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 380)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.slice(0, 4).join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); console.log('INFO  ' + nom + ' : ' + Math.round((Date.now() - t0) / 1000) + ' s'); }); };
async function jouerTout() { const f = async () => { while (taches.length) await taches.shift()(); }; await Promise.all([f(), f(), f()]); }

/* ================= AK1 — « Facturer » pendant le démarrage (Q7) ================= */
const versDevis = async (A) => { const e = []; await menu(A, 'tous'); e.push(await clic(A, '[onclick*="openDevis(\'devis-273\')"]')); await A.p.waitForTimeout(400); e.push(await clic(A, 'text=/Récapitulatif/')); await A.p.waitForTimeout(400); return e.filter(Boolean).join(' ; '); };
const BOUTON_DEVIS = 'button:has-text("Facturer la totalité")';
for (const reel of [true, false]) { const quand = reel ? 'décision prise' : 'pas de décision';
  /* a) next-devis2.js pas encore chargé : le bouton du cœur affiche 315 € au lieu de 273 € */
  essai(1, 'AK1a — ' + quand, async (O) => {
    const A = await O('pc', { reel }); await calme(A.S, A);
    await A.rechargerEnRetenant(/next-devis2\.js/); A.dialogues.length = 0; const a = await etat(A);
    const e1 = await versDevis(A), lib = await A.p.locator(BOUTON_DEVIS).first().innerText().catch(() => ''), e2 = await clic(A, BOUTON_DEVIS); await A.p.waitForTimeout(500);
    const b = await etat(A);
    r(`AK1a — ${quand}, devis « 273 € » facturé par l'écran avant que les couches soient chargées : aucun numéro, compteurs inchangés, registre vide, rien d'imprimé`, !e1 && !e2 && !a.branche && rien(a, b).length === 0 && !b.devis && b.srv === '' && b.reg === '', { e1, e2, lib, change: rien(a, b), b });
    r(`AK1a — ${quand} : message « ClimPilot finit de démarrer… », une seule fois`, j(messages(A)) === j([MSG_DEMARRE]), messages(A));
    await fermerPdf(A); await A.lacher(); await calme(A.S, A); A.dialogues.length = 0;
    const e3 = await clic(A, BOUTON_DEVIS); await A.p.waitForTimeout(1200); await calme(A.S, A); await fermerPdf(A);
    const c = await etat(A), num = (reel ? 'F-' : 'TEST-F-') + AN + '-001';
    r(`AK1a — ${quand}, démarrage fini : le même clic donne UNE facture, à 273 € (${reel ? 'numéro du serveur' : 'série TEST'})`, !e3 && c.devis === num + ' 273' && c.reg === num && c.srv === (reel ? num : ''), { e3, c, dlg: messages(A) });
  });
  /* b) seule next-emission.js manque : intervention (deux boutons), location, contrat */
  essai(1, 'AK1b — ' + quand, async (O) => {
    const A = await O('pc', { reel }); await calme(A.S, A); await A.rechargerEnRetenant(/next-emission\.js/); const a = await etat(A);
    const pas = [];
    for (const [quoi, vue, boutons] of [['intervention, « Facturer (n° définitif) »', 'dep', ['[onclick*="openDep(\'dep-ak\')"]', 'button:has-text("Facturer (n° définitif)")']], ['intervention sans numéro, « Facture (aperçu / PDF) »', 'dep', ['[onclick*="openDep(\'dep-ak\')"]', 'button:has-text("Facture (aperçu / PDF)")']],
      ['location, 🧾', 'loc', ['[onclick*="facturerLoc(\'loc-ak\')"]']], ['contrat, 🧾', 'contrats', ['[onclick*="facturerContrat(\'ctr-ak\')"]']]]) {
      A.dialogues.length = 0; const e = []; await menu(A, vue); for (const b of boutons) { e.push(await clic(A, b)); await A.p.waitForTimeout(350); }
      const b = await etat(A), m = messages(A).filter((x) => !/^Pas encore de n° de facture/.test(x));
      r(`AK1b — ${quand}, ${quoi} pendant le démarrage : refus avec le message, rien de numéroté, d'enregistré ni d'imprimé`, !e.filter(Boolean).length && !b.branche && rien(a, b).length === 0 && j(m) === j([MSG_DEMARRE]), { e: e.filter(Boolean), change: rien(a, b), b, m }); pas.push(b); await fermerPdf(A);
    }
    const brut = await A.p.evaluate(() => { try { return 'numéro ' + nextFacNum(); } catch (e) { return 'erreur : ' + e.message; } }), z = await etat(A);
    r(`AK1b — ${quand}, dernière défense : nextFacNum() lève une erreur au lieu de numéroter`, /^erreur/.test(brut) && z.seq === a.seq, { brut, seq: z.seq });
    await A.lacher(); await calme(A.S, A); A.dialogues.length = 0;
    await menu(A, 'contrats'); const e = await clic(A, '[onclick*="facturerContrat(\'ctr-ak\')"]'); await A.p.waitForTimeout(1200); await calme(A.S, A); await fermerPdf(A);
    const c = await etat(A), num = (reel ? 'F-' : 'TEST-F-') + AN + '-001'; r(`AK1b — ${quand}, démarrage fini : le même clic (contrat) donne une seule facture`, !e && c.ctr === num && c.reg === num, { e, c, dlg: messages(A) });
  });
}
/* c) devis ouvert et modifié à l'écran, next-emission.js pas encore là : le refus vient AVANT l'enregistrement que fait next-devis2.js */
essai(1, 'AK1c', async (O) => {
  const A = await O('pc', {}); await calme(A.S, A); await A.rechargerEnRetenant(/next-emission\.js/); A.dialogues.length = 0;
  const a = await etat(A), x = await lire(A.S, A, () => { const d = JSON.parse(JSON.stringify(DEVIS.find((y) => y.id === 'devis-273'))); d.statut = 'envoye'; DEVIS.splice(DEVIS.findIndex((y) => y.id === d.id), 1, d); save(LS.devis, DEVIS);
    NXD2.open(JSON.parse(JSON.stringify(d)), { tab: 'recap' }); nxd2.statut('accepte'); const c = NXD2.api.cur(); c.cNom += ' MODIF'; NXD2.api.markDirty(); const avant = localStorage.getItem('cp2_devis'); facturerDevis(d.id, 'solde'); return { ecrit: localStorage.getItem('cp2_devis') !== avant, branche: facturerDevis._nxem === true }; });
  const b = await etat(A); r('AK1c — devis modifié à l\'écran : le refus vient avant tout enregistrement (le devis enregistré n\'a pas bougé)', !x.branche && !x.ecrit && rien(a, b).length === 0 && j(messages(A)) === j([MSG_DEMARRE]), { x, change: rien(a, b), m: messages(A) });
});
/* d) avoir, par l'écran : next-emission.js absente, puis exécutée mais pas encore branchée */
for (const [quoi, re] of [['next-emission.js pas encore chargée', /next-emission\.js/], ['next-emission.js chargée, pas encore branchée', /next-particuliers\.js/]]) essai(1, 'AK1d — ' + quoi, async (O) => {
  const A = await O('pc', {}); await calme(A.S, A);
  await menu(A, 'contrats'); await clic(A, '[onclick*="facturerContrat(\'ctr-ak\')"]'); await A.p.waitForTimeout(1200); await calme(A.S, A); await fermerPdf(A); const f = await etat(A);
  await A.rechargerEnRetenant(re); A.dialogues.length = 0; const a = await etat(A);
  await A.p.evaluate((n) => nxavOpen(n), 'F-' + AN + '-001'); await A.p.waitForTimeout(200); const e = await clic(A, '#mAvoir button:has-text("Émettre")'); await A.p.waitForTimeout(700);
  const b = await etat(A), txt = await A.p.locator('#avErr').innerText().catch(() => ''), direct = await A.p.evaluate((n) => { const x = nxCreateAvoir({ facNum: n, montant: 10, motif: 'Essai' }); return { err: x && x.err, num: x && x.av && x.av.num }; }, 'F-' + AN + '-001'), z = await etat(A);
  r(`AK1d — avoir pendant le démarrage (${quoi}) : refus avec le message, aucun numéro d'avoir, compteur inchangé, chantier toujours facturé`, f.ctr === 'F-' + AN + '-001' && !e && !b.branche && rien(a, b).length === 0 && txt.trim() === MSG_DEMARRE, { f: f.ctr, e, txt, change: rien(a, b), b });
  r(`AK1d — nxCreateAvoir appelée directement (${quoi}) : même refus`, direct.err === MSG_DEMARRE && !direct.num && rien(a, z).length === 0, { direct, change: rien(a, z) });
  await A.lacher(); await calme(A.S, A); if (!z.avoirs) { await A.p.evaluate((n) => nxavOpen(n), 'F-' + AN + '-001'); await clic(A, '#mAvoir button:has-text("Émettre")'); await A.p.waitForTimeout(1200); await calme(A.S, A); await fermerPdf(A); }
  const c = await etat(A); r(`AK1d — démarrage fini (${quoi}) : le même avoir est émis par le serveur`, c.avoirs === 'AV-' + AN + '-001' && c.srv === 'F-' + AN + '-001,AV-' + AN + '-001', c);
});
/* e) next-emission.js introuvable (404) : l'appli démarre, facturer reste refusé avec le message */
essai(1, 'AK1e', async (O) => {
  const A = await O('pc', { absente: /next-emission\.js/, attente: 2500 }); const a = await etat(A); const pret = await A.p.evaluate(() => nxStore.ready); A.dialogues.length = 0;
  await menu(A, 'contrats'); const e = await clic(A, '[onclick*="facturerContrat(\'ctr-ak\')"]'); await A.p.waitForTimeout(500); const b = await etat(A);
  r('AK1e — next-emission.js en 404 : l\'appli démarre, facturer est refusé avec le message, rien n\'est numéroté', pret && !e && rien(a, b).length === 0 && j(messages(A)) === j([MSG_DEMARRE]), { pret, e, change: rien(a, b), m: messages(A) });
});

await jouerTout();
await fermerNavigateur();
ecrireResultats('resAK.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
