// Suite AI — CORRECTIF-PANNE (22/12/2026) : une panne de la synchro se voit sur tous les écrans (bandeau dans la barre du haut).
// Constat du 22/12 : la base réelle était en pause et rien ne le disait (l'état de la synchro n'est écrit que dans le pied du menu, caché sur téléphone).
// VRAI supabase-js embarqué (vendor/) : le serveur est simulé au niveau du RÉSEAU (route Playwright vers supabase.co), sous la vraie CSP.
//   modes du serveur : ok | coupe (connexion refusée) | pause (HTTP 540, projet Supabase en pause) | muet (aucune réponse) | lecture (lit, refuse les envois)
// Horloge de la page : REF.horloge (tests/lib.mjs), avancée par p.clock. Un observateur note TOUTE apparition d'un bandeau, même brève.
// Compte et données fictifs. Aucun réseau.
import { rec, RES, REF, getBrowser, closeBrowser } from './lib.mjs';
import { ecrireResultats, devices, URL_LOCALE, out } from './env.mjs';
import { jeton } from './faux-auth.mjs';
const G = 'Panne visible', H = Date.parse(REF.horloge), HEURE = 3600000, JOUR = 24 * HEURE;
const j = (o) => JSON.stringify(o);
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const CLE = 'sb-onnmomydxfoozcmmtsnz-auth-token', U = { id: 'u-essai-panne', email: 'essai@exemple.invalid' };
const jjmm = (t) => new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Paris' });
const PC = { viewport: { width: 1440, height: 900 } }, TEL = { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } };
const V1 = new Date(H - 10 * JOUR).toISOString();
const ETAT = { cp2_clients: [{ id: 'c1', nom: 'Client Essai', tel: '', type: 'Professionnel', adr: '', ville: '', notes: '' }], cp2_devis: [] };
const entetes = { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' };

/* o : tel, mode, latence, sante, sale, expire, jamais (appareil jamais connecté), sansSession */
async function ouvrir(o = {}) {
  const b = await getBrowser();
  const ctx = await b.newContext({ ...(o.tel ? TEL : PC), locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/\/vendor\/chart-/, (x) => x.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.Chart=function(){return{destroy(){},update(){}}};' }));
  const S = { mode: o.mode || 'ok', latence: o.latence || 0, ligne: { data: ETAT, updated_at: V1 }, vus: [], envois: 0, n: 0 };
  const A = { S, ctx, errs: [] };
  await ctx.route(/supabase\.co/, async (x) => {
    const u = x.request().url(), mode = S.mode; S.vus.push(mode + ' ' + u.replace(/^https:\/\/[^/]+/, '').slice(0, 70));
    const json = (status, corps) => x.fulfill({ status, contentType: 'application/json', headers: entetes, body: JSON.stringify(corps) }).catch((e) => A.errs.push('ROUTE ' + e.message.split('\n')[0]));
    if (S.latence) await new Promise((z) => setTimeout(z, S.latence));
    if (mode === 'coupe') return x.abort('connectionrefused').catch(() => null); // page fermée pendant l'attente : sans effet sur l'essai
    if (mode === 'muet') return undefined;
    if (mode === 'pause') return json(540, { message: 'Project is paused' });
    if (/\/auth\/v1\/token/.test(u)) { const exp = Math.floor((H + 30 * JOUR) / 1000); return json(200, { access_token: jeton({ sub: U.id, aal: 'aal1', exp, session_id: 's' }), token_type: 'bearer', expires_in: 7200, expires_at: exp, refresh_token: 'neuf', user: user() }); }
    if (/\/auth\/v1\/user/.test(u)) return json(200, user());
    if (/\/rpc\/cp_state_push/.test(u)) { if (mode === 'lecture') return json(500, { message: 'écriture refusée (essai)' });
      S.envois++; const p = JSON.parse(x.request().postData() || '{}'); S.ligne = { data: p.p_data, updated_at: new Date(H + ++S.n * 1000).toISOString() }; return json(200, { ok: true, updated_at: S.ligne.updated_at }); }
    if (/climpilot_state/.test(u)) return json(200, [/select=updated_at/.test(u) ? { updated_at: S.ligne.updated_at } : S.ligne]);
    return json(200, []);
  });
  const p = A.p = await ctx.newPage();
  p.on('pageerror', (e) => A.errs.push('PAGEERR ' + e.message));
  p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) A.errs.push('CSP ' + m.text().slice(0, 160)); });
  p.on('dialog', (d) => d.accept().catch((e) => A.errs.push('DIALOG ' + e.message)));
  const exp = Math.floor((o.expire ? H - HEURE : H + 30 * JOUR) / 1000);
  const session = { access_token: jeton({ sub: U.id, aal: 'aal1', exp, session_id: 's' }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'ancien', user: user() };
  const cles = {};
  if (!o.sansSession) cles[CLE] = session;
  Object.assign(cles, ETAT); /* l'appareil a déjà tout ce que le serveur connaît : pas de rechargement pour compléter */
  if (!o.jamais) { cles.cp2_sync = { lastRemote: V1 }; cles.cp2_sync_base = ETAT; }
  if (o.sante) cles.cpnext_sante = o.sante;
  await p.addInitScript(([K, sale]) => {
    if (!sessionStorage.getItem('__ai')) { sessionStorage.setItem('__ai', '1'); Object.entries(K).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); if (sale) localStorage.setItem('cp2_dirty', '1'); }
    const noter = () => { const e = document.querySelector('#cpPanne'), s = document.querySelector('#cpBandeauSession'), etat = (e ? e.innerText.trim() : '') + (s ? ' + SESSION' : ''), L = JSON.parse(sessionStorage.getItem('__vus') || '[]');
      if ((L[L.length - 1] || '') !== etat) { L.push(etat); sessionStorage.setItem('__vus', JSON.stringify(L)); } };
    new MutationObserver(noter).observe(document, { childList: true, subtree: true, characterData: true });
    Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get() { return window.__vis || 'visible'; } });
  }, [cles, !!o.sale]);
  await p.clock.install({ time: new Date(H) });
  await p.goto(URL_LOCALE + 'index.html');
  await p.waitForFunction(() => window.nxStore && nxStore.ready, null, { timeout: 15000 });
  return A;
}
function user() { return { id: U.id, aud: 'authenticated', role: 'authenticated', email: U.email, factors: [] }; }
/* l'appli peut se recharger (données reçues) : relu après le rechargement */
const lire = async (A) => { for (let i = 0; ; i++) { try { return await lireUneFois(A); } catch (e) { if (i > 20 || !/context was destroyed|navigation|null/.test(String(e.message))) throw e; await A.p.waitForTimeout(150); } } };
const lireUneFois = (A) => A.p.evaluate(() => { const e = document.getElementById('cpPanne'), s = document.getElementById('cpBandeauSession'); let sante = null; try { sante = JSON.parse(localStorage.getItem('cpnext_sante')); } catch (x) { sante = 'illisible'; }
  return { txt: e ? e.innerText.replace(/\s+/g, ' ').trim() : '', rouge: !!e && e.classList.contains('rouge'), orange: !!e && e.classList.contains('orange'), nb: document.querySelectorAll('#cpPanne').length, session: !!s, sante, sale: !!localStorage.getItem('cp2_dirty'), lbl: document.getElementById('cloudLbl').textContent }; });
