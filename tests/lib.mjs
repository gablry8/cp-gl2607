// Batterie de tests ClimPilot — Playwright (Chromium), serveur local :8765
// OUTILLAGE-8 (20/12/2026) : avec CP_NAVIGATEUR=webkit (tests/webkit/lancer.sh seulement, INDICATIF), les mêmes pages s'ouvrent dans le
// WebKit de Playwright, avec le même profil « iPhone 13 » (page() ci-dessous) ; sans la variable, rien ne change.
import fs from 'fs'; import path from 'path';
import { devices, lancerNavigateur, URL_LOCALE, NAVIGATEUR } from './env.mjs';
export { NAVIGATEUR };
import { HORLOGE } from './golden/cas-calculs.mjs';
export const RES=[];
/* P0-suite (R12, 24/10/2026) — DATE DE RÉFÉRENCE FIGÉE de la batterie : la même que celle des suites golden (mardi 20/10/2026 10:00, Paris).
   Une suite dont le résultat dépend du jour (numéros de série de l'année en cours, année d'un affichage, dates relatives) fige l'horloge de sa page
   sur REF.horloge (option page({horloge:REF.horloge})) et écrit ses attendus avec REF.an / REF.jour — jamais avec une année tapée à la main. Dans la page,
   la même référence est disponible sous window.__REF (mêmes champs). Vérification : faketime '2027-01-05 10:00:00' bash tests/run-all.sh doit rester vert. */
export const REF={horloge:HORLOGE,jour:HORLOGE.slice(0,10),an:HORLOGE.slice(0,4),annee:+HORLOGE.slice(0,4)};
/* 20/10/2026 : supabase-js et Chart.js sont embarqués (vendor/) et mis en cache par le service worker.
   Les routes de page ne voient pas ce que le service worker sert : on remplace donc ces fichiers au niveau du
   CONTEXTE (avec PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1, posé par run-all.sh), pour que les tests restent
   « sans cloud » comme avant, même au 2e chargement.
   OUTILLAGE-8 : en WebKit, cette variable est sans effet et le service worker est bloqué (tests/env.mjs) : chaque chargement passe donc
   par le réseau de la page, que ces routes de contexte voient ; elles restent « sans cloud » sans service worker. */
export async function sansBibliothequesCloud(ctx){
  await ctx.route(/\/vendor\/supabase-js-/, r=>r.fulfill({status:200,contentType:'application/javascript',body:'/* supabase-js désactivé pendant les tests */'}));
  await ctx.route(/\/vendor\/chart-/, r=>r.fulfill({status:200,contentType:'application/javascript',body:'window.Chart=function(){return{destroy(){},update(){}}};'}));
}
/* S (10/11/2026) : la politique de sécurité (CSP) de l'appli interdit eval ; l'appli n'en a pas besoin, mais les suites écrites avant S exécutent
   leur code de fin de scénario DANS la page par eval(c) (I, J, K, L, N, R, AD…). Pour les tests seulement, index.html est servi avec 'unsafe-eval'
   en plus dans script-src — tout le reste de la politique est gardé, et la route est posée au niveau du CONTEXTE (service worker compris, 2e chargement).
   page({cspReelle:true}) sert la page telle quelle : c'est ce que fait la suite AB, qui vérifie la CSP réelle. */
const CSP_TESTS=["script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';","script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' 'unsafe-eval';"];
export async function cspPourLesTests(ctx){
  await ctx.route(/\/index\.html(\?.*)?$/, async r=>{ let res; try{ res=await r.fetch(); }catch(e){ return r.continue(); }
    const h=(await res.text()).replace(CSP_TESTS[0],CSP_TESTS[1]);
    return r.fulfill({response:res,body:h,headers:{...res.headers(),'content-type':'text/html; charset=utf-8'}}); });
}
/* OUTILLAGE-8 (relecture du 20/12) : avec CP_NAVIGATEUR=webkit ET CP_DETAILS_COMPLETS (dossier posé par tests/webkit/lancer.sh), le détail
   ENTIER de chaque contrôle non réussi est aussi écrit dans <dossier>/<suite>.jsonl (rang dans RES, nom, détail non coupé), pour que le
   classement WebKit (tests/webkit/rapport.mjs) ne juge jamais un détail coupé à 400 caractères. Fichier à part : jamais dans un rapport.
   Sans ces deux variables (batterie Chromium), rien ne change. */
