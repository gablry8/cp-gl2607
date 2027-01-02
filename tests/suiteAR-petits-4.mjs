// Suite AR — PETITS-4 (02/01/2027) : six petits lots (docs/PETITS4-COMPTE-RENDU.md). Le numéro est celui du lot.
//  AR1 : un écran s'ouvre en haut ; une liste quittée par une ligne se retrouve au même endroit. AR2 : avoir partiel, dates, mention de franchise, taux horaires.
//  AR3 : client renommé. AR4 : mot de passe oublié (serveur d'authentification simulé). AR5 : lecture de plaque (nxParseOCR).
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Horloge tirée de REF (jamais la vraie date). PC 1300 px et iPhone 390 × 664. Données fictives. Aucun réseau.
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import { serveurCommun, appareil, calme, lire, jsonb, fermerNavigateur } from './banc-appareils.mjs';
const G = 'Petits lots (PETITS-4)', j = (o) => JSON.stringify(o), HEURE = 3600000;
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AR_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AR_PARTIES=1,3
const plat = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim(), copie = (o) => JSON.parse(j(o));
const jour = (n) => new Date(Date.parse(REF.jour + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), frDate = (iso) => iso.split('-').reverse().join('/');
const LOCAUX = { mode: 'locaux', date: REF.jour, preuve: { type: 'papier', ref: 'devis signé' }, urgence: false, remise: { type: 'papier', date: REF.jour, pieces: ['contrat'], accuseSigne: true } };
const FORMATS = [['PC', false], ['iPhone', true]];

/* ---------- données de départ, fabriquées une fois par l'appli elle-même ---------- */
const K = await (async () => {
  const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge }); await A.p.evaluate(SEED);
  const k = await A.p.evaluate((LOCAUX) => {
    const pose = JSON.parse(JSON.stringify(DEVIS.find((x) => x.lots[0].module === 'pac').lots[0])), d = NXD2.newDevis('pac', {}); pose.id = 'lot-pose'; d.lots = [pose];
    Object.assign(d, { id: 'dv-modele', num: 'DV-modele', cNom: 'Client Modèle', cTel: '', cMail: 'client@exemple.invalid', cType: 'Professionnel', cAdr: '3 rue Fictive', cVille: '60000 Beauvais', statut: 'envoye', sentAt: Date.now(), conclusion: LOCAUX }); NXD2.derive(d);
    DEVIS = []; save(LS.devis, DEVIS); CTR = []; save('cp2_contrats', CTR); DEP = []; save(LS.dep, DEP); LOC = []; save('cp2_loc', LOC); CLIENTS = []; save(LS.clients, CLIENTS); FLU = []; save('cp2_fluides', FLU); EQUIP = []; save('cp2_equip', EQUIP);
    Object.assign(P.entreprise, { nom: 'Froid Essai (fictif)', nomEntrepreneur: '', siret: '12345678900012', adresse: "1 rue de l'Exemple", cp: '60000', ville: 'Beauvais', tel: 'tel-fictif', natureChantier: 'S', assurance: 'Assureur fictif', assuranceZone: 'France', mediateur: 'Médiateur fictif' }); const ov = load(LS.over, {}); ov.entreprise = Object.assign({}, P.entreprise); save(LS.over, ov);
    const dep = { id: 'dep-modele', num: 'I-1', created: Date.now(), cNom: 'Garage Récent', cTel: '', cMail: 'garage@exemple.invalid', cType: 'Professionnel', cAdr: '5 Rue de la Gare', cVille: '60600 Clermont', cSiren: '', date: todayISO(), statut: 'brouillon', facNum: '', itype: 'dep', mode: 'forfaitH', heures: 2, rateChoice: String(P.dep.taux), rateCustom: P.dep.taux, zone: '0-10 km', maj: '0', pieces: [], desc: 'Dépannage', notes: '' };
    return { data: cpLocalData(), devis: d, dep };
  }, LOCAUX); await A.ctx.close(); return k;
})();
const devis = (id, nom, o) => Object.assign(copie(K.devis), { id, num: 'DV-' + id, cNom: nom }, o || {});
const dep = (id, nom, o) => Object.assign(copie(K.dep), { id, cNom: nom }, o || {});
const client = (id, nom, o) => Object.assign({ id, nom, tel: '', mail: '', type: 'Particulier', adr: '', ville: '', notes: '', siren: '' }, o || {});
const contrat = (o) => Object.assign({ id: 'ctr-1', clientNom: 'Mme Contrat', type: 'Climatisation', prix: 180, visites: 1, prochaineVisite: jour(200), actif: true, facs: [], conclusion: LOCAUX }, o);
const location = (o) => Object.assign({ id: 'loc-1', num: 'L-' + REF.an + '-001', created: Date.parse(REF.horloge), statut: 'encours', cNom: 'Atelier Loué', cTel: '', cMail: 'loue@exemple.invalid', cType: 'Professionnel', cAdr: '', cVille: '', dateDebut: jour(-20), dateFin: jour(20), items: [], livraison: 640, reprise: 0, nettoyage: 0, caution: 0 }, o);

