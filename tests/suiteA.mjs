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
   Corrections du 20/12/2026 (relecture ChatGPT de #31, CORRECTIONS-31) :
   - « À TRANCHER » SEULEMENT pour le défaut connu : l'élément existe, a une taille non nulle, et son SEUL problème est d'être sous le bas de l'écran
     visible (bas > innerHeight ; centre hors de l'écran avec « rien » sous le doigt, ou centre dans l'écran ET lien sous le doigt). Tout autre échec est
     un FAIL bloquant : lien absent, lien recouvert par un autre élément dans l'écran, pied de largeur ou de hauteur nulle, menu défilé, toucher dans
     l'écran sans appel de cloudLogout, plus d'un appel, espion remplacé.
   - Garde-fou BLOQUANT : dès que le pied tient entier dans l'écran (débordement connu disparu), quel que soit le reste, il faut passer A6_DEFAUT_CONNU
     à false. Il dépend de la constante : il ne protège pas d'une modification de la constante elle-même (c'est la relecture qui le voit).
   - La simulation est contrôlée (bloquant) : un fichier à réécrire qui ne se charge pas est un échec (plus de r.continue() muet), et next-theme.css doit
     être réécrit (remplacements > 0, plus aucun vh / lvh dans ses règles .side servies).
   - Toucher : seulement si le centre est dans l'écran ET que elementFromPoint y donne le lien ; attente de l'appel 2 s au plus, puis on vérifie qu'il
     n'y a toujours qu'un appel 500 ms plus tard. Défilement (window.scrollY, document.body.scrollTop) noté pour information. */
