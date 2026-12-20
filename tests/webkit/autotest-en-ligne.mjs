// OUTILLAGE-8 (relecture du 20/12/2026) — autotest de l'état « en ligne / hors ligne » du banc, joué par tests/webkit/lancer.sh.
// Vérifie ctx.setOffline() tel que tests/env.mjs le fournit (en WebKit dans l'espace réseau isolé : enLigneWebKit ; ailleurs : Playwright seul) :
// trois fois de suite hors ligne → en ligne → rechargement, sur DEUX pages ouvertes du même contexte, en vérifiant chaque fois
//   - que les requêtes sont réellement coupées hors ligne et passent en ligne (fetch vers le serveur local) ;
//   - navigator.onLine ;
//   - qu'un seul événement offline puis un seul online arrivent (et aucun de l'autre sorte) ;
//   - l'état après le rechargement (en ligne, requêtes possibles, aucun événement en trop).
// Une erreur de setOffline (page non mise à jour) est un échec écrit, pas un message. Résultats : resEnLigne.json (code 0, comme les suites).
import { lancerNavigateur, URL_LOCALE, ecrireResultats, NAVIGATEUR } from '../env.mjs';

const G = 'En ligne / hors ligne', R = [];
const rec = (name, ok, detail) => R.push({ group: G, name, ok: ok === true ? 'PASS' : ok === false ? 'FAIL' : ok, detail: detail == null ? '' : String(detail).slice(0, 400) });
const PAGE = URL_LOCALE + 'tests/isolation/autotest.html';
const compteurs = () => { window.__cpEv = { online: 0, offline: 0 }; addEventListener('online', () => window.__cpEv.online++); addEventListener('offline', () => window.__cpEv.offline++); };
const etat = (u) => fetch(u + '?n=' + Math.random(), { cache: 'no-store' }).then((r) => 'passe ' + r.status, () => 'coupée')
  .then((req) => ({ onLine: navigator.onLine, ev: window.__cpEv, req, etatBanc: window.__cpHorsLigne === undefined ? 'absent' : window.__cpHorsLigne }));
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const b = await lancerNavigateur();
try {
  const ctx = await b.newContext();
  const pages = [await ctx.newPage(), await ctx.newPage()];
  for (const p of pages) { await p.goto(PAGE); await p.evaluate(compteurs); }
  /* B6 : hors de l'autotest d'isolation, le service worker doit être BLOQUÉ (lancer.sh remet CP_WEBKIT_SW à vide pour cette étape et les suites) */
  if (NAVIGATEUR === 'webkit') {
    const sw = await pages[0].evaluate(() => !navigator.serviceWorker ? 'absent' : Promise.race([navigator.serviceWorker.register('sw-autotest.js').then((r) => r && r.unregister ? r.unregister().then(() => 'enregistré') : 'bloqué (aucun enregistrement rendu)', (e) => 'refusé : ' + e.name), new Promise((ok) => setTimeout(() => ok('sans réponse en 5 s'), 5000))]));
    rec('Service worker bloqué dans cette étape (CP_WEBKIT_SW = « ' + (process.env.CP_WEBKIT_SW || '') + ' »)', sw !== 'enregistré', sw);
  }
  const depart = await Promise.all(pages.map((p) => p.evaluate(etat, PAGE)));
  rec('Départ : en ligne, requêtes possibles, aucun événement (2 pages)', depart.every((e) => e.onLine === true && e.req === 'passe 200' && egal(e.ev, { online: 0, offline: 0 })), JSON.stringify(depart));
  for (let tour = 1; tour <= 3; tour++) {
    const T = `Tour ${tour}/3 — `;
    let err = null; try { await ctx.setOffline(true); } catch (e) { err = String(e.message).split('\n')[0]; }
    rec(T + 'setOffline(true) sans erreur (pages mises à jour)', err === null, err);
    const hl = await Promise.all(pages.map((p) => p.evaluate(etat, PAGE)));
    rec(T + 'hors ligne : requêtes coupées, navigator.onLine faux, un seul événement offline et aucun online (2 pages)', hl.every((e) => e.onLine === false && e.req === 'coupée' && egal(e.ev, { online: 0, offline: 1 })), JSON.stringify(hl));
    err = null; try { await ctx.setOffline(false); } catch (e) { err = String(e.message).split('\n')[0]; }
    rec(T + 'setOffline(false) sans erreur (pages mises à jour)', err === null, err);
    const el = await Promise.all(pages.map((p) => p.evaluate(etat, PAGE)));
    rec(T + 'en ligne : requêtes possibles, navigator.onLine vrai, un seul événement online (2 pages)', el.every((e) => e.onLine === true && e.req === 'passe 200' && egal(e.ev, { online: 1, offline: 1 })), JSON.stringify(el));
    for (const p of pages) { await p.reload(); await p.evaluate(compteurs); }
    const rc = await Promise.all(pages.map((p) => p.evaluate(etat, PAGE)));
    rec(T + 'après rechargement : en ligne, requêtes possibles, aucun événement en trop (2 pages)', rc.every((e) => e.onLine === true && e.req === 'passe 200' && egal(e.ev, { online: 0, offline: 0 }) && e.etatBanc !== true), JSON.stringify(rc));
  }
  /* page ouverte PENDANT une coupure : son chargement doit échouer (rien ne passe), puis réussir au retour en ligne, « en ligne » */
  await ctx.setOffline(true);
  const p3 = await ctx.newPage(); let charge = 'oui'; await p3.goto(PAGE).catch((e) => { charge = 'non : ' + String(e.message).split('\n')[0]; });
  rec('Page ouverte hors ligne : chargement refusé (aucune requête ne passe)', charge !== 'oui', charge);
  await ctx.setOffline(false);
  await p3.goto(PAGE); await p3.evaluate(compteurs);
  const e3 = await p3.evaluate(etat, PAGE);
  rec('Même page après le retour en ligne : en ligne, requêtes possibles', e3.onLine === true && e3.req === 'passe 200', JSON.stringify(e3));
  await ctx.close();
} catch (e) { rec('Autotest en ligne / hors ligne interrompu', false, String(e && e.message || e).split('\n')[0]); }
await b.close();
rec('Navigateur de ce passage : ' + NAVIGATEUR + (process.env.CP_DANS_NETNS === '1' ? ' (espace réseau isolé)' : ' (sans espace réseau isolé)'), true);
ecrireResultats('resEnLigne.json', R);
R.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