/* o : tel, horloge, S (serveur déjà ouvert), change (fonction sur les données), local (clés de l'appareil seulement) */
async function ouvrir(nom, o = {}) {
  const H = o.horloge || REF.horloge, V1 = new Date(Date.parse(H) - HEURE).toISOString(), donnees = copie(K.data); if (o.change) o.change(donnees);
  const S = o.S || serveurCommun(H); if (!S.etat) S.etat = { data: jsonb(donnees), updated_at: V1 };
  const local = Object.assign({}, donnees, { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees }, o.local || {});
  const avant = async (p) => { await p.addInitScript((L) => { if (!localStorage.getItem('__ar')) { localStorage.setItem('__ar', '1'); Object.entries(L).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }
    /* mails : l'appli clique un lien « mailto: » ; il est noté, rien ne s'ouvre */
    window.__mails = []; document.addEventListener('click', (e) => { const l = e.target && e.target.closest && e.target.closest('a[href^="mailto:"],a[href^="sms:"]'); if (l) { e.preventDefault(); window.__mails.push(decodeURIComponent(l.getAttribute('href'))); } }, true); }, local); };
  const A = await appareil(S, nom, { mobile: !!o.tel, connecte: true, horloge: H, attente: 1500, avant, contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : {}) });
  A.S = S; await calme(S, A); await pretes(A);
  return A;
}
/* toutes les couches chargées, et l'ouverture automatique de « Ma journée » passée */
const pretes = (A) => A.p.waitForFunction(() => typeof window.nxmsgCandidats === 'function' && typeof window.nxtrTournee === 'function' && window.nxd2 && window.nxd2.save._nxen && typeof window.nxavOpen === 'function' && window._curView === 'nx_journee', null, { timeout: 15000 });
async function clic(A, sel, max = 3000) { const l = A.p.locator(sel).locator('visible=true').first(); try { if (A.mobile) await l.tap({ timeout: max }); else await l.click({ timeout: max }); return ''; } catch (e) { return 'clic impossible (' + sel + ') : ' + String(e.message).split('\n')[0]; } }
const mails = (A) => A.p.evaluate(() => window.__mails.splice(0));
const pause = (A, ms) => A.p.waitForTimeout(ms);

const essais = [], auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (n, nom, f) => { if (!PARTIES.length || PARTIES.includes(String(n))) essais.push(async () => { const L = [];
  try { await auPlus(f(async (dev, o) => { const A = await (o && o.ouvrir || ouvrir)(dev, o); L.push(A); return A; }), 120000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 500)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); }); };

