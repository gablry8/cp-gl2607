// Suite AK — AF1-B1a (24/12/2026) : « aucune fausse facture, aucun PDF perdu » (docs/MISSION-AF1B.md).
//  AK1 (lot 1, Q7) : « Facturer » et « Avoir » cliqués PENDANT le démarrage de l'appli, avant que next-emission.js soit branché.
//  AK2 (lot 2, C-N3) : facturation réelle commencée, mais appareil pas connecté, SIRET manquant ou décision introuvable ; avoir d'un document d'essai (B3) ;
//      confirmation avant un document TEST (Q4). Lignes N8 à N13 du dossier.
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Clics par l'ÉCRAN, couches retenues par une route.
// Horloge de la page : REF.horloge (tests/lib.mjs). Compte, entreprise et clients fictifs. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import fs from 'node:fs';
import { serveurCommun, appareil, calme, lire, jsonb, rouvrir, seConnecter, fermerNavigateur } from './banc-appareils.mjs';
import { out } from './env.mjs';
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
    LOC.push({ id: 'loc-ak', num: 'L-' + jour.slice(0, 4) + '-001', cNom: 'Boulangerie Dupré', cType: 'Professionnel', statut: 'rendu', dateDebut: jour, dateFin: jour, items: [{ ref: 'Mobile 18 000 m³/h', qte: 1, tarif: 130 }] }); save(LS.loc, LOC);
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

/* ================= AK2 — appareil pas connecté, SIRET manquant, décision introuvable (C-N3) ================= */
const MSG_CLOUD = 'Facture NON émise : cet appareil n\'est pas connecté au cloud. La facturation réelle a démarré sur ce compte : une facture ne peut pas sortir d\'un appareil déconnecté. Connecte-toi au cloud, puis refais « Facturer ». Rien n\'a été facturé.';
const F1 = 'F-' + AN + '-001', F2 = 'F-' + AN + '-002', T1 = 'TEST-F-' + AN + '-001', plat = (t) => String(t).replace(/\s+/g, ' ').trim();
const appels = (A, nom) => A.S.journal.filter((x) => x.nom === nom).length;
const modeDe = (A) => lire(A.S, A, () => { nxEmisBadge(); const m = nxEmisMode(), b = document.getElementById('nxEmisBadge'); return { mode: m.mode, raison: m.raison, badge: b ? b.innerText.split('\n')[0] : '' }; });
const facturerContratEcran = async (A) => { await menu(A, 'contrats'); const e = await clic(A, '[onclick*="facturerContrat(\'ctr-ak\')"]'); await A.p.waitForTimeout(900); await calme(A.S, A); return e; };
const avoirEcran = async (A, num) => { await A.p.evaluate((n) => nxavOpen(n), num); await A.p.waitForTimeout(200); const e = await clic(A, '#mAvoir button:has-text("Émettre")'); await A.p.waitForTimeout(900); await calme(A.S, A); return { e, txt: plat(await A.p.locator('#avErr').innerText().catch(() => '')) }; };
const sansConnexion = async (A) => { await A.p.waitForSelector('#loginScreen', { state: 'visible', timeout: 6000 }); return clic(A, '#logSansCo'); };
const LES4 = [['devis', async (A) => { const e = await versDevis(A); return e || clic(A, BOUTON_DEVIS); }], ['intervention', async (A) => { await menu(A, 'dep'); await clic(A, '[onclick*="openDep(\'dep-ak\')"]'); await A.p.waitForTimeout(350); return clic(A, 'button:has-text("Facturer (n° définitif)")'); }],
  ['location', async (A) => { await menu(A, 'loc'); return clic(A, '[onclick*="facturerLoc(\'loc-ak\')"]'); }], ['contrat', async (A) => { await menu(A, 'contrats'); return clic(A, '[onclick*="facturerContrat(\'ctr-ak\')"]'); }]];