const vus = (A) => A.p.evaluate(() => JSON.parse(sessionStorage.getItem('__vus') || '[]').filter(Boolean));
/* 20 s : la bibliothèque réessaie une lecture pendant ≈ 7 s avant de rendre l'échec */
async function attendre(A, f, ms = 20000) { const fin = Date.now() + ms; let e; do { e = await lire(A); if (f(e)) return e; await A.p.waitForTimeout(100); } while (Date.now() < fin); return e; }
const repos = (A) => A.p.waitForTimeout(1500);
const cliquer = async (A, sel) => { try { if (A.p.viewportSize().width < 500) await A.p.tap(sel, { timeout: 3000 }); else await A.p.click(sel, { timeout: 3000 }); return true; } catch (e) { return String(e.message).split('\n')[0]; } };
const taches = [];
/* un essai bloqué est un échec au bout de 120 s (temps réel), jamais une suite qui ne finit pas */
const auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (nom, f) => taches.push(async () => { const pages = [], t0 = Date.now(); try { await auPlus(f(async (o) => { const A = await ouvrir(o); pages.push(A); return A; }), 120000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 300)); }
  const errs = pages.flatMap((A) => A.errs); r(nom + ' : aucune erreur JavaScript ni refus de la CSP', errs.length === 0, errs.slice(0, 4).join(' | '));
  for (const A of pages) await auPlus(A.ctx.close(), 10000).catch((e) => console.log('INFO  fermeture : ' + nom + ' ' + e.message));
  console.log('INFO  ' + nom + ' : ' + Math.round((Date.now() - t0) / 1000) + ' s'); });

