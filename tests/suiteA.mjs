import { ecrireResultats, RACINE, devices, URL_LOCALE } from './env.mjs';
import {page,rec,RES,closeBrowser,seed,getBrowser,sansBibliothequesCloud} from './lib.mjs';
import fs from 'fs';
const ROOT=RACINE;

/* A1. service worker : tous les fichiers précachés existent, et tous les scripts chargés sont précachés */
{
  const sw=fs.readFileSync(ROOT+'sw.js','utf8'), idx=fs.readFileSync(ROOT+'index.html','utf8');
  const list=[...sw.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]).filter(Boolean);
  const missing=list.filter(f=>!fs.existsSync(ROOT+f));
  rec('Hors ligne','Fichiers du cache présents',missing.length===0,missing.join(', ')||list.length+' fichiers');
  /* M3 C8 (21/10/2026) : les 44 couches next-*.js sont en data-src (exécutées par next-store.js), pas en src — sans elles, un fichier
     oublié dans sw.js passait ce contrôle (mutation : ./next-terrain.js retiré de sw.js, A 14/14). On les compte désormais. */
  const scripts=[...idx.matchAll(/<script[^>]*\s(?:src|data-src)="([^"h][^"]*)"/g)].map(m=>m[1].split('?')[0]);
  const css=[...idx.matchAll(/<link rel="stylesheet" href="([^"h][^"]*)"/g)].map(m=>m[1]);
  const notCached=scripts.concat(css).filter(f=>!list.includes(f));
  rec('Hors ligne','Scripts (src et data-src : '+scripts.length+') et CSS ('+css.length+') tous listés dans sw.js',notCached.length===0&&scripts.length>=45,notCached.join(', ')||(scripts.length+' scripts'));
}

