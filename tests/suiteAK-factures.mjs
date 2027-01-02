// Suite AK — AF1-B1a (24/12/2026) : « aucune fausse facture, aucun PDF perdu » (docs/MISSION-AF1B.md).
//  AK1 (lot 1, Q7) : « Facturer » et « Avoir » cliqués PENDANT le démarrage de l'appli, avant que next-emission.js soit branché.
//  AK2 (lot 2, C-N3) : facturation réelle commencée, mais appareil pas connecté, SIRET manquant ou décision introuvable ; avoir d'un document d'essai (B3) ;
//      confirmation avant un document TEST (Q4). Lignes N8 à N13 du dossier.
//  AK3 (lot 3, C-N2, option (b)) : PDF et XML d'une facture émise jamais oubliés — marque avant l'envoi, reprises, refus, anciennes copies, bandeau (B5),
//      registre des documents d'un autre appareil, réponse perdue (B6). Lignes N5, N6, N7 et B2 du dossier.
//  AK4 (PETITS-1, 25/12/2026, lot A) : réponse perdue PENDANT un rapprochement ; fichiers différents déjà au serveur ; 401 puis 503 au dépôt ; contenu du serveur
//      différent de celui envoyé ; avoir perdu puis refait un autre jour.
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Clics par l'ÉCRAN, couches retenues par une route.
// Horloge de la page : REF.horloge (tests/lib.mjs). Compte, entreprise et clients fictifs. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import fs from 'node:fs';
import { serveurCommun, appareil, calme, lire, jsonb, rouvrir, seConnecter, couper, retablir, fermerNavigateur } from './banc-appareils.mjs';
import { out } from './env.mjs';
const G = 'Factures sûres (AF1-B1a)', j = (o) => JSON.stringify(o), AN = REF.an;
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AK_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AK_PARTIES=1,2
const RALENTI = +process.env.CP_AK_RALENTI || 1; // processeur ralenti n fois (Chromium)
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
  const S = o.S || serveurCommun(REF.horloge); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 }; if (o.sansComplet) S.sansComplet = true;
  const local = Object.assign({}, donnees, o.jamaisConnecte ? {} : { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees }, o.appareil || {});
  const G2 = { porte: null, absente: o.absente || null };
  const avant = async (p, ctx) => {
    if (RALENTI > 1) await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: RALENTI });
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
  try { await auPlus(f(async (dev, o) => { const A = await ouvrir(dev, Object.assign({ sansComplet: n >= 3 /* AF1-B2 : AK3 et AK4 vérifient le chemin en deux appels */ }, o)); L.push(A); return A; }), 90000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 380)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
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
  await A.rechargerEnRetenant(re); A.dialogues.length = 0;
  /* AF5-B : rechargerEnRetenant n'attend que le cœur ; next-avoir.js arrive quelques millisecondes après (rouge vu en CI WebKit : nxavOpen pas encore là) */
  await A.p.waitForFunction(() => typeof nxavOpen === 'function', null, { timeout: 15000 }); const a = await etat(A);
  await A.p.evaluate((n) => nxavOpen(n), 'F-' + AN + '-001'); await A.p.waitForTimeout(200); const e = await clic(A, '#mAvoir button:has-text("Émettre")'); await A.p.waitForTimeout(700);
  const b = await etat(A), txt = await A.p.locator('#avErr').innerText().catch(() => ''), direct = await A.p.evaluate((n) => { const x = nxCreateAvoir({ facNum: n, montant: 10, motif: 'Essai' }); return { err: x && x.err, num: x && x.av && x.av.num }; }, 'F-' + AN + '-001'), z = await etat(A);
  r(`AK1d — avoir pendant le démarrage (${quoi}) : refus avec le message, aucun numéro d'avoir, compteur inchangé, chantier toujours facturé`, f.ctr === 'F-' + AN + '-001' && !e && !b.branche && rien(a, b).length === 0 && txt.trim() === MSG_DEMARRE, { f: f.ctr, e, txt, change: rien(a, b), b });
  r(`AK1d — nxCreateAvoir appelée directement (${quoi}) : même refus`, direct.err === MSG_DEMARRE && !direct.num && rien(a, z).length === 0, { direct, change: rien(a, z) });
  await A.lacher(); await calme(A.S, A); if (!z.avoirs) { await A.p.evaluate((n) => nxavOpen(n), 'F-' + AN + '-001'); await clic(A, '#mAvoir button:has-text("Émettre")'); await A.p.waitForTimeout(1200); await calme(A.S, A); await fermerPdf(A); }
  const c = await etat(A); r(`AK1d — démarrage fini (${quoi}) : le même avoir est émis par le serveur`, c.avoirs === 'AV-' + AN + '-001' && c.srv === 'F-' + AN + '-001,AV-' + AN + '-001', c);
});
/* e) next-emission.js introuvable (404) : l'appli démarre, facturer reste refusé avec le message */
essai(1, 'AK1e', async (O) => {
  /* AF1-B1b, lot 4 : 2,5 s fixes ne suffisaient pas sur une machine lente (WebKit, PETITS-1 § 6) ; on attend que l'appli soit prête */
  const A = await O('pc', { absente: /next-emission\.js/, attente: 1 }); await A.p.waitForFunction(() => document.readyState === 'complete' && window.nxStore && nxStore.ready && window.nxRenderDocs && document.querySelector('.view.active'), null, { timeout: 30000 }); await calme(A.S, A); const a = await etat(A); const pret = await A.p.evaluate(() => nxStore.ready); A.dialogues.length = 0;
  await menu(A, 'contrats'); const e = await clic(A, '[onclick*="facturerContrat(\'ctr-ak\')"]'); await A.p.waitForTimeout(500); const b = await etat(A);
  r('AK1e — next-emission.js en 404 : l\'appli démarre, facturer est refusé avec le message, rien n\'est numéroté', pret && !e && rien(a, b).length === 0 && j(messages(A)) === j([MSG_DEMARRE]), { pret, e, change: rien(a, b), m: messages(A) });
});