/* ================= AR1 — UN ÉCRAN S'OUVRE EN HAUT ================= */
const NB = 60, PLEIN = (D) => { const N = (i) => String(i).padStart(2, '0');
  D.cp2_clients = Array.from({ length: NB }, (_, i) => client('c' + i, 'Client ' + N(i), { type: 'Professionnel', ville: '60000 Beauvais' }));
  D.cp2_devis = Array.from({ length: NB }, (_, i) => devis('d' + i, 'Client ' + N(i % 3 ? i : 0), { statut: i % 4 ? 'accepte' : 'envoye', created: Date.parse(REF.horloge) - i * 60000, sentAt: Date.parse(REF.horloge) - 10 * 86400000 }));
  D[CLE_DEP] = Array.from({ length: NB }, (_, i) => dep('i' + i, 'Client ' + N(i % 3 ? i : 0), { created: Date.parse(REF.horloge) - i * 60000 })); };
const CLE_DEP = Object.keys(K.data).find((x) => /^cp2_dep(s|annages)?$/.test(x)), CLE_LOC = Object.keys(K.data).find((x) => /^cp2_loc/.test(x));
const Y = (A) => A.p.evaluate(() => Math.round(Math.max(window.scrollY || 0, document.body.scrollTop || 0)));
const descendre = (A, y) => A.p.evaluate((y) => { const v = y == null ? 1e6 : y; window.scrollTo(0, v); document.body.scrollTop = v; return Math.round(Math.max(window.scrollY || 0, document.body.scrollTop || 0)); }, y == null ? null : y);
const pres = (a, b) => Math.abs(a - b) <= 2;
/* va à l'écran v par l'appli, comme un bouton */
const va = async (A, v) => { await A.p.evaluate((x) => go(x), v); await pause(A, 200); };
/* par le menu, au doigt ou à la souris */
const parMenu = async (A, v) => { if (A.mobile) { await clic(A, '#nxNavToggle'); await pause(A, 300); } await A.p.evaluate((x) => { const a = document.querySelector('#nav a[data-v="' + x + '"]'), s = a.closest('.nx-nav-section'); if (s && !s.classList.contains('open')) s.querySelector(':scope > .nx-nav-toggle').click(); }, v); await pause(A, 300); const e = await clic(A, `#nav a[data-v="${v}"]`); await pause(A, 300); return e; };
for (const [F, tel] of FORMATS) {
  essai(1, 'AR1a — ' + F, async (O) => { const N = `AR1a — ${F} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: PLEIN });
    const vues = await A.p.evaluate(() => [...new Set([...document.querySelectorAll('#nav a[data-v]')].map((a) => a.dataset.v).filter((v) => v !== 'wizard' && v !== 'nx_scan'))]);
    const L = [], M = []; for (const v of vues) { await va(A, v === 'params' ? 'dash' : 'params'); const d = await descendre(A); if (d < 200) M.push('fond ' + d); await va(A, v); const y = await Y(A); if (y) L.push(v + ' : ' + y); }
    r(N + 'du bas des Paramètres, chaque écran du menu s\'ouvre en haut (' + vues.length + ' écrans)', vues.length >= 28 && !L.length && !M.length, { n: vues.length, L, M });
    const C = []; for (const v of ['dash', 'nx_docs']) { await va(A, 'params'); const d = await descendre(A); const e = await parMenu(A, v), y = await Y(A); C.push([v, d > 200, e, y, await A.p.evaluate(() => window._curView)]); } r(N + 'par le menu : Tableau de bord et Registre en haut', C.every((x) => x[1] && !x[2] && x[3] === 0 && x[4] === x[0]), C);
    /* même écran rouvert ou redessiné */
    const R = []; for (const v of vues) { await va(A, v); const d = await descendre(A), t0 = await A.p.evaluate(() => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)); await va(A, v); const y = await Y(A), t1 = await A.p.evaluate(() => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)); if (!pres(y, d + Math.min(0, t1 - t0))) R.push([v, d, y, t0, t1]); }
    r(N + 'le même écran rouvert ne bouge pas', !R.length, R);
    await va(A, 'tous'); await descendre(A, 700); await A.p.evaluate(() => renderList()); await pause(A, 100); const y1 = await Y(A); await va(A, 'dash'); await descendre(A, 300); await A.p.evaluate(() => renderDash()); await pause(A, 100); const y2 = await Y(A); r(N + 'le même écran redessiné ne bouge pas', y1 === 700 && y2 === 300, [y1, y2]); });
  essai(1, 'AR1b — ' + F, async (O) => { const N = `AR1b — ${F} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: PLEIN }), vue = () => A.p.evaluate(() => window._curView);
    /* ouvre la ligne n° n de la liste d'un vrai clic : l'écran est d'abord descendu jusqu'à elle */
    const ligne = async (sel, n) => { const l = A.p.locator(sel).nth(n); await l.scrollIntoViewIfNeeded(); await pause(A, 100); const y = await Y(A); if (A.mobile) await l.tap(); else await l.click(); await pause(A, 300); return y; };
    const T = {};
    await va(A, 'tous'); T.y = await ligne('#v-list.active button[onclick^="openDevis"]', 40); T.v = await vue(); T.h = await Y(A); await descendre(A, 200); T.e = await clic(A, '#v-nx_devis2 button[onclick="nxd2.close()"]'); await pause(A, 300); T.r = await Y(A); T.f = await vue();
    r(N + 'liste des devis : le devis s\'ouvre en haut, « Fermer » revient à la même ligne', T.y > 300 && T.v === 'nx_devis2' && T.h === 0 && !T.e && T.f === 'tous' && pres(T.r, T.y), T);
    const I = {}; await va(A, 'dep'); I.y = await ligne('#depTable button[onclick^="openDep"]', 40); I.v = await vue(); I.h = await Y(A); I.e = await clic(A, '#v-depform button:has-text("‹ Retour")'); await pause(A, 300); I.r = await Y(A); I.f = await vue();
    r(N + 'interventions : la fiche s\'ouvre en haut, « Retour » revient à la même ligne', I.y > 300 && I.v === 'depform' && I.h === 0 && !I.e && I.f === 'dep' && pres(I.r, I.y), I);
    /* clients → fiche → devis → fiche → clients */
    const C = {}; await va(A, 'clients'); C.y = await ligne('#clientTable td[onclick^="openClient360"]', 45); C.v = await vue(); C.h = await Y(A); C.e = await clic(A, '#c360 button:has-text("‹ Clients")'); await pause(A, 300); C.r = await Y(A);
    r(N + 'clients : la fiche s\'ouvre en haut, « ‹ Clients » revient à la même ligne', C.y > 300 && C.v === 'client360' && C.h === 0 && !C.e && pres(C.r, C.y), C);
    const Z = {}; await va(A, 'dash'); await va(A, 'clients'); Z.y = await descendre(A, 400); await A.p.evaluate(() => openClient360('c0')); await pause(A, 200); Z.fy = await ligne('#c360 [onclick^="openDevis"]', 12); Z.v = await vue(); await A.p.evaluate(() => openClient360(window._cliId)); await pause(A, 200); Z.fr = await Y(A); await va(A, 'clients'); Z.r = await Y(A);
    r(N + 'clients, fiche, devis, puis retour par la fiche : chacun à sa place', Z.y === 400 && Z.fy > 300 && Z.v === 'nx_devis2' && pres(Z.fr, Z.fy) && Z.r === 400, Z);
    /* depuis chaque écran qui a des lignes : aller dans un devis et revenir */
    const X = []; for (const v of ['dash', 'plan', 'nx_docs', 'nx_journee', 'nx_tasks', 'nx_obj', 'relances', 'accepte', 'recettes']) { await va(A, v); const m = await descendre(A), y = await descendre(A, Math.round(m * 0.7)); await A.p.evaluate(() => openDevis('d7')); await pause(A, 150); const h = await Y(A); await va(A, v); await pause(A, 300); const z = await Y(A); if (h || !pres(z, y)) X.push([v, y, h, z]); }
    r(N + 'tableau de bord, planning, registre, Ma journée, À faire, Objectifs, relances, acceptés, recettes : même règle', !X.length, X);
    /* ce qui ne doit PAS être remis en place */
    const P = {}; await va(A, 'tous'); await descendre(A, 500); await A.p.evaluate(() => openDevis('d7')); await pause(A, 150); await va(A, 'dash'); await va(A, 'tous'); P.detour = await Y(A); await descendre(A, 500); await A.p.evaluate(() => { nxd2.newDevis(); }); await clic(A, '#nxd2Choose [onclick*="nxd2.pick"]'); await pause(A, 200); P.v = await vue(); await va(A, 'tous'); P.neuf = await Y(A);
    await va(A, 'params'); await descendre(A, 500); await A.p.evaluate(() => openDevis('d7')); await pause(A, 150); await va(A, 'params'); P.params = await Y(A); await va(A, 'tous'); await descendre(A, 500); await A.p.evaluate(() => openDevis('d7')); await descendre(A, 300); await A.p.evaluate(() => openDevis('d9')); await pause(A, 150); P.autre = await Y(A);
    P.memoire = await A.p.evaluate(() => [localStorage, sessionStorage].flatMap((s) => Object.keys(s)).filter((k) => /defil|position|ecran/i.test(k)));
    r(N + 'détour par un autre écran, devis neuf, Paramètres, autre devis : en haut ; rien n\'est enregistré sur l\'appareil', P.detour === 0 && P.v === 'nx_devis2' && P.neuf === 0 && P.params === 0 && P.autre === 0 && !P.memoire.length, P); });
  essai(1, 'AR1c — ' + F, async (O) => { const N = `AR1c — ${F} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: PLEIN });
    const visible = (sel) => A.p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0 ? Math.round(b.top) : 'hors écran ' + Math.round(b.top); }, sel);
    await va(A, 'params'); await descendre(A); await A.p.evaluate(() => nxrcOuvrir('sav')); await pause(A, 1200); const s = await visible('#nxrt'); r(N + '« Retour SAV » s\'ouvre toujours sur son bloc', typeof s === 'number' && await Y(A) > 100, s);
    await va(A, 'params'); await descendre(A); await A.p.evaluate(() => nxrcOuvrir('fluides')); await pause(A, 1200); const f = await visible('#nxfb'); r(N + 'raccourci « Déclaration des fluides » : sur son bloc', typeof f === 'number', f);
    await va(A, 'nx_obj'); await A.p.evaluate(() => nxobjVoir('nxo_afaire')); await pause(A, 900); const o = await visible('#nxo_afaire'); r(N + 'Objectifs : « voir » va toujours au bon endroit', typeof o === 'number', o);
    await A.p.evaluate(() => openDevis('d7')); await pause(A, 200); await descendre(A, 300); await A.p.evaluate(() => nxd2.alertes()); await pause(A, 1200); const a = await visible('#nxd2Sante'); r(N + 'alertes d\'un devis : toujours sur « Santé du devis »', typeof a === 'number' && await Y(A) > 0, a);
    /* onglets d'un devis */
    const T = []; for (const t of ['client', 'recap', 'lots', 'recap']) { const d = await descendre(A, 250); const e = await clic(A, `#nxd2Tabs button[onclick*="'${t}'"]`); await pause(A, 200); T.push([t, d > 50, e, await Y(A)]); } r(N + 'changer d\'onglet dans un devis remonte en haut', T.every((x) => x[1] && !x[2] && x[3] === 0), T);
    /* mise à jour reçue d'un autre appareil : la page se recharge et revient au même endroit */
    for (const v of ['tous', 'clients']) { await va(A, 'dash'); await va(A, v); await descendre(A, 600); await Promise.all([A.p.waitForEvent('load', { timeout: 15000 }), A.p.evaluate(() => { setTimeout(() => cpReload(), 50); })]); await A.p.waitForFunction((v) => window._curView === v, v, { timeout: 15000 }); await pause(A, 2600); const y = await Y(A); r(N + `mise à jour reçue d'un autre appareil : « ${v} » revient au même endroit`, pres(y, 600) && await A.p.evaluate(() => window._curView) === v, y); } });
}

