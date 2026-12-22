// Environnement commun des tests ClimPilot : chemins, Playwright/Chromium, isolation réseau du navigateur.
// Aucun chemin propre à une machine : tout se règle par variables d'environnement (voir tests/LISEZMOI.md).
//   CP_TEST_OUT      dossier des résultats (défaut : <dossier temporaire>/climpilot-tests)
//   PLAYWRIGHT_MODULE chemin de playwright/index.mjs (défaut : module « playwright » local ou global)
//   CHROMIUM_PATH    exécutable Chromium (défaut : celui installé par Playwright)
//   CP_NAVIGATEUR    OUTILLAGE-8 (20/12/2026) : « webkit » = moteur de Safari (WebKit de Playwright), À TITRE INDICATIF, lancé par
//                    tests/webkit/lancer.sh. Absente (ou « chromium ») : RIEN ne change, la batterie reste en Chromium.
//   WEBKIT_PATH      exécutable WebKit (facultatif, CP_NAVIGATEUR=webkit seulement ; défaut : celui installé par Playwright)
//   CP_WEBKIT_SW     « allow » : service worker autorisé en WebKit (autotest d'isolation seulement) ; sinon bloqué, voir lancerNavigateur()
import fs from 'fs'; import os from 'os'; import path from 'path'; import http from 'http';
import { fileURLToPath, pathToFileURL } from 'url'; import { createRequire } from 'module'; import { execSync } from 'child_process';

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
export const OUT = process.env.CP_TEST_OUT || path.join(os.tmpdir(), 'climpilot-tests');
fs.mkdirSync(OUT, { recursive: true });
export const out = (...p) => path.join(OUT, ...p);
export const URL_LOCALE = 'http://localhost:8765/';

function modulePlaywright() {
  if (process.env.PLAYWRIGHT_MODULE) return process.env.PLAYWRIGHT_MODULE;
  try { // module local ou NODE_PATH : on préfère l'entrée ESM (index.mjs) à côté de index.js
    const js = createRequire(RACINE + 'package.json').resolve('playwright'), mjs = path.join(path.dirname(js), 'index.mjs');
    return fs.existsSync(mjs) ? mjs : js;
  } catch (_) { /* pas de node_modules dans le dépôt */ }
  const g = execSync('npm root -g', { encoding: 'utf8' }).trim();
  return path.join(g, 'playwright', 'index.mjs');
}
export const PLAYWRIGHT_CHEMIN = modulePlaywright();
const pw = await import(pathToFileURL(PLAYWRIGHT_CHEMIN).href);
export const chromium = pw.chromium || pw.default.chromium, devices = pw.devices || pw.default.devices;
/* OUTILLAGE-8 : moteur choisi. Toute autre valeur que chromium / webkit arrête la suite (pas de repli muet sur Chromium). */
export const NAVIGATEUR = process.env.CP_NAVIGATEUR || 'chromium';
if (!['chromium', 'webkit'].includes(NAVIGATEUR)) throw new Error('CP_NAVIGATEUR inconnu : ' + NAVIGATEUR + ' (chromium ou webkit)');
export const WEBKIT = NAVIGATEUR === 'webkit';
/* OUTILLAGE-8 (relecture du 20/12) : l'export WebKit de Playwright n'est lu qu'avec CP_NAVIGATEUR=webkit (sinon, jamais touché). */
const webkit = WEBKIT ? (pw.webkit || pw.default.webkit) : null;

/* ---------- journal d'isolation (hôte seulement : ni chemin ni paramètres, donc aucune donnée) ---------- */
const SUITE = path.basename(process.argv[1] || 'inconnu');
export function noter(canal, o) {
  try { fs.mkdirSync(out('isolation'), { recursive: true }); fs.appendFileSync(out('isolation', canal + '.jsonl'), JSON.stringify({ suite: SUITE, ...o }) + '\n'); } catch (_) {}
}
export const estLocale = (u) => /^(https?|wss?):\/\/(localhost|127\.\d+\.\d+\.\d+|\[::1\])(:\d+)?\//i.test(u) || /^(data|blob|about|chrome|chrome-extension):/i.test(u);
// hôte seulement ; pour un lien sans réseau (mailto:, tel:…) le schéma seul
const hote = (u) => { try { const x = new URL(u); return x.host || x.protocol; } catch (_) { return String(u).slice(0, 40); } };