/* ---------- AI1 / AI2 : seuil de 24 h, orange et rouge, téléphone et PC ---------- */
for (const tel of [true, false]) { const ou = tel ? 'iPhone 390 × 664' : 'PC 1440 × 900';
  essai('AI1 — ' + ou, async (O) => {
    const a = await O({ tel, mode: 'coupe', sante: { derniereSynchroOk: H - 23 * HEURE } }); await repos(a); const e23 = await lire(a);
    r(`AI1 — ${ou} : serveur injoignable, dernier échange il y a 23 h → aucun bandeau (l'essai a pourtant échoué)`, !e23.txt && a.S.vus.some((x) => /climpilot_state|cp_state_push/.test(x)), { e23, vus: a.S.vus.slice(0, 3) });
    const b = await O({ tel, mode: 'coupe', sante: { derniereSynchroOk: H - 25 * HEURE } }); const e25 = await attendre(b, (e) => e.txt);
    r(`AI1 — ${ou} : dernier échange il y a 25 h → bandeau ORANGE « Serveur injoignable depuis le JJ/MM »`, e25.orange && !e25.rouge && e25.txt.includes('Serveur injoignable depuis le ' + jjmm(H - 25 * HEURE)), e25); });
  essai('AI2 — ' + ou, async (O) => {
    const a = await O({ tel, mode: 'coupe', sale: true, sante: { derniereSynchroOk: H - 23 * HEURE, nonEnvoyeDepuis: H - 23 * HEURE } }); await repos(a); const e23 = await lire(a);
    r(`AI2 — ${ou} : modification non envoyée depuis 23 h → aucun bandeau`, !e23.txt && e23.sale, e23);
    const b = await O({ tel, mode: 'coupe', sale: true, sante: { derniereSynchroOk: H - 30 * HEURE, nonEnvoyeDepuis: H - 25 * HEURE } }); const e25 = await attendre(b, (e) => e.txt);
    r(`AI2 — ${ou} : depuis 25 h → bandeau ROUGE « Non envoyé depuis 1 jour : ces données ne sont que sur cet appareil » (et pas d'orange en plus)`, e25.rouge && !e25.orange && e25.nb === 1 && e25.txt.includes('Non envoyé depuis 1 jour : ces données ne sont que sur cet appareil'), e25); });
}
/* ---------- AI3 : session expirée, serveur injoignable (l'appli attend le réseau) ; projet en pause ---------- */
essai('AI3', async (O) => {
  const a = await O({ tel: true, mode: 'coupe', expire: true, sante: { derniereSynchroOk: H - 3 * JOUR } }); await a.p.clock.fastForward(31000); const e = await attendre(a, (x) => x.txt, 20000);
  r('AI3 — session expirée et serveur injoignable depuis 3 jours : bandeau orange avec la date', e.orange && e.txt.includes(jjmm(H - 3 * JOUR)), e);
  const b = await O({ tel: true, mode: 'coupe', expire: true, sale: true, sante: { derniereSynchroOk: H - 3 * JOUR, nonEnvoyeDepuis: H - 3 * JOUR } }); await b.p.clock.fastForward(31000); const f = await attendre(b, (x) => x.txt, 20000);
  r('AI3 — session expirée, modification en attente depuis 3 jours : bandeau rouge « 3 jours »', f.rouge && /depuis 3 jours :/.test(f.txt), f);
  const c = await O({ mode: 'pause', sante: { derniereSynchroOk: H - 8 * JOUR } }); const g = await attendre(c, (x) => x.txt);
  r('AI3 — projet Supabase en pause (réponse HTTP 540) : bandeau orange avec la date du dernier échange', g.orange && g.txt.includes(jjmm(H - 8 * JOUR)), g); });
