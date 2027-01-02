// Suite AR — PETITS-4 (02/01/2027) : six petits lots (docs/PETITS4-COMPTE-RENDU.md). Le numéro est celui du lot.
//  AR1 : un écran s'ouvre en haut ; une liste quittée par une ligne se retrouve au même endroit. AR2 : avoir partiel, dates, mention de franchise, taux horaires.
//  AR3 : client renommé. AR4 : mot de passe oublié (serveur d'authentification simulé). AR5 : lecture de plaque (nxParseOCR).
// Banc : tests/banc-appareils.mjs (vrai démarrage de l'appli, serveur commun simulé). Horloge tirée de REF (jamais la vraie date). PC 1300 px et iPhone 390 × 664. Données fictives. Aucun réseau.
import { rec, RES, REF, SEED, getBrowser, closeBrowser } from './lib.mjs';
import { ecrireResultats } from './env.mjs';
import { serveurCommun, appareil, calme, lire, couper, retablir, jsonb, fermerNavigateur } from './banc-appareils.mjs';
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
  A.S = S; await calme(S, A); await pretes(A, !o.S);
  return A;
}
/* toutes les couches chargées, et l'ouverture automatique de « Ma journée » passée */
const pretes = (A, journee) => A.p.waitForFunction((journee) => typeof window.nxmsgCandidats === 'function' && typeof window.nxtrTournee === 'function' && window.nxd2 && window.nxd2.save._nxen && typeof window.nxavOpen === 'function' && (!journee || window._curView === 'nx_journee'), journee !== false, { timeout: 15000 });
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

/* ================= AR3 — CLIENT RENOMMÉ ================= */
const V = 'Mme Ancien Nom', N2 = 'Mme Nouveau Nom', AUTRE = 'Autre Client', H = Date.parse(REF.horloge), fac = (n, j0, m, o) => Object.assign({ num: FAC(n), date: jour(j0), montant: m, payeLe: null, mode: '' }, o || {});
const PARC = (D) => {
  D.cp2_clients = [client('c1', V, { type: 'Professionnel', tel: '0100000001', mail: 'ancien@exemple.invalid', adr: '7 rue du Lien', ville: '60000 Beauvais', siren: '123456789', lastZone: '10-20 km', notes: 'note' }), client('c2', AUTRE, { tel: '0100000002' })];
  const d = (id, statut, o) => devis(id, V, Object.assign({ statut, cMail: '', sentAt: null }, o));
  D.cp2_devis = [d('b1', 'brouillon'), d('b2', 'brouillon'), d('b3', 'brouillon', { sentAt: H }), d('en', 'envoye', { sentAt: H - 10 * 86400000 }), d('ac', 'accepte', { acceptedAt: H }), d('re', 'refuse', { sentAt: H }),
    d('fa', 'accepte', { acceptedAt: H, facSolde: fac(1, -9, 1200, { payeLe: jour(-4), mode: 'Virement' }) }), d('si', 'accepte', { acceptedAt: H, signature: { at: REF.horloge, nom: 'Signataire' } }), devis('a1', AUTRE, { statut: 'accepte', acceptedAt: H })];
  const P1 = [{ nom: 'Pièce', qte: 1, achat: 10, vente: 20 }];
  D[CLE_DEP] = [dep('p1', V, { date: jour(1), cTel: '', cMail: '', cAdr: '', cVille: '' }), dep('p2', V, { facNum: FAC(2), facDate: jour(-6), statut: 'facturee', pieces: P1 })];
  D[CLE_LOC] = [location({ id: 'l1', cNom: V, cMail: '', num: 'L-1' })];
  D.cp2_contrats = [contrat({ id: 'k1', clientNom: V, prochaineVisite: jour(5), facs: [fac(3, -8, 180, { annee: REF.annee - 1, payeLe: jour(-3), mode: 'Chèque' }), fac(4, -7, 180, { annee: REF.annee })] })];
  D.cp2_equip = [{ id: 'e1', client: V, type: 'Monosplit', marque: 'MarqueX', modele: 'M1', serie: 'S1', fluide: 'R32', charge: 1, datePose: jour(-700), garantie: 24 }];
  D.cp2_fluides = [{ id: 'f1', num: 'FI-1', client: V, date: jour(-5), nature: 'depannage', fluide: 'R32' }];
  D.cp2_avoirs = [{ id: 'av1', num: 'AV-' + REF.an + '-001', facNum: FAC(2), date: jour(-2), montant: 15, motif: 'Essai', cli: { nom: V, adr: '7 rue du Lien', ville: '60000 Beauvais', type: 'Professionnel' } }]; };
