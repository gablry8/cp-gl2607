import { ecrireResultats } from './env.mjs';
// Suite H — plateforme agréée SUPER PDP (écran « Facture électronique »), serveur simulé
import {page,rec,RES,closeBrowser,seed} from './lib.mjs';
import fs from 'fs';
import { EMISSION_COMPLETE } from './emission-complete.mjs';

/* faux serveur : remplace sb.functions.invoke ; mémorise les appels */
const MOCK=`(function(env){ ${EMISSION_COMPLETE}
  const chain=()=>{ const f=function(){ return P; }; const P=new Proxy(f,{get(t,k){ if(k==='then') return (res)=>Promise.resolve({data:[],error:null}).then(res); return chain(); },apply(){ return P; }}); return P; };
  window.__calls=[]; window.__state={connecte:false,env:env,valid:true,sent:0};
  const docs=[], seq={};
  const emission=p=>{ const ex=docs.find(d=>d.request_id===p.p_request_id); if(ex) return {data:{ok:true,deja:true,doc:ex}};
      const an=+String(p.p_date).slice(0,4), k=p.p_serie+an, n=(seq[k]=Math.max(seq[k]||0,p.p_min_numero||0)+1);
      const d={id:'d'+(docs.length+1),request_id:p.p_request_id,num:p.p_serie+'-'+an+'-'+String(n).padStart(3,'0'),type:p.p_type,origine:'emis',payload:p.p_payload,payload_hash:'h'}; docs.push(d); return {data:{ok:true,deja:false,doc:d}}; };
  const rpc=async(name,p)=>{ if(name==='cp_serveur_info') return {data:{documents:true}};
    if(name==='cp_emettre_document_complet') return cpEmissionComplete(p,emission,r=>docs.find(d=>d.request_id===r));
    if(name==='cp_emettre_document') return emission(p);
    if(name==='cp_document_fichiers'||name==='cp_document_evenement'||name==='cp_importer_ancien') return {data:{ok:true,doc:{id:'x'}}};
    if(name==='cp_state_push') return {data:{ok:true,updated_at:new Date().toISOString()}};
    return {data:null}; };
  window.sb={rpc,from:()=>chain(),channel:()=>({on(){return this;},subscribe(){return this;}}),removeChannel(){},auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({})},
    functions:{invoke:async(name,{body})=>{ __calls.push(body); const S=__state; const co={id:7,nom:env==='sandbox'?'Tricatel':'Gabriel Leroy',siren:env==='sandbox'?'000000001':'123456789'};
      switch(body.action){
        case 'status': return {data:S.connecte?{connecte:true,env:S.env,company:co,client_id:'abc123…'}:{connecte:false}};
        case 'connect': if(body.client_secret!=='bonsecret') return {data:{erreur:'identifiants',message:'SUPER PDP refuse ces identifiants : invalid_client'}}; S.connecte=true; return {data:{connecte:true,env:S.env,company:co}};
        case 'disconnect': S.connecte=false; return {data:{connecte:false}};
        case 'validate': S.lastXml=body.xml; return {data:{rapport:S.valid?{is_valid:true,profil:'EN16931',erreurs:[],avertissements:[]}:{is_valid:false,erreurs:[{message:'BR-FR-12 : adresse électronique du vendeur manquante',location:'/rsm:CrossIndustryInvoice'}],avertissements:[]}}};
        case 'send': S.sent++; S.lastSend=body; return {data:{id:1000+S.sent,direction:'out',events:[{status_code:'api:uploaded',status_text:'uploaded',created_at:(__REF.an+'-10-01T10:00:00Z')}],env:S.env}};
        case 'invoice': return {data:{id:body.id,events:[{status_code:'api:uploaded',created_at:(__REF.an+'-10-01T10:00:00Z')},{status_code:S.codeInvoice||'fr:205',status_text:S.codeInvoice==='fr:213'?'Rejetée':'Approuvée',created_at:(__REF.an+'-10-01T11:00:00Z')}]}};
        case 'list': return {data:{items:[{id:55,direction:'in',numero:'FA-889',date:(__REF.an+'-09-28'),vendeur:'Clim Distribution',total:1250.4,events:[{code:'fr:203',texte:'Mise à disposition',at:(__REF.an+'-09-28T09:00:00Z')}]}],has_after:false}};
        case 'event': S.lastEvent=body; return {data:{ok:true}};
        case 'directory': return {data:{entreprises:[{formal_name:'BOULANGERIE DUPRE'}],entrees:body.number==='552100554'?[{id:1}]:[],erreur_annuaire:null}};
        case 'download': return {data:{type:'application/xml',base64:btoa('<x/>')}};
      }
      return {data:{erreur:'action'}};
    }}};
  window.SESS={user:{id:'99999999-9999-4999-8999-999999999999',email:'g@x.fr'}};
})`;

