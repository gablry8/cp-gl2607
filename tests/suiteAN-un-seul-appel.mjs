// Suite AN — AF1-B2 (26/12/2026) : le numéro, la facture, son PDF et son XML partent dans UN SEUL appel (docs/MISSION-AF1B.md § 3.1 option (a), § 4.2 N1 à N4, § 4.3 B1 et B2).
//  AN1 (N1, N4) : un seul appel, fichiers au serveur, copie de l'appareil identique : devis acompte, devis solde, intervention, location, contrat, particulier (texte d'exigibilité), avoir.
//  AN2 : PDF et XML identiques au caractère près au chemin en deux appels (celui d'avant), pour toutes les sortes.
//  AN3 (N2), AN4 (N3) : réponse perdue ; serveur sans la nouvelle fonction. AN5 : numéro provisoire toujours de 8 caractères, tiré au hasard, avoirs compris.
//  AN6 (B1), AN7 (B2), AN8 : deux appareils. AN9 : empreintes différentes. AN10 : double clic. AN11 : fichiers trop gros. AN12, AN13 (lot 3) : réponse perdue puis chantier modifié ; avoir.
//  AN14 : PDF ou XML impossible à fabriquer avant l'appel. AN15 : rien de provisoire sur l'appareil, pendant l'appel ni après un échec. AN16 : démonstration.
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé ; règles de la nouvelle fonction : tests/emission-complete.mjs, la vraie est testée dans tests/sql).
// Horloge de la page : REF.horloge (tests/lib.mjs). Compte, entreprise et clients fictifs. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import fs from 'node:fs';
import { cpEmpreinteFichiers } from './emission-complete.mjs';
import { serveurCommun, appareil, calme, lire, jsonb, rouvrir, couper, retablir, fermerNavigateur } from './banc-appareils.mjs';
const G = 'Un seul appel (AF1-B2)', j = (o) => JSON.stringify(o), AN = REF.an;
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AN_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AN_PARTIES=1,2
const V1 = new Date(Date.parse(REF.horloge) - 3600000).toISOString();
const F1 = 'F-' + AN + '-001', F2 = 'F-' + AN + '-002', AV1 = 'AV-' + AN + '-001', plat = (t) => String(t).replace(/\s+/g, ' ').trim();

/* ---------- données de départ, fabriquées une fois par l'appli elle-même ---------- */
const ENTREPRISE = { nom: 'Froid Essai (fictif)', siret: '12345678900012', adresse: "1 rue de l'Exemple", cp: '60000', ville: 'Beauvais', natureChantier: 'S', assurance: 'Assureur fictif n° 0001', assuranceZone: 'France métropolitaine', mediateur: 'Médiateur fictif' };
const K = await (async () => {
  const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge }); await A.p.evaluate(SEED);
  const k = await A.p.evaluate((E) => {
    const jour = todayISO(), d = DEVIS.find((x) => x.statut === 'accepte' && x.lots[0].module === 'depannage'); d.id = 'dv-solde'; d.num = 'DV-ESSAI-AN'; d.acompteOn = false;
    const copie = (id, o) => { const c = JSON.parse(JSON.stringify(d)); c.id = id; c.num = d.num + '-' + id; DEVIS.push(Object.assign(c, o)); };
    copie('dv-ac', { acompteOn: true, acomptePct: 30 }); copie('dv-part', { cType: 'Particulier', cNom: 'Mme Exemple', cAdr: '2 rue Fictive', cVille: '60000 Beauvais', conclusion: { mode: 'hors_etablissement', date: jour } }); save(LS.devis, DEVIS);
    /* le mot « PROVISOIRE » dans un texte du client ne doit jamais être touché */
    DEP.push({ id: 'dep-an', num: 'I-AN', cNom: 'Boulangerie Dupré', cType: 'Professionnel', cAdr: '5 Rue de la Gare', cVille: '60600 Clermont', date: jour, statut: 'brouillon', itype: 'dep', heures: 2, zone: 'z1', pieces: [], desc: 'Réparation PROVISOIRE-1 & <essai> « été »' }); save(LS.dep, DEP);
    LOC.push({ id: 'loc-an', num: 'L-' + jour.slice(0, 4) + '-001', cNom: 'Boulangerie Dupré', cType: 'Professionnel', statut: 'rendu', dateDebut: jour, dateFin: jour, items: [{ ref: 'Mobile 18 000 m³/h', qte: 1, tarif: 130 }] }); save(LS.loc, LOC);
    CTR.push({ id: 'ctr-an', clientNom: 'Boulangerie Dupré', type: 'Clim split', prix: 150, visites: 1, prochaineVisite: jour, actif: true, facs: [], notes: 'Accès PROVISOIRE par la cour' }); save('cp2_contrats', CTR);
    Object.assign(P.entreprise, E); const ov = load(LS.over, {}); ov.entreprise = Object.assign({}, ov.entreprise || {}, P.entreprise); save(LS.over, ov);
    const sans = cpLocalData(); nxEmisDemarrer(jour, {}); return { sans, avec: cpLocalData() };
  }, ENTREPRISE); await A.ctx.close(); return k;
})();