/* Mandataire « refus » : tout trafic réseau du navigateur qui n'est pas local passe par lui et reçoit un refus.
   Couvre les pages, le service worker et les WebSockets, y compris vers une adresse IP brute. Chaque tentative
   arrivée jusqu'au réseau est notée (canal navigateur-mandataire). La boucle locale ne passe pas par lui. */
let portMandataire = null;
async function mandataireRefus() {
  if (portMandataire) return portMandataire;
  const srv = http.createServer((req, res) => { // HTTP en clair : réponse 403 reconnaissable (en-tête x-cp-isolation)
    noter('navigateur-mandataire', { methode: req.method, hote: hote(req.url) });
    res.writeHead(403, { 'x-cp-isolation': 'refus', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-cp-isolation' }); res.end('CP_ISOLATION');
  });
  srv.on('connect', (req, sock) => {
    sock.on('error', () => {}); // le navigateur peut couper le tunnel refusé (ECONNRESET) : sans effet
    noter('navigateur-mandataire', { methode: 'CONNECT', hote: String(req.url).slice(0, 80) }); sock.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  });
  srv.on('clientError', (e, sock) => { try { sock.destroy(); } catch (_) {} });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); srv.unref();
  portMandataire = srv.address().port; return portMandataire;
}
export async function optionsLancement() {
  const port = await mandataireRefus();
  /* OUTILLAGE-8 : WebKit n'a pas les options en ligne de commande de Chromium (--proxy-server, --host-resolver-rules…). Le même
     mandataire « refus » est posé par l'option « proxy » de Playwright (documentée pour tous les navigateurs) ; la boucle locale est
     exemptée (bypass), comme Chromium le fait de lui-même. La résolution des noms n'est pas coupée par une règle : dans l'espace
     réseau isolé (unshare -n) aucun nom ne se résout, et hors de lui tout part au mandataire, qui refuse et note. */
  if (WEBKIT) return {
    ...(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}),
    proxy: { server: `http://127.0.0.1:${port}`, bypass: 'localhost,127.0.0.1,[::1]' },
  };
  return {
    // Chromium complet (channel « chromium ») plutôt que le « headless shell », qui refuse par exemple le presse-papiers
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chromium' }),
    args: [`--proxy-server=http://127.0.0.1:${port}`, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
      // trafic de fond de Chromium (mises à jour de composants, comptes…) : coupé ; s'il en reste, le mandataire le refuse et le note
      '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-pings', '--disable-domain-reliability'],
  };
}
/* Tentatives vues par Playwright (y compris celles qu'une route simule ou interrompt) : canal navigateur-requetes */
export function surveiller(ctx) {
  ctx.on('request', (r) => { const u = r.url(); if (!estLocale(u)) noter('navigateur-requetes', { hote: hote(u), type: r.resourceType(), sw: !!(r.serviceWorker && r.serviceWorker()) }); });
  ctx.on('page', (p) => p.on('websocket', (ws) => { if (!estLocale(ws.url())) noter('navigateur-websocket', { hote: hote(ws.url()) }); }));
  return ctx;
}
/* Dans l'espace réseau isolé (unshare -n), seule la boucle locale existe : Chromium se croit alors HORS LIGNE
   (navigator.onLine = false) et l'appli refuse, à juste titre, d'émettre en mode réel. On rétablit l'état
   « en ligne » par le protocole DevTools, comme un appareil connecté dont le serveur est simulé. Le réseau
   reste coupé ; ctx.setOffline(true) continue de simuler une vraie coupure. */
const NETNS = process.env.CP_DANS_NETNS === '1';
async function enLigne(ctx, p) {
  const s = await ctx.newCDPSession(p);
  await s.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, connectionType: 'ethernet' });
}
/* OUTILLAGE-8 — en WebKit, le service worker est BLOQUÉ (option de contexte serviceWorkers:'block') sauf demande explicite :
   Playwright 1.56 ne voit pas les requêtes du service worker hors Chromium (request.serviceWorker() « Chromium only », et
   PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS n'est lu que par son code Chromium). Les routes de contexte de tests/lib.mjs
   (bibliothèques cloud remplacées, CSP des tests) ne s'appliqueraient donc plus au 2e chargement servi par le service worker.
   La documentation recommande ce blocage quand on intercepte des requêtes. Conséquence : les contrôles du service worker
   (mise à jour, hors ligne, cache) ne sont pas joués en WebKit (suite X : Chromium seulement). */