async function setup(env,opts={}){
  const {p,ctx,errs}=await page({mobile:opts.mobile!==false?true:false});
  await p.evaluate(MOCK+'('+JSON.stringify(env)+')');
  await seed(p);
  /* AF1-B1a (24/12/2026) : le document de démonstration est fait AVANT le démarrage de la facturation réelle ; avant, l'essai vidait le SIRET en plein mode réel,
     ce que l'appli refuse maintenant (suite AK, AK2c). Ce que le contrôle « bloqué en compte réel » vérifie ne change pas. */
  const demo=env==='sandbox'?null:await p.evaluate(async()=>{ const acc=DEVIS.filter(x=>x.statut==='accepte'&&compute(x).totalHT>0), pro=acc.find(d=>d.cType==='Professionnel'), part=acc.find(d=>d.cType!=='Professionnel')||acc[1];
    const d=acc.find(x=>x!==pro&&x!==part&&!x.facSolde); d.cType='Professionnel'; d.cSiren='552100554'; await facturerDevis(d.id,'solde'); await new Promise(r=>setTimeout(r,150)); const c=document.getElementById('nx-pdf-close'); if(c) c.click(); return d.facSolde&&d.facSolde.num; });
  if(env!=='sandbox') await p.evaluate(()=>{ localStorage.setItem('cp2_facturation',JSON.stringify({debut:todayISO(),decideLe:'test',anciens:{},renommes:{},v:1})); /* 1.10 : facturation réelle démarrée explicitement */ Object.assign(P.entreprise,{nom:'Gabriel Leroy',siret:'12345678900012',adresse:'12 rue A',cp:'60000',ville:'Beauvais',natureChantier:'S',assurance:'Assureur Test n° 0001',assuranceZone:'France métropolitaine' /* 1.10 : mentions exigées en mode réel (suite L) */}); });
  /* une facture pro (SIREN) et une facture particulier */
  const nums=await p.evaluate(async()=>{
    const acc=DEVIS.filter(x=>x.statut==='accepte'&&compute(x).totalHT>0);
    const pro=acc.find(d=>d.cType==='Professionnel'), part=acc.find(d=>d.cType!=='Professionnel')||acc[1];
    P.entreprise.natureChantier='M'; /* 1.10 : nature des chantiers choisie explicitement dans Paramètres (défaut : à confirmer → S) */
    pro.cSiren='552100554'; part.cType='Particulier'; if(!part.conclusion) part.conclusion={mode:'locaux',date:todayISO(),preuve:{type:'papier',ref:'jeu de test'}}; /* 1.10 : contrat précisé (suite J) */
    await facturerDevis(pro.id,'solde'); await new Promise(r=>setTimeout(r,150)); const c1=document.getElementById('nx-pdf-close'); if(c1) c1.click();
    await facturerDevis(part.id,'solde'); await new Promise(r=>setTimeout(r,150)); const c2=document.getElementById('nx-pdf-close'); if(c2) c2.click();
    return {pro:pro.facSolde.num,part:part.facSolde.num};
  });
  nums.demo=demo; return {p,ctx,errs,nums};
}
const T=(p)=>p.evaluate(()=>((document.getElementById('mPdp')||{}).innerText||''));
const V=(p)=>p.evaluate(()=>((document.getElementById('nxpdp')||{}).innerText||''));
const wait=(p,ms=250)=>p.waitForTimeout(ms);