/* o : tel, reel (décision prise ; défaut oui), S (serveur déjà ouvert), sansComplet (serveur sans la nouvelle fonction) */
async function ouvrir(nom, o = {}) {
  const donnees = JSON.parse(j(o.reel === false ? K.sans : K.avec)), S = o.S || serveurCommun(REF.horloge); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 };
  if (o.sansComplet) S.sansComplet = true;
  if (!S.demandes) { S.demandes = []; const f = S.appel; S.appel = (dev, sorte, a, b, jt) => { if (sorte === 'rpc' && /^cp_(emettre_document|document_fichiers)/.test(a)) S.demandes.push(Object.assign({ dev, nom: a }, b)); return f(dev, sorte, a, b, jt); }; }
  const local = Object.assign({}, donnees, { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees });
  const avant = async (p) => p.addInitScript((L) => { if (!localStorage.getItem('__an')) { localStorage.setItem('__an', '1'); Object.entries(L).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); } }, local);
  const A = await appareil(S, nom, { mobile: !!o.tel, connecte: true, horloge: REF.horloge, attente: 1500, avant, contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : {}) });
  A.S = S; A.console = []; A.p.on('console', (m) => A.console.push(m.text()));
  for (let i = 0; i < 60 && !S.journal.some((x) => x.dev === A.dev && x.nom === 'climpilot_documents'); i++) await A.p.waitForTimeout(150); /* rapprochement de l'ouverture passé */
  await calme(S, A); await noterImpressions(A); return A;
}
async function clic(A, sel, max = 3000) { const l = A.p.locator(sel).locator('visible=true').first(); try { if (A.mobile) await l.tap({ timeout: max }); else await l.click({ timeout: max }); return ''; } catch (e) { return 'clic impossible (' + sel + ') : ' + String(e.message).split('\n')[0]; } }
const menu = async (A, v) => { await lire(A.S, A, (x) => { if (window._curView !== x) go(x); }, v); await A.p.waitForTimeout(250); };
const fermerPdf = (A) => A.p.evaluate(() => { const c = document.getElementById('nx-pdf-close'); if (c) c.click(); });
const messages = (A) => A.dialogues.map((d) => d.msg);
const fini = async (A) => { await A.p.waitForTimeout(700); await calme(A.S, A); };
const parCode = (id, w) => async (A) => { await lire(A.S, A, ([i, x]) => { facturerDevis(i, x); }, [id, w]); return ''; };
const SORTES = { acompte: parCode('dv-ac', 'acompte'), solde: parCode('dv-solde', 'solde'), 'solde après acompte': parCode('dv-ac', 'solde'), particulier: parCode('dv-part', 'solde'),
  intervention: async (A) => { await menu(A, 'dep'); await clic(A, '[onclick*="openDep(\'dep-an\')"]'); await A.p.waitForTimeout(350); return clic(A, 'button:has-text("Facturer (n° définitif)")'); },
  location: async (A) => { await menu(A, 'loc'); return clic(A, '[onclick*="facturerLoc(\'loc-an\')"]'); }, contrat: async (A) => { await menu(A, 'contrats'); return clic(A, '[onclick*="facturerContrat(\'ctr-an\')"]'); } };
const facturer = async (A, quoi) => { const e = await SORTES[quoi](A); await fini(A); return e; };
const avoir = async (A, num) => { await A.p.evaluate((n) => nxavOpen(n), num); await A.p.waitForTimeout(200); const e = await clic(A, '#mAvoir button:has-text("Émettre")'); await fini(A); return { e, txt: plat(await A.p.locator('#avErr').innerText().catch(() => '')) }; };
/* tout, dans l'ordre, sur un appareil ; l'avoir porte sur l'intervention (facture n° 5) */
const TOUT = [...Object.keys(SORTES), 'avoir'];
const toutFaire = async (A) => { const e = []; for (const q of Object.keys(SORTES)) { e.push(await facturer(A, q)); await fermerPdf(A); } const d = A.S.docs.find((x) => x.payload.src.k === 'dep'); e.push(d ? (await avoir(A, d.num)).txt : 'pas d\'intervention facturée'); await fermerPdf(A); return e.filter(Boolean).join(' ; '); };
const quoi = (d) => { const s = d.payload.src; return s.k === 'avoir' ? 'avoir' : s.k === 'dep' ? 'intervention' : s.k === 'loc' ? 'location' : s.k === 'ctr' ? 'contrat' : s.id === 'dv-ac' ? (s.w === 'acompte' ? 'acompte' : 'solde après acompte') : s.id === 'dv-part' ? 'particulier' : 'solde'; };
const FIC = (A) => A.p.evaluate(() => JSON.parse(localStorage.getItem('cpnext_docs_fichiers') || '{}'));
const DEP2 = (S) => S.demandes.filter((x) => x.nom === 'cp_document_fichiers').length, EMI = (S) => S.demandes.filter((x) => /^cp_emettre_document/.test(x.nom)).map((x) => x.nom.replace('cp_emettre_document', '') || 'ancienne');
const complet = (d) => !!d && !!d.html && d.html.includes(d.num) && /CrossIndustryInvoice/.test(d.xml || '') && d.xml.includes('<ram:ID>' + d.num + '</ram:ID>') && !/PROVISOIRE-[A-Z0-9]{8}/.test(d.html + d.xml) && d.fichiers_hash === cpEmpreinteFichiers(d.html, d.xml);
/* ce que l'appareil a changé : aucun numéro, aucun avoir, aucun marqueur nulle part (données en mémoire, stockage, écran d'impression) */
const appareilPropre = (A) => A.p.evaluate(() => { const o = {}; ['cp2_devis', 'cp2_dep', 'cp2_loc', 'cp2_contrats', 'cp2_avoirs', 'cp2_docs'].forEach((k) => { o[k] = localStorage.getItem(k) || ''; });
  const m = JSON.stringify([DEVIS, DEP, LOC, CTR, nxAvoirs(), typeof curDep === 'undefined' ? null : curDep]), re = /PROVISOIRE-[A-Z0-9]{2,}/;
  return { avoirs: nxAvoirs().length, stock: Object.keys(o).filter((k) => re.test(o[k].replace(/PROVISOIRE-1 /g, ''))).join(), memoire: re.test(m.replace(/PROVISOIRE-1 /g, '')), ecran: re.test(document.getElementById('devisDoc').innerHTML.replace(/PROVISOIRE-1 /g, '')), facs: [DEVIS.filter((d) => d.facAcompte || d.facSolde).length, DEP.filter((d) => d.facNum).length, LOC.filter((d) => d.fac).length, CTR.reduce((s, c) => s + (c.facs || []).length, 0)].join() }; });