for(const mobile of [true,false]){
  const G=mobile?'Téléphone':'PC';
  const {p,errs,ctx}=await page({mobile});
  rec(G,'Démarrage sans erreur',errs.length===0,errs.join(' | '));
  await seed(p);
  const views=await p.evaluate(()=>[...new Set([...document.querySelectorAll('[data-v]')].map(a=>a.dataset.v))].concat(['nx_devis2']));
  /* A2 chaque écran s'ouvre, sans débordement horizontal (téléphone) */
  const ov=[], viewErr=[];
  for(const v of views){
    const e0=errs.length;
    const r=await p.evaluate(async v=>{ try{ if(v==='nx_devis2'){ NXD2.open(DEVIS[0],{tab:'client'}); } else go(v); }catch(e){ return 'ERR '+e.message; }
      await new Promise(r=>setTimeout(r,120)); const s=document.querySelector('.view.active');
      const over=document.documentElement.scrollWidth-window.innerWidth;
      let wide=''; if(over>4){ const all=[...s.querySelectorAll('*')]; const w=all.filter(e=>e.getBoundingClientRect().right>window.innerWidth+4&&getComputedStyle(e).position!=='fixed').slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,30)+'#'+e.id); wide=w.join(','); }
      return {id:s&&s.id,over,wide}; },v);
    if(typeof r==='string') viewErr.push(v+': '+r);
    else if(r.over>4) ov.push(v+' (+'+r.over+'px: '+r.wide+')');
    if(errs.length>e0) viewErr.push(v+': '+errs.slice(e0).join(' / '));
  }
  rec(G,'Tous les écrans s\'ouvrent ('+views.length+')',viewErr.length===0,viewErr.join(' | '));
  if(mobile) rec(G,'Pas de page plus large que l\'écran',ov.length===0,ov.join(' | '));
  /* A4 fenêtres : bouton de validation atteignable (pas masqué) */
  const cov=await p.evaluate(async()=>{ const out=[];
    for(const m of document.querySelectorAll('.modal')){ m.classList.add('on'); await new Promise(r=>setTimeout(r,60)); const bx=m.querySelector('.box'); if(bx) bx.scrollTop=1e6; m.scrollTop=1e6; await new Promise(r=>setTimeout(r,30));
      const nb=m.querySelector('.navbtns'); const b=nb&&getComputedStyle(nb).display!=='none'?[...nb.querySelectorAll('button')].pop():null; if(b){ const r=b.getBoundingClientRect(); const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); if(!(h===b||b.contains(h))) out.push(m.id+' « '+b.textContent.trim()+' » masqué par '+(h?h.tagName+'#'+h.id:'hors écran')); }
      m.classList.remove('on'); } return out; });
  rec(G,'Boutons Enregistrer des fenêtres atteignables',cov.length===0,cov.join(' | '));
  /* A3 clic sur chaque bouton de chaque écran (confirmations refusées → rien n'est supprimé) */
  const clickErr=[], dead=[]; let nClicks=0;
  for(const v of views){
    const n=await p.evaluate(v=>{ try{ if(v==='nx_devis2') NXD2.open(DEVIS[0],{tab:'client'}); else go(v); }catch(e){} const s=document.querySelector('.view.active'); return s?s.querySelectorAll('button,[onclick]').length:0; },v);
    for(let i=0;i<Math.min(n,70);i++){
      const e0=errs.length;
      const info=await p.evaluate(async ([v,i])=>{
        try{ document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on')); document.querySelectorAll('.nxd2-ov,#nxfoOv,.nxs-ov').forEach(o=>o.remove()); const pm=document.getElementById('nx-pdf-modal'); if(pm) pm.style.display='none';
          if(v==='nx_devis2'){ if(window._curView!=='nx_devis2') NXD2.open(DEVIS[0],{tab:'client'}); } else if(window._curView!==v) go(v); }catch(e){}
        const s=document.querySelector('.view.active'); const el=s&&s.querySelectorAll('button,[onclick]')[i]; if(!el) return null;
        const txt=(el.textContent||el.title||'').trim().slice(0,40); const oc=el.getAttribute('onclick')||'';
        if(/delete|suppr|delX|del[A-Z]|reset|wipe|logout|déconn|clear|vider|Import|signOut|restore|restaurer/i.test(oc+txt)) return {skip:true,txt};
        const r=el.getBoundingClientRect(); if(!r.width) return {hidden:true,txt};
        let thrown=''; try{ el.click(); }catch(e){ thrown=e.message; }
        await new Promise(r=>setTimeout(r,60));
        return {txt,oc:oc.slice(0,60),thrown};
      },[v,i]);
      if(!info||info.skip||info.hidden) continue;
      nClicks++;
      if(info.thrown||errs.length>e0) clickErr.push(v+' → « '+info.txt+' » '+(info.thrown||errs.slice(e0).join(' / ')));
      /* le clic a pu changer d'écran : on revient */
    }
  }
  rec(G,'Clic sur '+nClicks+' boutons sans erreur',clickErr.length===0,clickErr.slice(0,12).join(' | '));
  if(mobile){
    /* A5 zones tactiles trop petites (< 32 px) sur les écrans principaux */
    const small=await p.evaluate(async()=>{ const out={}; for(const v of ['dash','tous','plan','clients','dep','fluides','contrats']){ try{ go(v); }catch(e){} await new Promise(r=>setTimeout(r,80));
      document.querySelectorAll('.view.active button,.view.active a[onclick],.view.active .iconbtn').forEach(b=>{ const r=b.getBoundingClientRect(); if(r.width&&r.height&&(r.height<30||r.width<30)){ const k=(b.textContent||b.title||'?').trim().slice(0,14); out[v]=out[v]||new Set(); out[v].add(k+' '+Math.round(r.width)+'×'+Math.round(r.height)); } }); }
      return Object.entries(out).map(([k,s])=>k+': '+[...s].slice(0,5).join(', ')); });
    rec(G,'Petits boutons difficiles au doigt',small.length===0?true:'INFO',small.join(' | '));
  }
  rec(G,'Aucune erreur pendant tout le parcours',errs.length===0,[...new Set(errs)].slice(0,10).join(' | '));
  await ctx.close();
}