/* ================= AR2 — TEXTES ET AFFICHAGE ================= */
const FAC = (n) => 'F-' + REF.an + '-00' + n, AN = { [REF.an]: 'art. 293 B du CGI', 2027: 'art. L. 233-3 du CIBS' }, H26 = '2026-11-16T10:00:00', H27 = '2027-02-15T10:00:00';
const TEXTES = (D) => {
  D.cp2_clients = [client('c1', 'Atelier Loué', { type: 'Professionnel', mail: 'loue@exemple.invalid' })];
  D.cp2_devis = [devis('v1', 'Atelier Loué', { statut: 'accepte', acceptedAt: Date.parse(REF.horloge), facAcompte: { num: FAC(1), date: jour(-12), montant: 300, payeLe: jour(-9), mode: 'Virement' } }), devis('v2', 'Atelier Loué', { statut: 'envoye' })];
  D[CLE_DEP] = [dep('p1', 'Atelier Loué', { date: jour(-6), facNum: FAC(2), facDate: jour(-5), statut: 'facturee' }), dep('p2', 'Atelier Loué', { date: '' }), dep('p3', 'Atelier Loué', { date: jour(-2) })];
  const M = [{ ref: 'Mobile 34 000', qte: 1, tarif: 180 }];
  D[CLE_LOC] = [location({ id: 'l1', num: 'L-1', items: M }), location({ id: 'l2', num: 'L-2', dateDebut: '', dateFin: '' }), location({ id: 'l3', num: 'L-3', dateFin: '' })]; };