const GRANDE_H=750, A6_DEFAUT_CONNU=false; /* CORRECTIF-PANNE (22/12/2026) : height:100dvh posé dans next-theme.css, A6 entièrement bloquant */
const A6_VH=/(\d+(?:\.\d+)?)l?vh\b/g, A6_VH1=/\d+(?:\.\d+)?l?vh\b/, A6_SIDE=/(?:^|[{};])\s*\.side\s*\{[^}]*\}/gm;
for(const cas of [
  {G:'Menu ☰ iPhone 14 (Safari, barres affichées)',ctx:{...devices['iPhone 14']},grandeH:GRANDE_H,defautConnu:A6_DEFAUT_CONNU},
  {G:'Menu ☰ PC 577 × 546 (témoin)',ctx:{viewport:{width:577,height:546}},grandeH:0,defautConnu:false}
]){
  const G=cas.G, b=await getBrowser();
  const ctx=await b.newContext({...cas.ctx,locale:'fr-FR',timezoneId:'Europe/Paris',serviceWorkers:'block'});
  await sansBibliothequesCloud(ctx);
  /* règle de Safari : fichiers servis réécrits ; chaque échec de chargement est noté (contrôle bloquant plus bas), jamais ignoré */
  const reecrits={}, echecsReecriture=[];
  if(cas.grandeH) await ctx.route(/\/(index\.html|next-[\w-]+\.(?:css|js))(\?.*)?$/, async r=>{
    const f=new URL(r.request().url()).pathname.split('/').pop();
    let res; try{ res=await r.fetch(); }catch(e){ echecsReecriture.push(f+' : '+String(e&&e.message||e).split('\n')[0]); return r.abort().catch(e2=>echecsReecriture.push(f+' (abort) : '+e2.message)); }
    if(res.status()!==200){ echecsReecriture.push(f+' : statut '+res.status()); return r.fulfill({response:res}); }
    const avant=await res.text(); let n=0;
    const t=avant.replace(A6_VH,(x,v)=>{ n++; return (v*cas.grandeH/100)+'px'; });
    reecrits[f]=f==='next-theme.css'?{n,avant,apres:t}:{n};
    return r.fulfill({response:res,body:t}); });
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('dialog',d=>d.dismiss().catch(e=>errs.push('DIALOG non fermé : '+(e&&e.message||e))));
  const defil=()=>p.evaluate(()=>({scrollY:Math.round(window.scrollY),bodyScrollTop:Math.round(document.body.scrollTop)}));
  await p.goto(URL_LOCALE+'index.html'); await p.waitForTimeout(2200);
  const defilement={avantOuverture:await defil()};
  const bouton=p.locator('#nxNavToggle');
  if(cas.ctx.hasTouch) await bouton.tap(); else await bouton.click();
  let ouvert=false; for(let i=0;i<50&&!ouvert;i++){ await p.waitForTimeout(100);
    ouvert=await p.evaluate(()=>{ const s=document.querySelector('.side'); return document.body.classList.contains('nx-nav-open')&&!!s&&Math.abs(s.getBoundingClientRect().left)<1; }); }
  await p.waitForTimeout(300); defilement.apresStabilisation=await defil();
  const m=await p.evaluate(()=>{
    const side=document.querySelector('.side'), pied=side&&side.querySelector('.foot'), liens=pied?[...pied.querySelectorAll('a')]:[];
    const R=e=>{ const x=e.getBoundingClientRect(); return {haut:Math.round(x.top),bas:Math.round(x.bottom),g:Math.round(x.left),d:Math.round(x.right),cx:Math.round(x.left+x.width/2),cy:Math.round(x.top+x.height/2),l:Math.round(x.width),h:Math.round(x.height)}; };
    const vu=e=>{ if(!e) return {absent:true}; const r=R(e), sous=document.elementFromPoint(r.cx,r.cy);
      /* CORRECTIF-PANNE (22/12/2026) : un lien invisible, transparent ou désactivé n'est jamais « visible et cliquable », ni le défaut connu */
      const visible=e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&getComputedStyle(e).pointerEvents!=='none';
      return {...r,visible,dedans:visible&&r.l>0&&r.h>0&&r.haut>=0&&r.g>=0&&r.bas<=innerHeight&&r.d<=innerWidth,centreDansEcran:r.cx>=0&&r.cx<innerWidth&&r.cy>=0&&r.cy<innerHeight,
        cliquable:!!sous&&(sous===e||e.contains(sous)),rien:!sous,
        sous:sous?(sous===e||e.contains(sous)?'le lien':sous.tagName+(sous.id?'#'+sous.id:'')+'.'+String(sous.className).slice(0,30)):'rien (hors de l\'écran)'}; };
    return {ecran:innerWidth+'×'+innerHeight,W:innerWidth,H:innerHeight,menu:side?R(side):null,defilementMenu:side?side.scrollTop:null,pied:pied?R(pied):null,
      synchroniser:vu(liens.find(a=>/Synchroniser/.test(a.textContent))),deconnexion:vu(liens.find(a=>/Déconnexion/.test(a.textContent)))};
  });
  const d=JSON.stringify({ecran:m.ecran,menu:m.menu&&{haut:m.menu.haut,bas:m.menu.bas},pied:m.pied&&{haut:m.pied.haut,bas:m.pied.bas,l:m.pied.l,h:m.pied.h},defilementMenu:m.defilementMenu,
    deconnexion:m.deconnexion.absent?'absent':{haut:m.deconnexion.haut,bas:m.deconnexion.bas,centre:[m.deconnexion.cx,m.deconnexion.cy],sous:m.deconnexion.sous}});
  rec(G,'Menu ☰ ouvert par le bouton (menu entièrement à l\'écran, côté gauche)',ouvert,d);
  if(cas.grandeH){
    const th=reecrits['next-theme.css'], nb=Object.values(reecrits).reduce((s,x)=>s+x.n,0);
    rec(G,'Règle de Safari : tous les fichiers à réécrire se chargent (index.html, next-*.css, next-*.js)',echecsReecriture.length===0&&Object.keys(reecrits).length>0,
      echecsReecriture.length?'échecs : '+echecsReecriture.join(' | '):Object.keys(reecrits).length+' fichiers réécrits, '+nb+' remplacements');
    const vhDe=txt=>[...txt.matchAll(A6_SIDE)].map(x=>(x[0].match(new RegExp(A6_VH.source,'g'))||[]).join('+')||'aucun');
    const reglesApres=th?[...th.apres.matchAll(A6_SIDE)].map(x=>x[0]):[];
    rec(G,'Règle de Safari appliquée à next-theme.css (remplacements > 0, plus de vh / lvh dans ses règles .side servies)',!!th&&th.n>0&&reglesApres.length>0&&reglesApres.every(x=>!A6_VH1.test(x)),
      th?'remplacements : '+th.n+' ; vh des règles .side avant : '+vhDe(th.avant).join(', ')+' ; après : '+vhDe(th.apres).join(', ')+' ('+reglesApres.length+' règles .side)':'next-theme.css non réécrit (pas servi par la route)');
  }
  /* défaut connu (décision de Gab du 13/12, précisée le 20/12) : « À TRANCHER » seulement si le seul problème est d'être sous le bas de l'écran visible */
  const W=m.W, H=m.H;
  const seulementSousLeBas=e=>!!e&&!e.absent&&e.visible!==false&&e.l>0&&e.h>0&&e.haut>=0&&e.g>=0&&e.d<=W&&e.bas>H&&(e.centreDansEcran?e.cliquable===true:e.rien===true);
  const verdict=(nom,ok,connu,detail)=>{ const st=ok===true?true:cas.defautConnu&&connu===true?'À TRANCHER':false;
    rec(G,st==='À TRANCHER'?nom+' — DÉFAUT CONNU (OUTILLAGE-7) : correction proposée, pas encore appliquée':nom,st,(st===false&&cas.defautConnu?'HORS DU DÉFAUT CONNU (bloquant) : ':'')+detail); };
  const pd=m.pied;
  verdict('Pied du menu (synchro, « ⟳ Synchroniser · Déconnexion ») entier dans l\'écran visible',!!pd&&pd.l>0&&pd.h>0&&pd.haut>=0&&pd.g>=0&&pd.bas<=H&&pd.d<=W&&m.defilementMenu===0,
    !!pd&&m.defilementMenu===0&&seulementSousLeBas({...pd,centreDansEcran:true,cliquable:true}),d);
  verdict('« ⟳ Synchroniser » visible et cliquable (elementFromPoint au centre = le lien)',m.synchroniser.dedans===true&&m.synchroniser.cliquable===true,seulementSousLeBas(m.synchroniser),JSON.stringify(m.synchroniser));
  verdict('« Déconnexion » visible et cliquable (elementFromPoint au centre = le lien)',m.deconnexion.dedans===true&&m.deconnexion.cliquable===true,seulementSousLeBas(m.deconnexion),JSON.stringify(m.deconnexion));
  /* vrai toucher (téléphone) ou clic (PC) au centre, sans défilement, SEULEMENT si le centre est dans l'écran et que le lien y est sous le doigt ;
     cloudLogout remplacée par un espion (personne n'est déconnecté) */
  const dc=m.deconnexion; let okToucher=false, connuToucher=false, quoi;
  if(dc.absent) quoi='lien « Déconnexion » absent : pas de toucher';
  else if(!dc.centreDansEcran){ quoi='centre ['+dc.cx+','+dc.cy+'] hors de l\'écran visible '+m.ecran+' (sous le doigt : '+dc.sous+') : pas de toucher'; connuToucher=seulementSousLeBas(dc); }
  else {
    const prep=await p.evaluate(([x,y])=>{ window.__cpA6=0; const espion=function(){ window.__cpA6++; }; window.cloudLogout=espion; window.__cpA6espion=espion;
      const lien=[...document.querySelectorAll('.side .foot a')].find(a=>/Déconnexion/.test(a.textContent)), s=document.elementFromPoint(x,y);
      return {lien:!!lien&&!!s&&(s===lien||lien.contains(s)),sous:s?s.tagName+(s.id?'#'+s.id:'')+'.'+String(s.className).slice(0,30):'rien'}; },[dc.cx,dc.cy]);
    if(!prep.lien) quoi='centre ['+dc.cx+','+dc.cy+'] dans l\'écran mais sous le doigt : '+prep.sous+' (pas le lien) : pas de toucher';
    else if(!await p.evaluate(()=>window.cloudLogout===window.__cpA6espion)) quoi='window.cloudLogout n\'est plus l\'espion au moment du toucher : pas de toucher';
    else {
      if(cas.ctx.hasTouch) await p.touchscreen.tap(dc.cx,dc.cy); else await p.mouse.click(dc.cx,dc.cy);
      let attente='appel reçu';
      try{ await p.waitForFunction(()=>window.__cpA6>=1,null,{timeout:2000}); }catch(e){ attente='aucun appel en 2 s ('+String(e&&e.message||e).split('\n')[0].slice(0,60)+')'; }
      const appels=await p.evaluate(()=>window.__cpA6); await p.waitForTimeout(500);
      const appels500=await p.evaluate(()=>window.__cpA6), espion=await p.evaluate(()=>window.cloudLogout===window.__cpA6espion);
      defilement.apresToucher=await defil();
      okToucher=appels===1&&appels500===1&&espion;
      quoi='toucher en ['+dc.cx+','+dc.cy+'] (espion en place) ; '+attente+' ; appels de cloudLogout : '+appels+', puis '+appels500+' 500 ms plus tard ; espion toujours en place : '+(espion?'oui':'NON');
    }
  }
  verdict('Toucher « Déconnexion » appelle bien la déconnexion (espion, une fois)',okToucher,connuToucher,quoi+' ; défilement (info) : '+JSON.stringify(defilement));
  /* garde-fou BLOQUANT : le débordement connu a disparu (pied entier dans l'écran) alors que la constante dit encore « défaut connu » */
  if(cas.defautConnu&&!!pd&&pd.haut>=0&&pd.bas<=H) rec(G,'Le débordement connu du menu a disparu (pied entier dans l\'écran) : passer A6_DEFAUT_CONNU à false dans tests/suiteA.mjs (A6 redevient bloquant)',false,
    'pied de '+pd.haut+' à '+pd.bas+' px, écran '+m.ecran);
  rec(G,'Aucune erreur de page',errs.length===0,[...new Set(errs)].slice(0,6).join(' | '));
  await ctx.close();
}
await closeBrowser();
ecrireResultats('resA.json',RES);
RES.forEach(r=>console.log(r.ok.padEnd(5),'['+r.group+']',r.name,r.ok!=='PASS'?'— '+r.detail:''));