/* ================= AK2 — appareil pas connecté, SIRET manquant, décision introuvable (C-N3) ================= */
const MSG_CLOUD = 'Facture NON émise : cet appareil n\'est pas connecté au cloud. La facturation réelle a démarré sur ce compte : une facture ne peut pas sortir d\'un appareil déconnecté. Connecte-toi au cloud, puis refais « Facturer ». Rien n\'a été facturé.';
const F1 = 'F-' + AN + '-001', F2 = 'F-' + AN + '-002', T1 = 'TEST-F-' + AN + '-001', plat = (t) => String(t).replace(/\s+/g, ' ').trim();
const appels = (A, nom) => A.S.journal.filter((x) => (nom === 'cp_emettre_document' ? /^cp_emettre_document/.test(x.nom) : x.nom === nom)).length;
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
  /* PETITS-4 (02/01/2027) : calme() rend la main après 10 s ; sur une machine lente (WebKit de la CI) l'émission n'était pas encore branchée et le refus lu était « finit de démarrer ».
     On attend cpEmissionBranchee, comme cpFactureAttend dans l'appli, avant chaque geste */
  const branchee = (A) => A.p.waitForFunction(() => window.cpEmissionBranchee === true, null, { timeout: 40000 });
  const A = await O('pc', {}); await branchee(A); await calme(A.S, A); const e0 = await facturerContratEcran(A); await fermerPdf(A); await calme(A.S, A); await branchee(A); await lire(A.S, A, () => { P.entreprise.siret = ''; });
  const a = await etat(A), m = await modeDe(A), n0 = appels(A, 'cp_emettre_document');
  for (const [quoi, geste] of LES4.slice(0, 3)) { await branchee(A); A.dialogues.length = 0; const e = await geste(A); await A.p.waitForTimeout(700); await calme(A.S, A); const b = await etat(A);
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

/* ================= AK3 — PDF et XML jamais oubliés (C-N2, option (b)) ================= */
const FIC = (A) => lire(A.S, A, () => { const o = JSON.parse(localStorage.getItem('cpnext_docs_fichiers') || '{}'), r = {}; Object.keys(o).forEach((n) => { r[n] = { html: (o[n].html || '').length, xml: (o[n].xml || '').length, aDeposer: o[n].aDeposer || null, depose: o[n].depose === true }; }); return r; });
const auServeur = (S, num) => { const d = S.docs.find((x) => x.num === num); return !!(d && d.fichiers_hash && d.html && /CrossIndustryInvoice/.test(d.xml || '')); };
const depots = (S, dev) => S.depots.filter((x) => !dev || x.dev === dev).length;
/* bandeau : texte, et rectangle entier dans l'écran (pas dans le menu replié, pas coupé) */
const bandeau = (A) => lire(A.S, A, () => { cpPanneAfficher(); const b = document.getElementById('cpPanne'); if (!b) return { t: '' }; const q = b.getBoundingClientRect(), m = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
  return { t: b.innerText.trim(), type: b.className, visible: q.width > 50 && q.height > 20 && q.left >= 0 && q.right <= innerWidth + 0.5 && q.top >= 0 && q.bottom <= innerHeight && !!(m && (m === b || b.contains(m))) }; });
const TXT_PDF = (n) => n + ' : PDF pas encore sauvegardé sur le serveur', contratRapide = async (A) => { const e = await facturerContratEcran(A); await fermerPdf(A); return e; };
const avancer = async (A, ms) => { await A.p.clock.fastForward(ms); await A.p.waitForTimeout(400); await calme(A.S, A); };
const ligneDocs = (A) => lire(A.S, A, (n) => { const l = [...document.querySelectorAll('#nxDocs tbody tr')].find((x) => x.innerText.includes(n)); return l ? l.innerText.replace(/\s+/g, ' ').trim() : ''; }, F1);
const vueDocs = async (A) => { await menu(A, 'dash'); await menu(A, 'nx_docs'); await A.p.waitForTimeout(500); return ligneDocs(A); };

/* le rapprochement fait 2,5 s après l'ouverture est passé : sinon, sur une machine chargée, il tombe au milieu de l'essai (et répare la facture avant l'heure) */
const lus = (A) => A.S.journal.filter((x) => x.dev === A.dev && x.nom === 'climpilot_documents').length;
const pose = async (A) => { for (let i = 0; i < 60 && !lus(A); i++) await A.p.waitForTimeout(150); await calme(A.S, A); };
/* a) N5 : la marque « à déposer » est posée AVANT l'appel ; réponse jamais arrivée, appli rouverte : déposé */
for (const quoi of ['facture', 'avoir']) essai(3, 'AK3a — ' + quoi, async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; if (quoi === 'avoir') await contratRapide(A);
  const num = quoi === 'avoir' ? 'AV-' + AN + '-001' : F1; S.fichiers.pc = 'pendu'; if (quoi === 'avoir') await avoirEcran(A, F1); else await contratRapide(A); await fermerPdf(A); const a = (await FIC(A))[num] || {};
  r(`AK3a (N5) — ${quoi}, dépôt sans réponse : la copie de l'appareil porte déjà la marque « à déposer »`, a.html > 100 && a.xml > 100 && !!a.aDeposer && !a.depose && !auServeur(S, num), a);
  S.fichiers.pc = null; await rouvrir(S, A); await A.p.waitForTimeout(1500); await calme(S, A); const b = (await FIC(A))[num] || {};
  r(`AK3a (N5) — ${quoi} : appli rouverte → PDF et XML déposés, marque retirée`, auServeur(S, num) && b.depose && !b.aDeposer, { b, serveur: auServeur(S, num), depots: S.depots });
});
/* N6 et g) : échec réseau du dépôt → bandeau à l'écran ; reprise toutes les 2 minutes ; le bandeau part */
for (const tel of [true, false]) essai(3, 'AK3b — ' + (tel ? 'téléphone 390 × 664' : 'PC'), async (O) => {
  const A = await O(tel ? 'tel' : 'pc', { tel }); await pose(A); const S = A.S; S.fichiers[A.dev] = 'reseau'; await contratRapide(A); const a = await bandeau(A), n0 = depots(S);
  r(`AK3b (N6) — ${tel ? 'téléphone 390 × 664' : 'PC'} : dépôt en échec → bandeau visible à l'écran avec le numéro`, a.t === TXT_PDF(F1) && a.visible && a.type === 'pdf', a);
  await clic(A, '#cpPanne'); const m = plat(await A.p.locator('#mPanne .bd').innerText().catch(() => '')); r(`AK3b (B5) — ${tel ? 'téléphone' : 'PC'}, toucher le bandeau : l'explication dit que la facture est enregistrée et que le PDF n'est que sur cet appareil`, m.includes(F1) && /bien enregistrée/.test(m) && /que sur cet appareil/.test(m), m.slice(0, 400));
  await A.p.evaluate(() => { const x = document.getElementById('mPanne'); if (x) closeModal('mPanne'); }); S.fichiers[A.dev] = null; const w = S.ecritures; await avancer(A, 121000); const b = await bandeau(A), f = (await FIC(A))[F1] || {};
  r(`AK3b — ${tel ? 'téléphone' : 'PC'} : reprise au bout de 2 minutes, sans rien toucher → déposé, bandeau parti`, auServeur(S, F1) && f.depose && !f.aDeposer && !/PDF/.test(b.t) && depots(S) === n0 + 1, { b, f, depots: S.depots, n0, ecritures: S.ecritures - w });
  await avancer(A, 121000); r(`AK3b — ${tel ? 'téléphone' : 'PC'} : une fois déposé, plus aucun appel`, depots(S) === n0 + 1, S.depots);
});
/* g) sans réponse : rien avant 30 s, bandeau après ; plusieurs factures : un nombre */
essai(3, 'AK3c', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.fichiers.pc = 'pendu'; await contratRapide(A); const a = await bandeau(A); await A.p.clock.fastForward(20000); await A.p.waitForTimeout(200);
  /* l'appel est abandonné par l'appli au bout de 25 s (délai existant) : le bandeau ne doit pas attendre plus de 30 s */
  const a2 = await bandeau(A); await A.p.clock.fastForward(12000); await A.p.waitForTimeout(300); const b = await bandeau(A);
  r('AK3c (B5) — dépôt sans réponse : pas de bandeau tout de suite, bandeau au plus tard au bout de 30 s', a.t === '' && a2.t === '' && b.t === TXT_PDF(F1), { a, a2, b });
  S.fichiers.pc = 'reseau'; await LES4[2][1](A); await A.p.waitForTimeout(900); await calme(S, A); await fermerPdf(A); const c = await bandeau(A);
  r('AK3c (B5) — deux factures en attente : un nombre', c.t === '2 factures : PDF pas encore sauvegardés sur le serveur' && c.visible, c);
  const o = await lire(S, A, () => { const P0 = _cpPanne, sante = localStorage.getItem('cpnext_sante'), J = 86400000, n = Date.now(), t = {};
    localStorage.setItem('cpnext_sante', JSON.stringify({ derniereSynchroOk: n - 3 * J })); P0.echec = true; t.pdfAvantOrange = cpPanneEtat().type;
    P0.session = true; t.session = cpPanneEtat().type; localStorage.setItem('cp2_dirty', '1'); localStorage.setItem('cpnext_sante', JSON.stringify({ derniereSynchroOk: n - 3 * J, nonEnvoyeDepuis: n - 3 * J })); t.rouge = cpPanneEtat().type;
    localStorage.removeItem('cp2_dirty'); P0.session = false; P0.echec = false; if (sante) localStorage.setItem('cpnext_sante', sante); return t; });
  r('AK3c (B5) — ordre du bandeau : rouge, « connexion fermée », PDF, orange', j(o) === j({ pdfAvantOrange: 'pdf', session: 'session', rouge: 'rouge' }), o);
  const mel = await lire(S, A, () => { const f0 = window.nxEmisPdfEnAttente; window.nxEmisPdfEnAttente = () => ({ nums: ['F-A', 'F-B', 'F-C'], refus: ['F-B'], ecart: ['F-C'] }); cpPanneExpliquer(); const t = document.getElementById('cpPanneFait').textContent; closeModal('mPanne'); window.nxEmisPdfEnAttente = f0; return t; });
  r('AK3c (B5) — trois causes en même temps : chaque facture a son explication', /^F-A : .*repart tout seul.*F-B : .*refusé son PDF.*F-C : .*ont changé depuis/.test(mel) && mel.split(' : bien enregistrée').length === 4, mel);
});
/* b) reprises : première connexion de l'ouverture (tardive), retour du réseau, envoi d'état accepté */
essai(3, 'AK3d', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.fichiers.pc = 'reseau'; await contratRapide(A);
  await A.p.evaluate(() => localStorage.removeItem('__essai_session')); await rouvrir(S, A); await sansConnexion(A); S.fichiers.pc = null; await A.p.waitForTimeout(3500); const n0 = depots(S), l0 = appels(A, 'climpilot_documents');
  const avant = auServeur(S, F1); await lire(S, A, () => showLogin()); await seConnecter(S, A); await A.p.waitForTimeout(3200); await calme(S, A); const l1 = appels(A, 'climpilot_documents') - l0;
  r('AK3d — connexion faite bien après l\'ouverture : le PDF en attente part, et UN rapprochement avec le registre a lieu', !avant && auServeur(S, F1) && depots(S) === n0 + 1 && l1 === 1, { avant, apres: auServeur(S, F1), depots: depots(S) - n0, lectures: l1 });
  const e0 = S.ecritures, c0 = A.chargements; await avancer(A, 121000); await avancer(A, 121000);
  r('AK3d — ensuite, plus rien : pas de nouveau rapprochement, pas d\'envoi, pas de rechargement', appels(A, 'climpilot_documents') - l0 === l1 && S.ecritures === e0 && A.chargements === c0, { lectures: appels(A, 'climpilot_documents') - l0, ecritures: S.ecritures - e0, chargements: A.chargements - c0 });
});
essai(3, 'AK3e', async (O) => {
  const A = await O('tel', { tel: true }); await pose(A); const S = A.S; S.fichiers.tel = 'reseau'; await contratRapide(A); await couper(S, A); S.fichiers.tel = null; await A.p.waitForTimeout(400); const a = auServeur(S, F1); await retablir(S, A); await A.p.waitForTimeout(500); await calme(S, A);
  r('AK3e — retour du réseau : le PDF en attente part', !a && auServeur(S, F1), { a, depots: S.depots });
  S.fichiers.tel = 'reseau'; await LES4[2][1](A); await A.p.waitForTimeout(900); await calme(S, A); await fermerPdf(A); const b = auServeur(S, F2); S.fichiers.tel = null; const n = depots(S);
  await lire(S, A, () => { CLIENTS[0].tel = '0344000001'; save(LS.clients, CLIENTS); }); await calme(S, A);
  r('AK3e — un envoi de l\'état accepté par le serveur fait partir le PDF en attente', !b && auServeur(S, F2) && depots(S) === n + 1, { b, depots: S.depots.slice(n) });
});
/* c) copies faites par l'ancienne version, sans marque, alors que le serveur n'a pas les fichiers ; e) nxEmisDeposer ne dit plus « fait » à tort */
const oublier = (S, num) => { const d = S.docs.find((x) => x.num === num); d.html = null; d.xml = null; d.fichiers_hash = null; };
const sansMarque = (A, num) => A.p.evaluate((n) => { const o = JSON.parse(localStorage.getItem('cpnext_docs_fichiers')); delete o[n].aDeposer; delete o[n].depose; localStorage.setItem('cpnext_docs_fichiers', JSON.stringify(o)); }, num);
essai(3, 'AK3f', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; await contratRapide(A); oublier(S, F1); await sansMarque(A, F1); await rouvrir(S, A); await A.p.waitForTimeout(1500); await calme(S, A); const f = (await FIC(A))[F1] || {};
  r('AK3f — ancienne copie sans marque, serveur sans fichiers : déposée à l\'ouverture', auServeur(S, F1) && f.depose, f);
  const dep = () => A.p.evaluate((n) => nxEmisDeposer(n), F1); await sansMarque(A, F1); const n0 = depots(S), dejaLa = await dep(), n1 = depots(S);
  oublier(S, F1); await sansMarque(A, F1); S.fichiers.pc = 'reseau'; const enPanne = await dep(); await sansMarque(A, F1); S.fichiers.pc = null; const fait = await dep(), la = auServeur(S, F1); const sansCopie = await A.p.evaluate(() => nxEmisDeposer('F-2020-999'));
  r('AK3f — avant l\'envoi à la plateforme : « fait » seulement si le serveur a les fichiers (déjà là : oui, sans rien renvoyer ; dépôt impossible : non ; déposé : oui ; pas de copie ici : comme aujourd\'hui)', dejaLa === true && n1 === n0 && enPanne === false && fait === true && la && sansCopie === true, { dejaLa, n0, n1, enPanne, fait, la, sansCopie });
});
/* f) refus du serveur : pas rejoué toutes les 2 minutes, le bandeau le dit, un nouvel essai à la prochaine ouverture */
essai(3, 'AK3g', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.fichiers.pc = 'refus'; await contratRapide(A); const n0 = depots(S), a = await bandeau(A); await avancer(A, 121000); await avancer(A, 121000); await lire(S, A, () => { CLIENTS[0].tel = '0344000002'; save(LS.clients, CLIENTS); }); await calme(S, A); const n1 = depots(S);
  r('AK3g — PDF refusé par le serveur : un seul essai pendant cette ouverture, le bandeau dit « refusé »', n0 === 1 && n1 === 1 && a.t === F1 + ' : PDF refusé par le serveur' && a.visible, { n0, n1, a });
  await rouvrir(S, A); await A.p.waitForTimeout(1500); await calme(S, A); const n2 = depots(S), b = await bandeau(A); r('AK3g — appli rouverte : un nouvel essai, un seul, et le bandeau revient', n2 === 2 && b.t === F1 + ' : PDF refusé par le serveur', { n2, b });
});
/* h) N7 et B2 : deux appareils ; d) la copie reprise du serveur est marquée « déposée » */
essai(3, 'AK3h', async (O) => {
  const S = serveurCommun(REF.horloge); S.etat = { data: jsonb(K.avec), updated_at: V1 }; const T = await O('tel', { S, tel: true }); await pose(T); S.fichiers.tel = 'reseau'; await contratRapide(T); await calme(S, T); await couper(S, T);
  const A = await O('pc', { S }); await calme(S, A); const tot = lus(A); await vueDocs(A); await pose(A); await A.p.waitForTimeout(500); const deja = await ligneDocs(A), a = await vueDocs(A), cles = await lire(S, A, () => Object.keys((JSON.parse(localStorage.getItem('cp2_docs')) || [])[0] || {}).sort().join());
  r('AK3h (N7, B2) — autre appareil : le registre des documents dit « PDF pas encore sur le serveur (émise sur un autre appareil) »', a.includes('PDF pas encore sur le serveur (émise sur un autre appareil)'), a);
  r('AK3h — registre déjà ouvert à l\'écran quand la réponse du serveur arrive : la ligne s\'affiche sans rien toucher', deja.includes('PDF pas encore sur le serveur (émise sur un autre appareil)'), { deja, lecturesAvant: tot });
  r('AK3h — aucun champ nouveau dans le registre synchronisé, aucun bandeau sur cet appareil', cles === 'at,date,fac,id,mode,model,num,origine,ph,serie,sid,src,type' && (await bandeau(A)).t === '', cles);
  S.fichiers.tel = null; await retablir(S, T); await T.p.waitForTimeout(400); await calme(S, T); const t = await vueDocs(T); await A.p.clock.fastForward(30000); const b = await vueDocs(A), c = await vueDocs(A);
  r('AK3h (B2) — le téléphone retrouve le réseau : PDF déposé, la ligne disparaît des deux côtés', auServeur(S, F1) && t.includes(F1) && c.includes(F1) && !/PDF pas encore/.test(t) && !/PDF pas encore/.test(c), { t, b, c });
  const n = depots(S, 'pc'); await A.p.evaluate((x) => { const y = CTR.find((z) => z.id === 'ctr-ak'); printFactureCtr(y, y.facs.find((f) => f.num === x)); }, F1); await A.p.waitForTimeout(700); await calme(S, A); await fermerPdf(A); const f1 = (await FIC(A))[F1] || {};
  await A.p.evaluate((x) => nxEmisAssurerFichiers(x), F1); const f2 = (await FIC(A))[F1] || {}; await rouvrir(S, A); await A.p.waitForTimeout(1500); await calme(S, A);
  r('AK3h — copie reprise DU serveur (réimpression, puis XML) : marquée « déposée », jamais renvoyée', f1.html > 100 && f1.depose && f2.xml > 100 && f2.depose && depots(S, 'pc') === n, { f1, f2, renvois: depots(S, 'pc') - n });
});
/* i) B6 : réponse perdue, appli rouverte : PDF et XML refabriqués, IDENTIQUES à ceux d'une émission normale ; au moindre écart, rien */
const REFERENCE = {};
const quatre = async (A) => { const e = []; for (const [, geste] of LES4) { e.push(await geste(A)); await A.p.waitForTimeout(800); await calme(A.S, A); await fermerPdf(A); } return e.filter(Boolean).join(' ; '); };
essai(3, 'AK3i — référence', async (O) => { const A = await O('pc', {}); await pose(A); const e = await quatre(A); A.S.docs.forEach((d) => { REFERENCE[d.num] = { html: d.html, xml: d.xml, src: d.payload.src.k }; }); r('AK3i — référence : les quatre sortes émises normalement, avec leurs fichiers', !e && A.S.docs.length === 4 && A.S.docs.every((d) => auServeur(A.S, d.num)), { e, n: A.S.docs.map((d) => d.num + ' ' + d.payload.src.k) }); });
essai(3, 'AK3i', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.perdreEmission.pc = true; A.dialogues.length = 0; const e = await quatre(A), m = messages(A), a = await etat(A); S.perdreEmission.pc = false;
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const b = await etat(A), F = await FIC(A); A.pourIdentite = S.docs.map((d) => ({ num: d.num, k: d.payload.src.k, html: d.html, xml: d.xml }));
  r('AK3i (B6) — quatre réponses perdues : « Résultat INCONNU », rien sur l\'appareil ; appli rouverte : les quatre chantiers portent leur facture', !e && m.filter((x) => /^Résultat INCONNU/.test(x)).length === 4 && !a.devis && !a.dep && !a.loc && !a.ctr && S.docs.length === 4 && !!b.devis && !!b.dep && !!b.loc && !!b.ctr, { e, m: m.map((x) => x.slice(0, 40)), b });
  r('AK3i (B6) — appli rouverte : PDF et XML refabriqués ici et déposés, pour les quatre sortes', S.docs.every((d) => auServeur(S, d.num) && F[d.num] && F[d.num].depose), { serveur: S.docs.map((d) => d.num + ' ' + d.payload.src.k + ' ' + auServeur(S, d.num)), F });
  for (let i = 0; i < 40 && Object.keys(REFERENCE).length < 4; i++) await A.p.waitForTimeout(500);
  const ecarts = A.pourIdentite.filter((d) => !REFERENCE[d.num] || REFERENCE[d.num].src !== d.k || REFERENCE[d.num].html !== d.html || REFERENCE[d.num].xml !== d.xml).map((d) => d.num + ' ' + d.k);
  r('AK3i (B6) — ces PDF et XML sont identiques, au caractère près, à ceux d\'une émission normale', A.pourIdentite.length === 4 && ecarts.length === 0, { ecarts });
});
essai(3, 'AK3j', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.perdreEmission.pc = true; await contratRapide(A); S.perdreEmission.pc = false;
  await lire(S, A, () => { CTR.find((x) => x.id === 'ctr-ak').notes = 'Note ajoutée après l\'émission'; save('cp2_contrats', CTR); }); await calme(S, A); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const b = await etat(A), f = await FIC(A), t = await bandeau(A), v = await vueDocs(A);
  r('AK3j (B6) — chantier modifié depuis (une note imprimée, même montant) : la facture est remise, AUCUN PDF n\'est fabriqué, l\'alerte reste', b.ctr === F1 && !(f[F1] || {}).html && !(f[F1] || {}).xml && !auServeur(S, F1) && depots(S) === 0 && t.t === TXT_PDF(F1) && v.includes('PDF pas encore sur le serveur (contenu modifié depuis l\'émission)'), { b, f, t, v });
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const t2 = await bandeau(A); await clic(A, '#cpPanne'); const m = plat(await A.p.locator('#mPanne .bd').innerText().catch(() => '')); await A.p.evaluate(() => closeModal('mPanne'));
  r('AK3j (B6) — appli rouverte encore une fois : l\'alerte est toujours là, et son explication dit que le contenu a changé et que la facture enregistrée fait foi', t2.t === TXT_PDF(F1) && t2.visible && /ont changé depuis/.test(m) && /fait foi/.test(m), { t2, m: m.slice(0, 400) });
  const e = await avoirEcran(A, F1); await fermerPdf(A); const t3 = await bandeau(A); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const t4 = await bandeau(A), c = await etat(A);
  r('AK3j (B6) — facture annulée par un avoir total : l\'alerte s\'éteint et ne revient pas', c.avoirs === 'AV-' + AN + '-001' && t3.t === '' && t4.t === '', { e, t3, t4, c });
});
/* même clic après une réponse perdue : le serveur rend le contenu avec ses clés rangées autrement ; ce n'est pas une « modification » */
essai(3, 'AK3k', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.perdreEmission.pc = true; await contratRapide(A); S.perdreEmission.pc = false; A.dialogues.length = 0; const e = await contratRapide(A), b = await etat(A), f = (await FIC(A))[F1] || {};
  r('AK3k (B6) — réponse perdue puis même clic : la même facture est reprise AVEC son PDF, sans le message « modifié depuis »', !e && b.ctr === F1 && b.srv === F1 && auServeur(S, F1) && f.depose && !messages(A).length, { e, b, f, m: messages(A) });
});
/* même clic, mais contenu modifié entre-temps : la facture enregistrée fait foi (message existant), et l'absence de PDF se voit */
essai(3, 'AK3m', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.perdreEmission.pc = true; await contratRapide(A); S.perdreEmission.pc = false; A.dialogues.length = 0;
  await lire(S, A, () => { CTR.find((x) => x.id === 'ctr-ak').prix = 180; save('cp2_contrats', CTR); }); await calme(S, A); await contratRapide(A); const b = await etat(A), t = await bandeau(A);
  r('AK3m (B6) — réponse perdue, prix changé, même clic : la facture enregistrée est reprise (message « modifié depuis »), et le bandeau dit que son PDF manque', b.ctr === F1 && b.srv === F1 && messages(A).some((x) => /Le document a été modifié depuis/.test(x)) && !auServeur(S, F1) && t.t === TXT_PDF(F1), { b, t, m: messages(A) });
});
/* « Réessayer » du bandeau : un PDF refusé est retenté tout de suite */
essai(3, 'AK3n', async (O) => {
  const A = await O('tel', { tel: true }); await pose(A); const S = A.S; S.fichiers.tel = 'refus'; await contratRapide(A); await bandeau(A); await clic(A, '#cpPanne'); await clic(A, '#cpPanneReessayer'); await A.p.waitForTimeout(500); await calme(S, A);
  const dire = () => A.p.evaluate(() => (document.getElementById('cpPanneMsg') || {}).textContent || ''), m1 = await dire(), n1 = depots(S); S.fichiers.tel = null; await clic(A, '#cpPanneReessayer'); await A.p.waitForTimeout(500); await calme(S, A); const m2 = await dire(), t = await bandeau(A);
  r('AK3n (B5) — « Réessayer » : le PDF refusé est retenté ; encore refusé : c\'est dit ; accepté : déposé, alerte partie', n1 === 2 && /toujours pas sur le serveur/.test(m1) && auServeur(S, F1) && t.t === '' && /✓/.test(m2), { n1, m1, m2, t });
});
/* avoir : réponse perdue, appli rouverte, même formulaire → toujours un seul avoir au serveur, avec son PDF */
essai(3, 'AK3l', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; await contratRapide(A); S.perdreEmission.pc = true; const a1 = await avoirEcran(A, F1); S.perdreEmission.pc = false; await A.p.evaluate(() => closeModal('mAvoir')); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A);
  const a2 = await avoirEcran(A, F1); await fermerPdf(A); const b = await etat(A), av = 'AV-' + AN + '-001';
  r('AK3l — avoir, réponse perdue puis appli rouverte : le même formulaire reprend le même avoir (un seul au serveur), avec son PDF', /Résultat inconnu/.test(a1.txt) && b.srv === F1 + ',' + av && b.avoirs === av && auServeur(S, av) && !b.ctr, { a1, a2, b, pdf: auServeur(S, av) });
});