/* ---------- AI13 (P11-A, lot 0, 23/12/2026) : projet en pause (HTTP 540) ET jeton de connexion expiré : la session est gardée, pas d'écran de connexion ---------- */
const jetonGarde = (A) => A.p.evaluate((k) => { try { return (JSON.parse(localStorage.getItem(k)) || {}).refresh_token || ''; } catch (e) { return 'illisible'; } }, CLE);
const loginVisible = (A) => A.p.evaluate(() => getComputedStyle(document.getElementById('loginScreen')).display !== 'none');
for (const tel of [true, false]) for (const sale of [false, true]) { const ou = (tel ? 'iPhone 390 × 664' : 'PC 1440 × 900') + (sale ? ', modification à envoyer' : ', rien à envoyer');
  essai('AI13 — ' + ou, async (O) => {
    const a = await O({ tel, mode: 'pause', expire: true, sale, sante: { derniereSynchroOk: H - 8 * JOUR, ...(sale ? { nonEnvoyeDepuis: H - 3 * JOUR } : {}) } });
    await a.p.waitForTimeout(1500); await a.p.clock.fastForward(31000); const e = await attendre(a, (x) => x.txt, 20000);
    const jt = await jetonGarde(a), lv = await loginVisible(a), vusRefresh = a.S.vus.filter((x) => /auth\/v1\/token/.test(x)).length;
    r(`AI13 — ${ou} : projet en pause et jeton expiré : la session est toujours sur l'appareil`, jt === 'ancien' && vusRefresh >= 1, { jeton: jt, essais: vusRefresh });
    r(`AI13 — ${ou} : l'écran de connexion ne recouvre pas l'appli`, !lv, { login: lv });
    r(`AI13 — ${ou} : bandeau ${sale ? 'ROUGE « Non envoyé depuis 3 jours »' : 'ORANGE avec la date du dernier échange'}, pas « connexion fermée »`, !e.session && (sale ? e.rouge && /depuis 3 jours :/.test(e.txt) : e.orange && e.txt.includes(jjmm(H - 8 * JOUR))), e);
    a.S.mode = 'ok'; for (let i = 0; i < 4; i++) { await a.p.clock.runFor(31000); await a.p.waitForTimeout(400); }
    const f = await attendre(a, (x) => !x.txt && /✓ synchronisé/.test(x.lbl) && !x.sale, 15000), jt2 = await jetonGarde(a);
    r(`AI13 — ${ou} : projet relancé : reconnexion toute seule, bandeau parti${sale ? ', modification envoyée' : ''}`, !f.txt && !f.session && /✓ synchronisé/.test(f.lbl) && !f.sale && jt2 === 'neuf' && !(await loginVisible(a)) && (!sale || a.S.envois >= 1), { f, jeton: jt2, envois: a.S.envois }); }); }
essai('AI13 — connexion pendant la pause', async (O) => {
  const a = await O({ mode: 'pause', sansSession: true }); await a.p.waitForSelector('#loginScreen', { state: 'visible', timeout: 5000 }); await a.p.waitForTimeout(300);
  await a.p.fill('#logEmail', U.email); await a.p.fill('#logPass', 'mot-de-passe-essai'); await a.p.evaluate(() => { doLogin(); });
  const m = await a.p.waitForFunction(() => { const t = document.getElementById('logMsg').textContent; return t && t !== 'Connexion…' ? t : ''; }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => '');
  r('AI13 — se connecter pendant la pause : le message parle de la pause, pas d\'un mot de passe faux', /pause/i.test(m) && !/incorrect/i.test(m), m); });
/* ---------- AI4 : pas de fausse alerte à l'ouverture, serveur en marche mais lent ---------- */
for (const [nom, o] of [['rien à envoyer', {}], ['modification en attente', { sale: true, tel: true }], ['session expirée, modification en attente', { sale: true, expire: true, tel: true }]])
  essai('AI4 — ' + nom, async (O) => {
    const a = await O({ ...o, latence: 1200, sante: { derniereSynchroOk: H - 3 * JOUR, ...(o.sale ? { nonEnvoyeDepuis: H - 3 * JOUR } : {}) } });
    const e = await attendre(a, (x) => /✓ synchronisé/.test(x.lbl) && !x.sale, 15000), L = await vus(a);
    r(`AI4 — ouverture après 3 jours, serveur en marche (${nom}) : aucun bandeau, pas même une seconde`, L.length === 0 && /✓ synchronisé/.test(e.lbl) && !e.sale, { vus: L, e });
    r(`AI4 — (${nom}) : la date du dernier échange est mise à jour, plus rien « non envoyé »`, e.sante && e.sante.derniereSynchroOk >= H && e.sante.nonEnvoyeDepuis === undefined, e.sante); });