/* A6 (OUTILLAGE-7, 13/12/2026) — menu ☰ sur iPhone : menu ouvert, le PIED du menu (état de la synchro, « ⟳ Synchroniser · Déconnexion ») doit être
   visible ET cliquable sans rien faire défiler. Défaut vu par Gab le 13/12 sur son iPhone 14 (iOS 18, Safari) : le bas du menu reste sous la barre
   d'outils de Safari ; en glissant on l'aperçoit, puis il revient. Sur le PC (fenêtre 577 × 546), le pied est visible.
   Pourquoi une émulation : Safari compte 100vh avec ses barres REPLIÉES (« grande » hauteur), alors que l'écran visible est plus petit tant que les
   barres sont affichées. Chromium et WebKit de Playwright n'ont pas ces barres (100vh = hauteur visible) : sans aide, ils ne voient rien.
   On applique donc la règle de Safari : écran visible 390 × 664 (profil « iPhone 14 » de Playwright = barres affichées) et unités vh / lvh réécrites
   à la grande hauteur GRANDE_H dans les fichiers de l'appli servis à la page (index.html, next-*.css, next-*.js ; rien n'est modifié sur le disque) ;
   dvh et svh restent la hauteur visible, comme dans Safari barres affichées. GRANDE_H = 750 px : valeur ESTIMÉE pour un iPhone 14 (barres repliées) ;
   le lien sort de l'écran dès que la grande hauteur dépasse ≈ 705 px (sonde du 13/12, docs/OUTILLAGE-7-COMPTE-RENDU.md).
   « Cliquable » : elementFromPoint au centre du lien = le lien, puis un vrai toucher à ces coordonnées appelle cloudLogout (remplacée par un espion :
   personne n'est déconnecté). Pas de clic Playwright sur le lien : il ferait défiler le menu pour l'atteindre, ce qu'un doigt ne peut pas faire.
   Témoin : fenêtre de PC 577 × 546 sans émulation (vu par Gab : pied visible).
   Décision de Gab du 13/12/2026 : tant que la correction du menu n'est pas appliquée (mission de code à venir), les 4 contrôles iPhone (pied, deux liens,
   toucher) sont NON BLOQUANTS — statut « À TRANCHER » : listés dans chaque rapport, jamais comptés comme réussis. Le reste de A6 (menu ouvert, aucune
   erreur) et tout le témoin PC restent bloquants. La mission de correction passe A6_DEFAUT_CONNU à false (une ligne) : A6 redevient entièrement bloquant.
   Si le défaut disparaît alors que A6_DEFAUT_CONNU vaut encore true, un contrôle BLOQUANT le signale, pour que la constante ne soit pas oubliée. */