/* ================= AK4 — PETITS-1 (25/12/2026), lot A ================= */
/* demandes en attente et indicateur du menu, relu sans attendre son minuteur */
const attente = (A) => lire(A.S, A, () => { nxEmisBadge(); const b = document.getElementById('nxEmisBadge'); return { n: Object.keys(nxEmisAttentes()).length, menu: /en attente d'émission/.test(b ? b.textContent : '') }; });
/* le geste part, la facture est enregistrée au serveur, sa réponse est retenue ; le rapprochement de chaque connexion (nxEmisConnexion, 2,5 s après) passe entre les deux ;
   puis la réponse arrive (normale) ou se perd (perdue) */
const pendantRapprochement = async (A, geste, perdue) => {
  const S = A.S, d = A.dev, n = S.docs.length; let lacher; S.retenirEmission[d] = new Promise((x) => { lacher = x; }); S.perdreEmission[d] = perdue;
  const e = await geste(A); for (let i = 0; i < 60 && S.docs.length === n; i++) await A.p.waitForTimeout(100);
  const l0 = lus(A); await A.p.evaluate(() => nxEmisConnexion()); for (let i = 0; i < 80 && lus(A) === l0; i++) await A.p.waitForTimeout(100); await A.p.waitForTimeout(500);
  const passe = lus(A) > l0 && S.docs.length === n + 1; lacher(); await A.p.waitForTimeout(700); S.retenirEmission[d] = null; S.perdreEmission[d] = false; await calme(S, A); await fermerPdf(A); return { e, passe };
};
/* a) constat du 24/12 : la demande était oubliée, et le PDF n'était fait nulle part */
for (const tel of [false, true]) essai(4, 'AK4a — ' + (tel ? 'téléphone' : 'PC'), async (O) => {
  const ou = tel ? 'téléphone' : 'PC', A = await O(tel ? 'tel' : 'pc', { tel }); await pose(A); const S = A.S; A.dialogues.length = 0;
  const x = await pendantRapprochement(A, LES4[3][1], true), m = messages(A), a = await etat(A), t = await attente(A);
  r(`AK4a — ${ou}, mise en place : facture enregistrée, réponse perdue, rapprochement passé entre les deux ; le contrat porte sa facture`, !x.e && x.passe && m.filter((y) => /^Résultat INCONNU/.test(y)).length === 1 && a.ctr === F1 && a.srv === F1 && !auServeur(S, F1), { x, m: m.map((y) => y.slice(0, 40)), a });
  r(`AK4a — ${ou} : le menu ne dit pas « en attente d'émission » pour une facture déjà émise`, !t.menu, t);
  /* AF1-B1b, lot 3 : la demande est sur CET appareil */
  const v0 = await vueDocs(A); r(`AK4a — ${ou}, avant de rouvrir : le registre dit « réponse perdue », pas « émise sur un autre appareil »`, v0.includes(F1) && v0.includes('PDF pas encore sur le serveur (réponse perdue : le PDF sera refait à la prochaine ouverture)') && !/autre appareil/.test(v0), v0);
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const b = await etat(A), f = (await FIC(A))[F1] || {}, t2 = await attente(A), p = await bandeau(A), v = await vueDocs(A);
  r(`AK4a — ${ou}, appli rouverte : UNE facture, son PDF et son XML refabriqués et au serveur`, b.ctr === F1 && b.srv === F1 && auServeur(S, F1) && f.depose && !f.aDeposer, { b, f, serveur: auServeur(S, F1) });
  r(`AK4a — ${ou}, appli rouverte : plus aucune demande en attente, ni bandeau, ni « PDF pas encore sur le serveur »`, t2.n === 0 && !t2.menu && p.t === '' && v.includes(F1) && !/PDF pas encore/.test(v), { t2, p, v });
  await contratRapide(A); const c = await etat(A); r(`AK4a — ${ou} : le même bouton touché encore une fois ne sort pas de 2e facture`, c.ctr === F1 && c.srv === F1, c);
});
/* les trois autres sortes, l'une après l'autre dans la même appli */
essai(4, 'AK4b', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S, L = []; for (const [quoi, geste] of LES4.slice(0, 3)) { L.push([quoi, await pendantRapprochement(A, geste, true)]); await A.p.evaluate(() => { try { nxd2.close && nxd2.close(); } catch (e) { console.info('essai : ' + e.message); } }); }
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const b = await etat(A), t = await attente(A), F = await FIC(A);
  r('AK4b — devis, intervention et location, même panne : après réouverture, une facture chacun, PDF et XML au serveur, rien en attente', L.every(([, x]) => !x.e && x.passe) && S.docs.length === 3 && !!b.devis && !!b.dep && !!b.loc && S.docs.every((d) => auServeur(S, d.num) && F[d.num] && F[d.num].depose) && t.n === 0, { L, b, t, serveur: S.docs.map((d) => d.num + ' ' + d.payload.src.k + ' ' + auServeur(S, d.num)) });
});
/* témoin : le rapprochement passe pendant une émission NORMALE (réponse reçue) */
essai(4, 'AK4c', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; A.dialogues.length = 0; const x = await pendantRapprochement(A, LES4[3][1], false), b = await etat(A), t = await attente(A), f = (await FIC(A))[F1] || {};
  r('AK4c — réponse reçue après le rapprochement : la demande est retirée, « en attente d\'émission » ne reste pas', !x.e && x.passe && t.n === 0 && !t.menu && !messages(A).length, { x, t, m: messages(A) });
  r('AK4c — une seule facture sur le contrat et au serveur, un seul dépôt de son PDF', b.ctr === F1 && b.srv === F1 && b.reg === F1 && auServeur(S, F1) && f.depose && depots(S) === 1, { b, f, depots: S.depots });
});
/* la demande gardée ne doit pas resservir une facture ANNULÉE : avoir total puis nouvelle facture, sans rouvrir l'appli */
essai(4, 'AK4d', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; const x = await pendantRapprochement(A, LES4[3][1], true), av = await avoirEcran(A, F1); await fermerPdf(A); const a = await etat(A); await contratRapide(A); const b = await etat(A), t = await attente(A), AV = 'AV-' + AN + '-001';
  r('AK4d — réponse perdue pendant un rapprochement, avoir total, puis « Facturer » : une NOUVELLE facture (jamais le numéro annulé), avec son PDF', x.passe && a.avoirs === AV && !a.ctr && b.ctr === F2 && b.srv === [F1, AV, F2].join() && auServeur(S, F2) && t.n === 0, { x, av, a, b, t });
});
/* e) le serveur a déjà des fichiers, différents de ceux que l'appareil garde « à déposer » : bandeau « refusé » à chaque ouverture, sans fin */
essai(4, 'AK4e', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.fichiers.pc = 'reseau'; await contratRapide(A); const f0 = (await FIC(A))[F1] || {}, d = S.docs[0]; d.fichiers_hash = 'autre'; S.fichiers.pc = null;
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const g = (await FIC(A))[F1] || {};
  r('AK4e — la copie du serveur ne se lit pas (vide) : celle de l\'appareil est gardée telle quelle', f0.html > 100 && g.html === f0.html && g.xml === f0.xml && !!g.aDeposer, { f0, g });
  d.html = '<div>PDF du serveur, facture ' + F1 + ', assez long pour être un vrai contenu</div>'; d.xml = '<CrossIndustryInvoice>du serveur</CrossIndustryInvoice>';
  const lu = () => lire(S, A, (n) => { const f = JSON.parse(localStorage.getItem('cpnext_docs_fichiers') || '{}')[n] || {}; return { html: f.html, xml: f.xml, aDeposer: f.aDeposer || null, depose: f.depose === true }; }, F1);
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const a = await lu(), t1 = await bandeau(A), n1 = depots(S); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const b = await lu(), t2 = await bandeau(A), n2 = depots(S);
  r('AK4e — fichiers différents déjà au serveur, la marque part, la copie de l\'appareil est celle du serveur', !!f0.aDeposer && !a.aDeposer && a.depose && a.html === d.html && a.xml === d.xml, { f0, a });
  r('AK4e — aucun bandeau après la première réouverture, ni après la deuxième', t1.t === '' && t2.t === '', { t1, t2 });
  r('AK4e — deuxième réouverture : plus aucun envoi, copie inchangée ; le serveur garde ses fichiers', n2 === n1 && b.html === d.html && b.depose && S.docs[0].fichiers_hash === 'autre' && S.docs.length === 1, { n1, n2, b });
});
/* f) session expirée puis serveur en panne pendant le dépôt : passager, on réessaie ; « refusé » arrêterait les essais jusqu'à la prochaine ouverture */
essai(4, 'AK4f', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.fichiers.pc = '401'; await contratRapide(A); const a = await bandeau(A), n1 = depots(S); S.fichiers.pc = '503'; await avancer(A, 121000); const b = await bandeau(A), n2 = depots(S); await avancer(A, 121000); const n3 = depots(S), c = await bandeau(A);
  S.fichiers.pc = null; await avancer(A, 121000); const d = await bandeau(A), f = (await FIC(A))[F1] || {};
  r('AK4f — dépôt : 401, puis 503 deux fois : réessayé à chaque fois (au moins toutes les 2 minutes), le bandeau ne dit jamais « refusé »', n1 >= 1 && n2 > n1 && n3 > n2 && [a, b, c].every((x) => x.t === TXT_PDF(F1)), { n1, n2, n3, a: a.t, b: b.t, c: c.t });
  r('AK4f — le serveur répond de nouveau : déposé, bandeau parti', auServeur(S, F1) && f.depose && d.t === '', { f, d: d.t });
});
/* g) le contenu du serveur n'est pas celui que l'appareil avait envoyé, alors que le PDF ressort pareil (le vendeur n'est lu que par le XML) */
essai(4, 'AK4g', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S; S.perdreEmission.pc = true; await contratRapide(A); S.perdreEmission.pc = false; S.docs[0].payload.vendeur.email = 'autre@exemple.invalid'; await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A);
  const b = await etat(A), f = (await FIC(A))[F1] || {}, t = await bandeau(A);
  r('AK4g — contenu du serveur différent de celui envoyé, PDF identique : la facture est remise, rien n\'est refabriqué ni déposé, l\'alerte reste', b.ctr === F1 && !f.html && !f.xml && !auServeur(S, F1) && depots(S) === 0 && t.t === TXT_PDF(F1), { b, f, t, depots: S.depots });
});
/* h) avoir dont la réponse s'est perdue, refait le lendemain : c'est l'avoir ENREGISTRÉ (sa date, son contenu) qui est repris */
essai(4, 'AK4h', async (O) => {
  const A = await O('pc', {}); await pose(A); const S = A.S, AV = 'AV-' + AN + '-001'; await contratRapide(A); S.perdreEmission.pc = true; const a1 = await avoirEcran(A, F1); S.perdreEmission.pc = false; await A.p.evaluate(() => closeModal('mAvoir'));
  S.docs[1].payload.fac.client = 'Client tel qu\'enregistré'; await A.p.clock.fastForward(86400000); await A.p.waitForTimeout(300); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const jour = await lire(S, A, () => todayISO());
  const a2 = await avoirEcran(A, F1); await fermerPdf(A); const x = await lire(S, A, (n) => { const v = (JSON.parse(localStorage.getItem('cp2_avoirs')) || []).find((y) => y.num === n) || {}, e = nxEmisEntree(n) || {}, h = (JSON.parse(localStorage.getItem('cpnext_docs_fichiers')) || {})[n] || {}; return { date: v.date, client: v.client, montant: v.montant, reg: e.date, facReg: e.fac && e.fac.date, html: h.html || '', xml: h.xml || '' }; }, AV);
  const fr = (d) => d.split('-').reverse().join('/'), html = x.html, xml = x.xml; delete x.html; delete x.xml;
  r('AK4h — avoir perdu, même formulaire le lendemain : un seul avoir, à la date et avec le contenu du SERVEUR', /Résultat inconnu/.test(a1.txt) && jour > REF.jour && S.docs.length === 2 && x.date === REF.jour && x.reg === REF.jour && x.facReg === REF.jour && x.client === 'Client tel qu\'enregistré', { a1: a1.txt.slice(0, 60), a2, jour, x, srv: S.docs.map((d) => d.num + ' ' + d.date_doc) });
  r('AK4h — son PDF et son XML portent cette date, et sont au serveur', html.includes(fr(REF.jour)) && !html.includes(fr(jour)) && xml.includes(REF.jour.replace(/-/g, '')) && !xml.includes(jour.replace(/-/g, '')) && auServeur(S, AV), { pdf: [html.includes(fr(REF.jour)), html.includes(fr(jour))], xml: [xml.includes(REF.jour.replace(/-/g, '')), xml.includes(jour.replace(/-/g, ''))], serveur: auServeur(S, AV) });
});

await jouerTout();
await fermerNavigateur();
ecrireResultats('resAK.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