/* tout ce que l'appli retrouve d'un client, lu par les écrans et fonctions d'origine ; nom = le nom tapé ou écrit */
const portrait = (A, nom) => A.p.evaluate((nom) => { const T = (s) => ((document.querySelector(s) || {}).innerText || '').replace(/\s+/g, ' ').trim(), o = {}, V = (i) => document.getElementById(i).value;
  openClient360('c1'); o.fiche = T('#c360').split('Modifier')[1]; go('clients'); const l = [...document.querySelectorAll('#clientTable tbody tr')].find((x) => x.innerHTML.includes("'c1'")); o.ligne = [...l.cells].slice(1, 6).map((c) => c.innerText);
  go('dash'); o.meilleurs = [...document.querySelectorAll('#dashTop > div')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
  newDep('dep'); document.getElementById('dp_cNom').value = nom; autofillClientDep(); o.dep = ['dp_cTel', 'dp_cMail', 'dp_cAdr', 'dp_cVille', 'dp_zone'].map(V);
  newLoc(); document.getElementById('lc_nom').value = nom; autofillClientLoc(); o.loc = ['lc_tel', 'lc_mail', 'lc_adr', 'lc_ville'].map(V); closeModal('mLoc');
  const d = NXD2.newDevis('pac', { client: nom }); o.devis = [d.cTel, d.cMail, d.cAdr, d.cVille, d.cSiren, d.zone]; cur = null; curDep = null; go('fluides');
  o.coord = cpDetenteurCoord(nom); openFlu(null, { client: nom }); o.fluMachines = document.getElementById('fl_equip').options.length; closeModal('mFlu');
  o.sansContrat = hasCtrActif(nom); o.impayes = allImpayes().map((x) => [x.num, x.kind === 'ctr' ? x.mail : '', x.montant]); o.recettes = allRecettes().map((x) => [x.num, x.montant]);
  const C = nxmsgCandidats(); o.messages = C.veille.concat(C.entretien).map((x) => [x.cible, x.tel, x.mail]).sort(); o.avis = nxavisCandidats().length;
  o.factures = nxInvoices().map((i) => [i.num, i.cli && i.cli.nom, i.cli && i.cli.mail]); const E = planEvents(0).ev || []; o.plan = [0, 1].flatMap((w) => planEvents(w).ev).filter((e) => e.k === 'ctr:k1').map((e) => e.adr);
  go('contrats'); o.contrat = (() => { window.__mails.length = 0; mailEntretien('k1'); mailProposeCtr('e1'); return window.__mails.splice(0).map((x) => x.split('?')[0]); })(); return o; }, nom);
const renommer = (A, neuf, rep, id) => A.p.evaluate(async ({ neuf, rep, id }) => { const Q = []; window.confirm = (x) => { Q.push(x); return rep; }; window.alert = (x) => Q.push('ALERTE ' + x); go('clients'); editClient(id || 'c1'); document.getElementById('mc_nom').value = neuf; document.querySelector('#mClient button[onclick="saveClient()"]').click(); await new Promise((k) => setTimeout(k, 60)); return Q; }, { neuf, rep, id });
const noms = (A) => A.p.evaluate(() => { const L = (a, k) => a.map((x) => x.id + ':' + x[k]); return { devis: L(DEVIS, 'cNom'), dep: L(DEP, 'cNom'), loc: L(LOC, 'cNom'), ctr: L(CTR, 'clientNom'), eq: L(EQUIP, 'client'), flu: L(FLU, 'client'), fiche: CLIENTS.map((c) => [c.id, c.nom, c.anciensNoms]), registre: nxInvoices().map((i) => i.num + ':' + i.cli.nom), recettes: allRecettes().map((x) => x.num + ':' + x.client), avoirs: nxAvoirs().map((a) => a.cli.nom) }; });
const avecV = (L) => L.filter((x) => x.endsWith(':' + V)).map((x) => x.split(':')[0]).sort(), avecN = (L) => L.filter((x) => x.endsWith(':' + N2)).map((x) => x.split(':')[0]).sort();
const ecarts = (a, b) => Object.keys(a).filter((k) => j(a[k]) !== j(b[k])).map((k) => [k, a[k], b[k]]);
const memeNom = (o) => JSON.parse(j(o).split(N2).join(V));
for (const [F, tel] of FORMATS) essai(3, 'AR3a — ' + F, async (O) => { const N = `AR3a — ${F} : `, A = await O(tel ? 'tel' : 'pc', { tel, change: PARC }); await A.p.evaluate(() => { const E = P.entreprise; E.avisGoogle = 'https://exemple.invalid/avis'; });
  const av = await portrait(A, V), q = await renommer(A, N2, false), ap = await portrait(A, V), e = ecarts(av, memeNom(ap));
  r(N + 'mise en place : avant, tout est relié (fiche, devis, CA, contrats, machines, messages)', /Devis \/ Interv\. \/ Loc\.?.*8 \/ 2 \/ 1/i.test(av.fiche) && av.ligne[3] === '8' && av.dep[0] === '0100000001' && av.fluMachines === 2 && av.sansContrat && av.messages.length >= 1 && av.messages.every((x) => x[1] === '0100000001') && av.avis >= 1 && av.plan[0] && av.contrat.every((x) => /ancien/.test(x)), av);
  r(N + 'fiche renommée, « non » : l\'ancien nom retrouve exactement la même chose partout', !e.length, e);
  const nv = await portrait(A, N2), e2 = ecarts(av, memeNom(nv)); r(N + 'le nouveau nom aussi', !e2.length, e2);
  r(N + 'une ligne « Meilleurs clients » au nouveau nom', ap.meilleurs.filter((x) => x.startsWith(N2)).length === 1 && !ap.meilleurs.some((x) => x.startsWith(V)), ap.meilleurs);
  const n = await noms(A); r(N + 'la fiche garde l\'ancien nom ; « non » : aucun document réécrit', j(n.fiche[0]) === j(['c1', N2, [V]]) && avecV(n.devis).length === 8 && avecV(n.dep).length === 2 && avecV(n.ctr).length === 1 && avecV(n.eq).length === 1, n.fiche);
  r(N + 'une seule question, avec les nombres', q.length === 1 && /• 2 devis en brouillon\n• 1 intervention ni signée ni facturée\n• 1 contrat d'entretien\n• 1 machine\n/.test(q[0]) && /La facture d'un devis déjà accepté portera le nom écrit sur ce devis/.test(q[0]) && q[0].includes(V) && q[0].includes(N2), q); });
essai(3, 'AR3d', async (O) => { const N = 'AR3c/d — ', A = await O('pc', { change: PARC }), av = await portrait(A, V), a = await noms(A);
  await A.p.evaluate(() => { openDep('p1'); }); const q = await renommer(A, N2, true), n = await noms(A), ouvert = await A.p.evaluate(() => [curDep && curDep.cNom, document.getElementById('dp_cNom').value]);
  r(N + '« oui » : devis en brouillon, intervention ni signée ni facturée, contrat, machine au nouveau nom', q.length === 1 && j(avecN(n.devis)) === j(['b1', 'b2']) && j(avecN(n.dep)) === j(['p1']) && avecN(n.ctr).length === 1 && avecN(n.eq).length === 1, n);
  r(N + 'jamais réécrits : devis envoyé (même remis en brouillon), accepté, signé, facturé, refusé, intervention facturée, location, fiche fluide', j(avecV(n.devis)) === j(['ac', 'b3', 'en', 'fa', 're', 'si']) && j(avecV(n.dep)) === j(['p2']) && avecV(n.loc).length === 1 && avecV(n.flu).length === 1, n);
  r(N + 'factures (celles du contrat aussi), recettes et avoirs : le nom n\'a pas bougé', j(a.registre) === j(n.registre) && j(a.recettes) === j(n.recettes) && j(a.avoirs) === j(n.avoirs) && a.registre.length === 4, [a, n]);
  r(N + 'l\'intervention ouverte prend le nouveau nom', ouvert[0] === N2 && ouvert[1] === N2, ouvert);
  const ap = await portrait(A, V), e = ecarts(av, memeNom(ap)); r(N + 'après « oui », la fiche montre toujours tout', !e.length, e);
  const q2 = await renommer(A, N2 + ' ', true), q3 = await renommer(A, N2.toUpperCase(), true), q4 = await renommer(A, AUTRE + ' & Fils', true, 'c2'); const m = await noms(A);
  r(N + 'même nom, ou seules les majuscules changent : pas de question, pas d\'ancien nom ajouté', !q2.length && !q3.length && j(m.fiche[0][2]) === j([V]), [q2, q3, m.fiche]); r(N + 'rien à réécrire (devis accepté seulement) : pas de question', !q4.length && j(m.fiche[1][2]) === j([AUTRE]), q4);
  await renommer(A, 'Troisième Nom', false); await renommer(A, V, false); const z = await noms(A); r(N + 'noms successifs, puis retour au premier : liste sans doublon, sans le nom actuel', z.fiche[0][1] === V && z.fiche[0][2].length === 2 && new Set(z.fiche[0][2]).size === 2 && !z.fiche[0][2].includes(V), z.fiche[0]); });
essai(3, 'AR3b', async (O) => { const N = 'AR3b — ', A = await O('pc', { change: PARC }); await renommer(A, N2, false);
  const qui = () => A.p.evaluate((V) => { const t = (i) => { openClient360(i); return ((document.querySelector('#c360') || {}).innerText || '').replace(/\s+/g, ' ').match(/(\d+) \/ (\d+) \/ (\d+)/)?.[0]; }, c = ((n) => (CLIENTS.find((x) => x.tel === n) || {}).id); return { c1: t('c1'), c2: t('c2'), coord: cpDetenteurCoord(V).adr, n: CLIENTS.length }; }, V);
  const a = await qui(); await A.p.evaluate((V) => { CLIENTS = CLIENTS.concat([{ id: 'c3', nom: V, adr: '99 rue Neuve', ville: '', tel: '', mail: '', type: 'Particulier', notes: '' }]); save(LS.clients, CLIENTS); }, V); const b = await qui();
  r(N + 'une autre fiche porte aujourd\'hui cet ancien nom : c\'est elle', a.c1 === '8 / 2 / 1' && b.c1 === '0 / 0 / 0' && b.coord === '99 rue Neuve', [a, b]);
  const q = await renommer(A, 'Encore Autre', true, 'c3'); const c = await qui(), n = await noms(A); r(N + 'deux fiches ont porté le même ancien nom : aucun lien, aucune question, rien de réécrit', c.c1 === '0 / 0 / 0' && c.coord === '' && !q.length && avecV(n.devis).length === 8, [c, q]);
  /* une fiche qui n'a jamais été renommée n'a pas le champ, et un nom tapé autrement est toujours reconnu */
  const s = await A.p.evaluate((x) => { const c = CLIENTS.find((y) => y.id === 'c2'); openClient360('c2'); return { champ: 'anciensNoms' in c, t: document.querySelector('#c360').innerText.replace(/\s+/g, ' ').includes('1 / 0 / 0'), d: NXD2.newDevis('pac', { client: '  autre CLIENT ' }) }; }); r(N + 'ancienne fiche sans ce champ : comme avant', !s.champ && s.t && s.d.cTel === '0100000002' && s.d.cNom === '  autre CLIENT ', s);
  /* enregistrer sous l'ancien nom ne recrée pas une fiche ; « plus de messages » suit le client */
  const B = await O('pc2', { change: PARC }); await B.p.evaluate((V) => nxmsgExclure(V), V); await renommer(B, N2, true); const t = await B.p.evaluate((V) => { cpCompleterClient({ nom: V, tel: 'x', lastZone: '0-10 km' }); locUpsertClient({ cNom: V, cType: 'Professionnel', cTel: 't', cMail: '', cAdr: '', cVille: '' }); const C = nxmsgCandidats(); return { n: CLIENTS.length, nom: CLIENTS[0].nom, z: CLIENTS[0].lastZone, msg: C.veille.length + C.entretien.length }; }, V);
  r(N + 'enregistrer un document à l\'ancien nom ne recrée pas de fiche ; « plus de messages » suit le client renommé', t.n === 2 && t.nom === N2 && t.z === '0-10 km' && t.msg === 0, t); });
/* deux appareils : l'un renomme, l'autre ajoute un devis au même client (et touche la fiche), dans les deux ordres */
for (const ordre of ['renommage envoyé d\'abord', 'devis envoyé d\'abord']) for (const rep of [false, true]) essai(3, `AR3e — ${ordre}, ${rep ? 'oui' : 'non'}`, async (O) => { const N = `AR3e — ${ordre}, réponse « ${rep ? 'oui' : 'non'} » : `;
  const A = await O('pc', { change: PARC }), B = await O('tel', { tel: true, S: A.S, change: PARC }), S = A.S; await couper(S, B); await couper(S, A);
  await renommer(A, N2, rep); await B.p.evaluate((V) => { const d = NXD2.newDevis('pac', { client: V }); d.id = 'neuf'; d.zone = '0-10 km'; window.confirm = () => true; cur = d; go('nx_devis2'); nxd2.save(); go('clients'); }, V); await pause(B, 300);
  const fait = await B.p.evaluate(() => [DEVIS.some((d) => d.id === 'neuf'), CLIENTS[0].lastZone, CLIENTS[0].nom]);
  for (const X of ordre.startsWith('ren') ? [A, B, A] : [B, A, B]) { await retablir(S, X); for (let i = 0; i < 3; i++) { await calme(S, X); await lire(S, X, async () => { if (localStorage.getItem('cp2_dirty')) { clearTimeout(_pushT); await pushState(); } else await pullState(); }); await calme(S, X); } }
  const vu = async (X) => lire(S, X, () => { const c = CLIENTS.find((x) => x.id === 'c1'); openClient360('c1'); return { nom: c.nom, anc: c.anciensNoms, z: c.lastZone, n: CLIENTS.length, t: document.querySelector('#c360').innerText.replace(/\s+/g, ' ').match(/(\d+) \/ (\d+) \/ (\d+)/)[0], sale: !!localStorage.getItem('cp2_dirty') }; }); const a = await vu(A), b = await vu(B);
  r(N + 'les deux appareils ont le nouveau nom et les 9 devis, rien ne se perd', fait[0] && fait[1] === '0-10 km' && [a, b].every((x) => x.nom === N2 && j(x.anc) === j([V]) && x.z === '0-10 km' && x.n === 2 && x.t === '9 / 2 / 1' && !x.sale), { fait, a, b }); });

essai(3, 'AR3f', async (O) => { const N = 'AR3f — fusion d\'une fiche : ', A = await O('pc', {});
  const f = (b, l, x) => A.p.evaluate(([b, l, x]) => cpMerge(b && { cp2_clients: [b] }, { cp2_clients: [l] }, { cp2_clients: [x] }).cp2_clients[0], [b, l, x]), B = { id: 'c1', nom: 'A', tel: '1', ville: 'v' };
  const deux = await f(B, { ...B, nom: 'B', anciensNoms: ['A'] }, { ...B, nom: 'C', anciensNoms: ['A'] }); r(N + 'renommée des deux côtés : l\'appareil actuel gagne, les trois noms restent reliés', deux.nom === 'B' && j([...deux.anciensNoms].sort()) === j(['A', 'C']), deux);
  const ch = await f(B, { ...B, nom: 'B', anciensNoms: ['A'] }, { ...B, tel: '2', ville: '' }); r(N + 'nom changé ici, téléphone changé et ville vidée là-bas : les trois changements restent', ch.nom === 'B' && ch.tel === '2' && ch.ville === '' && j(ch.anciensNoms) === j(['A']), ch);
  const mm = await f(B, { ...B, tel: '3' }, { ...B, tel: '2' }); r(N + 'même champ changé des deux côtés : l\'appareil actuel gagne, comme avant ; pas de champ ajouté', mm.tel === '3' && !('anciensNoms' in mm), mm);
  const sb = await f(null, B, { ...B, nom: 'B', anciensNoms: ['A'] }), sc = await f(null, { ...B, nom: 'B', anciensNoms: ['A'] }, B); r(N + 'sans dernière version commune : le renommage reste, des deux côtés', sb.nom === 'B' && sc.nom === 'B' && j(sb.anciensNoms) === j(['A']) && j(sc.anciensNoms) === j(['A']), [sb, sc]); });

/* ================= AR4 — MOT DE PASSE OUBLIÉ ================= */
const NEUF = 'une phrase neuve et longue', CLE_LIEN = '__cpLienMdp', CLE_S = '__essai_session';
/* un appareil qui ouvre une adresse ; connecte : il était déjà connecté. Journal complet de la console gardé */
const arrive = (L) => async (dev, o) => { const S = o.S || serveurCommun(REF.horloge, { auth: {} }), V1 = new Date(Date.parse(REF.horloge) - HEURE).toISOString(); if (!S.etat) S.etat = { data: jsonb(K.data), updated_at: V1 };
  const A = await appareil(S, dev, { mobile: !!o.tel, connecte: !!o.connecte, horloge: REF.horloge, attente: 1500, adresse: typeof o.adresse === 'function' ? o.adresse(S, dev) : o.adresse || '', contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : {}),
    avant: async (p) => { L[dev] = []; p.on('console', (m) => L[dev].push(m.text())); if (o.coupe) S.coupe[dev] = true; await p.addInitScript((D) => { if (localStorage.getItem('__ar')) return; localStorage.setItem('__ar', '1'); Object.entries(D).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }, Object.assign({}, K.data, { cp2_sync: { lastRemote: V1 }, cp2_sync_base: K.data })); } });
  A.S = S; A.log = L[dev]; await A.p.waitForFunction(() => window.nxStore && nxStore.ready, null, { timeout: 15000 }); await pause(A, 500); return A; };