/* H1 — bac à sable : connexion, envoi, statuts */
{
  const {p,ctx,errs,nums}=await setup('sandbox');
  const nav=await p.evaluate(()=>!!document.querySelector('#nav a[data-v="nx_pdp"]'));
  rec('Super PDP','Menu « Facture électronique » présent',nav);
  await p.evaluate(()=>go('nx_pdp')); await wait(p);
  let v=await V(p);
  rec('Super PDP','Non connecté : formulaire client_id / client_secret',/Connecter SUPER PDP/.test(v)&&!!(await p.$('#nxpdpSec')),v.slice(0,120));
  await p.fill('#nxpdpId','abc123'); await p.fill('#nxpdpSec','mauvais'); await p.evaluate(()=>nxPdpConnect()); await wait(p);
  v=await V(p);
  rec('Super PDP','Mauvais identifiants : message clair, pas connecté',/refuse ces identifiants/.test(v),v.slice(-200));
  await p.fill('#nxpdpSec','bonsecret'); await p.evaluate(()=>nxPdpConnect()); await wait(p,400);
  v=await V(p);
  rec('Super PDP','Bons identifiants : « Connecté — compte de TEST » + Tricatel',/compte de TEST/.test(v)&&/Tricatel/.test(v),v.slice(0,300));
  const secretKept=await p.evaluate(()=>{ let s=''; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); s+=localStorage.getItem(k); } return /bonsecret/.test(s); });
  rec('Super PDP','Le secret n\'est stocké nulle part dans le téléphone',!secretKept);
  rec('Super PDP','Liste « Envoyer une facture » contient la facture pro',v.includes(nums.pro),nums.pro);
  /* envoi test */
  await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  let m=await T(p);
  rec('Super PDP','Envoi test : contrôle conforme puis confirmation (sociétés de test, -TEST)',/conforme/.test(m)&&/Burger Queen/.test(m)&&/-TEST/.test(m),m.slice(0,400));
  const xmlChk=await p.evaluate(()=>{ const x=__state.lastXml||''; return {seller:/000000001/.test(x),buyer:/000000002/.test(x),realCli:/552100554/.test(x),sch:/schemeID="0225"/.test(x)}; });
  const cad=await p.evaluate(n=>{ const x=__state.lastXml||''; const m=/BusinessProcessSpecifiedDocumentContextParameter><ram:ID>([A-Z]\d)</.exec(x); return {cadre:m&&m[1],avant:x.indexOf('BusinessProcess')<x.indexOf('GuidelineSpecified'),txt:/opération : livraison de biens et prestation de services/.test(x),modal:/cadre de facturation M1/.test(document.getElementById('mPdp').textContent)}; });
  rec('Super PDP','Cadre de facturation BT-23 (BR-FR-08) : M1 pour une facture de devis, affiché',cad.cadre==='M1'&&cad.avant&&cad.txt&&cad.modal,JSON.stringify(cad));
  await p.evaluate(n=>nxPdpSend(n,'S'),nums.pro); await wait(p,500);
  const cadS=await p.evaluate(()=>{ const x=__state.lastXml||''; return (/BusinessProcessSpecifiedDocumentContextParameter><ram:ID>([A-Z]\d)</.exec(x)||[])[1]+'|'+/figée à l.émission/.test((document.getElementById('mPdp')||{}).innerText||'')+'|'+(nxPdpMap().docs[Object.keys(nxPdpMap().docs)[0]]||{}).nature; });
  rec('Super PDP','1.10 : nature figée à l\'émission (changement refusé à l\'envoi, M1 conservé, expliqué)',/^M1\|true\|(undefined|M)$/.test(cadS),cadS);
  rec('Super PDP','XML de test : vendeur 000000001, acheteur 000000002, adresses 0225, pas le vrai client',xmlChk.seller&&xmlChk.buyer&&!xmlChk.realCli&&xmlChk.sch,JSON.stringify(xmlChk));
  await p.click('#nxpdpGo'); await wait(p,400);
  m=await T(p);
  const ext=await p.evaluate(()=>__state.lastSend&&__state.lastSend.external_id);
  rec('Super PDP','Envoyé : statut « Déposée », référence suffixée',/déposé sur la plateforme/.test(m)&&/Déposée/.test(m)&&/-TEST\d{5}$/.test(ext||''),ext+' | '+m.slice(0,200));
  await p.evaluate(()=>closeModal('mPdp'));
  await p.evaluate(()=>nxPdpRender()); await wait(p,600);
  v=await V(p);
  rec('Super PDP','Ouverture de l\'écran : statut mis à jour automatiquement (Approuvée)',/Approuvée/.test(v),v.slice(0,500));
  await p.evaluate(n=>nxPdpHistory(n),nums.pro); await wait(p);
  m=await T(p);
  rec('Super PDP','Historique : étapes datées + bouton copie déposée',/Approuvée/.test(m)&&/Copie déposée/.test(m),m.slice(0,300));
  await p.evaluate(()=>closeModal('mPdp'));
  /* rapport non conforme */
  await p.evaluate(()=>{ __state.valid=false; }); await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  m=await T(p); const sentBefore=await p.evaluate(()=>__state.sent);
  rec('Super PDP','Fichier non conforme : liste des erreurs, aucun envoi',/refusé par le contrôle/.test(m)&&/BR-FR-12/.test(m)&&!(await p.$('#nxpdpGo'))&&sentBefore===1,m.slice(0,300));
  await p.evaluate(()=>{ closeModal('mPdp'); __state.valid=true; });
  /* factures reçues */
  await p.evaluate(()=>nxPdpLoadReceived()); await wait(p);
  v=await V(p);
  rec('Super PDP','Factures reçues : fournisseur, montant, statut',/Clim Distribution/.test(v)&&/1\s?250,40/.test(v)&&/Mise à disposition/.test(v),v.slice(-400));
  await p.evaluate(()=>{ window.confirm=()=>true; window.prompt=()=>'Prix non conforme au devis'; });
  await p.evaluate(()=>nxPdpDecide(55,'fr:210')); await wait(p);
  const ev=await p.evaluate(()=>__state.lastEvent);
  rec('Super PDP','Refus d\'une facture reçue : statut fr:210 + motif transmis',ev&&ev.status_code==='fr:210'&&/Prix/.test(ev.reason),JSON.stringify(ev));
  /* annuaire */
  await p.fill('#nxpdpSiren','552100554'); await p.evaluate(()=>nxPdpLookup()); await wait(p);
  let d=await p.evaluate(()=>document.getElementById('nxpdpDirOut').innerText);
  rec('Super PDP','Annuaire : client trouvé et joignable',/BOULANGERIE/.test(d)&&/Peut recevoir/.test(d),d);
  await p.fill('#nxpdpSiren','12'); await p.evaluate(()=>nxPdpLookup()); await wait(p,100);
  d=await p.evaluate(()=>document.getElementById('nxpdpDirOut').innerText);
  rec('Super PDP','Annuaire : saisie invalide refusée sans appel serveur',/9 chiffres/.test(d),d);
  /* boutons ailleurs */
  await p.evaluate(()=>go('nx_avoirs')); await wait(p,400);
  const btn=await p.evaluate(n=>{ const b=[...document.querySelectorAll('#nxav .nxpdp-x')]; return {n:b.length,txt:b.map(x=>x.textContent).join('|'),st:/Approuvée/.test((document.getElementById('nxav')||{}).innerText||'')}; },nums.pro);
  rec('Super PDP','Écran Avoirs : boutons Envoyer/Renvoyer + statut',btn.n>=2&&/Renvoyer/.test(btn.txt)&&btn.st,JSON.stringify(btn));
  /* téléphone : boutons cliquables */
  await p.evaluate(()=>go('nx_pdp')); await wait(p,500);
  const tap=await p.evaluate(()=>{ const b=document.querySelector('#nxpdp .btn-pri.btn-sm'); if(!b) return 'absent'; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return el===b||b.contains(el)?'ok':'masqué par '+(el&&el.className); });
  rec('Super PDP','Téléphone : bouton « Envoyer » cliquable',tap==='ok',tap);
  /* déconnexion */
  await p.evaluate(()=>{ window.confirm=()=>true; nxPdpDisconnect(); }); await wait(p,300);
  v=await V(p);
  rec('Super PDP','Déconnexion : retour au formulaire',/Connecter SUPER PDP/.test(v));
  rec('Super PDP','Aucune erreur JavaScript (bac à sable)',errs.length===0,errs.join(' | '));
  await ctx.close();
}
/* H2 — compte réel : particulier refusé, pro sans SIREN refusé, pro avec SIREN envoyé vers le vrai client */
{
  const {p,ctx,errs,nums}=await setup('production',{mobile:false});
  await p.evaluate(()=>{ __state.connecte=true; });
  await p.evaluate(n=>nxPdpSend(n),nums.part); await wait(p,400);
  let m=await T(p);
  rec('Super PDP','Compte réel : facture particulier non envoyée (explication e-reporting)',/particulier/.test(m)&&/2027/.test(m)&&!(await p.$('#nxpdpGo')),m.slice(0,200));
  await p.evaluate(()=>closeModal('mPdp'));
  await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  m=await T(p);
  const x=await p.evaluate(()=>__state.lastXml||'');
  rec('Super PDP','Compte réel : facture pro → vrai client (SIREN), pas de -TEST',/552100554/.test(x)&&!/000000002/.test(x)&&!/-TEST/.test(m)&&/circuit officiel/.test(m),m.slice(0,300));
  await p.click('#nxpdpGo'); await wait(p,300);
  const ext=await p.evaluate(()=>__state.lastSend.external_id);
  rec('Super PDP','Compte réel : référence = numéro de facture',ext===nums.pro,ext);
  const env=await p.evaluate(n=>{ const e=nxEmisEntree(n), s=__state.lastSend||{}; return {doc:s.document_id,sid:e&&e.sid,xml:!!s.xml}; },nums.pro);
  rec('Super PDP','1.10 (R2) : compte réel → identifiant du document du registre envoyé, jamais le XML de l\'appareil',env.doc&&env.doc===env.sid&&!env.xml,JSON.stringify(env));
  rec('Super PDP','1.10 : facture du compte réel émise avec le numéro du serveur (F-)',/^F-\d{4}-\d{3}$/.test(nums.pro),nums.pro);
  /* renvoi : bloqué si le dépôt précédent est accepté, permis après un rejet technique (fr:213) */
  await p.evaluate(()=>closeModal('mPdp')); await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  m=await T(p);
  rec('Super PDP','Renvoi bloqué : facture déjà déposée (statut relu sur la plateforme)',/déjà déposée/.test(m)&&!(await p.$('#nxpdpGo'))&&(await p.evaluate(()=>__state.sent))===1,m.slice(0,200));
  await p.evaluate(()=>{ closeModal('mPdp'); __state.codeInvoice='fr:213'; }); await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  rec('Super PDP','Renvoi permis après un rejet technique (fr:213)',!!(await p.$('#nxpdpGo')),(await T(p)).slice(0,160));
  await p.evaluate(()=>{ closeModal('mPdp'); __state.codeInvoice='fr:210'; }); await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  m=await T(p);
  rec('Super PDP','Refusée par le client (fr:210) : pas de renvoi, « à confirmer »',/refusée par le client/i.test(m)&&/à confirmer/.test(m)&&!(await p.$('#nxpdpGo')),m.slice(0,200));
  /* document de démonstration : jamais sur la plateforme réelle */
  const tnum=nums.demo; await p.evaluate(()=>closeModal('mPdp')); /* fait avant le démarrage (setup) */
  await p.evaluate(n=>nxPdpSend(n),tnum); await wait(p,400);
  m=await T(p);
  rec('Super PDP','Document de démonstration (TEST) bloqué en compte réel',/^TEST-/.test(tnum||'')&&/démonstration/.test(m)&&!(await p.$('#nxpdpGo')),tnum+' '+m.slice(0,160));
  /* numéro porté par deux documents : envoi bloqué */
  await p.evaluate(()=>{ closeModal('mPdp'); const y=new Date().getFullYear(); DEP.push({id:'q1',cNom:'A',cType:'Professionnel',cSiren:'552100554',date:todayISO(),statut:'facturee',facNum:'F-'+y+'-077',facDate:todayISO(),itype:'dep',heures:1,pieces:[]},{id:'q2',cNom:'B',cType:'Professionnel',cSiren:'552100554',date:todayISO(),statut:'facturee',facNum:'F-'+y+'-077',facDate:todayISO(),itype:'dep',heures:1,pieces:[]}); save(LS.dep,DEP); });
  await p.evaluate(()=>nxPdpSend('F-'+new Date().getFullYear()+'-077')); await wait(p,400);
  m=await T(p);
  rec('Super PDP','Numéro en double : envoi bloqué',/deux documents différents/.test(m)&&!(await p.$('#nxpdpGo')),m.slice(0,160));
  /* hors ligne / pas de session */
  await p.evaluate(()=>{ closeModal('mPdp'); window.SESS=null; go('nx_pdp'); }); await wait(p,300);
  const v=await V(p);
  rec('Super PDP','Sans connexion cloud : message, pas de plantage',/Connecte-toi au cloud/.test(v),v.slice(0,200));
  rec('Super PDP','Aucune erreur JavaScript (compte réel)',errs.length===0,errs.join(' | '));
  await ctx.close();
}
/* H3 — P6 (31/10/2026, M4 C7) : environnement annoncé par la plateforme autre que exactement « sandbox » (ici « Production »)
   → compte RÉEL avec tous ses contrôles (avant : tout ce qui n'était pas exactement « production » passait en bac à sable) ;
   la valeur brute est montrée sur l'écran et enregistrée dans l'historique des envois. */
{
  const {p,ctx,errs,nums}=await setup('Production',{mobile:false});
  await p.evaluate(()=>{ __state.connecte=true; });
  await p.evaluate(()=>go('nx_pdp')); await wait(p,500);
  const v=await V(p);
  rec('Super PDP','P6 : environnement « Production » (valeur inattendue) → écran « compte réel », valeur reçue affichée',/Connecté — compte réel/.test(v)&&!/compte de TEST/.test(v)&&/« Production »/.test(v),v.slice(0,400));
  await p.evaluate(n=>nxPdpSend(n),nums.part); await wait(p,400);
  let m=await T(p);
  rec('Super PDP','P6 : environnement inattendu → facture particulier refusée comme en compte réel',/particulier/.test(m)&&/2027/.test(m)&&!(await p.$('#nxpdpGo')),m.slice(0,200));
  await p.evaluate(()=>closeModal('mPdp'));
  await p.evaluate(n=>nxPdpSend(n),nums.pro); await wait(p,500);
  m=await T(p);
  const x=await p.evaluate(()=>__state.lastXml||'');
  rec('Super PDP','P6 : environnement inattendu → facture pro vers le vrai client (SIREN), pas de -TEST, circuit officiel',/552100554/.test(x)&&!/000000002/.test(x)&&!/-TEST/.test(m)&&/circuit officiel/.test(m),m.slice(0,300));
  await p.click('#nxpdpGo'); await wait(p,300);
  const s=await p.evaluate(n=>{ const e=nxEmisEntree(n), s=__state.lastSend||{}, h=nxPdpLastStatus(n)||{}; return {doc:s.document_id,sid:e&&e.sid,xml:!!s.xml,ext:s.external_id,env:h.env,brut:h.env_brut}; },nums.pro);
  rec('Super PDP','P6 : environnement inattendu → identifiant du document du registre envoyé, jamais le XML de l\'appareil',!!(s.doc&&s.doc===s.sid&&!s.xml&&s.ext===nums.pro),JSON.stringify(s));
  rec('Super PDP','P6 : historique : envoi classé réel + valeur brute « Production » enregistrée',s.env==='production'&&s.brut==='Production',JSON.stringify(s));
  rec('Super PDP','Aucune erreur JavaScript (environnement inattendu)',errs.length===0,errs.join(' | '));
  await ctx.close();
}
/* H-erreurs — messages précis : service absent (404), service injoignable, hors ligne, erreur HTTP */
{
  const {p,ctx,errs}=await page({mobile:false});
  await p.evaluate(MOCK+'("sandbox")'); await seed(p);
  const r=await p.evaluate(async()=>{
    const resp=(st,body)=>({status:st,json:async()=>{ if(body===undefined) throw new Error('pas de json'); return body; }});
    const out={};
    sb.functions.invoke=async()=>({data:null,error:{name:'FunctionsHttpError',context:resp(404,{code:'NOT_FOUND',message:'Requested function was not found'})}}); out.absent=await nxPdpApi({action:'status'});
    sb.functions.invoke=async()=>({data:null,error:{name:'FunctionsFetchError',context:new TypeError('Failed to fetch')}}); out.injoignable=await nxPdpApi({action:'status'});
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false}); out.horsLigne=await nxPdpApi({action:'status'}); Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    sb.functions.invoke=async()=>({data:null,error:{name:'FunctionsHttpError',context:resp(500)}}); out.http=await nxPdpApi({action:'status'});
    sb.functions.invoke=async()=>({data:null,error:{name:'FunctionsHttpError',context:resp(401,{erreur:'acces',message:'Compte non autorisé'})}}); out.metier=await nxPdpApi({action:'status'});
    return out; });
  rec('Super PDP','Service absent (404) : message « pas installé », plus « Serveur injoignable »',r.absent.erreur==='service_absent'&&/pas installé/.test(r.absent.message),JSON.stringify(r.absent));
  rec('Super PDP','Service injoignable : causes possibles expliquées',r.injoignable.erreur==='reseau'&&/ne répond pas/.test(r.injoignable.message)&&/superpdp/.test(r.injoignable.message),JSON.stringify(r.injoignable));
  rec('Super PDP','Appareil hors ligne : « Pas de connexion internet »',/Pas de connexion internet/.test(r.horsLigne.message),JSON.stringify(r.horsLigne));
  rec('Super PDP','Erreur HTTP sans détail : code affiché',r.http.erreur==='http'&&/HTTP 500/.test(r.http.message),JSON.stringify(r.http));
  rec('Super PDP','Erreur métier du service : message du service conservé',r.metier.erreur==='acces'&&r.metier.message==='Compte non autorisé',JSON.stringify(r.metier));
  rec('Super PDP','Aucune erreur JavaScript (messages d\'erreur)',errs.length===0,errs.join(' | '));
  await ctx.close();
}
await closeBrowser();
ecrireResultats('resH.json',RES);
RES.forEach(r=>console.log(r.ok.padEnd(5),'['+r.group+']',r.name,r.ok!=='PASS'?'— '+r.detail:''));