const DETAILS_COMPLETS=NAVIGATEUR==='webkit'&&process.env.CP_DETAILS_COMPLETS?process.env.CP_DETAILS_COMPLETS:null;
const SUITE_REC=path.basename(process.argv[1]||'inconnu');
export function rec(group,name,ok,detail){ RES.push({group,name,ok:ok===true?'PASS':ok===false?'FAIL':ok,detail:detail==null?'':String(detail).slice(0,400)});
  if(DETAILS_COMPLETS&&ok!==true){ fs.mkdirSync(DETAILS_COMPLETS,{recursive:true}); fs.appendFileSync(path.join(DETAILS_COMPLETS,SUITE_REC+'.jsonl'),JSON.stringify({i:RES.length-1,group,name,detail:detail==null?'':String(detail)})+'\n'); } }
let browser=null;
export async function getBrowser(){ if(!browser) browser=await lancerNavigateur(); return browser; }
export async function closeBrowser(){ if(browser) await browser.close(); browser=null; }

export async function page(opts={}){
  const b=await getBrowser();
  const ctxOpts=opts.mobile===false?{viewport:{width:1300,height:900},locale:'fr-FR',timezoneId:opts.tz||'Europe/Paris'}:{...devices['iPhone 13'],locale:'fr-FR',timezoneId:opts.tz||'Europe/Paris'};
  const ctx=await b.newContext(ctxOpts); await sansBibliothequesCloud(ctx); if(!opts.cspReelle) await cspPourLesTests(ctx);
  const p=await ctx.newPage();
  const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  p.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|ERR_|net::|Not allowed to launch|integrity/.test(m.text())) errs.push('CONSOLE '+(DETAILS_COMPLETS?m.text():m.text().slice(0,200))); }); // OUTILLAGE-8 : texte entier en WebKit (détails complets) seulement
  p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.route(/supabase/, r=>r.abort());
  await p.route(/cdn\.jsdelivr\.net\/npm\/chart|\/vendor\/chart-/, r=>r.fulfill({status:200,contentType:'application/javascript',body:'window.Chart=function(){return{destroy(){},update(){}}};'}));
  /* S (10/11/2026) : seuls les CDN sont coupés ; les bibliothèques embarquées (vendor/, dont Tesseract) se chargent en local */
  await p.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|tessdata\.projectnaptha\.com/, r=>r.abort());
  if(opts.offline){ await p.route(/data\.geopf\.fr/, r=>r.abort()); }
  else if(opts.routeFail){ await p.route(/data\.geopf\.fr\/navigation/, r=>r.fulfill({status:503,body:'down'})); geoMock(p,true); }
  else geoMock(p,false);
  /* point de départ des trajets FICTIF (le code n'en contient plus : sans lui, pas de calcul de distance) */
  if(opts.depart!==false) await p.addInitScript(()=>{ try{ if(!localStorage.getItem('cpnext_home')) localStorage.setItem('cpnext_home',JSON.stringify({adr:"1 Rue de l'Exemple 60000 Beauvais",lon:2.0807,lat:49.4295,source:'manuel'})); }catch(e){} });
  await p.addInitScript(r=>{ window.__REF=r; },REF);
  if(opts.init) await p.addInitScript(opts.init);
  /* P0 (T9, 21/10/2026) : horloge figée OPTIONNELLE pour toute la batterie — CP_HORLOGE=2026-10-20T10:00:00+02:00 par exemple.
     Pas activée par défaut : le côté Node des suites utilise encore la vraie date (R12). Les suites golden (Y, Z) figent la leur.
     24/10/2026 : une suite peut figer la sienne par opts.horloge (prioritaire sur CP_HORLOGE), pour un résultat identique quel que soit le jour réel. */
  const horloge=opts.horloge||process.env.CP_HORLOGE;
  if(horloge) await p.clock.setFixedTime(new Date(horloge));
  await p.goto(URL_LOCALE+'index.html');
  await p.waitForTimeout(opts.wait||2200);
  return {p,ctx,errs};
}
function geoMock(p,onlyGeo){
  p.route(/data\.geopf\.fr\/geocodage/, r=>{ const u=new URL(r.request().url()); const q=u.searchParams.get('q')||'';
    const paris=/paris|grenelle/i.test(q);
    const f=paris?{type:'Feature',geometry:{type:'Point',coordinates:[2.3176,48.8566]},properties:{label:"10 Rue de Grenelle 75007 Paris",name:"10 Rue de Grenelle",postcode:'75007',city:'Paris',context:'75, Paris, Île-de-France',type:'housenumber',score:0.9}}
      :{type:'Feature',geometry:{type:'Point',coordinates:[2.47,49.38]},properties:{label:"5 Rue de la Gare 60600 Clermont",name:"5 Rue de la Gare",postcode:'60600',city:'Clermont',context:'60, Oise, Hauts-de-France',type:'housenumber',score:0.9}};
    r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({type:'FeatureCollection',features:[f]})}); });
  if(!onlyGeo) p.route(/data\.geopf\.fr\/navigation/, r=>{ const u=r.request().url(); const paris=/2\.3176/.test(u);
    r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(paris?{distance:78.67,duration:81.8}:{distance:5.2,duration:8})}); });
}