/* OUTILLAGE-8 — même problème en WebKit dans l'espace réseau isolé (mesuré : navigator.onLine = false, et ctx.setOffline(false) n'y change
   rien), mais pas de protocole DevTools. On remplace donc la seule LECTURE de navigator.onLine dans les pages de test : « en ligne »,
   sauf après ctx.setOffline(true), qui garde son vrai effet (requêtes coupées par Playwright) et rend l'état « hors ligne » avec
   l'événement offline (online au retour).
   Relecture du 20/12 : UN SEUL script d'init, posé une fois par contexte, qui lit l'état COURANT à chaque chargement (un cookie
   « __cp_hors_ligne » de localhost:8765 et 127.0.0.1:8765, posé par setOffline ci-dessous) ; plus d'empilement de scripts dont l'ordre
   n'est pas défini (documentation de Playwright). Une page ouverte qui n'a pas pu être mise à jour fait ÉCHOUER setOffline (erreur
   relevée par le test), au lieu d'un simple message. Limite : une page hors de ces deux origines (about:blank neuve…) se lance « en
   ligne », puis suit les setOffline suivants. Preuve : tests/webkit/autotest-en-ligne.mjs (lancé par tests/webkit/lancer.sh). */
const COOKIE_HL = '__cp_hors_ligne', ORIGINES_HL = ['http://localhost:8765', 'http://127.0.0.1:8765'];
async function enLigneWebKit(ctx) {
  await ctx.addInitScript((nom) => {
    let hl = false; try { hl = document.cookie.split('; ').includes(nom + '=1'); } catch (_) { /* origine sans cookie : « en ligne » */ }
    window.__cpHorsLigne = hl;
    Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get() { return !window.__cpHorsLigne; } });
    /* WebKit envoie lui-même un événement « offline » à chaque ctx.setOffline() dans l'espace isolé, MÊME au retour en ligne (mesuré par
       tests/webkit/autotest-en-ligne.mjs : 2 offline à la coupure, 1 offline de plus au retour) : ses événements (isTrusted) sont
       arrêtés avant tout écouteur de la page ; seuls passent ceux du banc ci-dessous, un par changement d'état. */
    for (const t of ['online', 'offline']) window.addEventListener(t, (e) => { if (e.isTrusted) e.stopImmediatePropagation(); }, true);
  }, COOKIE_HL);
  const so = ctx.setOffline.bind(ctx);
  ctx.setOffline = async (hl) => {
    hl = !!hl;
    await ctx.addCookies(ORIGINES_HL.map((url) => ({ name: COOKIE_HL, value: hl ? '1' : '0', url }))); // chargements suivants
    await so(hl);
    const ratees = [];
    for (const p of ctx.pages()) { // pages ouvertes : état changé, et l'événement envoyé une seule fois, seulement s'il change
      if (p.isClosed()) continue;
      const maj = () => p.evaluate((v) => { const av = !!window.__cpHorsLigne; window.__cpHorsLigne = v; if (av !== v) window.dispatchEvent(new Event(v ? 'offline' : 'online')); return navigator.onLine === !v; }, hl);
      let ok = await maj().catch((e) => e);
      if (ok !== true && !p.isClosed()) { // navigation en cours : le nouveau document lit le cookie ; on attend puis on VÉRIFIE
        await p.waitForLoadState('domcontentloaded').catch(() => {});
        ok = p.isClosed() ? true : await p.evaluate((v) => navigator.onLine === !v, hl).catch((e) => e);
      }
      if (ok !== true && !p.isClosed()) ratees.push(p.url() + ' : ' + (ok instanceof Error ? String(ok.message).split('\n')[0] : 'état non appliqué'));
    }
    if (ratees.length) throw new Error('enLigneWebKit : page(s) non mise(s) à jour après setOffline(' + hl + ') — ' + ratees.join(' ; '));
  };
}
export async function lancerNavigateur() {
  const b = await (WEBKIT ? webkit : chromium).launch(await optionsLancement());
  const nc = b.newContext.bind(b);
  b.newContext = async (o) => {
    if (WEBKIT && process.env.CP_WEBKIT_SW !== 'allow') o = { ...(o || {}), serviceWorkers: 'block' };
    const ctx = surveiller(await nc(o));
    if (NETNS && WEBKIT) await enLigneWebKit(ctx);
    if (NETNS && !WEBKIT) { const np = ctx.newPage.bind(ctx); ctx.newPage = async () => { const p = await np(); await enLigne(ctx, p); return p; }; }
    return ctx;
  };
  return b;
}
export function ecrireResultats(nom, RES) { fs.writeFileSync(out(nom), JSON.stringify(RES, null, 1)); }