const PROPRE = { avoirs: 0, stock: '', memoire: false, ecran: false };
const bandeau = (A) => lire(A.S, A, () => { cpPanneAfficher(); const b = document.getElementById('cpPanne'); return b ? b.innerText.trim() : ''; });
const attentes = (A) => A.p.evaluate(() => { nxEmisBadge(); return Object.keys(nxEmisAttentes()).length + '|' + /en attente d'émission/.test(document.getElementById('nxEmisBadge').textContent); });
const ligneDocs = async (A, num) => { await menu(A, 'dash'); await menu(A, 'nx_docs'); await A.p.waitForTimeout(500); return A.p.evaluate((n) => { const l = [...document.querySelectorAll('#nxDocs tbody tr')].find((x) => x.innerText.includes(n)); return l ? l.innerText.replace(/\s+/g, ' ').trim() : ''; }, num); };
/* ce qui part à l'impression : l'appli remplace window.print par son aperçu (next-pdf.js) ; on note le document juste avant cet aperçu */
const noterImpressions = (A) => A.p.evaluate(() => { window.__imp = []; if (window.print._an) return; const f = window.print; window.print = function () { window.__imp.push(document.getElementById('devisDoc').innerHTML); return f.apply(this, arguments); }; window.print._an = true; });
const imprimees = (A) => A.p.evaluate(() => window.__imp);
/* réimpression du contrat : ce qui part à l'imprimante */
const reimprimer = async (A, num) => { await noterImpressions(A); await A.p.evaluate((n) => { const y = CTR.find((z) => z.id === 'ctr-an'), f = (y.facs || []).find((x) => x.num === n); if (f) printFactureCtr(y, f); }, num); await fini(A); return (await imprimees(A)).pop() || ''; };

const taches = [], auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (n, nom, f) => { if (!PARTIES.length || PARTIES.includes(String(n))) taches.push(async () => { const L = [];
  try { await auPlus(f(async (dev, o) => { const A = await ouvrir(dev, o); L.push(A); return A; }), 120000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 500)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); }); };

/* ================= AN1, AN2 ================= */
const REFERENCE = {}, NOUVEAU = {};
const comparer = () => { const n = Object.keys(REFERENCE).length; if (!n || Object.keys(NOUVEAU).length !== n) return;
  for (const q of TOUT) { const a = REFERENCE[q], b = NOUVEAU[q]; r(`AN2 — ${q} : PDF et XML identiques au caractère près au chemin en deux appels`, !!a && !!b && a.num === b.num && a.html === b.html && a.xml === b.xml && a.html.length > 500 && a.xml.length > 500, a && b ? { num: [a.num, b.num], html: [a.html.length, b.html.length], xml: [a.xml.length, b.xml.length] } : 'absent'); } };
essai(1, 'AN2 — référence', async (O) => { const A = await O('pc', { sansComplet: true }), e = await toutFaire(A); A.S.docs.forEach((d) => { REFERENCE[quoi(d)] = { num: d.num, html: d.html, xml: d.xml }; });
  if (process.env.CP_AN_DUMP) fs.writeFileSync(process.env.CP_AN_DUMP, j(REFERENCE)); /* preuve contre le code de main : même essai, même fichier, comparés hors dépôt */
  r('AN2 — référence : les huit documents émis en deux appels, chacun avec ses fichiers', !e && TOUT.every((q) => REFERENCE[q]) && A.S.docs.every(complet) && DEP2(A.S) === 8, { e, docs: A.S.docs.map((d) => d.num + ' ' + quoi(d) + ' ' + complet(d)), depots: DEP2(A.S) }); comparer(); });
essai(1, 'AN1', async (O) => {
  const A = await O('pc'), S = A.S, e = await toutFaire(A), F = await FIC(A), imp = await imprimees(A);
  S.docs.forEach((d) => { NOUVEAU[quoi(d)] = { num: d.num, html: d.html, xml: d.xml }; });
  for (const q of TOUT) { const d = S.docs.find((x) => quoi(x) === q), f = (d && F[d.num]) || {}, L = d ? S.demandes.filter((x) => x.p_request_id === d.request_id) : [];
    r(`AN1 (${q === 'avoir' ? 'N4' : 'N1'}) — ${q} : un seul appel, PDF et XML au serveur avec le vrai numéro, copie de l'appareil et document affiché identiques`, complet(d) && L.length === 1 && L[0].nom === 'cp_emettre_document_complet' && f.html === d.html && f.xml === d.xml && f.depose === true && !f.aDeposer && imp.includes(d.html), { num: d && d.num, complet: complet(d), appels: L.map((x) => x.nom), copie: [f.html === (d && d.html), f.xml === (d && d.xml), f.depose, f.aDeposer] }); }
  r('AN1 — aucun second appel : pas un seul dépôt de fichiers, rien en attente, aucun bandeau', !e && DEP2(S) === 0 && S.docs.length === 8 && (await attentes(A)) === '0|false' && (await bandeau(A)) === '', { e, depots: DEP2(S), n: S.docs.length, att: await attentes(A) });
  r('AN1 — empreintes égales du premier coup : l\'appareil n\'a jamais eu besoin de relire la copie du serveur', !A.console.some((x) => /AF1-B2|PETITS-1/.test(x)), A.console.filter((x) => /AF1-B2|PETITS-1/.test(x)).slice(0, 3));
  const p = S.docs.find((d) => quoi(d) === 'particulier') || {}; r('AN1 — particulier : le texte d\'exigibilité est dans le PDF rangé au serveur', /data-exigible="1".*Paiement exigible à partir du/.test(p.html || ''), (p.html || '').slice(-300));
  const i = S.docs.find((d) => quoi(d) === 'intervention') || {}, c = S.docs.find((d) => quoi(d) === 'contrat') || {}; r('AN1 — « PROVISOIRE » écrit dans un texte du client : gardé tel quel', /Réparation PROVISOIRE-1 &amp; /.test(i.html || '') && /Accès PROVISOIRE par la cour/.test(c.html || ''), '');
  comparer();
});

/* ================= AN3 (N2) — réponse perdue pendant l'appel unique ================= */
for (const q of ['contrat', 'intervention', 'solde', 'avoir']) essai(3, 'AN3 — ' + q, async (O) => {
  const A = await O(q === 'contrat' ? 'tel' : 'pc', { tel: q === 'contrat' }), S = A.S, av = q === 'avoir'; if (av) { await facturer(A, 'contrat'); await fermerPdf(A); }
  const geste = () => (av ? avoir(A, F1) : facturer(A, q)), num = av ? AV1 : F1, a0 = await appareilPropre(A); A.dialogues.length = 0; S.perdreEmission[A.dev] = true; const e1 = await geste(), m1 = messages(A), a = await appareilPropre(A), f = (await FIC(A))[num], d1 = S.docs.find((d) => d.num === num);
  r(`AN3 (N2) — ${q}, réponse perdue : « Résultat INCONNU », rien sur l'appareil, le serveur a la facture AVEC son PDF et son XML`, m1.some((x) => /^Résultat INCONNU/.test(x)) && j(a) === j(a0) && !f && complet(d1), { e1, m1: m1.map((x) => x.slice(0, 60)), a, f: !!f, serveur: complet(d1) });
  if (av) await A.p.evaluate(() => closeModal('mAvoir')); S.perdreEmission[A.dev] = false; A.dialogues.length = 0; const h0 = d1 && d1.fichiers_hash, e2 = await geste(); await fermerPdf(A); const g = (await FIC(A))[num] || {}, d2 = S.docs.filter((d) => d.num === num);
  r(`AN3 (N2) — ${q}, même geste : même numéro, un seul document, le PDF du serveur est repris, aucun dépôt`, S.docs.length === (av ? 2 : 1) && d2.length === 1 && d2[0].fichiers_hash === h0 && g.html === d2[0].html && g.xml === d2[0].xml && g.depose === true && DEP2(S) === 0 && !messages(A).some((x) => /INCONNU|NON émise|modifié depuis/.test(x)) && (await attentes(A)) === '0|false', { e2, docs: S.docs.map((d) => d.num), g: Object.keys(g), m: messages(A), depots: DEP2(S) });
});

/* ================= AN4 (N3) — serveur sans la nouvelle fonction, puis avec ================= */
for (const q of ['contrat', 'avoir']) essai(4, 'AN4 — ' + q, async (O) => {
  const A = await O('pc', { sansComplet: true }), S = A.S, av = q === 'avoir', num = av ? AV1 : F1; if (av) { await facturer(A, 'contrat'); await fermerPdf(A); }
  const n0 = S.demandes.length; S.fichiers.pc = 'pendu'; if (av) await avoir(A, F1); else await facturer(A, q); await fermerPdf(A);
  const L = S.demandes.slice(n0), f = (await FIC(A))[num] || {};
  r(`AN4 (N3) — ${q}, fonction absente au serveur : l'ancienne est appelée avec la MÊME demande, un seul document, puis le dépôt ; la marque « à déposer » est déjà là`, j(L.map((x) => x.nom)) === j(['cp_emettre_document_complet', 'cp_emettre_document', 'cp_document_fichiers']) && L[0].p_request_id === L[1].p_request_id && j(L[0].p_payload) === j(L[1].p_payload) && !('p_html' in L[1]) && S.docs.filter((d) => d.num === num).length === 1 && !!f.aDeposer && !f.depose && f.html.length > 100, { L: L.map((x) => x.nom + ' ' + x.p_request_id), docs: S.docs.map((d) => d.num), f: { aDeposer: f.aDeposer, depose: f.depose } });
});
essai(4, 'AN4b', async (O) => {
  const A = await O('pc', { sansComplet: true }), S = A.S; S.perdreEmission.pc = true; await facturer(A, 'contrat'); S.perdreEmission.pc = false; const avant = S.docs.length === 1 && !S.docs[0].fichiers_hash; S.sansComplet = false; const n0 = DEP2(S); await facturer(A, 'contrat'); await fermerPdf(A); const f = (await FIC(A))[F1] || {};
  r('AN4b — réponse perdue sur l\'ancien serveur, fonction installée entre-temps, même clic : la facture est complétée dans l\'appel, sans dépôt', avant && S.docs.length === 1 && complet(S.docs[0]) && f.html === S.docs[0].html && f.depose === true && DEP2(S) === n0, { avant, n: S.docs.length, f: Object.keys(f), depots: DEP2(S) });
});

/* ================= AN5 — numéro provisoire ================= */
essai(5, 'AN5', async (O) => {
  const A = await O('pc'), S = A.S; await A.p.evaluate(() => { window.__mr = Math.random; Math.random = () => 0.5; }); /* 0.5 s'écrit « 0.i » en base 36 : un seul caractère avec l'ancien tirage */
  await facturer(A, 'contrat'); await fermerPdf(A); const x = await avoir(A, F1); await fermerPdf(A); await A.p.evaluate(() => { Math.random = window.__mr; }); await facturer(A, 'location'); await fermerPdf(A); const l = S.docs.find((d) => quoi(d) === 'location'); await avoir(A, l && l.num); await fermerPdf(A);
  const M = S.demandes.map((d) => d.p_marqueur);
  r('AN5 — toujours « PROVISOIRE- » et 8 lettres ou chiffres, même au pire tirage, factures et avoirs', M.length === 4 && M.every((m) => /^PROVISOIRE-[A-Z0-9]{8}$/.test(m || '')) && S.docs.length === 4 && S.docs.every(complet), { M, x, docs: S.docs.map((d) => d.num) });
  r('AN5 — avoirs : tiré au hasard, jamais deux fois le même', !!M[3] && new Set(M.slice(1)).size === 3, M);
});

/* ================= AN6 (B1), AN7 (B2), AN8 — deux appareils ================= */
essai(6, 'AN6', async (O) => {
  const S = serveurCommun(REF.horloge), T = await O('tel', { S, tel: true }); await SORTES.contrat(T); for (let i = 0; i < 80 && !(await T.p.evaluate((n) => !!nxEmisEntree(n), F1)); i++) await T.p.waitForTimeout(50); await couper(S, T);
  const A = await O('pc', { S }), l = await ligneDocs(A, F1), h = await reimprimer(A, F1), e = S.ecritures;
  r('AN6 (B1) — téléphone coupé juste après la réponse, jamais revenu : le PC a la facture, son PDF est au serveur, rien ne manque', S.docs.length === 1 && complet(S.docs[0]) && l.includes(F1) && !/PDF pas encore/.test(l) && (await bandeau(A)) === '', { docs: S.docs.map((d) => d.num + ' ' + complet(d)), l, e });
  r('AN6 (B1) — réimpression sur le PC : le PDF d\'origine, pas un duplicata reconstitué', !!h && h === S.docs[0].html && !/Duplicata/.test(h), h.slice(0, 200));
});
essai(7, 'AN7', async (O) => {
  const S = serveurCommun(REF.horloge), T = await O('tel', { S, tel: true, sansComplet: true }); S.fichiers.tel = 'reseau'; await facturer(T, 'contrat'); await couper(S, T);
  const A = await O('pc', { S }), a = await ligneDocs(A, F1); S.fichiers.tel = null; await retablir(S, T); await fini(T); const t = await ligneDocs(T, F1); await A.p.clock.fastForward(30000); await ligneDocs(A, F1); const b = await ligneDocs(A, F1);
  r('AN7 (B2) — même panne sur un serveur sans la nouvelle fonction : le PC dit « PDF pas encore sur le serveur », le téléphone dépose à son retour, la ligne part des deux côtés', a.includes('PDF pas encore sur le serveur') && complet(S.docs[0]) && t.includes(F1) && b.includes(F1) && !/PDF pas encore/.test(t + b), { a, t, b, serveur: complet(S.docs[0]) });
});
essai(8, 'AN8', async (O) => {
  const S = serveurCommun(REF.horloge), A = await O('pc', { S }), T = await O('tel', { S, tel: true }); S.latence.pc = 500; S.latence.tel = 520; const n0 = S.demandes.length;
  await menu(A, 'contrats'); await menu(T, 'contrats'); await Promise.all([clic(A, '[onclick*="facturerContrat(\'ctr-an\')"]'), clic(T, '[onclick*="facturerContrat(\'ctr-an\')"]')]); await A.p.waitForTimeout(2500); S.latence.pc = S.latence.tel = null; await calme(S, A); await calme(S, T); await A.p.waitForTimeout(600); await calme(S, A); await calme(S, T);
  const dem = S.demandes.slice(n0).filter((x) => /^cp_emettre/.test(x.nom)).map((x) => x.dev).sort().join(), n = (X) => X.p.evaluate(() => CTR.find((c) => c.id === 'ctr-an').facs.map((f) => f.num).join()), na = await n(A), nt = await n(T); await fermerPdf(A); await fermerPdf(T); const ha = await reimprimer(A, F1), ht = await reimprimer(T, F1);
  r('AN8 — deux appareils facturent le même contrat en même temps (les deux demandes partent) : UNE facture, UN PDF, le même des deux côtés', dem === 'pc,tel' && S.docs.length === 1 && complet(S.docs[0]) && na === F1 && nt === F1 && ha === S.docs[0].html && ht === ha && DEP2(S) === 0, { dem, docs: S.docs.map((d) => d.num), na, nt, pdf: [ha === S.docs[0].html, ht === ha], depots: DEP2(S) });
});

/* ================= AN9 — empreintes différentes (ne doit jamais arriver) ================= */
for (const [cas, q] of [['relue', 'contrat'], ['relue', 'avoir'], ['illisible', 'contrat']]) essai(9, `AN9 — ${cas}, ${q}`, async (O) => {
  const A = await O('pc'), S = A.S, num = q === 'avoir' ? AV1 : F1; if (q === 'avoir') { await facturer(A, 'contrat'); await fermerPdf(A); }
  const f0 = S.appel; S.appel = async (...x) => { const rep = await f0(...x); if (x[1] === 'rpc' && x[2] === 'cp_emettre_document_complet' && rep.data && rep.data.ok) { const d = S.docs.find((y) => y.num === num); d.html += '<!-- du serveur -->'; d.fichiers_hash = rep.data.doc.fichiers_hash = cpEmpreinteFichiers(d.html, d.xml); if (cas === 'illisible') d.html = null; } return rep; };
  A.dialogues.length = 0; if (q === 'avoir') await avoir(A, F1); else await facturer(A, q); const d = S.docs.find((y) => y.num === num), f = (await FIC(A))[num], imp = await imprimees(A), dit = A.console.some((x) => x.includes(num) && /n'est pas celui de cet appareil/.test(x));
  if (cas === 'relue') r(`AN9 — ${q}, empreinte différente : noté au journal, la copie du SERVEUR est rangée et affichée, aucun second appel`, dit && !!f && f.html === d.html && f.xml === d.xml && f.depose === true && !f.aDeposer && imp[imp.length - 1] === d.html && DEP2(S) === 0, { dit, f: f && f.html.slice(-30), imp: (imp.pop() || '').slice(-30), depots: DEP2(S) });
  else r('AN9 — copie du serveur illisible : la facture est gardée, la copie de l\'appareil n\'est PAS rangée à sa place, c\'est dit', dit && !(f && f.html) && (await A.p.evaluate(() => CTR.find((c) => c.id === 'ctr-an').facs.map((x) => x.num).join())) === F1 && messages(A).some((x) => x.includes(F1) && /bien enregistré sur le serveur, avec son PDF/.test(x)) && !messages(A).some((x) => /NON émise/.test(x)) && DEP2(S) === 0, { dit, f, m: messages(A), depots: DEP2(S) });
});

/* ================= AN10 — double clic ================= */
essai(10, 'AN10', async (O) => {
  const A = await O('pc'), S = A.S; S.latence.pc = 300; await menu(A, 'contrats'); await A.p.locator('[onclick*="facturerContrat(\'ctr-an\')"]').locator('visible=true').first().dblclick(); await A.p.waitForTimeout(1600); S.latence.pc = null; await calme(S, A);
  r('AN10 — double clic : un seul appel, une facture, un PDF', j(EMI(S)) === j(['_complet']) && S.docs.length === 1 && complet(S.docs[0]) && DEP2(S) === 0, { emissions: EMI(S), docs: S.docs.length, depots: DEP2(S), m: messages(A) });
});

/* ================= AN11 — fichiers trop gros ================= */
for (const q of ['facture', 'avoir']) essai(11, 'AN11 — ' + q, async (O) => {
  const A = await O('pc'), S = A.S, av = q === 'avoir'; if (av) { await facturer(A, 'contrat'); await fermerPdf(A); } const notes = (t) => lire(S, A, (x) => { CTR.find((c) => c.id === 'ctr-an').notes = x; }, t);
  const a0 = await appareilPropre(A), n0 = S.docs.length; A.dialogues.length = 0; let x = {}; if (av) x = await A.p.evaluate((n) => nxAvoirEmit({ facNum: n, montant: 10, motif: 'a'.repeat(600000) }), F1); else { await notes('a'.repeat(600000)); await facturer(A, 'contrat'); }
  const m = messages(A), a = await appareilPropre(A);
  r(`AN11 — ${q}, PDF trop gros : refus clair, aucun numéro, rien sur l'appareil, pas de seconde tentative par l'ancien chemin`, m.length === 1 && (av ? /^Avoir NON émis : le serveur refuse son PDF ou son XML/ : /^Facture NON émise : le serveur refuse son PDF ou son XML/).test(m[0]) && /trop gros/.test(m[0]) && /aucun numéro n'est utilisé/.test(m[0]) && !/injoignable/.test(m[0]) && S.docs.length === n0 && j(a) === j(a0) && EMI(S).every((y) => y === '_complet') && (!av || !!x.err), { m: m.map((y) => y.slice(0, 260)), docs: S.docs.length, a, x });
  if (av) await avoir(A, F1); else { await notes('court'); await facturer(A, 'contrat'); } await fermerPdf(A);
  r(`AN11 — ${q}, texte raccourci : ${av ? 'avoir' : 'facture'} n° 001, aucun trou`, S.docs.length === n0 + 1 && S.docs[n0].num === (av ? AV1 : F1) && complet(S.docs[n0]), S.docs.map((d) => d.num));
});

/* ================= AN12 — lot 3 : réponse perdue, puis chantier modifié ================= */
const modifier = (A) => lire(A.S, A, () => { CTR.find((x) => x.id === 'ctr-an').notes = 'Note ajoutée après l\'émission'; save('cp2_contrats', CTR); });
essai(12, 'AN12a', async (O) => {
  const A = await O('tel', { tel: true }), S = A.S; S.perdreEmission.tel = true; await facturer(A, 'contrat'); S.perdreEmission.tel = false; const h = (S.docs[0] || {}).html; await modifier(A); await calme(S, A); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A);
  const f = (await FIC(A))[F1] || {}, b = await bandeau(A), l = await ligneDocs(A, F1), x = await reimprimer(A, F1), att = await attentes(A);
  r('AN12a — réponse perdue, note imprimée modifiée, appli rouverte : la facture est là avec le PDF du SERVEUR (celui d\'avant la modification), aucune alerte, rien en attente', !!h && f.html === h && f.depose === true && x === h && !x.includes('Note ajoutée') && b === '' && l.includes(F1) && !/PDF pas encore/.test(l) && att === '0|false' && S.docs.length === 1 && S.docs[0].html === h && DEP2(S) === 0, { f: Object.keys(f), memePdf: x === h, b, l, att });
});
essai(12, 'AN12b', async (O) => {
  const A = await O('pc'), S = A.S; S.perdreEmission.pc = true; await facturer(A, 'contrat'); S.perdreEmission.pc = false; const h = (S.docs[0] || {}).html; await lire(S, A, () => { const c = CTR.find((x) => x.id === 'ctr-an'); c.prix = 180; c.notes = 'Autre note'; save('cp2_contrats', CTR); }); A.dialogues.length = 0; await noterImpressions(A); await facturer(A, 'contrat');
  const imp = await imprimees(A), f = (await FIC(A))[F1] || {}, b = await bandeau(A), m = messages(A);
  r('AN12b — réponse perdue, prix changé, même clic : la facture enregistrée est reprise (message d\'aujourd\'hui) et SON PDF s\'affiche ; aucune alerte', m.some((x) => /Le document a été modifié depuis/.test(x)) && imp.pop() === h && f.html === h && f.depose === true && b === '' && S.docs.length === 1 && DEP2(S) === 0, { m, f: Object.keys(f), b });
  const v = await A.p.evaluate(() => CTR.find((c) => c.id === 'ctr-an').facs.map((x) => x.num + ' ' + x.montant).join()); r('AN12b — montant de la facture : celui du serveur (150 €)', v === F1 + ' 150', v);
});
essai(12, 'AN12c', async (O) => {
  const A = await O('pc'), S = A.S; let lacher; S.retenirEmission.pc = new Promise((x) => { lacher = x; }); S.perdreEmission.pc = true; const e = await SORTES.contrat(A); for (let i = 0; i < 60 && !S.docs.length; i++) await A.p.waitForTimeout(100);
  const n = () => S.journal.filter((x) => x.nom === 'climpilot_documents').length, l0 = n(); await A.p.evaluate(() => nxEmisConnexion()); for (let i = 0; i < 80 && n() === l0; i++) await A.p.waitForTimeout(100); await A.p.waitForTimeout(500); lacher(); await fini(A); S.retenirEmission.pc = null; S.perdreEmission.pc = false;
  await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A); const f = (await FIC(A))[F1] || {}, att = await attentes(A);
  r('AN12c — rapprochement passé pendant l\'appel, réponse perdue, appli rouverte : une facture, son PDF repris du serveur, rien en attente', !e && S.docs.length === 1 && f.html === S.docs[0].html && f.depose === true && att === '0|false' && (await bandeau(A)) === '', { e, f: Object.keys(f), att });
});

/* ================= AN13 — lot 3 : avoir dont la réponse s'est perdue ================= */
essai(13, 'AN13', async (O) => {
  const A = await O('pc', { sansComplet: true }), S = A.S; await facturer(A, 'contrat'); await fermerPdf(A); S.perdreEmission.pc = true; await avoir(A, F1); S.perdreEmission.pc = false; await A.p.evaluate(() => closeModal('mAvoir')); await rouvrir(S, A); await A.p.waitForTimeout(1800); await calme(S, A);
  /* l'avoir n'est pas encore dans les données de l'appareil : sa ligne est posée ici pour lire le texte que le registre lui donne */
  let dansLesDonnees = null; const lireLigne = async () => { dansLesDonnees = await A.p.evaluate((n) => nxAvoirs().some((a) => a.num === n), AV1); await A.p.evaluate((n) => { const L = nxAvoirs(); if (!L.some((a) => a.num === n)) { window.__faux = { id: 'av-lecture', num: n, facNum: 'x', date: todayISO(), montant: 1, cli: {} }; L.push(window.__faux); } }, AV1); const t = await ligneDocs(A, AV1); await A.p.evaluate(() => { const L = nxAvoirs(), i = L.indexOf(window.__faux); if (i >= 0) L.splice(i, 1); }); return t; };
  const o = await A.p.evaluate(() => nxEmisSansPdf()), l = await lireLigne();
  r('AN13 — avoir demandé d\'ici, réponse perdue, ancien serveur : le registre ne dit plus « émise sur un autre appareil », il dit quoi faire', S.docs.length === 2 && !S.docs[1].fichiers_hash && l.includes('PDF pas encore sur le serveur (réponse perdue : refais le même avoir sur cet appareil, il reprendra celui-ci)') && !/autre appareil/.test(l), { o, l, dansLesDonnees });
  await avoir(A, F1); await fermerPdf(A); const o2 = await A.p.evaluate(() => nxEmisSansPdf()), l2 = await ligneDocs(A, AV1); r('AN13 — même formulaire : le même avoir est repris avec son PDF, plus de ligne', S.docs.length === 2 && complet(S.docs[1]) && !o2[AV1] && l2.includes(AV1) && !/PDF pas encore/.test(l2), { o2, l2 });
  const T = await O('tel', { S, tel: true }); S.docs[1].fichiers_hash = null; await T.p.evaluate(() => nxEmisRapprocher()); await calme(S, T); const o3 = await T.p.evaluate(() => nxEmisSansPdf()); r('AN13 — témoin : sur l\'AUTRE appareil, le même avoir sans PDF reste « émise sur un autre appareil »', o3[AV1] === 'ailleurs', o3);
});

/* ================= AN14 — PDF ou XML impossible à fabriquer avant l'appel ================= */
for (const [cas, q] of [['PDF', 'contrat'], ['XML', 'contrat'], ['PDF', 'avoir'], ['XML', 'avoir']]) essai(14, `AN14 — ${cas}, ${q}`, async (O) => {
  const A = await O('pc'), S = A.S, av = q === 'avoir', num = av ? AV1 : F1; if (av) { await facturer(A, 'contrat'); await fermerPdf(A); } const n0 = S.demandes.length; S.fichiers.pc = 'reseau';
  /* la fabrication échoue une fois : celle d'avant l'appel */
  await A.p.evaluate(([c, v]) => { const k = c === 'XML' ? 'nxEinvXMLOf' : v ? 'docTop' : 'ctrPeriodLbl', f = window[k]; window[k] = function () { window[k] = f; throw new Error('panne provoquée'); }; if (c === 'PDF') { const el = document.getElementById('devisDoc'); el.innerHTML = ''; } }, [cas, av]);
  if (cas === 'PDF' && av) await A.p.evaluate(() => { const g = window.nxPrintAvoir; window.nxPrintAvoir = function () { window.nxPrintAvoir = g; throw new Error('panne provoquée'); }; });
  A.dialogues.length = 0; if (av) await avoir(A, F1); else await facturer(A, q); await fermerPdf(A); const L = S.demandes.slice(n0).map((x) => x.nom), f = (await FIC(A))[num] || {}, b = await bandeau(A);
  r(`AN14 — ${q}, ${cas} impossible à fabriquer avant l'appel : émis quand même, par le chemin en deux appels, avec son alerte tant que le dépôt échoue`, S.docs.filter((d) => d.num === num).length === 1 && j(L.slice(0, 2)) === j(['cp_emettre_document', 'cp_document_fichiers']) && !!f.aDeposer && f.html.length > 100 && !messages(A).some((x) => /NON émis/.test(x)) && b === num + ' : PDF pas encore sauvegardé sur le serveur', { L, f: { aDeposer: f.aDeposer, html: (f.html || '').length, xml: (f.xml || '').length }, b, m: messages(A) });
});

/* ================= AN15 — rien de provisoire sur l'appareil ================= */
for (const q of ['contrat', 'intervention', 'avoir']) essai(15, 'AN15 — ' + q, async (O) => {
  const A = await O('pc'), S = A.S, av = q === 'avoir'; if (av) { await facturer(A, 'contrat'); await fermerPdf(A); } const a0 = await appareilPropre(A), n0 = S.docs.length, vide = Object.assign({}, a0, PROPRE);
  let lacher; S.retenirEmission.pc = new Promise((x) => { lacher = x; }); S.perdreEmission.pc = true; if (av) { await A.p.evaluate((n) => nxavOpen(n), F1); await A.p.waitForTimeout(200); await clic(A, '#mAvoir button:has-text("Émettre")'); } else await SORTES[q](A); for (let i = 0; i < 60 && S.docs.length === n0; i++) await A.p.waitForTimeout(100);
  const pendant = await appareilPropre(A); r(`AN15 — ${q}, le serveur n'a pas encore répondu : rien n'a changé sur l'appareil, aucun numéro provisoire en mémoire, au stockage ni à l'impression`, S.docs.length === n0 + 1 && j(pendant) === j(vide), { pendant, vide });
  S.docs.pop(); S.seq = av ? { ['F|' + AN]: 1 } : {}; lacher(); await fini(A); S.retenirEmission.pc = null; S.perdreEmission.pc = false; if (av) await A.p.evaluate(() => closeModal('mAvoir'));
  const f0 = S.appel; S.appel = (...x) => (x[1] === 'rpc' && /^cp_emettre_document/.test(x[2]) ? Promise.resolve({ error: { message: 'erreur provoquée', code: 'XX000' }, status: 500 }) : f0(...x)); A.dialogues.length = 0; if (av) await avoir(A, F1); else await facturer(A, q); const apres = await appareilPropre(A), m = messages(A); S.appel = f0;
  r(`AN15 — ${q}, le serveur répond par une erreur : rien n'est resté sur l'appareil`, m.some((x) => /NON émis/.test(x)) && j(apres) === j(vide), { apres, vide, m: m.map((x) => x.slice(0, 80)) });
  if (av) { await A.p.evaluate(() => { closeModal('mAvoir'); const g = window.nxPrintAvoir; window.nxPrintAvoir = function () { window.nxPrintAvoir = g; throw new Error('panne provoquée'); }; }); S.appel = (...x) => (x[1] === 'rpc' && /^cp_emettre_document/.test(x[2]) ? Promise.resolve({ error: { message: 'erreur provoquée', code: 'XX000' }, status: 500 }) : f0(...x)); await avoir(A, F1); S.appel = f0; const b = await appareilPropre(A); r('AN15 — avoir, le dessin plante puis le serveur refuse : aucun avoir provisoire ne reste', j(b) === j(vide), b); }
});

/* ================= AN16 — démonstration ================= */
essai(16, 'AN16', async (O) => {
  const A = await O('pc', { reel: false }), S = A.S, T1 = 'TEST-F-' + AN + '-001', TA = 'TEST-AV-' + AN + '-001'; await facturer(A, 'contrat'); await fermerPdf(A); await avoir(A, T1); await fermerPdf(A); const F = await FIC(A), a = F[T1] || {}, b = F[TA] || {}, x = await A.p.evaluate((t) => { const q = nxCreateAvoir({ facNum: t, montant: 1, motif: 'x' }); return q && (q.err || q.av.num); }, T1);
  r('AN16 — démonstration : numéros TEST, aucun appel d\'émission, « DOCUMENT DE TEST » sur le PDF, aucun numéro provisoire', S.demandes.length === 0 && [a, b].every((f) => /DOCUMENT DE TEST/.test(f.html || '') && !/PROVISOIRE-[A-Z0-9]{8}/.test(f.html + f.xml) && !f.aDeposer) && a.html.includes(T1) && b.html.includes(TA), { appels: S.demandes.length, a: (a.html || '').length, b: (b.html || '').length, x });
});

await Promise.all([1, 2, 3].map(async () => { while (taches.length) await taches.shift()(); }));
await fermerNavigateur();
ecrireResultats('resAN.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