essai('AI4 — retour', async (O) => {
  const a = await O({ tel: true, sante: { derniereSynchroOk: H - HEURE } }); await attendre(a, (x) => /✓ synchronisé/.test(x.lbl)); await a.p.waitForTimeout(500);
  /* l'appli passe à l'arrière-plan pendant un envoi qui échoue, puis 3 jours passent */
  a.S.mode = 'coupe'; await a.p.evaluate(() => { markDirty(); window.__vis = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); }); await a.p.waitForTimeout(700);
  a.S.mode = 'ok'; a.S.latence = 1200; await a.p.clock.fastForward(3 * JOUR); await a.p.waitForTimeout(300);
  await a.p.evaluate(() => { window.__vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')); });
  const e = await attendre(a, (x) => !x.sale, 12000), L = await vus(a);
  r('AI4 — appli laissée 3 jours à l\'arrière-plan après un envoi raté, serveur en marche au retour : aucun bandeau', L.length === 0 && !e.sale, { vus: L, e }); });
essai('AI4 — retour, alerte affichée', async (O) => {
  const a = await O({ mode: 'coupe', sante: { derniereSynchroOk: H - 2 * JOUR } }); const e0 = await attendre(a, (x) => x.txt); await a.p.evaluate(() => { window.__vis = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); });
  a.S.mode = 'ok'; a.S.latence = 3000; await a.p.clock.fastForward(JOUR); await a.p.evaluate(() => { window.__vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')); }); const e1 = await lire(a);
  r('AI4 — alerte affichée avant la mise en arrière-plan, serveur en marche au retour : l\'ancienne alerte ne reste pas en attendant la réponse', e0.orange && !e1.txt, { e0: e0.txt, e1 }); });
/* ---------- AI5 : serveur muet → 30 s ---------- */
essai('AI5', async (O) => {
  const a = await O({ mode: 'muet', sante: { derniereSynchroOk: H - 3 * JOUR } }); await a.p.clock.runFor(20000); await a.p.waitForTimeout(300); const e = await lire(a);
  r('AI5 — serveur muet (aucune réponse) : rien avant 30 s', !e.txt, e);
  await a.p.clock.runFor(22000); const f = await attendre(a, (x) => x.txt); r('AI5 — toujours muet après 40 s : bandeau orange', f.orange, f); });
/* ---------- AI6 : retour du serveur ---------- */
essai('AI6 — orange', async (O) => {
  const a = await O({ mode: 'coupe', sante: { derniereSynchroOk: H - 2 * JOUR } }); const e = await attendre(a, (x) => x.txt); a.S.mode = 'ok'; await a.p.clock.runFor(61000); const f = await attendre(a, (x) => !x.txt && /✓ synchronisé/.test(x.lbl));
  r('AI6 — serveur revenu : le bandeau orange disparaît tout seul (vérification de chaque minute) et le pied du menu redit « synchronisé »', e.orange && !f.txt && /✓ synchronisé/.test(f.lbl) && f.sante.derniereSynchroOk > H, { e: e.txt, f }); });
essai('AI6 — rouge', async (O) => {
  const a = await O({ tel: true, mode: 'coupe', sale: true, sante: { derniereSynchroOk: H - 2 * JOUR, nonEnvoyeDepuis: H - 2 * JOUR } }); const e = await attendre(a, (x) => x.txt); a.S.mode = 'ok'; await a.p.clock.runFor(61000); const f = await attendre(a, (x) => !x.txt && !x.sale);
  r('AI6 — serveur revenu : la modification en attente part toute seule, le bandeau rouge disparaît', e.rouge && !f.txt && !f.sale && a.S.envois >= 1 && f.sante.nonEnvoyeDepuis === undefined, { e: e.txt, f, envois: a.S.envois });
  /* une nouvelle modification : c'est la plus ANCIENNE date qui compte */
  a.S.mode = 'coupe'; await a.p.evaluate(() => markDirty()); const t1 = (await lire(a)).sante.nonEnvoyeDepuis; await a.p.clock.fastForward(HEURE); await a.p.evaluate(() => markDirty()); const t2 = (await lire(a)).sante.nonEnvoyeDepuis;
  r('AI6 — deux modifications à une heure d\'écart : la date gardée est celle de la plus ancienne', t1 > H && t1 === t2, { t1, t2 }); });
essai('AI6 — envois refusés', async (O) => {
  const a = await O({ mode: 'lecture', sale: true, sante: { derniereSynchroOk: H - 2 * JOUR, nonEnvoyeDepuis: H - 2 * JOUR } }); const e = await attendre(a, (x) => x.txt); for (let i = 0; i < 3; i++) { await a.p.clock.runFor(61000); await a.p.waitForTimeout(300); }
  const f = await lire(a), L = await vus(a);
  r('AI6 — le serveur lit mais refuse les envois : le rouge reste affiché sans clignoter', e.rouge && f.rouge && L.length === 1, { e: e.txt, f, vus: L }); });
/* ---------- AI7 : une seule alerte à la fois ---------- */
essai('AI7', async (O) => {
  const a = await O({ mode: 'coupe', sante: { derniereSynchroOk: H - 2 * JOUR } }); const e0 = await attendre(a, (x) => x.txt);
  await a.p.evaluate(() => cpAuthEvenement('SIGNED_OUT', null)); const e1 = await lire(a);
  r('AI7 — connexion fermée pendant l\'orange : seul le bandeau « connexion fermée » reste', e0.orange && e1.session && !e1.txt, { e0: e0.txt, e1 });
  await a.p.evaluate((t) => { localStorage.setItem('cp2_dirty', '1'); localStorage.setItem('cpnext_sante', JSON.stringify({ derniereSynchroOk: t, nonEnvoyeDepuis: t })); }, H - 2 * JOUR); await a.p.clock.runFor(11000); const e2 = await lire(a);
  r('AI7 — et des données non envoyées depuis 2 jours : seul le rouge s\'affiche', e2.rouge && !e2.session && /2 jours/.test(e2.txt), e2);
  await cliquer(a, '#cpPanne'); const c1 = await cliquer(a, '#cpPanneReessayer'); const login = await a.p.evaluate(() => getComputedStyle(document.getElementById('loginScreen')).display !== 'none');
  r('AI7 — « Réessayer » quand la connexion est fermée : l\'écran de connexion s\'ouvre', c1 === true && login, { c1, login });
  const vusL = await vus(a); r('AI7 — à aucun moment deux bandeaux ensemble', !vusL.some((x) => /\S.* \+ SESSION/.test(x)), vusL);
  await a.p.evaluate(() => { document.getElementById('loginScreen').style.display = 'none'; localStorage.removeItem('cp2_dirty'); }); await a.p.clock.runFor(11000); const e3 = await lire(a);
  r('AI7 — le rouge parti, « connexion fermée » revient', e3.session && !e3.txt, e3); });
essai('AI7 — sans connexion', async (O) => {
  const a = await O({ mode: 'ok', sansSession: true, sante: { derniereSynchroOk: H - 5 * JOUR } }); await repos(a); await a.p.evaluate(() => cpLoginSansConnexion()); await a.p.clock.runFor(45000); const e = await lire(a);
  r('AI7 — « Continuer sans connexion », rien à envoyer : pas d\'orange (le serveur n\'est pas en cause)', !e.txt, e);
  const b = await O({ mode: 'ok', sansSession: true, sale: true, sante: { derniereSynchroOk: H - 5 * JOUR, nonEnvoyeDepuis: H - 4 * JOUR } }); await repos(b); await b.p.evaluate(() => cpLoginSansConnexion()); const f = await attendre(b, (x) => x.txt);
  r('AI7 — « Continuer sans connexion » avec des données non envoyées depuis 4 jours : rouge', f.rouge && /4 jours/.test(f.txt), f); });
/* ---------- AI8 : l'explication, les deux boutons ---------- */
for (const tel of [true, false]) essai('AI8 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const ou = tel ? 'iPhone' : 'PC';
  const a = await O({ tel, mode: 'coupe', sale: true, sante: { derniereSynchroOk: H - 2 * JOUR, nonEnvoyeDepuis: H - 2 * JOUR } }); await attendre(a, (x) => x.txt);
  const c0 = await cliquer(a, '#cpPanne'); await a.p.waitForTimeout(200);
  const m = await a.p.evaluate(() => { const e = document.getElementById('mPanne'); if (!e || getComputedStyle(e).display === 'none') return null; const box = e.querySelector('.box').getBoundingClientRect();
    return { txt: e.innerText, boutons: [...e.querySelectorAll('button')].map((b) => b.innerText.trim()), l: Math.round(box.left), d: Math.round(box.right), w: innerWidth, debord: document.documentElement.scrollWidth - innerWidth }; });
  await a.p.screenshot({ path: out('suiteAI-explication-' + (tel ? 'tel' : 'pc') + '.png') });
  r(`AI8 — ${ou} : un toucher sur le bandeau ouvre l'explication (réseau, connexion à refaire, projet en pause et « Resume project »)`, c0 === true && m && ['réseau', 'onnexion', 'Supabase', 'ClimPilot', '« Resume project »'].every((x) => m.txt.includes(x)), { c0, m });
  r(`AI8 — ${ou} : boutons « Réessayer » et « Export complet », fenêtre dans l'écran`, m && m.boutons.includes('Réessayer') && m.boutons.some((x) => /Export complet/.test(x)) && m.l >= 0 && m.d <= m.w && m.debord <= 1, m);
  const dl = a.p.waitForEvent('download', { timeout: 40000 }).catch(() => null); await cliquer(a, '#cpPanneExport'); let fini = false; dl.then(() => { fini = true; }); for (let i = 0; i < 40 && !fini; i++) { await a.p.clock.runFor(2000); await a.p.waitForTimeout(100); } /* la bibliothèque réessaie chaque lecture avant de renoncer : horloge avancée */ const d = await dl; let exp = null;
  if (d) { const fs = await import('fs'); const o = JSON.parse(fs.readFileSync(await d.path(), 'utf8')); exp = { nom: d.suggestedFilename(), format: o.format, clients: JSON.stringify(o.etat || {}).includes('Client Essai'), sante: JSON.stringify(o).includes('cpnext_sante') }; }
  r(`AI8 — ${ou} : « Export complet » télécharge le fichier de la fonction existante, avec les données de l'appareil, sans cpnext_sante`, exp && /^ClimPilot_export_complet_/.test(exp.nom) && exp.format === 'climpilot-export-complet-1' && exp.clients && !exp.sante, exp);
  const sous = await a.p.evaluate(() => { const e = document.getElementById('cpPanneReessayer'); if (!e) return 'absent'; const b = e.getBoundingClientRect(), s = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return s === e ? 'libre' : 'couvert par ' + (s && (s.id || s.className || s.tagName)); });
  await a.p.waitForFunction(() => !document.querySelector('.next-toast'), null, { timeout: 15000 }).catch(() => null); /* le message de fin d'export couvre un instant les boutons sur téléphone */
  const c1 = await cliquer(a, '#cpPanneReessayer'); await a.p.waitForTimeout(700); const ko = await a.p.evaluate(() => (document.getElementById('cpPanneMsg') || {}).textContent || '');
  r(`AI8 — ${ou} : « Réessayer », serveur toujours coupé : le dit, le bandeau reste`, c1 === true && /Toujours pas de réponse/.test(ko) && (await lire(a)).rouge, { sous, c1, ko });
  a.S.mode = 'ok'; await cliquer(a, '#cpPanneReessayer'); const f = await attendre(a, (x) => !x.txt && !x.sale); await a.p.waitForFunction(() => /✓/.test((document.getElementById('cpPanneMsg') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => null); const ok = await a.p.evaluate(() => (document.getElementById('cpPanneMsg') || {}).textContent || '');
  r(`AI8 — ${ou} : « Réessayer », serveur revenu : envoyé, bandeau parti, message clair`, !f.txt && !f.sale && a.S.envois >= 1 && /✓/.test(ok), { f, ok, envois: a.S.envois }); });
/* ---------- AI9 : appareil jamais connecté ---------- */
essai('AI9', async (O) => {
  const a = await O({ tel: true, mode: 'coupe', jamais: true, sansSession: true, sale: true }); await repos(a); await a.p.evaluate(() => markDirty()); await a.p.clock.fastForward(2 * JOUR); await a.p.waitForTimeout(300); await a.p.clock.runFor(45000); const e = await lire(a);
  r('AI9 — appareil jamais connecté au cloud : aucun bandeau, rien n\'est noté', !e.txt && e.sante === null, e); });
/* ---------- AI10 : « Ma journée » du soir ---------- */
essai('AI10', async (O) => {
  const soir = (A) => A.p.evaluate(() => { go('nx_journee'); nxjMode('soir'); const e = document.querySelector('.nxj-bye'); return { existe: !!e, visible: !!e && e.getClientRects().length > 0, texte: document.getElementById('nxJournee').innerText.includes('Tu peux décrocher') }; });
  const a = await O({ tel: true, sante: { derniereSynchroOk: H - HEURE } }); await repos(a); const s1 = await soir(a);
  r('AI10 — « Ma journée » du soir sans alerte : « Tu peux décrocher » est affiché', s1.visible && s1.texte, s1);
  const b = await O({ tel: true, mode: 'coupe', sale: true, sante: { derniereSynchroOk: H - 2 * JOUR, nonEnvoyeDepuis: H - 2 * JOUR } }); await attendre(b, (x) => x.txt); const s2 = await soir(b);
  r('AI10 — bandeau rouge : « Tout est noté. Tu peux décrocher. » n\'est pas affiché', !s2.visible && !s2.texte && (await lire(b)).rouge, s2);
  b.S.mode = 'ok'; await b.p.clock.runFor(61000); await attendre(b, (x) => !x.txt); await repos(b); const s3 = await soir(b);
  r('AI10 — envoyé : la phrase revient', s3.visible && s3.texte, s3); });
/* ---------- AI11 : tous les écrans ---------- */
for (const tel of [true, false]) essai('AI11 — ' + (tel ? 'iPhone' : 'PC'), async (O) => { const ou = tel ? 'iPhone 390 × 664' : 'PC 1440 × 900';
  const a = await O({ tel, mode: 'coupe', sale: true, sante: { derniereSynchroOk: H - 12 * JOUR, nonEnvoyeDepuis: H - 12 * JOUR } }); await attendre(a, (x) => x.txt);
  const m = await a.p.evaluate(async () => { const L = [...new Set([...document.querySelectorAll('.view')].map((v) => v.id.replace(/^v-/, '')).filter(Boolean))], ko = []; let n = 0;
    for (const v of L) { try { go(v); } catch (e) { ko.push(v + ' : go ' + e.message); continue; } if (innerWidth < 860) { document.body.scrollTop = 0; } await new Promise((z) => setTimeout(z, 80)); n++; /* téléphone : la barre du haut défile avec la page (comportement existant) : mesuré en haut de l'écran */
      const e = document.getElementById('cpPanne'); if (!e) { ko.push(v + ' : absent'); continue; } const b = e.getBoundingClientRect(), s = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      if (!(b.width > 100 && b.height >= 28 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth + 1 && s && e.contains(s) && e.closest('.topbar') && e.scrollWidth <= e.clientWidth + 1)) ko.push(v + ' : ' + JSON.stringify([b.left, b.top, b.right, b.bottom].map(Math.round)) + ' sous ' + (s && (s.id || s.className)));
      window.scrollTo(0, 400); document.body.scrollTop = 400; await new Promise((z) => setTimeout(z, 20)); } /* on quitte l'écran défilé, comme à l'usage */
    const h = document.getElementById('cpPanne'); return { n, ko, haut: h ? Math.round(h.getBoundingClientRect().height) : 0 }; });
  await a.p.evaluate(() => { go('dash'); document.body.scrollTop = 0; window.scrollTo(0, 0); }); await a.p.waitForTimeout(300); await a.p.screenshot({ path: out('suiteAI-rouge-' + (tel ? 'tel' : 'pc') + '.png') });
  r(`AI11 — ${ou} : bandeau visible et touchable dans la barre du haut en haut de chaque écran${tel ? '' : ', et sur PC même si la page était défilée'}`, m.n >= 15 && m.ko.length === 0, m); });
/* ---------- AI12 : la clé reste sur l'appareil ---------- */
essai('AI12', async (O) => {
  const a = await O({ sante: { derniereSynchroOk: H - HEURE } }); await repos(a);
  const k = await a.p.evaluate(() => { localStorage.setItem('cpnext_sante', '{"derniereSynchroOk":1}'); return { sync: SYNC_KEYS.includes('cpnext_sante'), sauvegarde: nxBackupKeys().includes('cpnext_sante'), envoye: 'cpnext_sante' in cpLocalData(), exclue: NX_BK_SKIP.test('cpnext_sante') }; });
  r('AI12 — cpnext_sante : ni synchronisée, ni dans la sauvegarde', !k.sync && !k.sauvegarde && !k.envoye && k.exclue, k); });

/* 4 essais à la fois : chacun a son navigateur isolé (contexte), son serveur et son horloge */
await getBrowser(); // un seul navigateur, ouvert avant de lancer les essais ensemble
await Promise.all([0, 1, 2, 3].map(async () => { while (taches.length) await taches.shift()(); }));
await closeBrowser();
RES.sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true }));
ecrireResultats('resAI.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