const vu4 = (A) => A.p.evaluate(([CLE_LIEN, CLE_S]) => { const on = (i) => { const e = document.getElementById(i); return !!(e && e.getClientRects().length); }, T = (i) => (document.getElementById(i) || {}).innerText || '';
  return { login: on('loginScreen'), mdp: on('logNouv1'), entree: on('logPass'), code: on('logCode'), fini: on('logContinuer'), sansCo: on('logSansCo'), oubli: on('logOubli'), msg: T('logMsg'), info: on('logInfo') ? T('logInfo') : '', texte: T('loginScreen'), sess: !!window.SESS, repere: sessionStorage.getItem(CLE_LIEN), onglet: !!sessionStorage.getItem(CLE_S), garde: !!localStorage.getItem(CLE_S), hash: location.hash, q: location.search }; }, [CLE_LIEN, CLE_S]);
const etat4 = (A) => A.S.journal.filter((x) => x.dev === A.dev && (x.nom === 'climpilot_state' || x.nom === 'cp_state_push')).length;
const taper = async (A, a, b) => { try { await A.p.fill('#logNouv1', a, { timeout: 2000 }); await A.p.fill('#logNouv2', b == null ? a : b, { timeout: 2000 }); } catch (e) { return 'champ absent'; } const c = await clic(A, '#logNouvBtn'); await pause(A, 350); return c; };
const demander = async (A, em) => { await A.p.fill('#logEmail', em); await clic(A, '#logOubli'); await pause(A, 350); return vu4(A); };
const donnees = (A) => A.p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^cp2_(clients|devis|dep|loc|contrats)$|^climpilot/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
/* rien de secret dans la console ni sur l'écran */
const muet = (A, mots) => { const t = A.log.join('\n') + '\n' + A.errs.join('\n'); return mots.filter((m) => t.includes(m)); };
const essai4 = (nom, f) => { const L = {}; essai(4, nom, async (O) => f((dev, o) => O(dev, Object.assign({}, o, { ouvrir: arrive(L) })))); };
const COMPTE4 = 'essai@exemple.invalid';