const GRANDE_H=750, A6_DEFAUT_CONNU=true;
for(const cas of [
  {G:'Menu ☰ iPhone 14 (Safari, barres affichées)',ctx:{...devices['iPhone 14']},grandeH:GRANDE_H,defautConnu:A6_DEFAUT_CONNU},
  {G:'Menu ☰ PC 577 × 546 (témoin)',ctx:{viewport:{width:577,height:546}},grandeH:0,defautConnu:false}
]){
  const G=cas.G, b=await getBrowser();
  const ctx=await b.newContext({...cas.ctx,locale:'fr-FR',timezoneId:'Europe/Paris',serviceWorkers:'block'});
  await sansBibliothequesCloud(ctx);
  if(cas.grandeH) await ctx.route(/\/(index\.html|next-[\w-]+\.(?:css|js))(\?.*)?$/, async r=>{ let res; try{ res=await r.fetch(); }catch(e){ return r.continue(); }
    const t=(await res.text()).replace(/(\d+(?:\.\d+)?)l?vh\b/g,(m,n)=>(n*cas.grandeH/100)+'px');
    return r.fulfill({response:res,body:t}); });
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.goto(URL_LOCALE+'index.html'); await p.waitForTimeout(2200);
  const bouton=p.locator('#nxNavToggle');
  if(cas.ctx.hasTouch) await bouton.tap(); else await bouton.click();
  let ouvert=false; for(let i=0;i<50&&!ouvert;i++){ await p.waitForTimeout(100);
    ouvert=await p.evaluate(()=>{ const s=document.querySelector('.side'); return document.body.classList.contains('nx-nav-open')&&!!s&&Math.abs(s.getBoundingClientRect().left)<1; }); }
  await p.waitForTimeout(300);
  const m=await p.evaluate(()=>{
    const side=document.querySelector('.side'), pied=side&&side.querySelector('.foot'), liens=pied?[...pied.querySelectorAll('a')]:[];
    const R=e=>{ const x=e.getBoundingClientRect(); return {haut:Math.round(x.top),bas:Math.round(x.bottom),g:Math.round(x.left),d:Math.round(x.right),cx:Math.round(x.left+x.width/2),cy:Math.round(x.top+x.height/2),l:Math.round(x.width),h:Math.round(x.height)}; };
    const vu=e=>{ if(!e) return {absent:true}; const r=R(e), sous=document.elementFromPoint(r.cx,r.cy);
      return {...r,dedans:r.l>0&&r.h>0&&r.haut>=0&&r.g>=0&&r.bas<=innerHeight&&r.d<=innerWidth,cliquable:!!sous&&(sous===e||e.contains(sous)),
        sous:sous?(sous===e||e.contains(sous)?'le lien':sous.tagName+(sous.id?'#'+sous.id:'')+'.'+String(sous.className).slice(0,30)):'rien (hors de l\'écran)'}; };
    return {ecran:innerWidth+'×'+innerHeight,H:innerHeight,menu:side?R(side):null,defilementMenu:side?side.scrollTop:null,pied:pied?R(pied):null,
      synchroniser:vu(liens.find(a=>/Synchroniser/.test(a.textContent))),deconnexion:vu(liens.find(a=>/Déconnexion/.test(a.textContent)))};
  });
  const d=JSON.stringify({ecran:m.ecran,menu:m.menu&&{haut:m.menu.haut,bas:m.menu.bas},pied:m.pied&&{haut:m.pied.haut,bas:m.pied.bas},defilementMenu:m.defilementMenu,
    deconnexion:{haut:m.deconnexion.haut,bas:m.deconnexion.bas,centre:[m.deconnexion.cx,m.deconnexion.cy],sous:m.deconnexion.sous}});
  rec(G,'Menu ☰ ouvert par le bouton (menu entièrement à l\'écran, côté gauche)',ouvert,d);
  /* défaut connu (décision de Gab du 13/12) : un contrôle iPhone en échec est noté « À TRANCHER » (non bloquant), jamais « PASS » */
  const vus=[], verdict=(nom,ok,detail)=>{ vus.push(ok===true); rec(G,cas.defautConnu&&ok!==true?nom+' — DÉFAUT CONNU (OUTILLAGE-7) : correction proposée, pas encore appliquée':nom,ok===true?true:cas.defautConnu?'À TRANCHER':false,detail); };
  verdict('Pied du menu (synchro, « ⟳ Synchroniser · Déconnexion ») entier dans l\'écran visible',!!m.pied&&m.pied.haut>=0&&m.pied.bas<=m.H&&m.defilementMenu===0,d);
  verdict('« ⟳ Synchroniser » visible et cliquable (elementFromPoint au centre = le lien)',m.synchroniser.dedans===true&&m.synchroniser.cliquable===true,JSON.stringify(m.synchroniser));
  verdict('« Déconnexion » visible et cliquable (elementFromPoint au centre = le lien)',m.deconnexion.dedans===true&&m.deconnexion.cliquable===true,JSON.stringify(m.deconnexion));
  /* vrai toucher (téléphone) ou clic (PC) aux coordonnées du centre, sans défilement ; cloudLogout remplacée par un espion */
  let appels=null, quoi='centre hors de l\'écran visible : rien à toucher';
  if(!m.deconnexion.absent&&m.deconnexion.cy>=0&&m.deconnexion.cy<m.H&&m.deconnexion.cx>=0){
    await p.evaluate(()=>{ window.__cpA6=0; window.cloudLogout=function(){ window.__cpA6++; }; });
    if(cas.ctx.hasTouch) await p.touchscreen.tap(m.deconnexion.cx,m.deconnexion.cy); else await p.mouse.click(m.deconnexion.cx,m.deconnexion.cy);
    await p.waitForTimeout(150); appels=await p.evaluate(()=>window.__cpA6); quoi='appels de cloudLogout : '+appels;
  }
  verdict('Toucher « Déconnexion » appelle bien la déconnexion (espion, une fois)',appels===1,quoi+' ; '+d);
  if(cas.defautConnu&&vus.every(Boolean)) rec(G,'Le défaut connu du menu a disparu : passer A6_DEFAUT_CONNU à false dans tests/suiteA.mjs (A6 redevient bloquant)',false,'les 4 contrôles iPhone passent');
  rec(G,'Aucune erreur de page',errs.length===0,[...new Set(errs)].slice(0,6).join(' | '));
  await ctx.close();
}
await closeBrowser();
ecrireResultats('resA.json',RES);
RES.forEach(r=>console.log(r.ok.padEnd(5),'['+r.group+']',r.name,r.ok!=='PASS'?'— '+r.detail:''));