/* N8 et B4 du banc : sauvegarde restaurée (vrai importJSON) sur un appareil neuf, « Continuer sans connexion », puis connexion par le vrai écran */
for (const tel of [true, false]) essai(2, 'AK2a — ' + (tel ? 'téléphone' : 'PC'), async (O) => {
  const S = serveurCommun(REF.horloge); S.etat = { data: jsonb(K.avec), updated_at: V1 };
  const A = await O(tel ? 'tel' : 'pc', { S, tel, connecte: false, jamaisConnecte: true, cles: Object.fromEntries(Object.keys(K.avec).map((k) => [k, null])) });
  const sauvegarde = out('ak-sauvegarde-' + (tel ? 'tel' : 'pc') + '.json'); fs.writeFileSync(sauvegarde, j({ format: 'climpilot-complet-1', exported: REF.horloge, all: Object.assign({}, K.avec, { cp2_sync: { lastRemote: V1 }, cp2_sync_base: K.avec }) }));
  await A.p.setInputFiles('#imp', sauvegarde); await A.p.waitForTimeout(2600); await calme(S, A); const e0 = await sansConnexion(A); await A.p.waitForTimeout(300);
  const a = await etat(A), m = await modeDe(A); A.dialogues.length = 0;
  const e = await LES4[0][1](A); await A.p.waitForTimeout(700); const b = await etat(A);
  r(`AK2a (N8) — sauvegarde restaurée, jamais connecté (${tel ? 'téléphone' : 'PC'}) : « Facturer » est refusé, message « pas connecté », aucun numéro TEST, chantier toujours à facturer`, !e0 && !e && rien(a, b).length === 0 && j(messages(A).map(plat)) === j([MSG_CLOUD]), { e0, e, change: rien(a, b), b, m: messages(A) });
  r(`AK2a (N8) — indicateur « Facturation bloquée : pas connecté » (${tel ? 'téléphone' : 'PC'})`, m.mode === 'bloque' && m.raison === 'cloud' && m.badge === '● Facturation bloquée : pas connecté', m);
  await fermerPdf(A); await lire(S, A, () => showLogin()); await seConnecter(S, A); await calme(S, A); A.dialogues.length = 0;
  const e2 = await LES4[0][1](A); await A.p.waitForTimeout(1200); await calme(S, A); await fermerPdf(A); const c = await etat(A);
  r(`AK2a (N11, B4) — appareil reconnecté (${tel ? 'téléphone' : 'PC'}) : le même clic donne une vraie facture, numéro du serveur, 273 €`, !e2 && c.devis === F1 + ' 273' && c.srv === F1 && c.reg === F1, { e2, c, m: messages(A) });
});
/* N9 et N10 : session perdue, « Continuer sans connexion » : les quatre sortes, l'avoir, nxCreateAvoir et nextFacNum */
essai(2, 'AK2b', async (O) => {
  const A = await O('pc', {}); await calme(A.S, A); const e0 = await LES4[1][1](A); await A.p.waitForTimeout(900); await calme(A.S, A); await fermerPdf(A); /* l'intervention est facturée tant que l'appareil est connecté */
  await A.p.evaluate(() => localStorage.removeItem('__essai_session')); await rouvrir(A.S, A); const e1 = await sansConnexion(A); await A.p.waitForTimeout(300); const a = await etat(A), n0 = appels(A, 'cp_emettre_document');
  for (const [quoi, geste] of LES4.filter((x) => x[0] !== 'intervention')) { A.dialogues.length = 0; const e = await geste(A); await A.p.waitForTimeout(500); const b = await etat(A);
    r(`AK2b (N9) — « Continuer sans connexion », ${quoi} : refusé avec le message « pas connecté », rien de numéroté, d'enregistré ni d'imprimé`, !e0 && !e1 && a.dep === F1 && !e && rien(a, b).length === 0 && j(messages(A).map(plat)) === j([MSG_CLOUD]), { e0, e1, e, change: rien(a, b), m: messages(A) }); await fermerPdf(A); }
  A.dialogues.length = 0; const e4 = await LES4[1][1](A); await A.p.waitForTimeout(500);
  r('AK2b — intervention déjà facturée, sans connexion : pas de « NON émise », même réponse qu\'aujourd\'hui, numéro gardé', !e4 && messages(A).length === 0 && rien(a, await etat(A)).length === 0, { e4, m: messages(A) });
  const av = await avoirEcran(A, F1), b = await etat(A);
  r('AK2b (N10) — avoir sur une vraie facture, sans connexion : refusé avec le motif, aucun numéro d\'avoir', !av.e && rien(a, b).length === 0 && /^Avoir NON émis : cet appareil n'est pas connecté au cloud\./.test(av.txt), { av, change: rien(a, b) });
  const d = await A.p.evaluate((n) => { const x = nxCreateAvoir({ facNum: n, montant: 10, motif: 'Essai' }); let y; try { y = 'numéro ' + nextFacNum(); } catch (e) { y = 'erreur : ' + e.message; } return { err: x && x.err, num: x && x.av && x.av.num, y }; }, F1), z = await etat(A);
  r('AK2b (N10) — nxCreateAvoir refusée, nextFacNum() lève une erreur (pas de numéro TEST)', /pas connecté au cloud/.test(d.err || '') && !d.num && /^erreur/.test(d.y) && rien(a, z).length === 0, { d, change: rien(a, z) });
  r('AK2b — aucune demande de numéro n\'est partie vers le serveur', appels(A, 'cp_emettre_document') === n0, { avant: n0, apres: appels(A, 'cp_emettre_document') });
});
/* N12 : SIRET vidé, appareil CONNECTÉ : changer mode() ne suffit pas, la demande partirait quand même */
essai(2, 'AK2c', async (O) => {
  const A = await O('pc', {}); await calme(A.S, A); const e0 = await facturerContratEcran(A); await fermerPdf(A); await lire(A.S, A, () => { P.entreprise.siret = ''; });
  const a = await etat(A), m = await modeDe(A), n0 = appels(A, 'cp_emettre_document');
  for (const [quoi, geste] of LES4.slice(0, 3)) { A.dialogues.length = 0; const e = await geste(A); await A.p.waitForTimeout(700); await calme(A.S, A); const b = await etat(A);
    r(`AK2c (N12) — SIRET vide, connecté, ${quoi} : refusé « SIRET manque », aucune demande au serveur`, !e0 && a.ctr === F1 && !e && rien(a, b).length === 0 && messages(A).length === 1 && /^Facture NON émise : le SIRET de l'entreprise manque/.test(messages(A)[0]) && appels(A, 'cp_emettre_document') === n0, { e0, e, change: rien(a, b), b, m: messages(A), appels: appels(A, 'cp_emettre_document') - n0 }); await fermerPdf(A); }
  const av = await avoirEcran(A, F1), b = await etat(A);
  r('AK2c (N12) — SIRET vide, connecté, avoir : refusé, aucune demande au serveur', rien(a, b).length === 0 && /^Avoir NON émis : le SIRET de l'entreprise manque/.test(av.txt) && appels(A, 'cp_emettre_document') === n0, { av, change: rien(a, b), b });
  r('AK2c (N12) — indicateur « Facturation bloquée : SIRET manquant »', m.mode === 'bloque' && m.raison === 'siret' && m.badge === '● Facturation bloquée : SIRET manquant', m);
});
/* B4 : une vraie facture est au registre de l'appareil, mais la décision de démarrage est introuvable (ou sa date n'est pas arrivée : horloge fausse) */
const VRAIE = { id: 'F-' + AN + '-007|ctr|autre|' + AN, num: 'F-' + AN + '-007', mode: 'reel', origine: 'emis', type: 'facture', serie: 'F', date: REF.jour, src: { k: 'ctr', id: 'autre', w: AN }, fac: { num: 'F-' + AN + '-007', montant: 100, date: REF.jour }, model: null, sid: 'doc-ailleurs', at: 1 };
for (const [cas, dec] of [['décision absente', null], ['décision à une date future', { debut: (REF.annee + 1) + '-01-01', decideLe: REF.horloge, anciens: {}, renommes: {}, v: 1 }]]) essai(2, 'AK2d — ' + cas, async (O) => {
  const A = await O('pc', { cles: { cp2_facturation: dec, cp2_docs: [VRAIE] } }); await calme(A.S, A); const a = await etat(A), m = await modeDe(A); A.dialogues.length = 0;
  const e = await facturerContratEcran(A), b = await etat(A);
  r(`AK2d (B4) — vraie facture au registre, ${cas} : bloqué, ni TEST ni demande au serveur`, !e && a.reg === VRAIE.num && rien(a, b).length === 0 && messages(A).length === 1 && /^Facture NON émise : une vraie facture existe déjà sur ce compte/.test(messages(A)[0]) && appels(A, 'cp_emettre_document') === 0, { e, change: rien(a, b), b, m: messages(A), appels: appels(A, 'cp_emettre_document') });
  r(`AK2d (B4) — indicateur (${cas})`, m.mode === 'bloque' && m.raison === 'decision' && /^● Facturation bloquée : décision de démarrage introuvable/.test(m.badge), m);
});
/* B3 : TEST-F faite avant le démarrage, puis avoir, puis vraie facture du même chantier ; même chose pour une ESSAI-F */
essai(2, 'AK2e', async (O) => {
  const A = await O('pc', { reel: false }); await calme(A.S, A); const e0 = await facturerContratEcran(A); await fermerPdf(A); const a = await etat(A);
  await lire(A.S, A, () => { const l = LOC.find((x) => x.id === 'loc-ak'); l.fac = { num: 'F-' + todayISO().slice(0, 4) + '-050', date: todayISO(), montant: 130, payeLe: null, mode: '' }; save(LS.loc, LOC); nxEmisDemarrer(todayISO(), {}); }); await A.p.waitForTimeout(600); await calme(A.S, A);
  const d = await etat(A), av1 = await avoirEcran(A, T1); await fermerPdf(A); const av2 = await avoirEcran(A, 'ESSAI-F-' + AN + '-050'); await fermerPdf(A); const b = await etat(A);
  r('AK2e (B3) — avoir sur une TEST-F et sur une ESSAI-F après le démarrage : numéros TEST-AV, rien au serveur', !e0 && a.ctr === T1 && d.loc === 'ESSAI-F-' + AN + '-050' && b.avoirs === `TEST-AV-${AN}-001,TEST-AV-${AN}-002` && b.srv === '' && appels(A, 'cp_emettre_document') === 0, { e0, a: a.ctr, d: d.loc, av1, av2, b });
  r('AK2e (B3) — le contrat et la location sont de nouveau à facturer', !b.ctr && !b.loc, { ctr: b.ctr, loc: b.loc });
  const e = await facturerContratEcran(A); await fermerPdf(A); const c = await etat(A);
  r('AK2e (B3) — la vraie facture du même contrat sort ensuite, premier numéro du serveur', !e && c.ctr === F1 && c.srv === F1, { e, c });
});
/* N13 (Q4) : pas connecté, SIRET présent, facturation réelle pas commencée : confirmation avant un document TEST */
essai(2, 'AK2f', async (O) => {
  const A = await O('pc', { reel: false, connecte: false }); const e0 = await sansConnexion(A); await A.p.waitForTimeout(300); const a = await etat(A); A.dialogues.length = 0; A.reponses.push(false);
  const e = await LES4[3][1](A); await A.p.waitForTimeout(500); const b = await etat(A), m1 = A.dialogues.slice();
  r('AK2f (N13) — pas connecté avec un SIRET : une confirmation avant le document TEST ; « Annuler » → rien d\'émis', !e0 && !e && m1.length === 1 && m1[0].type === 'confirm' && /pas connecté au cloud/.test(m1[0].msg) && /TEST/.test(m1[0].msg) && rien(a, b).length === 0, { e0, e, m1, change: rien(a, b), b });
  await fermerPdf(A); A.dialogues.length = 0; const e2 = await LES4[3][1](A); await A.p.waitForTimeout(700); await fermerPdf(A); const c = await etat(A);
  r('AK2f (N13) — « OK » → le document TEST sort comme aujourd\'hui', !e2 && A.dialogues.length === 1 && c.ctr === T1, { e2, m: messages(A), c });
  await A.p.evaluate((n) => nxavOpen(n), T1); A.dialogues.length = 0; A.reponses.push(null, false); await clic(A, '#mAvoir button:has-text("Émettre")'); await A.p.waitForTimeout(500); const d = await etat(A);
  r('AK2f (N13) — même confirmation avant un avoir TEST ; « Annuler » → aucun avoir', A.dialogues.length === 2 && /pas connecté au cloud/.test(messages(A)[1]) && !d.avoirs && rien(c, d).length === 0, { m: messages(A), change: rien(c, d) });
  await A.p.evaluate(() => closeModal('mAvoir')); await A.p.evaluate(() => { P.entreprise.siret = ''; }); A.dialogues.length = 0; const e3 = await LES4[2][1](A); await A.p.waitForTimeout(700); const f = await etat(A);
  r('AK2f — témoin, sans SIRET : aucune confirmation, document TEST comme aujourd\'hui', !e3 && A.dialogues.length === 0 && f.loc === 'TEST-F-' + AN + '-002', { e3, m: messages(A), f });
});
/* N11 : témoin, décision prise pour plus tard (sans vraie facture) : démonstration, sans question */
essai(2, 'AK2g', async (O) => {
  const A = await O('pc', { cles: { cp2_facturation: { debut: (REF.annee + 1) + '-01-01', decideLe: REF.horloge, anciens: {}, renommes: {}, v: 1 } } }); await calme(A.S, A); A.dialogues.length = 0; const e = await facturerContratEcran(A); await fermerPdf(A); const b = await etat(A), m = await modeDe(A);
  r('AK2g (N11) — témoin, date de début à venir, connecté : document TEST sans question, comme aujourd\'hui', !e && b.ctr === T1 && b.srv === '' && A.dialogues.length === 0 && m.mode === 'demo', { e, b, m, dlg: messages(A) });
});

await jouerTout();
await fermerNavigateur();
ecrireResultats('resAK.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