/* jeu de données réaliste, injecté dans la page */
export const SEED=`(function(){
  const t=dISO(new Date());
  const c=[{id:'c1',nom:'Boulangerie Dupré',tel:'06 11 22 33 44',mail:'b@d.fr',type:'Professionnel',adr:'5 Rue de la Gare',ville:'60600 Clermont',notes:'Code portail 1234'},
    {id:'c2',nom:"L'Atelier du Froid",tel:'03 44 00 00 00',type:'Professionnel',adr:"2 rue de l'Église",ville:'60100 Creil',notes:'Accès par la cour'},
    {id:'c3',nom:'M. "Jojo" Martin',tel:'',type:'Particulier',adr:'10 Rue de Grenelle',ville:'75007 Paris',notes:''}];
  c.forEach(x=>CLIENTS.push(x)); save(LS.clients,CLIENTS);
  /* 1.10 : pour un particulier, le mode de conclusion doit être précisé avant toute facture (règles testées par la suite J) ;
     ici, le jeu de test est « signé dans les locaux », ce qui laisse la facturation suivre son cours normal */
  const conc=cl=>cl.type==='Particulier'?{conclusion:{mode:'locaux',date:t,preuve:{type:'papier',ref:'jeu de test'},urgence:false}}:{};
  const mk=(mod,cl,st,extra)=>{ const d=NXD2.newDevis(mod,{}); d.lots=[NXD2.newLot(mod)]; Object.assign(d,{cNom:cl.nom,cTel:cl.tel,cAdr:cl.adr,cVille:cl.ville,cType:cl.type,statut:st},conc(cl),extra||{}); d.num=NXD2.numFor(d); NXD2.derive(d); return d; };
  const L=[];
  NXD2.natures.forEach((n,i)=>{ L.push(mk(n.id,c[i%3],['brouillon','envoye','accepte','refuse'][i%4],i%4===2?{datePlanif:t}:{})); });
  L.forEach(d=>DEVIS.push(d)); save(LS.devis,DEVIS);
})();`;

export async function seed(p){ return p.evaluate(SEED); }