for (const [F, tel] of FORMATS) essai(2, 'AR2a — ' + F, async (O) => { const N = `AR2a — ${F} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: TEXTES });
  const etat = () => A.p.evaluate(() => { const b = (s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().height > 0; }; return { caseVisible: b('#avLibL'), montant: b('#avMontL') }; });
  await A.p.evaluate((n) => nxavOpen(n), FAC(2)); await pause(A, 200); const t = await etat(); await A.p.selectOption('#avType', 'partiel'); const q = await etat(); await A.p.selectOption('#avType', 'total'); const u = await etat();
  r(N + 'avoir partiel : la case « Refaire ensuite une facture corrigée » est cachée ; total : elle revient', t.caseVisible && !t.montant && !q.caseVisible && q.montant && u.caseVisible && !u.montant, { t, q, u });
  await A.p.selectOption('#avType', 'partiel'); await A.p.fill('#avMont', '10'); A.p.on('dialog', () => {}); await A.p.evaluate(() => { window.confirm = () => true; }); await clic(A, '#mAvoir button[onclick="nxavValider()"]'); await pause(A, 500);
  const av = await A.p.evaluate((n) => { const a = (window.nxAvoirs() || [])[0], d = DEP.find((x) => x.id === 'p1'); return { m: a && a.montant, libere: !!(a && a.libere), fac: d.facNum === n }; }, FAC(2)); r(N + 'l\'avoir partiel fait la même chose qu\'avant : montant saisi, facture gardée', av.m === 10 && !av.libere && av.fac, av); });
essai(2, 'AR2b', async (O) => { const N = 'AR2b — ', A = await O('pc', { change: TEXTES });
  const mail = async (id) => { await A.p.evaluate((i) => mailLoc(i), id); return (await mails(A)).join('|'); }, ENVERS = /\d{4}-\d{2}-\d{2}/;
  const a = await mail('l1'), b = await mail('l2'), c = await mail('l3');
  r(N + 'mail de location : dates écrites jour/mois/année', a.includes(`Période : du ${frDate(jour(-20))} au ${frDate(jour(20))} (`) && !ENVERS.test(a), a);
  r(N + 'mail de location sans dates, ou sans fin : pas de texte bancal', /\nDurée : \d+ semaine/.test(b) && !/Période|—\s*au|du —|undefined/.test(b) && c.includes(`Période : à partir du ${frDate(jour(-20))} (`), { b, c });
  await A.p.evaluate(() => openClient360('c1')); await pause(A, 200); const T = await A.p.evaluate(() => [...document.querySelectorAll('#c360 .recap-line .sub2')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  r(N + 'fiche complète : interventions et locations, dates dans le bon sens, rien de bancal sans date', T.some((x) => x.startsWith(frDate(jour(-6)) + ' · ' + FAC(2))) && T.includes('non facturée') && T.includes(`${frDate(jour(-2))} · non facturée`) && T.some((x) => x.startsWith(`du ${frDate(jour(-20))} au ${frDate(jour(20))} · `)) && T.some((x) => x.startsWith(`à partir du ${frDate(jour(-20))} · `)) && !T.some((x) => ENVERS.test(x) || /^(·|→)/.test(x)), T);
  await A.p.evaluate(() => { openDevis('v1'); nxd2.tab('recap'); }); await pause(A, 300); const f = await A.p.evaluate(() => (document.getElementById('fBloc') || {}).textContent || ''); r(N + '« Facturation du chantier » : payée le …', f.includes('payée le ' + frDate(jour(-9)) + ' (Virement)') && !ENVERS.test(f), f.slice(0, 300));
  const k = await A.p.evaluate((M) => { const vus = []; window.confirm = (x) => { vus.push(x); return false; }; go('loc'); openLoc('l1'); curLoc.id = 'neuve'; curLoc.num = ''; curLoc.cNom = 'Autre Client'; curLoc.dateDebut = M[0]; curLoc.dateFin = M[1]; fillLocForm(); saveLoc(); return vus; }, [jour(1), jour(8)]).catch((e) => [String(e.message).split('\n')[0]]);
  r(N + 'location en conflit : dates dans le bon sens', k.length === 1 && k[0].includes(`L-1 — Atelier Loué (du ${frDate(jour(-20))} au ${frDate(jour(20))})`) && !ENVERS.test(k[0]), k); });
/* mention de franchise : même règle que les documents (next-einvoice.js), à la date du document */
for (const [an, H] of [[2026, H26], [2027, H27]]) for (const tva of [false, true]) essai(2, `AR2c — ${an}${tva ? ', à la TVA' : ''}`, async (O) => { const N = `AR2c — ${an}${tva ? ', entreprise à la TVA' : ''} : `;
  const A = await O('pc', { horloge: H, change: (D) => { TEXTES(D); const d = (n) => new Date(Date.parse(H) + n * 86400000).toISOString().slice(0, 10); D[CLE_LOC][0].dateDebut = d(-20); D[CLE_LOC][0].dateFin = d(20); D[CLE_LOC].push(location({ id: 'l9', num: 'L-9', items: D[CLE_LOC][0].items, fac: { num: FAC(3), date: '2026-10-05', montant: 720, payeLe: null, mode: '' } })); D[CLE_DEP][0].facDate = '2026-10-05'; if (tva) D.cp2_params_over = Object.assign({}, D.cp2_params_over, { regimeTVA: 'assujetti' }); } });
  const M = an === 2027 ? 'TVA non applicable, art. L. 233-3 du CIBS' : 'TVA non applicable, art. 293 B du CGI', M26 = 'TVA non applicable, art. 293 B du CGI';
  const regime = await A.p.evaluate(() => P.regimeTVA); if (tva && regime !== 'assujetti') r(N + 'mise en place : entreprise à la TVA', false, regime);
  await A.p.evaluate(() => mailLoc('l1')); const l = (await mails(A)).join('|'); await A.p.evaluate(() => { openDevis('v2'); mailDevis(); }); const d = (await mails(A)).join('|');
  const E = await A.p.evaluate(() => { const T = (s) => ((document.querySelector(s) || {}).textContent || '').replace(/\s+/g, ' '); const o = {}; openDevis('v2'); nxd2.tab('recap'); o.devis = T('#v-nx_devis2'); openDep('p3'); o.dep = T('#dp_recap'); openDep('p1'); o.depFac = T('#dp_recap'); openLoc('l1'); o.loc = T('#locRecap'); openLoc('l9'); o.locFac = T('#locRecap'); return o; });
  if (!tva) {
    r(N + 'mail de location : la mention est celle du jour de l\'envoi', l.includes(' HT (' + M + ') · Caution'), l);
    r(N + 'mail du devis : inchangé, mention du jour', d.includes(' HT — ' + M + '.'), d);
    r(N + 'récapitulatif d\'un devis', E.devis.includes('TVA' + M.replace('TVA ', '')), E.devis.slice(E.devis.indexOf('Totaux'), E.devis.indexOf('Totaux') + 160));
    r(N + 'intervention non facturée : mention du jour ; déjà facturée en 2026 : celle de sa facture', E.dep.includes(M + '.') && E.depFac.includes(M26 + '.'), [E.dep.slice(-120), E.depFac.slice(-120)]);
    r(N + 'location non facturée : mention du jour ; déjà facturée en 2026 : celle de sa facture', E.loc.includes('TOTAL HT (' + M + ')') && E.locFac.includes('TOTAL HT (' + M26 + ')'), [E.loc.slice(-160), E.locFac.slice(-160)]);
  } else {
    r(N + 'mail de location : « TVA en sus », aucune mention de franchise', l.includes(' HT (TVA en sus, voir facture) · Caution') && !/non applicable/.test(l), l);
    r(N + 'mail du devis : « TVA en sus », aucune mention de franchise', d.includes(' HT — TVA en sus selon le taux du devis') && !/non applicable/.test(d), d);
    r(N + 'récapitulatif d\'un devis : aucune mention de franchise', !/non applicable/.test(E.devis), '');
  } });
essai(2, 'AR2d', async (O) => { const N = 'AR2d — '; const lire1 = (A) => A.p.evaluate(() => { go('params'); const n = document.getElementById('pg_taux').closest('label').querySelector('.note-inline').textContent; openDevis('v2'); nxd2.tab('recap'); return { n, rates: [...new Set(P.rates)], def: P.defaultRate }; });
  const R = []; for (const def of [null, 45, 60, 75]) { const A = await O('pc', { change: (D) => { TEXTES(D); if (def) D.cp2_params_over = Object.assign({}, D.cp2_params_over, { defaultRate: def }); } }); R.push(Object.assign(await lire1(A), { voulu: def })); }
  const bon = (x) => x.n === `pré-sélectionné (${x.rates.length > 1 ? x.rates.slice(0, -1).join(', ') + ' et ' + x.rates.slice(-1) : x.rates[0]} dispo au choix sur le devis)` && new Set(x.n.match(/\d+/g)).size === x.n.match(/\d+/g).length && x.rates.includes(x.def);
  r(N + 'taux horaire par défaut : l\'aide écrit les vrais taux du devis, sans doublon', R.every(bon) && R.some((x) => x.def === 60), R); });

/*__SUITE__*/
await Promise.all([1, 2, 3].map(async () => { while (essais.length) await essais.shift()(); }));
await fermerNavigateur();
ecrireResultats('resAR.json', RES);
[...RES].sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