for (const [F, tel] of FORMATS) essai4('AR4a — ' + F, async (O) => { const N = `AR4a — ${F} : `, A = await O(tel ? 'tel' : 'pc', { tel, adresse: '?essai=1' }), S = A.S, a = await vu4(A), em = S.auth.compte.email;
  r(N + '« Mot de passe oublié ? » à la place du renvoi vers Supabase', a.entree && a.oubli && /Mot de passe oublié \?/.test(a.texte) && !/Supabase/.test(a.texte), a);
  const vide = await demander(A, ''); r(N + 'adresse vide : message, rien ne part', /Tape ton adresse e-mail/.test(vide.msg) && !S.auth.demandes.length, vide.msg);
  const mal = await demander(A, 'sans-arobase'); r(N + 'adresse incomplète : message, rien ne part', /incomplète/.test(mal.msg) && !S.auth.demandes.length, mal.msg);
  const b = await demander(A, em), c = await demander(A, 'personne@exemple.invalid'), u = new URL(A.p.url());
  r(N + 'même réponse que le compte existe ou non', b.info && b.info === c.info && !b.msg && !c.msg && /Si un compte existe/.test(b.info) && j(S.auth.demandes.map((x) => x.parti)) === '[true,false]', [b.info, c.info, S.auth.demandes]);
  r(N + 'le lien ramène à l\'adresse de la page, sans # ni ?', S.auth.demandes.length === 2 && S.auth.demandes.every((x) => x.redirectTo === u.origin + u.pathname && !/[?#]/.test(x.redirectTo)), S.auth.demandes);
  S.auth.injecter('recover', S.auth.erreur(429, 'over_email_send_rate_limit', 'email rate limit exceeded')); const d = await demander(A, em); r(N + 'trop de demandes (429) : message simple', /Trop de demandes/.test(d.msg) && !d.info, d);
  S.auth.injecter('recover', S.auth.erreur(400, 'email_address_invalid', 'Email address "' + em + '" is invalid')); const e = await demander(A, em); r(N + 'autre refus : message sans l\'adresse e-mail', /refusé la demande \(HTTP 400\)/.test(e.msg) && !e.msg.includes(em), e.msg);
  S.coupe[A.dev] = true; const f = await demander(A, em); r(N + 'serveur qui ne répond pas : message', /Pas de réponse du serveur/.test(f.msg), f.msg);
  await A.ctx.setOffline(true); const g = await demander(A, em); await A.ctx.setOffline(false); r(N + 'pas de réseau : message', /Pas de réseau/.test(g.msg), g.msg);
  r(N + 'l\'appli n\'est pas entrée, aucune adresse e-mail dans la console', !(await vu4(A)).sess && !muet(A, [em, 'personne@']).length, muet(A, [em])); });

for (const [F, tel] of FORMATS) for (const connecte of [false, true]) essai4(`AR4b — ${F}, ${connecte ? 'déjà connecté' : 'pas connecté'}`, async (O) => { const N = `AR4b — ${F}, appareil ${connecte ? 'déjà connecté' : 'pas connecté'} : `; let L;
  const A = await O(tel ? 'tel' : 'pc', { tel, connecte, adresse: (S, d) => (L = S.auth.lien(d)).adresse }), S = A.S, a = await vu4(A), d0 = await donnees(A), etat0 = j(S.etat);
  r(N + 'le lien ouvre « Nouveau mot de passe », l\'appli n\'entre pas, l\'état n\'est ni lu ni envoyé', a.login && a.mdp && !a.entree && !a.sess && etat4(A) === 0, [a, etat4(A)]);
  r(N + 'jeton effacé de l\'adresse, session du lien gardée dans l\'onglet seulement, pas de « Continuer sans connexion »', !/access_token/.test(a.hash) && a.onglet && a.garde === connecte && !a.sansCo, a);
  await taper(A, 'trop court'); const c = (await vu4(A)).msg; await taper(A, NEUF, NEUF + 's'); const d = (await vu4(A)).msg; r(N + 'mêmes règles que « Changer le mot de passe » : 12 caractères, deux fois', /Trop court : 12 caractères au moins \(tu en as tapé 10\)/.test(c) && /ne sont pas identiques/.test(d) && S.auth.compte.mdp !== NEUF, [c, d]);
  for (let i = 0; i < 2; i++) { await A.p.reload(); await A.p.waitForFunction(() => window.nxStore && nxStore.ready); await pause(A, 900); } const e = await vu4(A);
  r(N + 'page rechargée deux fois : toujours « Nouveau mot de passe », jamais l\'appli', e.mdp && !e.sess && etat4(A) === 0, e);

  await taper(A, NEUF); const f = await vu4(A); r(N + 'réussite dite, avec la consigne pour l\'iPhone ; l\'appli attend « Continuer ici »', S.auth.compte.mdp === NEUF && f.fini && /Mot de passe changé/.test(f.texte) && /Sur iPhone/.test(f.texte) && /écran d'accueil/.test(f.texte) && !f.sess && etat4(A) === 0, f);
  r(N + 'aucune donnée de l\'appareil ni du serveur n\'a bougé', d0.length > 50 && d0 === await donnees(A) && etat0 === j(S.etat), d0.length);
  await clic(A, '#logContinuer'); await pause(A, 1200); await calme(S, A); const g = await lire(S, A, () => 1).then(() => vu4(A)); r(N + '« Continuer ici » : l\'appli s\'ouvre, connectée, et lit l\'état', g.sess && !g.login && g.garde && !g.onglet && !g.repere && etat4(A) > 0, [g, etat4(A)]);
  await A.p.reload(); await pause(A, 1500); await calme(S, A); const h = await vu4(A); r(N + 'ouverture suivante : connecté normalement', h.sess && !h.login, h);
  const sec = [NEUF, 'trop court', L.jeton, L.jeton.split('.')[1], S.auth.compte.email]; r(N + 'ni mot de passe, ni jeton, ni adresse e-mail dans la console ou sur l\'écran du lien', !muet(A, sec).length && ![a, e, f].some((x) => sec.some((m) => x.texte.includes(m))), muet(A, sec)); });

essai4('AR4c', async (O) => { const N = 'AR4c — ', S = serveurCommun(REF.horloge, { auth: {} }); let L;
  const B = await O('autre', { S, connecte: true }), A = await O('tel', { S, tel: true, connecte: true, adresse: (S, d) => (L = S.auth.lien(d)).adresse }), d0 = await donnees(A), q = await clic(A, '#logNouvAnnuler'); await pause(A, 500); const a = await vu4(A);
  r(N + '« Annuler » : écran de connexion, session de cet appareil fermée, mot de passe inchangé', !q && a.entree && !a.mdp && !a.sess && !a.onglet && !a.garde && !a.repere && S.auth.sessions[L.sid].revoquee && S.auth.compte.mdp !== NEUF, [q, a]);
  r(N + 'l\'autre appareil reste connecté', S.auth.sessionsActives('autre').length === 1 && (await vu4(B)).sess, j(S.auth.sessionsActives('autre').length));
  await A.p.reload(); await pause(A, 1500); const b = await vu4(A); r(N + 'après « Annuler », recharger montre l\'écran de connexion ; données de l\'appareil intactes', b.login && b.entree && !b.sess && etat4(A) === 0 && d0 === await donnees(A), b);
  await A.p.fill('#logEmail', S.auth.compte.email); await A.p.fill('#logPass', S.auth.compte.mdp); await clic(A, '#logBtn'); await pause(A, 900); await calme(S, A); const c = await vu4(A); r(N + 'puis connexion normale avec l\'ancien mot de passe, gardée sur l\'appareil', c.sess && !c.login && c.garde && !c.onglet, c);
  /* onglet fermé sans choisir : le lien est oublié, la page suivante n'entre pas */
  const C = await O('ferme', { S, adresse: (S, d) => S.auth.lien(d).adresse }), c1 = await vu4(C), p2 = await C.ctx.newPage(); await p2.route(/supabase/, (x) => x.abort()); await p2.exposeFunction('__srvCommun', (d, s, x, y, jt) => S.appel(d, s, x, y, jt)); await C.p.close();
  const { FAUX_AUTH_PAGE } = await import('./faux-auth.mjs'); await p2.addInitScript(FAUX_AUTH_PAGE, { dev: 'ferme' }); await p2.goto(C.p.url().split('#')[0]); await p2.waitForTimeout(1500);
  const s = await p2.evaluate((k) => ({ garde: !!localStorage.getItem(k), sess: !!window.SESS }), CLE_S); r(N + 'onglet fermé sans choisir : aucune session gardée sur l\'appareil', c1.mdp && !s.garde && !s.sess, s); });

essai4('AR4b bis', async (O) => { const N = 'AR4b — double authentification : ', S = serveurCommun(REF.horloge, { auth: {} }), { SECRET_RFC, totp } = await import('./faux-auth.mjs'); S.auth.facteurs.push({ id: 'f1', friendly_name: 'Téléphone', factor_type: 'totp', status: 'verified', secret: SECRET_RFC, created_at: REF.horloge });
  const bon = () => totp(SECRET_RFC, S.auth.maintenant()), A = await O('tel', { S, tel: true, adresse: (S, d) => S.auth.lien(d).adresse }), a = await vu4(A); r(N + 'le code d\'abord, par l\'étape qui existe', a.code && !a.mdp && !a.sess && !a.sansCo, a);
  await A.p.reload(); await pause(A, 1500); const a2 = await vu4(A); await A.p.fill('#logCode', bon() === '123456' ? '654321' : '123456'); await clic(A, '#logCodeBtn'); await pause(A, 300); const b = await vu4(A); r(N + 'page rechargée : le code encore ; code faux : on reste là', a2.code && b.code && /Code refusé/.test(b.msg) && !b.sess, [a2, b]);
  await A.p.fill('#logCode', bon()); await clic(A, '#logCodeBtn'); await pause(A, 500); const c = await vu4(A); r(N + 'bon code : « Nouveau mot de passe », pas l\'appli', c.mdp && !c.code && !c.sess && etat4(A) === 0, c);
  await taper(A, NEUF); await clic(A, '#logContinuer'); await pause(A, 1000); await calme(S, A); const d = await vu4(A); r(N + 'puis réussite et « Continuer ici » sans redemander le code', S.auth.compte.mdp === NEUF && d.sess && !d.login, d);
  /* niveau illisible : le serveur refuse sans le code, l'appli le demande */
  S.auth.compte.mdp = 'ancien encore là'; const B = await O('pc', { S, adresse: (S, d) => S.auth.lien(d).adresse }); await B.p.evaluate(() => localStorage.setItem('__essai_aal_panne', 'erreur')); await clic(B, '#logLiens2 a:nth-child(2)'); await pause(B, 300); const e = await vu4(B); r(N + '« Recommencer » pendant le code = abandon du lien', e.entree && !e.repere && !e.garde && !e.onglet, e);
  const C = await O('pc3', { S, adresse: (S, d) => S.auth.lien(d).adresse }); await C.p.evaluate(() => { sb.auth.mfa.getAuthenticatorAssuranceLevel = async () => ({ data: null, error: { name: 'x', status: 0 } }); cpLienMdpEcran(3); }); await pause(C, 200); await taper(C, NEUF); const f = await vu4(C); r(N + 'serveur qui réclame le code au dernier moment : étape du code', f.code && S.auth.compte.mdp !== NEUF, f); });

essai4('AR4e', async (O) => { const N = 'AR4e — ', ERR = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired';
  for (const [nom, o] of [['lien expiré', { adresse: ERR }], ['lien expiré, appareil déjà connecté, iPhone', { adresse: ERR, connecte: true, tel: true }], ['erreur après le « ? »', { adresse: '?garde=1&error=access_denied&error_code=otp_expired' }]]) { const A = await O('d' + nom.length, o), a = await vu4(A);
    r(N + nom + ' : écran de connexion, message clair, nouveau lien proposé, adresse nettoyée', a.entree && a.oubli && /expiré ou a déjà servi/.test(a.msg) && /Mot de passe oublié/.test(a.info) && !a.hash && !/error/.test(a.q) && (!/garde/.test(o.adresse) || a.q === '?garde=1') && !a.sess && etat4(A) === 0, a);
    if (o.connecte) { await A.p.reload(); await pause(A, 1500); await calme(A.S, A); const b = await vu4(A); r(N + nom + ' : recharger reprend l\'appareil tel qu\'il était', /encore connecté/.test(a.info) && b.sess && !b.login, b); }
    else { const b = await demander(A, A.S.auth.compte.email); r(N + nom + ' : un nouveau lien peut être demandé', A.S.auth.demandes.length === 1 && /Si un compte existe/.test(b.info) && !b.msg, b); } }
  /* session du lien déjà fermée au serveur (lien servi, puis abandonné) */
  const B = await O('mort', { adresse: (S, d) => { const L = S.auth.lien(d); S.auth.sessions[L.sid].revoquee = true; return L.adresse; } }), b = await vu4(B); r(N + 'jeton refusé par le serveur : écran de connexion et message clair', b.entree && /expiré ou a déjà servi/.test(b.msg) && !b.repere && !b.hash && !b.sess, b);
  const C = await O('coupe', { coupe: true, adresse: (S, d) => S.auth.lien(d).adresse }), c = await vu4(C); C.S.coupe.coupe = false; await C.p.reload(); await pause(C, 1500); const d = await vu4(C); r(N + 'serveur injoignable à l\'arrivée : message, puis recharger reprend le lien', /recharge cette page/.test(c.msg) && !c.sess && !c.entree && d.mdp && !d.sess, [c, d]);
  C.S.auth.sessions[Object.keys(C.S.auth.sessions).pop()].revoquee = true; await taper(C, NEUF); const e = await vu4(C); r(N + 'lien qui meurt pendant la saisie : écran de connexion, message clair', e.entree && /expiré ou a déjà servi/.test(e.msg) && C.S.auth.compte.mdp !== NEUF, e); });

essai4('AR4g', async (O) => { const N = 'AR4g — refus du serveur : ', A = await O('pc', { adresse: (S, d) => S.auth.lien(d).adresse }), S = A.S, u = S.auth;
  u.options.lienSansActuel = false; await taper(A, NEUF); const a = await vu4(A); r(N + 'mot de passe actuel réclamé (hypothèse) : message clair, rien de changé', /n'a PAS changé/.test(a.msg) && /Require current password/.test(a.msg) && a.mdp && u.compte.mdp !== NEUF, a.msg); u.options.lienSansActuel = true;
  const essais4 = []; for (const [e, motif] of [[u.erreur(422, 'weak_password', 'x', { reasons: ['pwned'] }), /déjà divulgué/], [u.erreur(429, 'over_request_rate_limit', 'x'), /Trop d'essais/], [u.erreur(500, 'unexpected_failure', 'x'), /HTTP 500/], [{ name: 'AuthRetryableFetchError', status: 0 }, /Résultat inconnu/]]) { u.injecter('updateUser', e); await taper(A, NEUF); const v = await vu4(A); essais4.push([motif.test(v.msg) && v.mdp && !v.sess, v.msg]); } r(N + 'faible, trop d\'essais, panne, pas de réponse : un message chacun, on reste sur l\'écran', essais4.every((x) => x[0]), essais4);
  await taper(A, u.compte.mdp); const s = await vu4(A); r(N + 'le même mot de passe qu\'avant : dit, avec la sortie', /déjà le mot de passe/.test(s.msg), s.msg); });

let nav4 = null; const navigateur4 = () => (nav4 = nav4 || getBrowser()); // un seul lancement : deux essais de front en ouvraient deux, un seul était refermé et la suite ne finissait pas
/* VRAI supabase-js embarqué, réponses HTTP du serveur d'authentification simulées : c'est lui qui lit l'adresse, l'efface et range la session */
for (const abandon of [false, true]) essai(4, 'AR4v — ' + (abandon ? 'abandon' : 'réussite'), async () => { const N = `AR4v — vrai supabase-js, ${abandon ? 'abandon' : 'réussite'} : `, { URL_LOCALE, devices } = await import('./env.mjs'), { jeton } = await import('./faux-auth.mjs'), b = await navigateur4(), ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  try { const t0 = Math.floor(Date.parse(REF.horloge) / 1000), vus = [], user = { id: 'u-essai-gab', aud: 'authenticated', role: 'authenticated', email: COMPTE4, factors: [] }, cons = []; let recu = null;
    await ctx.route(/supabase\.co/, async (x) => { const q = x.request(), u = q.url().replace(/^https:\/\/[^/]+/, ''), m = q.method(); vus.push(m + ' ' + u.slice(0, 70)); const ok = (o, s = 200) => x.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: s === 204 ? '' : JSON.stringify(o) });
      if (m === 'OPTIONS') return ok({}); if (/\/auth\/v1\/user/.test(u)) { if (m === 'PUT') recu = JSON.parse(q.postData()); return ok(user); } if (/\/auth\/v1\/logout/.test(u)) return ok({}, 204); if (/cp_state_push/.test(u)) return ok({ ok: true, updated_at: REF.horloge }); return ok([]); });
    const p = await ctx.newPage(); p.on('console', (m) => cons.push(m.text())); p.on('pageerror', (e) => cons.push('PAGEERR ' + e.message)); await p.clock.install({ time: new Date(REF.horloge) }); await p.clock.resume();
    const J = jeton({ sub: user.id, aal: 'aal1', exp: t0 + 3600, session_id: 'sv' }); await p.goto(URL_LOCALE + 'index.html#' + new URLSearchParams({ access_token: J, expires_at: String(t0 + 3600), expires_in: '3600', refresh_token: 'rt-essai', token_type: 'bearer', type: 'recovery' }));
    const voir = () => p.evaluate(() => { const on = (i) => { const e = document.getElementById(i); return !!(e && e.getClientRects().length); }, n = (s) => Object.keys(s).filter((k) => /auth-token$/.test(k)).length; return { mdp: on('logNouv1'), fini: on('logContinuer'), entree: on('logPass'), login: on('loginScreen'), sess: !!window.SESS, onglet: n(sessionStorage), garde: n(localStorage), hash: location.hash }; });
    await p.waitForFunction(() => { const e = document.getElementById('logNouv1'); return e && e.getClientRects().length; }, null, { timeout: 8000 }).catch((e) => cons.push('écran absent')); const a = await voir(), donnees4 = () => vus.filter((x) => /\/rest\//.test(x)).length;
    r(N + 'écran « Nouveau mot de passe », appli fermée, jeton effacé de l\'adresse, session dans l\'onglet seulement, aucune lecture', a.mdp && !a.sess && a.onglet === 1 && a.garde === 0 && !/access_token/.test(a.hash) && donnees4() === 0, [a, vus]);
    if (abandon) { await p.tap('#logNouvAnnuler', { timeout: 2000 }).catch((e) => cons.push('pas de bouton')); await p.waitForTimeout(600); const c = await voir(); r(N + 'session fermée au serveur (cet appareil seulement), écran de connexion', c.entree && !c.onglet && !c.garde && vus.some((x) => /^POST .*logout\?scope=local/.test(x)) && donnees4() === 0, [c, vus]); }
    else { await p.fill('#logNouv1', NEUF, { timeout: 2000 }).catch((e) => cons.push('pas de champ')); await p.fill('#logNouv2', NEUF, { timeout: 2000 }).catch((e) => cons.push('pas de champ')); await p.tap('#logNouvBtn', { timeout: 2000 }).catch((e) => cons.push('pas de bouton')); await p.waitForTimeout(600); const c = await voir();
      r(N + 'mot de passe envoyé seul, réussite affichée', recu && recu.password === NEUF && !('current_password' in recu) && c.fini && !c.sess && donnees4() === 0, [Object.keys(recu || {}), c]);
      await p.tap('#logContinuer', { timeout: 2000 }).catch((e) => cons.push('pas de bouton')); await p.waitForTimeout(1200); const d = await voir(); r(N + '« Continuer ici » : connecté, session gardée sur l\'appareil, état lu', d.sess && !d.login && d.garde === 1 && !d.onglet && donnees4() > 0, [d, vus.slice(-4)]); }
    const t = cons.join('\n'); r(N + 'rien de secret dans la console, aucune erreur', ![NEUF, J.split('.')[1], 'rt-essai', COMPTE4].some((m) => t.includes(m)) && !/PAGEERR|Content Security/.test(t), cons.filter((x) => /PAGEERR|Security|pas de|absent/.test(x))); } finally { await ctx.close(); } });

/* ================= AR5 — LECTURE DE PLAQUE (textes inventés) ================= */
const LIRE = (A) => (t, type) => A.p.evaluate(([t, type]) => window.__lirePlaque(t, type), [t, type || 'equip']);
/* nxParseOCR n'est pas publique : elle est lue par la vraie fenêtre « Scanner la plaque », avec un moteur de lecture qui rend le texte du test */
const poser = (A) => A.p.evaluate(() => { window.__lirePlaque = async (t, type) => { window.Tesseract = { recognize: async () => ({ data: { text: t } }) }; const cible = type === 'fluide' ? 'fluide' : 'equip'; if (cible === 'equip') openEquip(); else openFlu(); nxOpenScanner(cible);
  const dt = new DataTransfer(); dt.items.add(new File(['x'], 'plaque.png', { type: 'image/png' })); const i = document.getElementById('nxCtxOcrFile'); i.files = dt.files; i.onchange(); await nxRunContextOCR();
  const o = {}; document.querySelectorAll('#nxCtxOcrFound [data-nx-ocr-field]').forEach((e) => { o[e.dataset.nxOcrField] = e.value; }); nxApplyContextOCR(); o.cases = cible === 'equip' ? ['eq_modele', 'eq_serie', 'eq_fluide', 'eq_charge'].map((x) => document.getElementById(x).value) : [document.getElementById('fl_fluide').value]; closeModal(cible === 'equip' ? 'mEquip' : 'mFlu'); return o; }; });
const LISTE5 = ['R32', 'R410A', 'R407C', 'R404A', 'R134a', 'R290', 'R600a', 'R448A', 'R449A', 'R452A', 'R454B', 'R513A', 'R744', 'R1234yf', 'R22'];
essai(5, 'AR5', async (O) => { const N = 'AR5 — plaque : ', A = await O('pc', {}); await poser(A); const L = LIRE(A), champs = (o) => [o.modele, o.serie, o.fluide, o.charge];
  const cas = async (nom, t, attendu) => { const o = await L(t); r(N + nom, j(champs(o)) === j(attendu), [t, champs(o)]); };
  await cas('déjà lue avant (1)', 'DAIKIN MODEL RXM35 SERIAL AB12345 REFRIGERANT R32 FACTORY CHARGE 1.25 kg', ['RXM35', 'AB12345', 'R32', '1.25']);
  await cas('déjà lue avant (2)', 'Atlantic Référence : 873012\nN° de série : E0451-22\nFluide R410A charge 0,95 kg', ['873012', 'E0451-22', 'R410A', '0.95']);
  await cas('« MODEL NAME: » n\'est plus pris pour le modèle', 'FICTIVE AIR\nMODEL NAME: RXM35\nREFRIGERANT R-32 0.85 kg', ['RXM35', '', 'R32', '0.85']);
  await cas('« MODEL No. », « SERIAL NUMBER », « R 32 »', 'MODEL No. AB-25XZ/1\nSERIAL NUMBER: 0012345\nGAS R 32', ['AB-25XZ/1', '0012345', 'R32', '']);
  await cas('étiquettes en deux langues', 'MODEL NAME / NOM DU MODELE : FTX25\nS/N : J004411\nR-410 A 1,1 kg', ['FTX25', 'J004411', 'R410A', '1.1']);
  await cas('étiquette sans valeur, puis la bonne', 'TYPE SPLIT\nTYPE 220-240V\nMODEL MSZ-35B', ['MSZ-35B', '', '', '']);
  await cas('« REFRIGERANT TYPE R-32 » : un fluide n\'est pas un modèle', 'REFRIGERANT TYPE R32 SERIAL No', ['', '', 'R32', '']);
  await cas('douteux : modèle sans chiffre, numéro absent, deux fluides → vides', 'MODEL SERIAL NO. MADE IN\nUSE R32 OR R410A ONLY', ['', '', '', '']);
  await cas('« R 32 » dans une mesure ou une référence : pas un fluide', 'RAYON R 32 mm  KIT AB-R-32-5  PIECE XR 32', ['', '', '', '']);
  const mal = []; for (const f of LISTE5) { const m = f.match(/^R(\d+)(\D*)$/); for (const e of [f, f.toUpperCase(), 'R-' + m[1] + m[2], 'R ' + m[1] + m[2], m[2] ? 'R ' + m[1] + ' ' + m[2] : 'R - ' + m[1]]) { const o = await L('MODEL ZZ100 REFRIGERANT ' + e + ' 1.20 kg'); if (o.fluide !== f || o.cases[2] !== f || o.charge !== '1.2') mal.push([e, o.fluide, o.cases[2], o.charge]); } const q = await L('GAS R-' + m[1] + m[2] + ' 1.20 kg', 'fluide'); if (q.cases[0] !== f) mal.push(['fiche fluide', f, q.cases[0]]); }
  r(N + 'les ' + LISTE5.length + ' fluides de l\'appli, collés, avec tiret ou avec espace, arrivent dans la case de l\'équipement et de la fiche fluide', !mal.length, mal.slice(0, 12)); });

/*__SUITE__*/
await Promise.all([1, 2, 3].map(async () => { while (essais.length) await essais.shift()(); }));
await fermerNavigateur(); await closeBrowser();
ecrireResultats('resAR.json', RES);
[...RES].sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
