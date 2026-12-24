// Suite AG — P11-A (23/12/2026) : export complet hebdomadaire proposé sur ordinateur, bloc « Sauvegardes » des Paramètres (docs/MISSION-P11.md § 3.1, § 3.2, § 4.1).
// Premier cas essayé : « jamais exporté » (constat du 23/12 : cpnext_dernier_export n'existe pas sur la base réelle), sur PC, dès la première ouverture.
// VRAI supabase-js embarqué (vendor/) : le serveur est simulé au niveau du RÉSEAU (route Playwright vers supabase.co), sous la vraie CSP, comme la suite AI.
// « Ordinateur » = pointeur fin ET fenêtre d'au moins 900 px (Q9 : un iPad avec clavier et trackpad en fait partie).
// Horloge de la page : REF.horloge (tests/lib.mjs), avancée par p.clock. Visible = réellement dessiné à l'écran (getClientRects), pas seulement présent.
// Compte et données fictifs. Aucun réseau.
import fs from 'fs';
import { rec, RES, REF, getBrowser, closeBrowser } from './lib.mjs';
import { ecrireResultats, devices, URL_LOCALE, out } from './env.mjs';
import { jeton } from './faux-auth.mjs';
const G = 'P11-A', H = Date.parse(REF.horloge), HEURE = 3600000, JOUR = 24 * HEURE;
const j = (o) => JSON.stringify(o);
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const CLE = 'sb-onnmomydxfoozcmmtsnz-auth-token', U = { id: 'u-essai-p11', email: 'essai@exemple.invalid' };
const user = () => ({ id: U.id, aud: 'authenticated', role: 'authenticated', email: U.email, factors: [] });
const iso = (t) => new Date(t).toISOString(), jour = (t) => new Date(t).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
const FICHIER = 'ClimPilot_export_complet_' + REF.jour + '.json';
const PHRASE = 'sur une clé USB ou un disque à part, pas seulement dans Téléchargements';
const PC = { viewport: { width: 1440, height: 900 } }, TEL = { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } };
const IPAD_CLAVIER = { viewport: { width: 1024, height: 768 } }, IPAD_DOIGT = { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true };
const V1 = iso(H - HEURE);
const entetes = { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' };
const etatDe = (dernier) => ({ cp2_clients: [{ id: 'c1', nom: 'Client Essai', tel: '', type: 'Professionnel', adr: '', ville: '', notes: '' }], cp2_devis: [], ...(dernier ? { cpnext_dernier_export: dernier } : {}) });
const exporte = (t) => ({ at: iso(t), octets: 2048, comptes: { documents: 0, evenements: 0, signatures: 0 } });

/* serveur : une base partagée entre appareils. mode : ok | coupe | pause (540) ; refus : tables en erreur ; copies : lignes de climpilot_backups */
const serveur = (o = {}) => ({ mode: 'ok', latence: 0, refus: [], ligne: { data: etatDe(o.dernier), updated_at: o.maj || V1 }, copies: o.copies || [], envois: [], n: 0, vus: [],
  tables: { climpilot_documents: [{ id: 'd1', num: 'F-ESSAI-1' }, { id: 'd2', num: 'F-ESSAI-2' }], climpilot_doc_events: [{ id: 1, type: 'note' }], climpilot_signatures: [{ token: 't1', statut: 'signe' }] } });

/* o : ecran, S (serveur), dernier (déjà sur l'appareil), sansSession, neuf (appareil sans aucune donnée), t (heure d'ouverture), sante, cles (autres clés locales) */
async function ouvrir(o = {}) {
  const b = await getBrowser(), S = o.S || serveur({ dernier: o.dernier });
  const ctx = await b.newContext({ ...(o.ecran || PC), locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', acceptDownloads: true, ...(o.garde ? { storageState: o.garde } : {}) });
  await ctx.route(/\/vendor\/chart-/, (x) => x.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.Chart=function(){return{destroy(){},update(){}}};' }));
  const A = { S, ctx, errs: o.errs || [], coupe: false };
  await ctx.route(/supabase\.co/, async (x) => {
    const u = new URL(x.request().url()), mode = A.coupe ? 'coupe' : S.mode; S.vus.push(mode + ' ' + (u.pathname + u.search).slice(0, 90));
    const json = (status, corps, h) => x.fulfill({ status, contentType: 'application/json', headers: { ...entetes, ...h }, body: JSON.stringify(corps) }).catch((e) => console.log('INFO  réponse non livrée : ' + e.message.split('\n')[0]));
    if (S.latence) await new Promise((z) => setTimeout(z, S.latence));
    if (mode === 'coupe') return x.abort('connectionrefused').catch(() => null); // page fermée pendant l'attente : sans effet
    if (mode === 'pause') return json(540, { message: 'Project is paused' });
    if (/\/auth\/v1\/token/.test(u.pathname)) { const exp = Math.floor((H + 60 * JOUR) / 1000); return json(200, { access_token: jeton({ sub: U.id, aal: 'aal1', exp, session_id: 's' }), token_type: 'bearer', expires_in: 7200, expires_at: exp, refresh_token: 'neuf', user: user() }); }
    if (/\/auth\/v1\/user/.test(u.pathname)) return json(200, user());
    if (/\/rpc\/cp_state_push/.test(u.pathname)) { const p = JSON.parse(x.request().postData() || '{}');
      if (!p.p_force && p.p_expected !== S.ligne.updated_at) return json(200, { ok: false, updated_at: S.ligne.updated_at, data: S.ligne.data });
      S.ligne = { data: p.p_data, updated_at: iso(Date.parse(S.ligne.updated_at) + ++S.n * 1000) }; S.envois.push(p.p_data); return json(200, { ok: true, updated_at: S.ligne.updated_at }); }
    const t = u.pathname.split('/').pop(), q = u.searchParams;
    if (S.refus.includes(t)) return json(400, { message: 'refus (essai)' });
    if (t === 'climpilot_state') return json(200, [q.get('select') === 'updated_at' ? { updated_at: S.ligne.updated_at } : S.ligne]);
    if (t === 'climpilot_backups') { const L = S.copies.slice().sort((a, c) => (a.created_at < c.created_at ? 1 : -1)); return json(200, L.slice(0, +(q.get('limit') || 1000))); }
    if (S.tables[t]) { const d = +(q.get('offset') || 0); return json(200, S.tables[t].slice(d, d + +(q.get('limit') || 1000))); }
    return json(200, []);
  });
  const cles = {};
  if (!o.sansSession) { const exp = Math.floor((o.expire ? H - HEURE : H + 30 * JOUR) / 1000); cles[CLE] = { access_token: jeton({ sub: U.id, aal: 'aal1', exp, session_id: 's' }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'ancien', user: user() }; }
  if (!o.neuf) { const E = etatDe(o.dernier); Object.assign(cles, E, { cp2_sync: { lastRemote: o.connue || S.ligne.updated_at }, cp2_sync_base: E }); }
  if (o.sante) cles.cpnext_sante = o.sante;
  Object.assign(cles, o.cles || {});
  await ctx.addInitScript((K) => {
    if (!localStorage.getItem('__ag')) { localStorage.setItem('__ag', '1'); Object.entries(K).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }
    /* toute apparition de la carte, même brève, avec l'état de la première lecture */
    const noter = () => { const c = document.getElementById('nxaCarteExport'), vu = !!(c && c.getClientRects().length), L = JSON.parse(sessionStorage.getItem('__cartes') || '[]'); if ((L[L.length - 1] || false) !== vu) { L.push(vu); sessionStorage.setItem('__cartes', JSON.stringify(L)); } };
    new MutationObserver(noter).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  }, cles);
  const p = A.p = await ctx.newPage();
  p.on('pageerror', (e) => A.errs.push('PAGEERR ' + e.message));
  p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) A.errs.push('CSP ' + m.text().slice(0, 160)); });
  p.on('dialog', (d) => d.accept().catch((e) => A.errs.push('DIALOG ' + e.message)));
  await p.clock.install({ time: new Date(o.t || H) });
  await p.goto(URL_LOCALE + 'index.html');
  await p.waitForFunction(() => window.nxStore && nxStore.ready, null, { timeout: 15000 });
  /* appli fermée puis rouverte à une autre heure : NOUVEAU contexte qui reprend tout ce que l'appareil a gardé (localStorage et IndexedDB). Poser une 2e fois l'horloge
     dans le même contexte n'est pas fiable sous WebKit (vu en CI le 23/12 : horloge absente de la page neuve) */
  A.rouvrir = async (t) => { await lire(A, () => nxStore.flush()); const garde = await A.ctx.storageState({ indexedDB: true }), vieux = A.ctx;
    const B = await ouvrir({ ...o, S, errs: A.errs, garde, t }); A.ctx = B.ctx; A.p = B.p; await vieux.close(); };
  return A;
}
/* l'appli peut se recharger (données reçues) : relu après le rechargement */
const lire = async (A, f, a) => { for (let i = 0; ; i++) { try { return await A.p.evaluate(f, a); } catch (e) { if (i > 20 || !/context was destroyed|navigation|is not defined|Can't find variable|undefined is not an object|null/.test(String(e.message))) throw e; await A.p.waitForTimeout(150); } } };
const carte = (A) => lire(A, () => { const c = document.getElementById('nxaCarteExport'), vis = (e) => !!e && e.getClientRects().length > 0, vue = document.querySelector('.view.active'), b = c && c.getBoundingClientRect(), l = document.getElementById('bkbanner');
  return { la: vis(c), txt: c ? c.innerText.replace(/\s+/g, ' ').trim() : '', boutons: c ? [...c.querySelectorAll('button')].filter(vis).map((x) => x.innerText.trim()) : [], vue: vue && vue.id,
    enTete: !!b && !!vue && b.top <= ([...vue.children].filter((e) => e !== c && vis(e))[0] || { getBoundingClientRect: () => ({ top: 1e9 }) }).getBoundingClientRect().top, haut: b && Math.round(b.top), bas: b && Math.round(b.bottom), h: innerHeight,
    fixe: !!c && getComputedStyle(c).position === 'fixed', debord: document.documentElement.scrollWidth - innerWidth, ligne: l ? l.textContent.replace(/\s+/g, ' ').trim() : '', lbl: document.getElementById('cloudLbl').textContent }; });
const fin = (A) => lire(A, () => { const m = document.getElementById('nxaFinExport'); return { la: !!m && m.getClientRects().length > 0, txt: m ? m.innerText.replace(/\s+/g, ' ').trim() : '', toast: [...document.querySelectorAll('.next-toast')].map((x) => x.textContent).join(' | ') }; });
/* relevé court de l'état de l'appli jusqu'à la carte (30 s au plus) : secondes réelles puis lettres — ✓ synchronisé, C connecté, G gel, L lecture seule, e essai en cours, x échec,
   p lecture, u envoi, r mise à jour en attente, o ordinateur, R « Plus tard » du jour ; d ou j : écran ; n : lectures du serveur ; a : âge du dernier échange (s) ; +carte */
async function releve(A) { const t0 = Date.now(), L = []; let d = '', e; do { e = await lire(A, () => { const s = cpSanteLire().derniereSynchroOk || 0, c = document.getElementById('nxaCarteExport'), la = !!c && c.getClientRects().length > 0;
    return { la, x: (/✓/.test(document.getElementById('cloudLbl').textContent) ? '✓' : '') + (sb && SESS && SESS.user ? 'C' : '') + (window.__cpGel ? 'G' : '') + (window.__cpLectureSeule ? 'L' : '') + (_cpPanne.essai ? 'e' : '') + (_cpPanne.echec ? 'x' : '') + (_cpPulling ? 'p' : '') + (_cpPushing ? 'u' : '') + (_cpPendingReload ? 'r' : '')
      + (innerWidth >= 900 && matchMedia('(pointer: fine)').matches ? 'o' : '') + (JSON.parse(localStorage.getItem('cpnext_export_reporte')) === todayISO() ? 'R' : '') + (window._curView === 'dash' ? 'd' : 'j') + (la ? '+carte' : ''), a: Math.round((Date.now() - s) / 1000) }; });
    const x = e.x + 'n' + A.S.vus.filter((v) => /climpilot_state/.test(v)).length; if (x !== d) { d = x; L.push(((Date.now() - t0) / 1000).toFixed(1) + d + 'a' + e.a); } if (!e.la) await A.p.waitForTimeout(100); } while (!e.la && Date.now() - t0 < 30000); return { la: e.la, s: Math.round((Date.now() - t0) / 100) / 10, releve: L.slice(-9).join(' ') }; }
const cartes = (A) => lire(A, () => JSON.parse(sessionStorage.getItem('__cartes') || '[]'));
async function attendre(A, lireF, ok, ms = 15000) { const f = Date.now() + ms; let e; do { e = await lireF(A); if (ok(e)) return e; await A.p.waitForTimeout(100); } while (Date.now() < f); return e; }
const aLa = (A) => attendre(A, carte, (e) => e.la, 8000);
/* « pas de carte » : la première lecture est finie et l'écran d'ouverture (1,4 s) est posé, puis 3 s de plus */
async function sansCarte(A) { await attendre(A, carte, (e) => /✓ synchronisé/.test(e.lbl), 8000); await A.p.waitForTimeout(3000); return { ...(await carte(A)), vues: await cartes(A) }; }
const cliquer = async (A, sel) => { try { await A.p.click(sel, { timeout: 3000 }); return true; } catch (e) { return String(e.message).split('\n')[0]; } };
/* telecharger : le geste, puis le fichier RELU */
async function telecharger(A, geste) { const dl = A.p.waitForEvent('download', { timeout: 15000 }).catch(() => null), g = await geste(); const d = await dl; if (!d) return { geste: g, nom: '', o: null }; return { geste: g, nom: d.suggestedFilename(), o: JSON.parse(fs.readFileSync(await d.path(), 'utf8')) }; }
const cle = (A, k) => lire(A, (x) => { try { return JSON.parse(localStorage.getItem(x)); } catch (e) { return localStorage.getItem(x); } }, k);
const BTN_EXPORT = '#nxaCarteExport button[data-action="exporter"]', BTN_TARD = '#nxaCarteExport button[data-action="reporter"]';

const taches = [];
const auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (nom, f) => taches.push(async () => { const L = [], t0 = Date.now(); try { await auPlus(f(async (o) => { const A = await ouvrir(o); L.push(A); return A; }), 120000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 300)); }
  const errs = L.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript ni refus de la CSP', errs.length === 0, errs.slice(0, 4).join(' | '));
  for (const A of L) await auPlus(A.ctx.close(), 10000).catch((e) => console.log('INFO  fermeture : ' + nom + ' ' + e.message));
  console.log('INFO  ' + nom + ' : ' + Math.round((Date.now() - t0) / 1000) + ' s'); });

/* ---------- AG2 (premier cas réel) : jamais exporté, PC, dès la première ouverture ---------- */
essai('AG2 — jamais exporté', async (O) => {
  const S = serveur(); S.latence = 700; const a = await O({ S });
  const e = await aLa(a), L = await cartes(a); await a.p.screenshot({ path: out('suiteAG-carte-ouverture.png') });
  r('AG2 — jamais exporté, PC, première ouverture : la carte « aucune » est là, en tête de l\'écran d\'ouverture, sans rien toucher', e.la && /hors Supabase : aucune/.test(e.txt) && e.enTete && e.haut >= 0 && e.bas <= e.h && L.length === 1, { e, L });
  await a.p.waitForTimeout(2000); const e1 = await carte(a);
  r('AG2 — « Ma journée » ouverte toute seule (1,4 s) : la carte y est toujours', e1.vue === 'v-nx_journee' && e1.la && e1.enTete, e1);
  await lire(a, () => go('dash')); const e2 = await carte(a); await a.p.screenshot({ path: out('suiteAG-carte-dash.png') });
  r('AG2 — tableau de bord : la carte est en tête', e2.vue === 'v-dash' && e2.la && e2.enTete, e2);
  r('AG2 — la carte n\'est pas une fenêtre : le reste de l\'écran reste utilisable, rien ne déborde', !e2.fixe && e2.debord <= 1 && (await cliquer(a, '#nav a[data-v="nx_journee"]')) === true, e2);
  r('AG2 — la carte dit où ranger le fichier (texte de Gab, Q5) et propose les deux boutons', e2.txt.includes('Range le fichier ' + FICHIER + ' ' + PHRASE) && e2.boutons.some((x) => /Télécharger l'export complet/.test(x)) && e2.boutons.includes('Plus tard'), e2);
  const ailleurs = await lire(a, async () => { const n = []; for (const v of ['params', 'clients', 'nx_tools']) { go(v); await new Promise((z) => setTimeout(z, 60)); const c = document.getElementById('nxaCarteExport'); if (c && c.getClientRects().length) n.push(v); } go('dash'); return n; });
  r('AG2 — sur les autres écrans : pas de carte', e2.la && ailleurs.length === 0, ailleurs); });
essai('AG2 — avant la première lecture', async (O) => {
  const S = serveur(); S.latence = 5000; const a = await O({ S }); await a.p.waitForTimeout(3500); const e0 = await carte(a), n0 = S.vus.filter((x) => /climpilot_state/.test(x)).length;
  const e1 = await attendre(a, carte, (e) => e.la, 15000);
  r('AG2 — tant que le serveur n\'a pas répondu à la première lecture : pas de carte ; elle vient après', !e0.la && n0 >= 1 && !/✓/.test(e0.lbl) && e1.la, { e0, n0, e1: e1.txt }); });
essai('AG2 — seuil', async (O) => {
  const a = await O({ dernier: exporte(H - 6 * JOUR) }), ea = await sansCarte(a); r('AG2 — export il y a 6 jours : pas de carte', !ea.la && !ea.vues.length, ea);
  const b = await O({ dernier: exporte(H - 7 * JOUR + HEURE) }), eb = await sansCarte(b); r('AG2 — export il y a 7 jours moins une heure : pas de carte', !eb.la && !eb.vues.length, eb);
  const c = await O({ dernier: exporte(H - 7 * JOUR - HEURE) }), ec = await aLa(c); r('AG2 — export il y a 7 jours et une heure : la carte est là (« 7 jours »)', ec.la && /date de 7 jours/.test(ec.txt), ec); });
essai('AG2 — Plus tard', async (O) => {
  const a = await O(), e0 = await aLa(a), c = await cliquer(a, BTN_TARD), e1 = await carte(a);
  r('AG2 — « Plus tard » : la carte part, la date du jour est notée', e0.la && c === true && !e1.la && (await cle(a, 'cpnext_export_reporte')) === REF.jour, { c, e1: e1.la, cle: await cle(a, 'cpnext_export_reporte') });
  const k = await lire(a, () => ({ sync: SYNC_KEYS.includes('cpnext_export_reporte'), bk: nxBackupKeys().includes('cpnext_export_reporte'), exclue: NX_BK_SKIP.test('cpnext_export_reporte'), envoye: 'cpnext_export_reporte' in cpLocalData(), presente: localStorage.getItem('cpnext_export_reporte') != null }));
  r('AG2 — cette date reste sur l\'appareil : ni synchronisée, ni dans la sauvegarde', k.presente && !k.sync && !k.bk && k.exclue && !k.envoye, k);
  const garde = () => lire(a, () => ({ jour: todayISO(), reporte: JSON.parse(localStorage.getItem('cpnext_export_reporte')) })); // la page a bien la nouvelle heure ET ce que l'appareil avait gardé
  await a.rouvrir(H + 6 * HEURE); const e2 = { ...(await sansCarte(a)), ...(await garde()) }; r('AG2 — « Plus tard », appli rouverte le même jour : rien', c === true && !e2.la && !e2.vues.length && e2.jour === REF.jour && e2.reporte === REF.jour, e2);
  await a.rouvrir(H + JOUR); const e3 = { ...(await releve(a)), ...(await garde()) }; r('AG2 — « Plus tard », appli rouverte le lendemain : la carte revient', c === true && e3.la && e3.s < 10 && e3.jour > REF.jour && e3.reporte === REF.jour, e3); });
essai('AG2 — heure corrigée en arrière', async (O) => {
  /* l'ordinateur recale son heure de 5 s pendant la première lecture ; appli ROUVERTE, sans rien à envoyer : un seul échange, donc aucun rattrapage par l'envoi suivant */
  const S = serveur(), a = await O({ S }); await aLa(a); await a.rouvrir(H + HEURE); await attendre(a, carte, (x) => /✓/.test(x.lbl)); await a.p.waitForTimeout(6000); const n = S.envois.length; S.latence = 1500;
  await a.rouvrir(H + 2 * HEURE); await a.p.clock.setSystemTime(new Date(H + 2 * HEURE - 5000)); const e = await releve(a);
  r('AG2 — heure de l\'ordinateur corrigée en arrière pendant la première lecture : la carte vient quand même', e.la && e.s < 10 && S.envois.length === n, { ...e, envois: S.envois.length - n }); });
essai('AG2 — appli laissée ouverte', async (O) => {
  const a = await O(); await aLa(a); await cliquer(a, BTN_TARD); await a.p.clock.fastForward(JOUR); await lire(a, () => { document.dispatchEvent(new Event('visibilitychange')); }); const e = await aLa(a);
  r('AG2 — « Plus tard », PC resté allumé : la carte revient le lendemain au retour sur l\'appli', e.la, e); });

/* ---------- AG1 : 8 jours, export complet, fichier RELU, message qui reste ---------- */
essai('AG1', async (O) => {
  const a = await O({ dernier: exporte(H - 8 * JOUR) }), e = await aLa(a);
  r('AG1 — dernier export il y a 8 jours : carte « 8 jours », bouton, phrase « où ranger »', e.la && /date de 8 jours/.test(e.txt) && e.boutons.some((x) => /Télécharger/.test(x)) && e.txt.includes(PHRASE), e);
  await lire(a, () => localStorage.setItem('cpnext_export_reporte', '"2026-01-01"'));
  const d = await telecharger(a, () => cliquer(a, BTN_EXPORT)), o = d.o || {}, s = o.serveur || {};
  r('AG1 — un clic : le fichier du jour, complet, relu (données de l\'appareil, registre, journal, signatures)', d.nom === FICHIER && o.format === 'climpilot-export-complet-1' && o.complet === true && j(o.etat || {}).includes('Client Essai') && (s.climpilot_documents || []).length === 2 && (s.climpilot_doc_events || []).length === 1 && (s.climpilot_signatures || []).length === 1, { geste: d.geste, nom: d.nom, complet: o.complet, err: o.erreurs });
  r('AG1 — la date du « Plus tard » n\'est pas dans le fichier', !!d.o && !j(o).includes('cpnext_export_reporte'), '');
  const f = await attendre(a, fin, (x) => x.la, 5000), e1 = await carte(a), i = await cle(a, 'cpnext_dernier_export'); await a.p.screenshot({ path: out('suiteAG-fin-export.png') });
  r('AG1 — la carte est partie, la date de l\'export est notée au même format qu\'avant', e.la && !e1.la && i && Object.keys(i).sort().join() === 'at,comptes,octets' && Date.parse(i.at) >= H && Date.parse(i.at) < H + 5 * 60000, { e1: e1.la, i });
  await a.p.clock.runFor(60000); const f1 = await fin(a);
  r('AG1 — le message de fin redit où ranger le fichier et reste affiché (une minute après)', f.la && f1.la && f1.txt.includes('Range le fichier ' + FICHIER + ' ' + PHRASE), { f, f1 });
  await lire(a, () => { if (window.nxStoreReload) nxStoreReload(); else location.reload(); }); await a.p.waitForTimeout(1500); await a.p.waitForFunction(() => window.nxStore && nxStore.ready, null, { timeout: 15000 }); const f2 = await attendre(a, fin, (x) => x.la, 5000);
  r('AG1 — l\'appli se recharge (données reçues d\'un autre appareil) : le message est toujours là', f2.la && f2.txt.includes(PHRASE), f2);
  const c = await cliquer(a, '#nxaFinExport button'), f3 = await fin(a); r('AG1 — « Compris » : le message part', c === true && !f3.la, { c, f3 });
  r('AG1 — la date est arrivée au serveur (tous les appareils la verront)', ((await attendre(a, async () => a.S.ligne.data.cpnext_dernier_export || {}, (x) => Date.parse(x.at) >= H, 8000)) || {}).at === (i || {}).at, a.S.ligne.data.cpnext_dernier_export); });
essai('AG1 — export incomplet', async (O) => {
  const S = serveur({ dernier: exporte(H - 9 * JOUR) }); S.refus = ['climpilot_signatures']; const a = await O({ S, dernier: exporte(H - 9 * JOUR) }); await aLa(a);
  const d = await telecharger(a, () => cliquer(a, BTN_EXPORT)); await attendre(a, fin, (x) => x.la, 5000); await a.p.clock.runFor(60000); const f = await fin(a), e = await carte(a), i = await cle(a, 'cpnext_dernier_export');
  r('AG1 — une table en erreur : le message « INCOMPLET » reste affiché, la carte reste, la date du dernier export complet n\'avance pas', d.o && d.o.complet === false && f.la && /INCOMPLET/.test(f.txt) && e.la && /9 jours/.test(e.txt) && Date.parse(i.at) === H - 9 * JOUR, { f, e: e.txt, i }); });

/* ---------- AG3 : téléphone et iPad ---------- */
essai('AG3 — iPhone', async (O) => {
  for (const [nom, dernier, ligne] of [['jamais exporté', undefined, /jamais fait/], ['8 jours', exporte(H - 8 * JOUR), /8 jours/]]) {
    const a = await O({ ecran: TEL, dernier }), e = await sansCarte(a); await lire(a, () => go('dash')); const e2 = await carte(a);
    r(`AG3 — iPhone 390 × 664, ${nom} : pas de carte, la ligne discrète d'avant est inchangée dans la page`, !e.la && !e2.la && !e.vues.length && ligne.test(e.ligne), { e, e2: e2.la }); }
  const S = serveur(), a = await O({ ecran: TEL, S }); await sansCarte(a);
  const d = await telecharger(a, () => lire(a, () => { nxaExportComplet(); return true; })); await a.p.waitForTimeout(300); const f = await fin(a), i = await cle(a, 'cpnext_dernier_export');
  r('AG3 — iPhone : export complet comme avant (message court, pas de message qui reste), date notée', d.nom === FICHIER && !f.la && /Export complet téléchargé/.test(f.toast) && i && Date.parse(i.at) >= H, { nom: d.nom, f, i });
  await a.p.clock.runFor(6000); const srv = await attendre(a, async () => S.ligne.data.cpnext_dernier_export || {}, (x) => x.at, 8000);
  r('AG3 — iPhone resté ouvert quelques secondes : la date de l\'export est au serveur', i && srv.at === i.at, { srv, i });
  const b = await O({ S, connue: V1, t: H + HEURE }), eb = await sansCarte(b), ib = await cle(b, 'cpnext_dernier_export');
  r('AG3 — export fait sur l\'iPhone : le PC reçoit la date et ne propose rien, pas même une seconde (Q2)', ib && i && ib.at === i.at && !eb.la && !eb.vues.length, { eb, ib }); });
essai('AG3 — iPad et largeur', async (O) => {
  const a = await O({ ecran: IPAD_CLAVIER }), e = await aLa(a); await a.p.screenshot({ path: out('suiteAG-ipad.png') });
  r('AG3 — iPad avec clavier et trackpad (pointeur fin, 1024 px) : la carte est là, rien ne déborde (Q9)', e.la && e.enTete && e.debord <= 1, e);
  const b = await O({ ecran: IPAD_DOIGT }), eb = await sansCarte(b); r('AG3 — iPad au doigt (1024 px) : comme un téléphone, pas de carte', !eb.la && !eb.vues.length, eb);
  const c = await O({ ecran: { viewport: { width: 899, height: 800 } } }), ec = await sansCarte(c); r('AG3 — pointeur fin, fenêtre de 899 px : pas de carte', !ec.la, ec);
  const d = await O({ ecran: { viewport: { width: 900, height: 800 } } }), ed = await aLa(d); r('AG3 — pointeur fin, fenêtre de 900 px : la carte est là', ed.la, ed); });

/* ---------- AG4 : pas de carte quand l'export serait incomplet ---------- */
essai('AG4', async (O) => {
  const a = await O({ sansSession: true }); await a.p.waitForTimeout(800); await lire(a, () => cpLoginSansConnexion()); await a.p.waitForTimeout(3500); const ea = { ...(await carte(a)), vues: await cartes(a) };
  r('AG4 — PC pas connecté : pas de carte', !ea.la && !ea.vues.length, ea);
  const S = serveur(); S.mode = 'coupe'; const b = await O({ S }); await b.p.waitForTimeout(9000); const eb = { ...(await carte(b)), vues: await cartes(b) };
  r('AG4 — PC connecté mais serveur injoignable depuis l\'ouverture : pas de carte', !eb.la && !eb.vues.length && S.vus.length > 0, eb);
  S.mode = 'ok'; await b.p.clock.runFor(61000); const ec = await aLa(b); r('AG4 — le serveur revient : la carte vient toute seule', ec.la, ec);
  await lire(b, () => cpAuthEvenement('SIGNED_OUT', null)); await lire(b, () => go('dash')); const ed = await carte(b); r('AG4 — connexion fermée pendant l\'usage : la carte part', ec.la && !ed.la, ed); });

/* ---------- AG5 / AG6 : le bloc « Sauvegardes » des Paramètres ---------- */
const bloc = async (A) => { await lire(A, () => go('params')); await A.p.waitForTimeout(500); return lire(A, () => { const b = document.getElementById('nxaSauvParams'), L = (i) => { const e = b && b.querySelector('[data-ligne="' + i + '"]'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
  return { la: !!b && b.getClientRects().length > 0, dansParams: !!b && !!b.closest('#v-params'), l1: L('supabase'), l2: L('copies'), l3: L('export'), alerte: !!b && !!b.querySelector('[data-alerte]'), texte: b ? b.innerText : '', boutons: b ? [...b.querySelectorAll('button,a')].map((x) => x.innerText.trim()) : [], debord: document.documentElement.scrollWidth - innerWidth }; }); };
const copie = (t, raison = 'quotidienne') => ({ created_at: iso(t), raison });
essai('AG5', async (O) => {
  for (const ecran of [PC, TEL]) { const ou = ecran === PC ? 'PC' : 'iPhone';
    const S = serveur({ dernier: exporte(H - 3 * JOUR), copies: [copie(H - 5 * HEURE), copie(H - 2 * HEURE, 'avant_grosse_modification'), copie(H - 30 * HEURE), copie(H - 54 * HEURE)] }), a = await O({ ecran, S, dernier: exporte(H - 3 * JOUR) });
    await sansCarte(a); const e = await bloc(a); await lire(a, () => { const b = document.getElementById('nxaSauvParams'); if (b) b.scrollIntoView(); }); await a.p.screenshot({ path: out('suiteAG-params-' + ou + '.png') });
    r(`AG5 — ${ou}, Paramètres : le bloc « Sauvegardes » dit « plan gratuit : Supabase ne fait aucune sauvegarde de ta base » (Q3)`, e.la && e.dansParams && /plan gratuit : Supabase ne fait aucune sauvegarde de ta base/i.test(e.l1), e);
    r(`AG5 — ${ou} : date de la dernière copie QUOTIDIENNE (pas celle d'avant grosse modification), nombre de copies, et ce qu'elles ne protègent pas`, e.l2.includes(jour(H - 5 * HEURE)) && /05:00/.test(e.l2) && /4 copies/.test(e.l2) && /même base/.test(e.l2) && /registre des factures/.test(e.l2) && !e.alerte, e.l2);
    r(`AG5 — ${ou} : date du dernier export complet, « 3 jours », et un accès au bouton d'export`, e.l3.includes(jour(H - 3 * JOUR)) && /3 jours/.test(e.l3) && e.boutons.length === 1, { l3: e.l3, b: e.boutons });
    r(`AG5 — ${ou} : lecture seule, aucun bouton « Restaurer », rien ne déborde`, e.la && !/restaurer/i.test(e.texte) && e.debord <= 1, e);
    const c = await cliquer(a, '#nxaSauvParams button'); await a.p.waitForTimeout(300); const v = await lire(a, () => ({ vue: document.querySelector('.view.active').id, btn: [...document.querySelectorAll('#nxaBackups button')].some((x) => /Export complet/.test(x.innerText)) }));
    r(`AG5 — ${ou} : le bouton mène à « Sécurité & corbeille », où se trouve l'export`, c === true && v.vue === 'v-nx_tools' && v.btn, { c, v }); }
  const a = await O({ copies: [] }); await sansCarte(a); const e0 = await bloc(a); r('AG5 — jamais exporté, aucune copie : « aucun » et « aucune », pas d\'alerte', /aucun/i.test(e0.l3) && /aucune/i.test(e0.l2) && !e0.alerte, e0);
  await a.ctx.setOffline(true); const e1 = await bloc(a); r('AG5 — hors ligne : ligne 2 « indisponible », lignes 1 et 3 présentes', /indisponible/i.test(e1.l2) && e1.l1 && e1.l3, e1); await a.ctx.setOffline(false);
  a.S.refus = ['climpilot_backups']; const e2 = await bloc(a); r('AG5 — le serveur refuse la lecture : « indisponible », pas « aucune copie »', /indisponible/i.test(e2.l2) && !/aucune copie/i.test(e2.l2), e2.l2);
  const b = await O({ sansSession: true }); await b.p.waitForTimeout(800); await lire(b, () => cpLoginSansConnexion()); const e3 = await bloc(b); r('AG5 — pas connecté : ligne 2 « indisponible »', /indisponible/i.test(e3.l2) && !!e3.l1 && !!e3.l3, e3); });
essai('AG6', async (O) => {
  const cas = async (nom, age, maj, attendu) => { const S = serveur({ copies: [copie(H - age * HEURE), copie(H - (age + 24) * HEURE)], maj: iso(H - maj * HEURE) }), a = await O({ S, sante: { derniereSynchroOk: H - HEURE } }); await sansCarte(a); const e = await bloc(a);
    r('AG6 — ' + nom, e.la && e.alerte === attendu && (!attendu || /aucune nouvelle copie quotidienne/.test(e.l2)) && e.l2.includes(jour(H - age * HEURE)), e.l2); };
  await cas('dernière copie quotidienne il y a 49 h, données envoyées il y a 1 h : alerte', 49, 1, true);
  await cas('dernière copie il y a 47 h : pas d\'alerte', 47, 1, false);
  await cas('rien n\'a changé depuis la dernière copie (4 jours sans travailler) : pas de fausse alerte', 96, 95, false); });

/* 4 essais à la fois : chacun a son navigateur isolé (contexte), son serveur et son horloge */
await getBrowser();
await Promise.all([0, 1, 2, 3].map(async () => { while (taches.length) await taches.shift()(); }));
await closeBrowser();
RES.sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true }));
ecrireResultats('resAG.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
