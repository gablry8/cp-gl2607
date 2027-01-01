/* ============================================================
   ClimPilot Next — next-assistant.js  (couche additive, v1)
   L'ASSISTANT : boîte de réception des propositions de l'agent IA
   + note rapide dictée + catalogue publié pour l'agent.

   Principe : l'agent (Claude) dépose des propositions dans la table
   Supabase `climpilot_inbox`. L'appli les affiche ; Gabriel valide.
     - note / tache / rdv  (statut 'auto')  → enregistrées toutes seules
     - devis / intervention / message (statut 'a_valider') → rien n'est
       créé ni envoyé sans son clic. Un devis proposé s'ouvre PRÉ-REMPLI
       dans le formulaire : les PRIX sont calculés par ClimPilot, jamais
       par l'IA. La proposition n'est soldée qu'à l'enregistrement.
   Catalogue : l'appli publie (clé synchronisée cp2_agent_catalog) la
   liste des types, options, articles, clients… que l'agent a le droit
   d'utiliser — il ne peut rien inventer hors de ce catalogue.
   Chargé en dernier dans index.html.
   ============================================================ */
(function(){
  'use strict';

  var TABLE = 'climpilot_inbox';
  var CAT_KEY = 'cp2_agent_catalog';
  var DONE_KEY = 'cpnext_inbox_done';          /* ids déjà importés (anti-doublon, local) */
  var ROWS = [], RECENT = [], STATE = 'init', LAST_ERR = '';
  /* 19/10/2026 : « à valider » = les 100 plus récentes + le nombre exact (badge) ; « traité » = les 25 dernières */
  var LIM_A_VALIDER = 100, LIM_TRAITES = 25, NB_A_VALIDER = 0;
  var ICO = {note:'📝',tache:'✅',rdv:'📅',devis:'📄',intervention:'🔧',message:'✉️',machine:'❄️',client:'👤',article:'🏷️',autre:'💡'};
  var LBL = {note:'Note',tache:'Tâche',rdv:'Rendez-vous',devis:'Devis',intervention:'Intervention',message:'Message client',machine:'Machine',client:'Client',article:'Article',autre:'Autre'};
  var DONE_LBL = {note:'ajouté à « À faire »',tache:'ajouté à « À faire »',machine:'ajoutée à la bibliothèque',client:'ajouté aux clients',article:'ajouté à la base de prix'};

  function esc(s){ return window.cpEsc(s); } /* S : une seule fonction d'échappement, celle du cœur */
  function toastX(m,t){ try{ if(window.nxToast) return window.nxToast(m,t); }catch(e){} try{ toast(m); }catch(e){} }
  function pad(n){ return (n<10?'0':'')+n; }
  function dISO(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
  function fmtWhen(ts){ try{ var d=new Date(ts); return d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } }
  function lsGet(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function cloudOk(){ try{ return !!(sb && SESS && SESS.user); }catch(e){ return false; } }

  /* ---------- 1. Analyse légère d'une note dictée (sans IA) ---------- */
  var JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
  function parseNote(txt){
    var t=String(txt||'').trim(), low=t.toLowerCase(), now=new Date(), due=null, heure='';
    if(/apr[eè]s[- ]demain/.test(low)){ due=new Date(now); due.setDate(due.getDate()+2); }
    else if(/\bdemain\b/.test(low)){ due=new Date(now); due.setDate(due.getDate()+1); }
    else if(/aujourd'?hui|ce soir|ce matin|cet apr[eè]s-midi|tout [àa] l'heure/.test(low)){ due=new Date(now); }
    else {
      for(var i=0;i<7;i++){ if(new RegExp('\\b'+JOURS[i]+'\\b').test(low)){ due=new Date(now); var diff=(i-now.getDay()+7)%7; if(diff===0) diff=7; due.setDate(due.getDate()+diff); break; } }
      var m=low.match(/\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?\b/);
      if(!due && m){ var y=m[3]?(+m[3]<100?2000+(+m[3]):+m[3]):now.getFullYear(); var dd=new Date(y,+m[2]-1,+m[1]); if(!isNaN(dd)) due=dd; }
    }
    var h=low.match(/\b(?:à|a|vers)?\s*(\d{1,2})\s*h\s*(\d{2})?\b/);
    if(h && +h[1]<24) heure=pad(+h[1])+':'+(h[2]||'00');
    var prio = /urgent|vite|important|imp[ée]ratif|sans faute/.test(low) ? 'high' : 'medium';
    var cat='Autre';
    if(/rappeler|appeler|client|devis|relancer/.test(low)) cat='Client';
    if(/fournisseur|commande|livraison|re[çc]oit|recevoir|colis/.test(low)) cat='Fournisseur';
    if(/chantier|pose|installation|d[ée]pannage|intervention|visite/.test(low)) cat='Chantier';
    if(/stock|mat[ée]riel|pi[èe]ce/.test(low)) cat=(cat==='Autre'?'Stock':cat);
    if(/urssaf|imp[ôo]t|banque|assurance|facture|compta|papier/.test(low)) cat='Administratif';
    if(/entretien|contrat/.test(low)) cat=(cat==='Autre'?'Entretien':cat);
    var title=t.charAt(0).toUpperCase()+t.slice(1);
    if(heure && title.indexOf(heure.replace(':00','h'))<0 && !/\d\s*h/.test(title)) title=heure.replace(':','h')+' — '+title;
    return {title:title, due:due?dISO(due):'', heure:heure, priority:prio, cat:cat};
  }
  window.nxaParseNote = parseNote;

  /* ---------- 2. Ajout d'une tâche via le module À faire existant ---------- */
  function addTask(o){
    if(typeof window.nxOpenTaskModal!=='function' || typeof window.nxSaveTask!=='function') return false;
    if(!String(o.title||'').trim()) return false;
    try{
      var before=lsGet('cpnext_tasks',[]).length;
      window.nxOpenTaskModal();
      var set=function(id,v){ var e=document.getElementById(id); if(e) e.value=v; };
      set('nxTaskTitle', o.title||'');
      set('nxTaskDue', o.due||'');
      set('nxTaskPriority', ['high','medium','low'].indexOf(o.priority)>=0?o.priority:'medium');
      var catEl=document.getElementById('nxTaskCat');
      if(catEl){ var ok=[].some.call(catEl.options,function(op){return op.value===o.cat;}); catEl.value=ok?o.cat:'Autre'; }
      set('nxTaskLink', o.link||'');
      window.nxSaveTask();
      return lsGet('cpnext_tasks',[]).length>before; /* vérifié : la tâche est bien enregistrée */
    }catch(e){ return false; }
  }
  window.nxaAddTask = addTask;

  /* ---------- 3. Note rapide (champ + dictée clavier / micro) ---------- */
  function quickPreview(){
    var ta=document.getElementById('nxaQuick'), pv=document.getElementById('nxaQuickPv'); if(!ta||!pv) return;
    var v=ta.value.trim(); if(!v){ pv.innerHTML=''; return; }
    var p=parseNote(v);
    pv.innerHTML='<span class="nxa-chip">'+esc(p.cat)+'</span>'+(p.due?'<span class="nxa-chip">📅 '+esc(new Date(p.due+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))+'</span>':'<span class="nxa-chip mute">sans date</span>')+(p.heure?'<span class="nxa-chip">🕕 '+esc(p.heure.replace(':','h'))+'</span>':'')+(p.priority==='high'?'<span class="nxa-chip hot">urgent</span>':'');
  }
  window.nxaQuickPreview = quickPreview;
  window.nxaQuickSave = function(){
    var ta=document.getElementById('nxaQuick'); if(!ta) return;
    var v=ta.value.trim(); if(!v){ toastX('Dicte ou écris ta note d\'abord','warn'); return; }
    var p=parseNote(v); p.link='Note rapide';
    if(addTask(p)){ ta.value=''; quickPreview(); toastX('📝 Note enregistrée dans « À faire »'+(p.due?' pour le '+new Date(p.due+'T12:00:00').toLocaleDateString('fr-FR'):''),'ok'); }
    else toastX('Impossible d\'enregistrer la note (module À faire absent)','warn');
    renderAssist();
  };
  /* micro navigateur si disponible (Chrome PC/Android) ; sinon la dictée du clavier iPhone fait le travail */
  var REC=null;
  window.nxaMic = function(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    var ta=document.getElementById('nxaQuick');
    if(!SR){ toastX('Sur iPhone : touche le champ puis le 🎙️ du clavier pour dicter','warn'); if(ta) ta.focus(); return; }
    if(REC){ try{ REC.stop(); }catch(e){} REC=null; return; }
    try{
      REC=new SR(); REC.lang='fr-FR'; REC.interimResults=false; REC.continuous=false;
      var btn=document.getElementById('nxaMicBtn'); if(btn) btn.classList.add('on');
      REC.onresult=function(ev){ var t=''; for(var i=0;i<ev.results.length;i++) t+=ev.results[i][0].transcript; if(ta){ ta.value=(ta.value?ta.value+' ':'')+t; quickPreview(); } };
      REC.onend=function(){ REC=null; var b=document.getElementById('nxaMicBtn'); if(b) b.classList.remove('on'); };
      REC.onerror=function(){ toastX('Micro indisponible — utilise la dictée du clavier','warn'); };
      REC.start();
    }catch(e){ REC=null; toastX('Micro indisponible — utilise la dictée du clavier','warn'); }
  };

  /* ---------- 4. Catalogue publié pour l'agent ---------- */
  function uniq(a){ var s={},o=[]; a.forEach(function(x){ if(x!=null && x!=='' && !s[x]){ s[x]=1; o.push(x); } }); return o; }
  function buildCatalog(){
    var c={v:1};
    try{
      var ft=document.getElementById('f_type'); c.types=ft?[].map.call(ft.options,function(o){return o.value;}):Object.keys(TYPEUNITS);
      c.typeUnits=TYPEUNITS; c.splitPowers=SPLIT_POWERS; c.splitCables=SPLIT_CABLES; c.groupCables=GROUP_CABLES;
      c.zones=Object.keys(P.zone); c.acces={'0':'Facile','moyen':'Moyen','diff':'Difficile'};
      c.tests={'0':'Aucun','vide':'Tirage au vide','azote':'Test azote','etanch':'Contrôle étanchéité','azote+vide':'Test azote + tirage au vide','azote+vide+etanch':'Azote + vide + étanchéité'};
      c.taille=['auto','petit','moyen','gros']; c.mes=Object.keys(P.mes||{}); c.brasure=Object.keys(P.bras||{});
      c.tauxHoraire=P.defaultRate; c.taux=P.rates||[];
      c.liaisons=PRIX.filter(function(p){return p.cat==='Cuivre';}).map(function(p){return p.nom;});
      c.goulottes=PRIX.filter(function(p){return p.cat==='Goulotte'&&p.unite==='m';}).map(function(p){return p.nom;});
      c.supports=PRIX.filter(function(p){return p.cat==='Supports';}).map(function(p){return p.nom;});
      c.pompes=PRIX.filter(function(p){return p.cat==='Pompe';}).map(function(p){return p.nom;});
      var byCat={}; PRIX.forEach(function(p){ (byCat[p.cat||'Divers']=byCat[p.cat||'Divers']||[]).push(p.nom); }); c.articles=byCat;
      c.kits=Object.keys(typeof KITS!=='undefined'?KITS:{});
      c.depPannes=Object.keys(P.depPannes||{}); c.depTaux=(P.dep&&P.dep.taux)||null;
      c.machinesConnues=(MACHLIB||[]).map(function(m){return {marque:m.marque,ref:m.ref,achat:m.achat};});
      try{ if(window.NXD2&&NXD2.modules){ var fd={}; Object.keys(NXD2.modules).forEach(function(k){ var m=NXD2.modules[k]; if(m&&m.assistant&&m.assistant.type) fd[m.assistant.type]=m.assistant.consigne; }); if(Object.keys(fd).length){ c.formatsDevis=fd; c.types=(c.types||[]).concat(Object.keys(fd).filter(function(t){ return (c.types||[]).indexOf(t)<0; })); } } }catch(e){}
      c.clients=(CLIENTS||[]).map(function(x){return {nom:x.nom,ville:x.ville||'',tel:x.tel||'',mail:x.mail||'',type:x.type||'',adr:x.adr||'',zone:x.lastZone||''};});
    }catch(e){ c.erreur=String(e&&e.message||e); }
    return c;
  }
  function publishCatalog(){
    try{
      var c=buildCatalog(), s=JSON.stringify(c);
      if(localStorage.getItem(CAT_KEY)!==s){
        if(typeof save==='function') save(CAT_KEY,c); else localStorage.setItem(CAT_KEY,s);
      }
    }catch(e){}
  }
  window.nxaCatalog = buildCatalog;
  try{ if(Array.isArray(SYNC_KEYS) && SYNC_KEYS.indexOf(CAT_KEY)<0) SYNC_KEYS.push(CAT_KEY); }catch(e){}

  /* ---------- 5. Boîte de réception (Supabase) ---------- */
  function fetchInbox(){
    if(!cloudOk()){ STATE='offline'; renderAssist(); setBadge(); return Promise.resolve(); }
    var since=new Date(Date.now()-7*86400000).toISOString();
    /* 19/10/2026 — trois lectures séparées. Avant : UNE requête qui prenait les 200 lignes les PLUS ANCIENNES (à valider
       et traitées de la semaine mêlées) : avec beaucoup de demandes du site, les nouvelles n'apparaissaient plus du tout. */
    var qV=sb.from(TABLE).select('*',{count:'exact'}).eq('statut','a_valider').order('created_at',{ascending:false}).limit(LIM_A_VALIDER);
    var qA=sb.from(TABLE).select('*').eq('statut','auto').order('created_at',{ascending:true}).limit(50);
    var qT=sb.from(TABLE).select('*').in('statut',['valide','rejete']).gte('traite_at',since).order('traite_at',{ascending:false}).limit(LIM_TRAITES);
    return Promise.all([qV,qA,qT])
      .then(function(rs){
        var err=rs.map(function(r){ return r&&r.error; }).filter(Boolean)[0];
        if(err){ STATE=/does not exist|not find|PGRST205|42P01/i.test((err.message||'')+(err.code||''))?'notable':'error'; LAST_ERR=err.message||''; }
        else { STATE='ok'; LAST_ERR=''; }
        var v=rs[0]&&!rs[0].error?rs[0]:null;
        ROWS=v?(v.data||[]):[]; NB_A_VALIDER=v?(typeof v.count==='number'?v.count:ROWS.length):0;
        RECENT=(rs[2]&&!rs[2].error&&rs[2].data)||[];
        return autoImport((rs[1]&&!rs[1].error&&rs[1].data)||[]);
      })
      .catch(function(e){ STATE='error'; LAST_ERR=String(e&&e.message||e); })
      .then(function(){ renderAssist(); setBadge(); });
  }
  window.nxaRefresh = fetchInbox;

  function mark(id,statut){
    if(!cloudOk()) return Promise.resolve();
    return sb.from(TABLE).update({statut:statut,traite_at:new Date().toISOString()}).eq('id',id)
      .then(function(r){ if(r&&r.error) toastX('⚠ Boîte de réception : '+r.error.message,'warn'); })
      .catch(function(){});
  }

  /* Texte venant de l'IA ou d'un e-mail : on retire tout balisage HTML avant de l'injecter dans l'appli */
  function cleanDeep(v){
    if(typeof v==='string') return cpTexteSain(v.replace(/[<>]/g,'').replace(/javascript:/gi,''),5000); /* S3 : caractères de contrôle retirés aussi */
    if(Array.isArray(v)) return v.slice(0,50).map(cleanDeep);
    if(v&&typeof v==='object'){ var o={}; Object.keys(v).slice(0,60).forEach(function(k){ o[k]=cleanDeep(v[k]); }); return o; }
    return v;
  }
  window.nxaClean = cleanDeep;
  /* Réservation atomique : un seul appareil importe un élément ; s'il échoue, l'élément est remis en file */
  function claim(id){
    if(!cloudOk()) return Promise.resolve(false);
    return sb.from(TABLE).update({statut:'valide',traite_at:new Date().toISOString()}).eq('id',id).eq('statut','auto').select('id')
      .then(function(r){ return !!(r && !r.error && r.data && r.data.length); }).catch(function(){ return false; });
  }
  function release(id){ if(!cloudOk()) return Promise.resolve(); return sb.from(TABLE).update({statut:'auto',traite_at:null}).eq('id',id).then(function(){}).catch(function(){}); }
  function applyAuto(x){
    var p=cleanDeep(x.payload||{});
    if(x.kind==='note'||x.kind==='tache'){
      var o=parseNote(p.texte||x.titre||'');
      if(p.echeance) o.due=String(p.echeance).slice(0,10);
      if(p.priorite) o.priority=p.priorite;
      if(p.categorie) o.cat=p.categorie;
      o.title=cleanDeep(x.titre||'')||o.title; o.link='Assistant IA';
      if(p.heure && !/\d\s*h/i.test(o.title)) o.title=String(p.heure).replace(':','h')+' — '+o.title;
      if(!String(o.title||'').trim()) return 'invalide';
      return addTask(o);
    }
    if(x.kind==='machine') return applyMachine(p);
    if(x.kind==='client') return applyClient(p);
    if(x.kind==='article') return applyArticle(p);
    return true; /* rdv déjà dans l'agenda, autre : simple trace */
  }
  function autoImport(rows){
    var done=lsGet(DONE_KEY,[]), chain=Promise.resolve(), imported=[];
    rows.forEach(function(x){
      chain=chain.then(function(){
        if(x.kind==='article'&&articleSansPrix(cleanDeep(x.payload||{}))&&done.indexOf(x.id)<0) return laisserAValider(x);   /* PETITS-3 (lot 4) */
        return claim(x.id).then(function(got){
          if(!got) return;                                   /* déjà pris par un autre appareil */
          if(done.indexOf(x.id)>=0){ imported.push(x); return; } /* déjà appliqué ici (reprise) */
          var res=false; try{ res=applyAuto(x); }catch(e){ res=false; }
          if(res==='invalide'){ return mark(x.id,'rejete'); }  /* contenu vide : écarté, pas de boucle */
          var okApply=res!==false;
          if(okApply){ done.push(x.id); x.statut='valide'; x.traite_at=new Date().toISOString(); imported.push(x); }
          else return release(x.id);                         /* échec : on remet en file, rien n'est perdu */
        });
      });
    });
    return chain.then(function(){ if(imported.length){ lsSet(DONE_KEY,done.slice(-500)); RECENT=imported.concat(RECENT); } });
  }

  /* --- enregistrements automatiques (données internes, pas client) --- */
  function applyMachine(p){
    try{
      if(!p.marque && !p.ref) return false;
      var m={marque:String(p.marque||'').trim(), ref:String(p.ref||'').trim()+(p.puissance_kw&&String(p.ref||'').indexOf('kW')<0?' ('+p.puissance_kw+' kW)':''), achat:+p.achat||0, marge:+p.marge||35};
      var j=MACHLIB.findIndex(function(z){ return (z.marque||'').toLowerCase()===m.marque.toLowerCase() && (z.ref||'').toLowerCase()===m.ref.toLowerCase(); });
      if(j>=0){ if(!m.achat) m.achat=MACHLIB[j].achat; MACHLIB[j]=Object.assign({},MACHLIB[j],m); } else MACHLIB.push(m);
      save(LS.machlib,MACHLIB); toastX('❄️ Machine enregistrée : '+(m.marque+' '+m.ref).trim(),'ok'); return true;
    }catch(e){ return false; }
  }
  function applyClient(p){
    try{
      var nom=String(p.nom||'').trim(); if(!nom) return false;
      var i=CLIENTS.findIndex(function(c){ return (c.nom||'').toLowerCase()===nom.toLowerCase(); });
      var c=i>=0?CLIENTS[i]:{id:uid(),nom:nom,tel:'',mail:'',type:'Particulier',adr:'',ville:'',notes:''};
      ['tel','mail','adr','ville','siren'].forEach(function(k){ if(p[k]) c[k]=String(p[k]); });
      if(p.type==='Professionnel'||p.type==='Particulier') c.type=p.type;
      if(p.notes) c.notes=(c.notes?c.notes+'\n':'')+p.notes;
      if(i<0) CLIENTS.push(c);
      save(LS.clients,CLIENTS); toastX('👤 Client '+(i<0?'ajouté':'mis à jour')+' : '+nom,'ok'); return true;
    }catch(e){ return false; }
  }
  /* PETITS-3 (lot 4) : un article déjà connu (à Gab, ou des prix embarqués) ne perd plus son prix, sa marge et sa catégorie quand il est redicté.
     Noms comparés sans les majuscules ni les espaces en trop ; nom identique d'abord. Rend {ex : article, mien : oui/non}, ou null. */
  function articleConnu(nom,customs){
    var cle=function(s){ return String(s||'').toLowerCase().replace(/\s+/g,' ').trim(); }, k=cle(nom);
    var dans=function(L){ return L.find(function(z){ return z.nom===nom; })||L.find(function(z){ return cle(z.nom)===k; }); };
    var ex=dans(customs); if(ex) return {ex:ex,mien:true}; ex=dans(PRIX); return ex?{ex:ex,mien:false}:null;
  }
  function nbDicte(v){ var n=Number(String(v==null?'':v).replace(/\s/g,'').replace(',','.')); return n>0?n:0; }
  function articleSansPrix(p){ var nom=String((p&&p.nom)||'').trim(); return !!nom&&!nbDicte(p.achat)&&!!articleConnu(nom,load(LS.custom,[])); }
  var SANS_PRIX='Cet article existe déjà dans ta base et tu n\'as pas dit de prix : rien n\'a été changé. Pour changer son prix, redicte-le avec le prix ou modifie-le dans « Base de prix ». Sinon, touche « OK, traité ».';
  /* passage « auto » → « à valider », d'un seul coup (un seul appareil le fait) : la ligne n'est plus relue comme automatique. Coupure : elle reste « auto », rien n'est perdu */
  function laisserAValider(x){
    var p=Object.assign({},x.payload), av=(Array.isArray(p.a_verifier)?p.a_verifier:[]).filter(function(t){ return t!==SANS_PRIX; }); p.a_verifier=av.concat(SANS_PRIX);
    return sb.from(TABLE).update({statut:'a_valider',traite_at:null,payload:p}).eq('id',x.id).eq('statut','auto').select('id').then(function(r){
      if(r&&r.error) throw new Error(r.error.message);
      if(r&&r.data&&r.data.length){ x.statut='a_valider'; x.payload=p; ROWS.unshift(x); NB_A_VALIDER++;
        DISPLAY.forEach(function(m){ (m.items||[]).forEach(function(it){ if(it.id===x.id) it.statut='a_valider'; }); }); renderThread(); }   /* la conversation ne dit plus « ajouté à la base de prix » */
    }).catch(function(e){ console.warn('ClimPilot (PETITS-3) article laissé en attente, revu à la prochaine lecture :',e); });
  }
  function applyArticle(p){
    try{
      var nom=String(p.nom||'').trim(); if(!nom) return false;
      var customs=load(LS.custom,[]), connu=articleConnu(nom,customs);
      if(connu){
        var prix=nbDicte(p.achat), marge=nbDicte(p.marge); if(!prix) return false;
        var a=connu.ex;
        if(!connu.mien){ a=Object.assign({},connu.ex,{id:uid(),src:'local'}); customs.push(a); }   /* prix embarqué : sa version à lui, avec sa catégorie, son unité et sa marge */
        if(Math.round((+a.achat||0)*100)!==Math.round(prix*100)) (a.hist=(a.hist||[]).slice()).push({date:todayISO(),achat:a.achat,four:a.catFour||''});   /* comme next-catalogue.js */
        a.achat=prix; if(marge) a.marge=marge; if(p.cat) a.cat=p.cat; if(p.unite) a.unite=p.unite;
        save(LS.custom,customs); try{ rebuildPrix(); }catch(e){ console.warn('ClimPilot : base de prix non relue :',e); }
        toastX('🏷️ Article mis à jour : '+a.nom,'ok'); return true;
      }
      var o={id:uid(),nom:nom,cat:p.cat||'Divers',unite:p.unite||'unité',achat:+p.achat||0,marge:+p.marge||35,verif:true,src:'local'};
      var i=customs.findIndex(function(z){ return z.nom===nom; });
      if(i>=0) customs[i]=Object.assign({},customs[i],o,{id:customs[i].id}); else customs.push(o);
      save(LS.custom,customs); try{ rebuildPrix(); }catch(e){}
      toastX('🏷️ Article enregistré : '+nom,'ok'); return true;
    }catch(e){ return false; }
  }
  window.nxaApply = {machine:applyMachine, client:applyClient, article:applyArticle};

  /* --- rendez-vous → Google Agenda (lien pré-rempli) --- */
  function gcalUrl(x){
    var p=x.payload||{}, date=String(p.date||'').slice(0,10), h=String(p.heure||'09:00').slice(0,5);
    var st=new Date(date+'T'+h+':00'); if(isNaN(st)) st=new Date();
    var en=new Date(st.getTime()+(+p.duree_min||60)*60000);
    var f=function(d){ return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00'; };
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(x.titre||'Rendez-vous')+
      '&dates='+f(st)+'/'+f(en)+'&ctz=Europe/Paris'+(p.lieu?'&location='+encodeURIComponent(p.lieu):'')+
      '&details='+encodeURIComponent((p.description||x.resume||'')+'\n— ajouté depuis ClimPilot');
  }
  window.nxaGcalUrl = gcalUrl;
  window.nxaGcal = function(id){
    var x=findRow(id); if(!x) return;
    try{ window.open(gcalUrl(x),'_blank'); }catch(e){}
    mark(id,'valide').then(fetchInbox);
  };

  window.nxaReject = function(id){
    if(!confirm('Écarter cette proposition ?')) return;
    mark(id,'rejete').then(fetchInbox);
  };

  /* --- devis proposé → formulaire pré-rempli (validation = enregistrement) --- */
  function findRow(id){ return ROWS.filter(function(x){return x.id===id;})[0]; }
  /* C3 : nom d'article de repli → vérifié dans la base ; sinon premier article de la même catégorie (préférés d'abord), signalé */
  function repliBase(nom,catBase,preferes,warn){
    var trouve=null; try{ trouve=findPrix(nom); }catch(e){ console.warn('ClimPilot (C3) base de prix illisible :',e); return nom; }
    if(trouve) return nom;
    var base=[]; try{ base=(PRIX||[]).filter(function(a){ return a&&a.cat===catBase; }).map(function(a){ return a.nom; }); }catch(e){ console.warn('ClimPilot (C3) base de prix illisible :',e); }
    var choix=(preferes||[]).filter(function(n){ return base.indexOf(n)>=0; })[0]||base[0]||null;
    if(choix){ warn.push('J\'ai pris « '+choix+' » parce que « '+nom+' » n\'existe plus dans ta base'); return choix; }
    warn.push('« '+nom+' » n\'existe plus dans ta base de prix et aucun article « '+catBase+' » ne le remplace : compté 0 €, à corriger');
    return nom;
  }
  window.nxaRepliBase=repliBase;
  function inList(v,list){ return list.indexOf(v)>=0; }
  window.nxaOpenDevis = function(id){
    var x=findRow(id); if(!x) return;
    var p=cleanDeep(x.payload||{}), warn=[].concat(p.a_verifier||[]);
    window._nxaLastPayload={id:id,p:p};   /* champs propres à une nature (ex. : payload.gainable), lus par le nouveau format de devis */
    try{
      go('wizard'); newDevis();
      var cat=buildCatalog();
      var type=p.type&&inList(p.type,cat.types)?p.type:null;
      if(p.type && !type) warn.push('Type « '+p.type+' » non reconnu — choisis-le');
      if(type){ cur.type=type; if(TYPEUNITS[type]){ cur.nbMach=TYPEUNITS[type][0]; cur.nbSplit=TYPEUNITS[type][1]; } if(P.mes&&P.mes[type]!=null) cur.mes=type; }
      var cl=p.client||{};
      cur.cNom=cl.nom||''; cur.cTel=cl.tel||''; cur.cMail=cl.mail||''; cur.cType=cl.type==='Professionnel'?'Professionnel':'Particulier';
      cur.cAdr=cl.adr||''; cur.cVille=cl.ville||''; if(cl.siren) cur.cSiren=cl.siren;
      var known=(CLIENTS||[]).filter(function(c){return (c.nom||'').toLowerCase()===(cur.cNom||'').toLowerCase();})[0];
      if(known){ ['tel','mail','adr','ville'].forEach(function(k){ var ck='c'+k.charAt(0).toUpperCase()+k.slice(1); if(!cur[ck]) cur[ck]=known[k]||''; }); if(!cl.type&&known.type) cur.cType=known.type; if(known.lastZone&&!p.zone) cur.zone=known.lastZone; }
      if(Array.isArray(p.splits)&&p.splits.length){
        cur.splits=p.splits.map(function(s){
          var kw=+s.puiss||3.5; if(!inList(kw,SPLIT_POWERS)){ var near=SPLIT_POWERS.reduce(function(a,b){return Math.abs(b-kw)<Math.abs(a-kw)?b:a;}); warn.push('Puissance '+kw+' kW ramenée à '+near+' kW'); kw=near; }
          return {puiss:kw, long:+s.long||0, liaison:(s.liaison&&inList(s.liaison,cat.liaisons))?s.liaison:liaisonForPower(kw), cableInter:(s.cable&&inList(s.cable,SPLIT_CABLES))?s.cable:'Câble 5G1,5'};
        });
        cur.nbSplit=cur.splits.length;
      } else if(cur.splits){ while(cur.splits.length<cur.nbSplit) cur.splits.push({puiss:3.5,liaison:'Liaison 1/4 - 3/8',long:5,cableInter:'Câble 5G1,5'}); cur.splits=cur.splits.slice(0,cur.nbSplit); }
      /* C3 (29/10/2026) : les noms de repli écrits en dur (ci-dessus, et ceux du nouveau devis) sont vérifiés dans la base de prix au
         moment de l'emploi. Absent → premier article de la même catégorie (pour le câble : d'abord les câbles d'interconnexion du
         formulaire), signalé dans le bandeau de l'assistant. Aucun article n'est recréé ; s'il n'y a rien dans la catégorie, le nom
         reste (il sera signalé « absent de la base de prix, compté 0 € » par le devis). */
      (cur.splits||[]).forEach(function(s){
        if(!s) return;
        if(s.liaison) s.liaison=repliBase(s.liaison,'Cuivre',null,warn);
        if(s.cableInter) s.cableInter=repliBase(s.cableInter,'Câble',SPLIT_CABLES,warn);
      });
      if(Array.isArray(p.machines)&&p.machines.length){
        cur.machines=p.machines.map(function(m){
          var lib=(MACHLIB||[]).filter(function(l){return l.marque&&m.marque&&l.marque.toLowerCase()===String(m.marque).toLowerCase()&&(!m.ref||l.ref===m.ref);})[0];
          var achat=+m.achat||(lib?+lib.achat:0);
          if(!achat) warn.push('Prix d\'achat machine '+(m.marque||'')+' '+(m.ref||'')+' à saisir');
          return {marque:m.marque||(lib&&lib.marque)||'', ref:m.ref||(lib&&lib.ref)||'', achat:achat, marge:+m.marge||(lib&&lib.marge)||35};
        });
        cur.nbMach=cur.machines.length;
      } else { while(cur.machines.length<cur.nbMach) cur.machines.push({marque:'',ref:'',achat:0,marge:35}); warn.push('Machine et prix d\'achat à saisir'); }
      if(Array.isArray(p.goulottes)) cur.goulottes=p.goulottes.map(function(g){ if(!inList(g.type,cat.goulottes)) warn.push('Goulotte « '+g.type+' » non reconnue'); return {type:inList(g.type,cat.goulottes)?g.type:'Aucune',long:+g.long||0}; });
      if(p.condLong!=null) cur.condLong=+p.condLong||0;
      if(p.groupLong!=null) cur.groupLong=+p.groupLong||0;
      if(p.support){ if(inList(p.support,cat.supports)) cur.support=p.support; else warn.push('Support « '+p.support+' » non reconnu'); }
      if(p.pompe){ if(inList(p.pompe,cat.pompes)){ cur.pompeType=p.pompe; cur.pompeQte=+p.pompeQte||1; } else warn.push('Pompe « '+p.pompe+' » non reconnue'); }
      if(p.zone&&inList(p.zone,cat.zones)) cur.zone=p.zone;
      if(p.acces&&cat.acces[p.acces]) cur.acces=p.acces;
      if(p.tests&&cat.tests[p.tests]) cur.tests=p.tests;
      if(p.heures) cur.heures=+p.heures;
      if(Array.isArray(p.extras)) cur.extras=p.extras.filter(function(e){ var ok=!!findPrix(e.nom); if(!ok) warn.push('Article « '+e.nom+' » absent de la base de prix'); return ok; }).map(function(e){return {nom:e.nom,qte:+e.qte||1};});
      var notes=[]; if(p.notes) notes.push(p.notes);
      if(x.dictee) notes.push('— Dictée d\'origine : « '+cleanDeep(x.dictee)+' »');
      cur.notes=notes.join('\n');
      cur._inboxId=x.id;
      loadDevisToForm(); try{ recalc(); }catch(e){}
      showBanner('wizard', x, warn);
    }catch(e){ toastX('⚠ Pré-remplissage incomplet : '+(e.message||e),'warn'); }
  };

  /* --- intervention proposée → fiche pré-remplie --- */
  window.nxaOpenInter = function(id){
    var x=findRow(id); if(!x) return;
    var p=cleanDeep(x.payload||{}), warn=[].concat(p.a_verifier||[]);
    try{
      newDep(p.itype==='mes'?'mes':'dep');
      var d=curDep, cl=p.client||{};
      d.cNom=cl.nom||''; d.cTel=cl.tel||''; d.cMail=cl.mail||''; d.cType=cl.type==='Professionnel'?'Professionnel':'Particulier'; d.cAdr=cl.adr||''; d.cVille=cl.ville||'';
      var known=(CLIENTS||[]).filter(function(c){return (c.nom||'').toLowerCase()===(d.cNom||'').toLowerCase();})[0];
      if(known){ d.cTel=d.cTel||known.tel||''; d.cMail=d.cMail||known.mail||''; d.cAdr=d.cAdr||known.adr||''; d.cVille=d.cVille||known.ville||''; if(!cl.type&&known.type) d.cType=known.type; }
      if(p.date) d.date=String(p.date).slice(0,10);
      d.desc=p.desc||d.desc;
      if(p.panne){ if(P.depPannes&&P.depPannes[p.panne]!=null) d.panne=p.panne; else warn.push('Type de panne « '+p.panne+' » à choisir'); }
      if(p.heures) d.heures=+p.heures;
      if(p.zone&&P.zone[p.zone]!=null) d.zone=p.zone;
      if(p.urgence===true||p.urgence==='oui') d.urgence=true;
      if(Array.isArray(p.pieces)) d.pieces=p.pieces.map(function(pc){ var f=findPrix(pc.nom); if(!f&&!pc.achat) warn.push('Prix de la pièce « '+pc.nom+' » à saisir'); return {nom:pc.nom||'',qte:+pc.qte||1,achat:+pc.achat||(f?f.achat:0)||0,vente:+pc.vente||(f?venteOf(pc.nom,f.marge):0)||0}; });
      var notes=[]; if(p.notes) notes.push(p.notes);
      if(p.fluide && (p.fluide.nom||p.fluide.charge||p.fluide.recupere)) d._fluide=p.fluide; /* → fiche Cerfa pré-remplie à l'enregistrement */
      /* fluide chargé = fourniture facturée (sinon seulement noté pour la fiche Cerfa) */
      if(p.fluide && +p.fluide.charge>0 && !(d.pieces||[]).some(function(pc){ return /^Fluide /i.test(pc.nom||''); })){
        var fn=String(p.fluide.nom||'').trim().toUpperCase(), art=fn?(PRIX||[]).filter(function(a){ return /^Fluide /i.test(a.nom)&&a.nom.toUpperCase().indexOf(fn+' ')>=0; })[0]:null;
        if(art){ d.pieces=(d.pieces||[]).concat([{nom:art.nom,qte:+p.fluide.charge,achat:+art.achat||0,vente:venteOf(art.nom,art.marge)||0}]); }
        else warn.push('Fluide chargé ('+p.fluide.charge+' kg'+(fn?' de '+fn:'')+') : ajoute-le dans les pièces, sinon il n\'est pas facturé');
      }
      if(p.fluide) notes.push('Fluide : '+[p.fluide.nom, p.fluide.charge?('chargé '+p.fluide.charge+' kg'):'', p.fluide.recupere?('récupéré '+p.fluide.recupere+' kg'):''].filter(Boolean).join(' · ')+' → pense à la fiche fluide (Cerfa).');
      if(x.dictee) notes.push('— Dictée d\'origine : « '+cleanDeep(x.dictee)+' »');
      d.notes=notes.join('\n');
      d._inboxId=x.id;
      loadDepForm(); try{ recalcDep(); }catch(e){}
      showBanner('depform', x, warn);
    }catch(e){ toastX('⚠ Pré-remplissage incomplet : '+(e.message||e),'warn'); }
  };

  /* bandeau « à vérifier » au-dessus du formulaire pré-rempli */
  function showBanner(view, x, warn){
    var host=document.getElementById('v-'+view); if(!host) return;
    var old=document.getElementById('nxaBanner'); if(old) old.remove();
    var div=document.createElement('div'); div.id='nxaBanner'; div.className='nxa-banner';
    div.innerHTML='<b>🤖 Pré-rempli par l\'assistant</b> — vérifie, complète, puis <b>enregistre</b> pour valider.'+
      (warn.length?'<ul>'+uniqS(warn).map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ul>':'')+
      '<div class="nxa-sub">Les prix sont calculés par ClimPilot à partir de ta base, pas par l\'IA.</div>'+
      '<button class="nxa-x" onclick="this.parentNode.remove()">✕</button>';
    host.insertBefore(div, host.firstChild);
  }
  function uniqS(a){ return uniq(a.map(String)); }

  /* la proposition est soldée quand Gabriel enregistre */
  function wrapSave(name, getObj, getList){
    if(typeof window[name]!=='function') return;
    var orig=window[name];
    window[name]=function(){
      var o=getObj(), id=o&&o._inboxId, oid=o&&o.id;
      var r=orig.apply(this,arguments);
      try{
        var o2=getObj(), list=getList()||[];
        var saved=list.some(function(z){ return z && z.id===oid; });
        if(id && saved && (!o2 || o2._inboxId===id)){
          list.forEach(function(z){ if(z && z.id===oid) delete z._inboxId; }); mark(id,'valide').then(fetchInbox); if(o2) delete o2._inboxId; var b=document.getElementById('nxaBanner'); if(b) b.remove(); toastX('✅ Proposition de l\'assistant validée','ok'); }
      }catch(e){}
      return r;
    };
  }

  /* validation d'une proposition depuis le devis au nouveau format (next-devis2.js) */
  window.nxaInboxValidated = function(id){ try{ mark(id,'valide').then(fetchInbox); var b=document.getElementById('nxaBanner'); if(b) b.remove(); toastX('✅ Proposition de l\'assistant validée','ok'); }catch(e){} };

  /* --- message client --- */
  window.nxaMsg = function(id, how){
    var x=findRow(id); if(!x) return;
    var p=x.payload||{}, ta=document.getElementById('nxaMsg_'+id), body=ta?ta.value:(p.corps||'');
    var subj=p.objet||'';
    if(how==='copy'){ window.cpCopier((subj?subj+'\n\n':'')+body).then(function(ok){ toastX(ok?'📋 Copié':'Copie impossible', ok?'ok':'warn'); }); return; }
    if(how==='mail'){ location.href='mailto:'+encodeURIComponent(p.email||'')+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body); }
    if(how==='sms'){ location.href='sms:'+encodeURIComponent(p.tel||'')+(/iPhone|iPad/.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body); }
    mark(id,'valide').then(fetchInbox);
  };
  window.nxaDone = function(id){ mark(id,'valide').then(fetchInbox); };

  /* ---------- 6. Rendu ---------- */
  /* identifiant pour un attribut onclick : uuid attendu, tout autre caractère retiré */
  function idSur(x){ return String(x&&x.id!=null?x.id:'').replace(/[^0-9A-Za-z_-]/g,''); }
  function card(x){
    if(x&&x.source==='site') return cardSite(x);
    var p=(x.payload&&typeof x.payload==='object')?x.payload:{}, k=x.kind||'autre', id=idSur(x);
    var av=Array.isArray(p.a_verifier)?p.a_verifier:[];   /* une ligne abîmée ne doit pas casser toute la liste */
    var todo=av.length?'<ul class="nxa-warn">'+av.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ul>':'';
    var act='';
    if(k==='devis') act='<button class="nx-sbtn mar" onclick="nxaOpenDevis(\''+id+'\')">Ouvrir le devis pré-rempli</button>';
    else if(k==='intervention') act='<button class="nx-sbtn mar" onclick="nxaOpenInter(\''+id+'\')">Ouvrir la fiche pré-remplie</button>';
    else if(k==='message'){
      act='<div class="nxa-msg">'+(p.objet?'<div class="nxa-sub"><b>Objet :</b> '+esc(p.objet)+'</div>':'')+
        '<textarea id="nxaMsg_'+id+'" rows="7">'+esc(p.corps||'')+'</textarea>'+
        '<div class="nxa-sub">À : '+esc([p.destinataire,p.email,p.tel].filter(Boolean).join(' · ')||'—')+'</div></div>'+
        (p.email||p.canal==='mail'?'<button class="nx-sbtn mar" onclick="nxaMsg(\''+id+'\',\'mail\')">✉ Ouvrir dans Mail</button>':'')+
        (p.tel||p.canal==='sms'?'<button class="nx-sbtn mar" onclick="nxaMsg(\''+id+'\',\'sms\')">💬 SMS</button>':'')+
        '<button class="nx-sbtn" onclick="nxaMsg(\''+id+'\',\'copy\')">Copier</button>';
    }
    else if(k==='rdv'){ var pr=p; act='<div class="nxa-sub" style="width:100%">📅 '+esc(pr.date?new Date(String(pr.date).slice(0,10)+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}):'date ?')+(pr.heure?' à '+esc(String(pr.heure).replace(':','h')):'')+(pr.lieu?' · '+esc(pr.lieu):'')+'</div><button class="nx-sbtn mar" onclick="nxaGcal(\''+id+'\')">📅 Ajouter à Google Agenda</button>'; }
    else act='<button class="nx-sbtn acc" onclick="nxaDone(\''+id+'\')">OK, traité</button>';
    return '<div class="nxa-card k-'+esc(k)+'" data-id="'+id+'">'+
      '<div class="nxa-h"><span class="nxa-ico">'+(ICO[k]||'💡')+'</span><div style="flex:1;min-width:0"><b>'+esc(x.titre||LBL[k]||'Proposition')+'</b>'+
      '<div class="nxa-sub">'+esc(LBL[k]||k)+' · '+esc(fmtWhen(x.created_at))+'</div></div></div>'+
      (x.resume?'<div class="nxa-body">'+esc(x.resume).replace(/\n/g,'<br>')+'</div>':'')+todo+
      (x.dictee?'<details class="nxa-dict"><summary>Ce que tu as dit</summary>« '+esc(x.dictee)+' »</details>':'')+
      '<div class="nxa-act">'+act+'<button class="nx-sbtn ref" onclick="nxaReject(\''+id+'\')">Écarter</button></div></div>';
  }

  /* ---------- Demandes déposées par le site (source 'site') — 19/10/2026 ----------
     Forme : {kind:'message', statut:'a_valider', source:'site', titre, resume,
              payload:{type:'site_demande'|'site_reservation'|'site_retractation', champs:{…}, meta:{ip_hash, rid, page, secondes, recu, rappeler_avant}}}
     Tout ce qui vient du visiteur est affiché comme du TEXTE (esc) ; les seuls liens sont tel: et mailto:, à schéma fixe,
     valeur encodée (encodeURIComponent). Rien n'est créé ni envoyé : « Traité » ou « Écarter » soldent la demande. */
  var SITE_TYPE={site_demande:'Demande (devis ou dépannage)',site_reservation:'Réservation en ligne',site_retractation:'Rétractation'};
  var SITE_CH=[['nom','Nom'],['telephone','Téléphone'],['email','E-mail'],['rappel','Quand rappeler'],['profil','Client'],['besoin','Besoin'],['prestation','Prestation'],
    ['jour','Jour souhaité'],['moment','Moment'],['date','Date de la réservation ou du contrat'],['equipement','Équipement'],['marque','Marque et modèle'],['commune','Commune'],['adresse','Adresse'],
    ['bloquant','Activité bloquée ?'],['depuis','Depuis quand'],['code','Code erreur ou symptôme'],['pieces','Pièces et surface'],['dernier','Dernier entretien'],['chauffage','Chauffage actuel'],
    ['description','Description'],['message','Précisions'],['acompte','Acompte'],['cgv','Conditions générales acceptées'],['execution','Intervention avant la fin du délai de rétractation demandée'],['connu','Nous a connu par']];
  var SITE_VAL={profil:{home:'Particulier',pro:'Professionnel'},besoin:{installation:'Installation',entretien:'Entretien',panne:'Panne / dépannage'}};
  function siteObj(o){ return (o&&typeof o==='object'&&!Array.isArray(o))?o:{}; }
  function siteLignes(x){
    var ch=siteObj(siteObj(x.payload).champs), vus={}, out=[];
    var txt=function(k){ var v=ch[k]; return (v==null||typeof v==='object')?'':String(v); };
    SITE_CH.forEach(function(c){ vus[c[0]]=1; var v=txt(c[0]); if(v) out.push([c[1],(SITE_VAL[c[0]]&&SITE_VAL[c[0]][v])||v]); });
    Object.keys(ch).forEach(function(k){ if(!vus[k]){ var v=txt(k); if(v) out.push([k,v]); } });
    return out;
  }
  function dateLongue(iso){ try{ return new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); }catch(e){ return iso; } }
  function cardSite(x){
    var p=siteObj(x.payload), ch=siteObj(p.champs), m=siteObj(p.meta), id=idSur(x);
    var txt=function(k){ var v=ch[k]; return (v==null||typeof v==='object')?'':String(v); };
    var bloque=/^Oui/i.test(txt('bloquant'))||/ACTIVITÉ BLOQUÉE/.test(String(x.titre||''));
    var av=String(m.rappeler_avant||''), rappel='';
    if(/^\d{4}-\d{2}-\d{2}$/.test(av)){ var auj=dISO(new Date()), dep=av<auj, jour=av===auj;
      rappel='<div class="nxa-rappel'+(dep?' depasse':jour?' jour':'')+'">'+(dep?'⚠ Délai dépassé — ':'')+'À rappeler avant le '+esc(dateLongue(av))+(jour?' (aujourd\'hui)':'')+'</div>'; }
    var dl='<dl class="nxa-champs">'+siteLignes(x).map(function(l){ return '<dt>'+esc(l[0])+'</dt><dd>'+esc(l[1]).replace(/\n/g,'<br>')+'</dd>'; }).join('')+'</dl>';
    var tel=txt('telephone').replace(/[^0-9+]/g,''), mail=txt('email').trim(), liens='';
    if(tel.length>=10&&tel.length<=16) liens+='<a class="nx-sbtn mar" href="'+esc('tel:'+encodeURIComponent(tel))+'">📞 Appeler</a>';
    if(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) liens+='<a class="nx-sbtn mar" href="'+esc('mailto:'+encodeURIComponent(mail)+'?subject='+encodeURIComponent('Votre demande'+(txt('prestation')?' — '+txt('prestation'):'')))+'">✉ Répondre par mail</a>';
    var meta=[m.recu?'reçue le '+fmtWhen(m.recu):'', m.page?'page '+String(m.page):''].filter(Boolean).join(' · ');
    return '<div class="nxa-card k-message k-site" data-id="'+id+'">'+
      '<div class="nxa-h"><span class="nxa-ico">🌐</span><div style="flex:1;min-width:0"><b>'+esc(x.titre||'Demande du site')+'</b>'+
      '<div class="nxa-sub">'+esc(SITE_TYPE[p.type]||'Demande du site')+' · '+esc(fmtWhen(x.created_at))+'</div></div></div>'+
      (bloque?'<div class="nxa-bloque">ACTIVITÉ BLOQUÉE</div>':'')+rappel+dl+
      (meta?'<div class="nxa-sub">Site : '+esc(meta)+'</div>':'')+
      '<div class="nxa-act">'+liens+(p.type==='site_reservation'&&typeof window.nxtrPlanifierSite==='function'&&x.statut==='a_valider'?'<button class="nx-sbtn acc" onclick="nxtrPlanifierSite(\''+id+'\')">📅 Planifier ce créneau</button>':'')+'<button class="nx-sbtn" onclick="nxaSiteCopier(\''+id+'\')">Copier</button>'+
      '<button class="nx-sbtn acc" onclick="nxaSiteTraite(\''+id+'\')">✅ Traité</button><button class="nx-sbtn ref" onclick="nxaReject(\''+id+'\')">Écarter</button></div></div>';
  }
  window.nxaSiteTraite=function(id){ return mark(id,'valide').then(fetchInbox); };
  window.nxaSiteLigne=function(id){ var x=findRow(id); return x?JSON.parse(JSON.stringify(x)):null; };
  window.nxaSiteCopier=function(id){
    var x=findRow(id); if(!x) return;
    var t=String(x.titre||'')+'\n'+siteLignes(x).map(function(l){ return l[0]+' : '+l[1]; }).join('\n');
    try{ window.cpCopier(t).then(function(ok){ toastX(ok?'📋 Copié':'Copie impossible', ok?'ok':'warn'); }); }catch(e){ toastX('Copie impossible','warn'); }
  };
  /* ---------- Conversation avec l'assistant IA (fonction serveur) ---------- */
  var THREAD=[], DISPLAY=[], BUSY=false, BUDGET=null;
  function nowInfo(){ var d=new Date(); return {jour:d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}), date:dISO(d), heure:pad(d.getHours())+':'+pad(d.getMinutes())}; }
  function callAssistant(body){
    if(!cloudOk()) return Promise.resolve({erreur:'hors_ligne',message:'Pas connecté au cloud — connecte-toi pour parler à l\'assistant.'});
    return sb.functions.invoke('assistant',{body:body}).then(function(r){
      if(r && r.error){
        var ctx=r.error.context;
        if(ctx && typeof ctx.json==='function') return ctx.json().catch(function(){ return {erreur:'http',message:r.error.message||'Erreur'}; });
        return {erreur:'reseau',message:'Assistant injoignable — vérifie ta connexion.'};
      }
      return r.data||{erreur:'vide',message:'Réponse vide'};
    }).catch(function(e){ return {erreur:'reseau',message:'Assistant injoignable — vérifie ta connexion.'}; });
  }
  function setBudget(b){ if(b&&b.plafond_eur!=null) BUDGET=b; var el=document.getElementById('nxaBudget'); if(!el) return;
    if(BUDGET==='off'){ el.textContent='IA non activée'; el.className='nxa-chip mute'; return; }
    if(!BUDGET){ el.textContent=''; return; }
    var r=BUDGET.depense_eur/BUDGET.plafond_eur; el.textContent='IA ce mois : '+String(BUDGET.depense_eur.toFixed(2)).replace('.',',')+' € / '+String(BUDGET.plafond_eur.toFixed(2)).replace('.',',')+' €';
    el.className='nxa-chip'+(r>0.8?' hot':''); }
  function refreshBudget(){ if(!cloudOk()) return; callAssistant({etat:true}).then(function(r){ if(r&&r.type==='etat') setBudget(r); else if(r&&r.erreur==='cle_absente'){ BUDGET='off'; setBudget(); } }); }
  window.nxaRefreshBudget = refreshBudget;

  function renderThread(){
    var el=document.getElementById('nxaThread'); if(!el) return;
    var h=DISPLAY.map(function(m){
      var items=(m.items||[]).map(function(it){ return '<div class="nxa-it">'+(ICO[it.kind]||'💡')+' '+esc(it.titre||LBL[it.kind]||'')+' <span class="nxa-chip '+(it.statut==='a_valider'?'hot':'')+'">'+(it.statut==='a_valider'?'à valider ci-dessous':(DONE_LBL[it.kind]||'enregistré'))+'</span></div>'; }).join('');
      return '<div class="nxa-bub '+m.who+'">'+esc(m.text).replace(/\n/g,'<br>')+items+(m.retry?'<div class="nxa-act"><button class="nx-sbtn" onclick="nxaQuickSave()">📝 Garder en note simple</button></div>':'')+'</div>';
    }).join('');
    if(BUSY) h+='<div class="nxa-bub ia nxa-typing"><span></span><span></span><span></span></div>';
    el.innerHTML=h; el.style.display=h?'':'none';
    var nb=document.getElementById('nxaNewBtn'); if(nb) nb.style.display=DISPLAY.length?'':'none';
    var sb2=document.getElementById('nxaSendBtn'); if(sb2){ sb2.disabled=BUSY; sb2.textContent=BUSY?'…':(THREAD.length?'➤ Répondre':'➤ Envoyer à l\'assistant'); }
    try{ el.scrollTop=el.scrollHeight; }catch(e){}
  }
  window.nxaNewConv = function(){ THREAD=[]; DISPLAY=[]; renderThread(); };
  window.nxaSend = function(){
    if(BUSY) return;
    var ta=document.getElementById('nxaQuick'); if(!ta) return;
    var v=ta.value.trim(); if(!v){ toastX('Dicte ou écris ta demande d\'abord','warn'); return; }
    THREAD.push({role:'user',content:v}); DISPLAY.push({who:'me',text:v});
    ta.value=''; quickPreview(); BUSY=true; renderThread();
    callAssistant({messages:THREAD, now:nowInfo()}).then(function(r){
      BUSY=false;
      if(!r || r.erreur){
        THREAD.pop(); ta.value=v; quickPreview();
        var msg=(r&&r.message)||'Erreur inattendue';
        if(r&&r.erreur==='cle_absente'){ msg='L\'assistant IA n\'est pas encore activé (clé API Claude à installer). Ta demande est remise dans le champ : tu peux la garder en note simple.'; BUDGET='off'; setBudget(); }
        DISPLAY.push({who:'sys',text:'⚠ '+msg,retry:true});
      } else {
        if(r.budget) setBudget(r.budget);
        if(r.type==='question'){ THREAD.push({role:'assistant',content:r.texte}); DISPLAY.push({who:'ia',text:r.texte}); }
        else if(r.type==='reponse'){ THREAD.push({role:'assistant',content:r.texte}); DISPLAY.push({who:'ia',text:r.texte}); }
        else if(r.type==='depose'){ DISPLAY.push({who:'ia',text:r.texte,items:r.elements||[]}); THREAD=[]; fetchInbox(); }
        else DISPLAY.push({who:'sys',text:'Réponse inattendue.'});
      }
      renderThread();
    });
  };

  function renderAssist(){
    var host=document.getElementById('nxAssist'); if(!host) return;
    if(!document.getElementById('nxaTalk')){
      host.innerHTML=
      '<div class="nxa-quick card" id="nxaTalk"><div class="nxa-hd"><h2 style="margin:0">🎙️ Parle à ton assistant</h2><span id="nxaBudget" class="nxa-chip mute"></span></div>'+
        '<div class="nxa-sub" style="margin:4px 0 8px">Devis, dépannage, note, rendez-vous, message client, nouvelle machine ou nouveau client… dicte comme tu parles. S\'il manque quelque chose, il te pose la question ; puis il prépare tout ici.</div>'+
        '<div id="nxaThread" class="nxa-thread" style="display:none"></div>'+
        '<div class="nxa-row"><textarea id="nxaQuick" rows="3" placeholder="Touche ici puis le 🎙️ du clavier…" oninput="nxaQuickPreview()" onkeydown="if((event.ctrlKey||event.metaKey)&&event.key===\'Enter\')nxaSend()"></textarea>'+
        '<button id="nxaMicBtn" class="nxa-mic" title="Dicter" onclick="nxaMic()">🎙️</button></div>'+
        '<div id="nxaQuickPv" class="nxa-pv"></div>'+
        '<div class="nxa-act"><button class="btn-pri" id="nxaSendBtn" onclick="nxaSend()">➤ Envoyer à l\'assistant</button>'+
        '<button class="nx-sbtn" onclick="nxaQuickSave()">📝 Note simple (sans IA)</button>'+
        '<button class="nx-sbtn" id="nxaNewBtn" onclick="nxaNewConv()" style="display:none">↺ Nouvelle demande</button></div></div>'+
      '<div id="nxaState"></div><div id="nxaLists"></div>';
      renderThread(); setBudget();
    }
    var st='';
    if(STATE==='offline') st='<div class="nxa-state">☁ Pas connecté au cloud — la note simple marche, mais l\'assistant et ses propositions demandent d\'être connecté.</div>';
    else if(STATE==='notable') st='<div class="nxa-state warn">La boîte de réception n\'est pas encore créée dans Supabase (étape d\'installation à faire une fois).</div>';
    else if(STATE==='error') st='<div class="nxa-state warn">⚠ Boîte de réception injoignable : '+esc(LAST_ERR)+' <button class="nx-sbtn" onclick="nxaRefresh()">Réessayer</button></div>';
    document.getElementById('nxaState').innerHTML=st;
    var plus=NB_A_VALIDER>ROWS.length?'<div class="nxa-sub" style="margin:8px 0 2px">… et '+(NB_A_VALIDER-ROWS.length)+' autres plus anciennes, non affichées : traite ou écarte d\'abord celles-ci.</div>':'';
    var vide=(STATE==='error'||STATE==='notable')?'<div class="empty">Liste indisponible pour l\'instant (voir le message ci-dessus).</div>'
      :'<div class="empty">Rien à valider pour l\'instant. Dicte une demande ci-dessus, ou parle à l\'agent complet dans l\'app Claude (projet « Gabriel Leroy — Froid & Clim »).</div>';
    document.getElementById('nxaLists').innerHTML=
      '<div class="card" id="nxaAValider"><div class="nxa-hd"><h2 style="margin:0">📥 À valider'+(NB_A_VALIDER?' ('+NB_A_VALIDER+')':'')+'</h2><button class="nx-sbtn" onclick="nxaRefresh()">↻ Actualiser</button></div>'+
        '<div class="nxa-sub" style="margin:2px 0 6px">Proposé par ton assistant ou demandé sur ton site — les plus récentes d\'abord. Rien n\'est créé ni envoyé sans toi.</div>'+
        (ROWS.length?ROWS.map(card).join('')+plus:vide)+
      '</div>'+
      (RECENT.length?'<div class="card" id="nxaTraites"><h2>🕘 Traité ces 7 derniers jours</h2>'+RECENT.slice(0,LIM_TRAITES).map(function(x){
        var s=x.statut==='rejete'?'écarté':(x.source==='site'?'traité':(x.kind==='rdv'?'dans l\'agenda':(x.kind==='article'&&((x.payload||{}).a_verifier||[]).indexOf(SANS_PRIX)>=0?'base de prix inchangée':DONE_LBL[x.kind]||'validé')));
        return '<div class="recap-line" data-id="'+idSur(x)+'"><div style="min-width:0">'+(x.source==='site'?'🌐':(ICO[x.kind]||'💡'))+' '+esc(x.titre||LBL[x.kind]||'')+'<div class="sub2">'+esc(fmtWhen(x.traite_at||x.created_at))+'</div></div><span class="nxa-chip '+(x.statut==='rejete'?'mute':'')+'">'+s+'</span></div>';
      }).join('')+'</div>':'');
  }
  window.nxaRender = renderAssist;

  function setBadge(){
    var el=document.getElementById('nxaBadge'); if(!el) return;
    var n=Math.max(NB_A_VALIDER,ROWS.length); el.textContent=n; el.style.display=n>0?'':'none';
  }

  /* ---------- Sauvegardes cloud (table climpilot_backups, alimentée par le serveur) ---------- */
  var RAISON={quotidienne:'Automatique (quotidienne)',avant_grosse_modification:'🛡️ Avant une grosse modification',initiale:'Première sauvegarde',manuelle:'Manuelle',avant_restauration:'Avant une restauration'};
  function currentData(){ var o={}; try{ SYNC_KEYS.forEach(function(k){ var v=localStorage.getItem(k); if(v!=null){ try{ o[k]=JSON.parse(v); }catch(e){} } }); }catch(e){} return o; }
  function snapBackup(raison){
    if(!cloudOk()) return Promise.resolve({error:{message:'pas connecté'}});
    var d=currentData(), n=function(k){ return Array.isArray(d[k])?d[k].length:0; };
    return sb.from('climpilot_backups').insert({user_id:SESS.user.id,raison:raison,data:d,taille:JSON.stringify(d).length,nb_devis:n('cp2_devis'),nb_clients:n('cp2_clients'),nb_dep:n('cp2_dep'),nb_loc:n('cp2_loc')}).then(function(r){ return r; });
  }
  /* ---------- Export complet HORS Supabase (19/10/2026) ----------
     Les copies de climpilot_backups restent DANS le projet Supabase (même compte, même projet) et ne contiennent que
     l'état synchronisé. L'export complet télécharge un fichier JSON daté : état de l'appareil + registre des factures
     (climpilot_documents) + journal (climpilot_doc_events) + signatures (climpilot_signatures), lus page par page.
     Clé SYNCHRONISÉE cpnext_dernier_export (lue aussi par une tâche planifiée dans climpilot_state) :
       { at: ISO du dernier export COMPLET, octets: taille du fichier, comptes:{documents,evenements,signatures},
         incomplet?: { at: ISO, erreurs: n } }   ← dernier essai incomplet, n'avance pas « at » */
  var EXP_KEY='cpnext_dernier_export', EXP_BUSY=false;
  try{ if(Array.isArray(SYNC_KEYS) && SYNC_KEYS.indexOf(EXP_KEY)<0) SYNC_KEYS.push(EXP_KEY); }catch(e){}
  function exportInfo(){ var o=lsGet(EXP_KEY,null); return o&&typeof o==='object'?o:null; }
  window.nxaExportInfo=exportInfo;
  function quand(iso){ try{ var d=new Date(iso); if(isNaN(d)) return ''; return d.toLocaleDateString('fr-FR')+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } }
  function joursDepuis(iso){ var t=Date.parse(iso||''); return isNaN(t)?null:Math.floor((Date.now()-t)/86400000); }
  /* lecture page par page (l'API Supabase renvoie au plus 1 000 lignes par requête) ; tri sur une clé unique */
  function lirePages(table,ordre,taille){
    var tout=[], page=0;
    function suite(){
      return sb.from(table).select('*').order(ordre,{ascending:true}).range(page*taille,page*taille+taille-1).then(function(r){
        if(r&&r.error) throw new Error(table+' : '+(r.error.message||'erreur'));
        var d=(r&&r.data)||[]; tout=tout.concat(d); page++;
        if(d.length<taille) return tout;
        if(page>=1000) throw new Error(table+' : trop de pages');
        return suite();
      });
    }
    return suite();
  }
  function telecharger(txt,nom){
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'})); a.download=nom;
    document.body.appendChild(a); a.click(); setTimeout(function(){ try{ URL.revokeObjectURL(a.href); a.remove(); }catch(e){} },2000);
  }
  window.nxaExportComplet=function(){
    if(EXP_BUSY){ toastX('Export en cours…','warn'); return Promise.resolve(null); }
    EXP_BUSY=true; toastX('Export complet en cours…');
    var erreurs=[], serveur={}, etat=null;
    try{ etat=typeof window.nxExportObjet==='function'?window.nxExportObjet():null; if(!etat) erreurs.push('état de l\'appareil : indisponible'); }catch(e){ erreurs.push('état de l\'appareil : '+(e.message||e)); }
    var T=[['climpilot_documents','id',100],['climpilot_doc_events','id',1000],['climpilot_signatures','token',100]], ch=Promise.resolve();
    if(!cloudOk()) erreurs.push('pas connecté au cloud : registre des factures, journal et signatures non exportés');
    else T.forEach(function(t){ ch=ch.then(function(){ return lirePages(t[0],t[1],t[2]).then(function(rows){ serveur[t[0]]=rows; },function(e){ serveur[t[0]]=null; erreurs.push(String(e&&e.message||e)); }); }); });
    var fin=function(){ EXP_BUSY=false; };
    return ch.then(function(){
      var n=function(k){ return Array.isArray(serveur[k])?serveur[k].length:0; }, complet=!erreurs.length, maintenant=new Date().toISOString();
      var o={format:'climpilot-export-complet-1',exporte_le:maintenant,complet:complet,erreurs:erreurs,
        comptes:{documents:n('climpilot_documents'),evenements:n('climpilot_doc_events'),signatures:n('climpilot_signatures')},
        lisezmoi:'Copie de secours ClimPilot : état de l\'appareil (etat, relisible par « Importer ») et tables du serveur (serveur). Données personnelles de clients : à ranger en lieu sûr, hors de Supabase.',
        etat:etat,serveur:serveur};
      var txt=JSON.stringify(o), octets=new Blob([txt]).size;
      var nom=nomExport(); telecharger(txt,nom);
      var info=exportInfo()||{};
      if(complet){ info={at:maintenant,octets:octets,comptes:o.comptes}; try{ save(LS.lastbk,Date.now()); }catch(e){} }
      else info.incomplet={at:maintenant,erreurs:erreurs.length};
      try{ if(typeof save==='function') save(EXP_KEY,info); else lsSet(EXP_KEY,info); }catch(e){ lsSet(EXP_KEY,info); }
      finExport(complet?{ok:true,texte:'⤓ Export complet téléchargé ('+Math.max(1,Math.round(octets/1024))+' Ko). '+ouRanger(nom)}
        :{ok:false,texte:'⚠ Export INCOMPLET ('+erreurs.join(' ; ')+'). Le fichier contient le reste, mais il ne compte pas comme copie complète : refais l\'export quand le réseau répond.'});
      try{ renderBackups(); }catch(e){} try{ if(typeof window.checkBackup==='function') window.checkBackup(); }catch(e){}
      fin(); return {complet:complet,octets:octets,erreurs:erreurs};
    },function(e){ fin(); toastX('⚠ Export impossible : '+(e&&e.message||e),'warn'); return null; });
  };
  /* ---------- P11-A (23/12/2026) : export complet proposé chaque semaine sur ordinateur (docs/MISSION-P11.md § 3.1) ----------
     Une CARTE (pas une fenêtre) en tête du tableau de bord et de « Ma journée » (l'écran d'ouverture), si : ordinateur (pointeur fin ET fenêtre d'au moins
     900 px, donc aussi un iPad avec trackpad), cloud connecté, serveur lu depuis l'ouverture (sinon l'export serait incomplet), et dernier export complet
     (cpnext_dernier_export, synchronisée : n'importe quel appareil) de plus de 7 jours ou inexistant. « Plus tard » : cpnext_export_reporte = date du jour,
     sur cet appareil seulement (NX_BK_SKIP). Appelée par l'enveloppe de checkBackup (next-fiabilite.js), go() et le retour sur l'appli.
     PETITS-1 (25/12/2026) : téléphone et tablette au doigt, mêmes écrans et mêmes conditions (sauf « Plus tard ») : un rappel dans #bkbanner (nxaRappelExport) à la
     place de la carte. Jamais les deux. */
  var REPORT_KEY='cpnext_export_reporte', EXP_ATTENTE=null, FIN_KEY='__nxaFinExport';
  function nomExport(){ return 'ClimPilot_export_complet_'+dISO(new Date())+'.json'; }
  function ouRanger(nom){ return 'Range le fichier '+nom+' sur une clé USB ou un disque à part, pas seulement dans Téléchargements.'; }
  function ordinateur(){ return window.innerWidth>=900&&!!window.matchMedia&&window.matchMedia('(pointer: fine)').matches; }
  function elt(t,parent,props){ var e=document.createElement(t); Object.keys(props||{}).forEach(function(k){ e[k]=props[k]; }); if(parent) parent.appendChild(e); return e; }
  /* un échange réussi depuis l'ouverture (repère en mémoire, pas une comparaison d'heures : l'ordinateur peut recaler la sienne entre-temps), et rien en cours :
     ni lecture, ni envoi, ni mise à jour reçue pas encore appliquée */
  function serveurLu(){ return _cpPanne.lu&&!_cpPanne.essai&&!_cpPanne.echec&&!_cpPulling&&!_cpPushing&&!_cpPendingReload; }
  /* null = rien à proposer ; sinon {jours: n, ou null si jamais exporté} */
  function exportDu(){ var i=exportInfo(), t=Date.parse((i&&i.at)||''); if(isNaN(t)) return {jours:null}; return Date.now()-t>7*86400000?{jours:joursDepuis(i.at)}:null; }
  window.nxaCarteExport=function(){
    try{
      var c=document.getElementById('nxaCarteExport'), v=window._curView||'dash', du=exportDu(), pc=ordinateur();
      var voulu=!!du&&(v==='dash'||v==='nx_journee'||v==='nx_cockpit')&&cloudOk()&&!window.__cpLectureSeule&&!window.__cpGel&&(!pc||lsGet(REPORT_KEY,'')!==dISO(new Date()));
      if(voulu&&!serveurLu()){ voulu=pc?!!c:!!document.getElementById('nxaRappelBtn'); /* déjà affiché : une synchro en cours ne le fait pas clignoter */
        if(!EXP_ATTENTE) EXP_ATTENTE=setTimeout(function(){ EXP_ATTENTE=null; window.nxaCarteExport(); },1000); }
      window.nxaRappelExport(voulu&&!pc?du:null);
      if(!voulu||!pc){ if(c) c.remove(); return; }
      var titre='💾 Ta dernière copie hors Supabase'+(du.jours==null?' : aucune.':' date de '+du.jours+' jours.'), ou=ouRanger(nomExport());
      if(!c){
        var repere=document.getElementById('bkbanner'); if(!repere) return;
        c=elt('div',null,{id:'nxaCarteExport',className:'card'});
        elt('b',c,{className:'nxa-exp-titre'}); elt('div',c,{className:'nxa-exp-ou'});
        var a=elt('div',c,{className:'nxa-act'});
        var b1=elt('button',a,{type:'button',className:'btn-pri',textContent:'⤓ Télécharger l\'export complet'}); b1.dataset.action='exporter'; b1.addEventListener('click',function(){ window.nxaExportComplet(); });
        var b2=elt('button',a,{type:'button',className:'btn-ghost',textContent:'Plus tard'}); b2.dataset.action='reporter'; b2.addEventListener('click',function(){ lsSet(REPORT_KEY,dISO(new Date())); window.nxaCarteExport(); });
        repere.parentNode.insertBefore(c,repere.nextSibling);
      }
      c.querySelector('.nxa-exp-titre').textContent=titre; c.querySelector('.nxa-exp-ou').textContent=ou;
    }catch(e){ console.warn('ClimPilot (P11) carte de l\'export :',e); }
  };
  /* le message de fin reste jusqu'à « Compris », même si l'appli se recharge entre-temps (gardé pour l'onglet) ; sur téléphone aussi (PETITS-1) */
  function finExport(m){
    try{
      if(m) sessionStorage.setItem(FIN_KEY,JSON.stringify(m)); else m=JSON.parse(sessionStorage.getItem(FIN_KEY)||'null');
      var x=document.getElementById('nxaFinExport'); if(x) x.remove(); if(!m) return;
      x=elt('div',document.body,{id:'nxaFinExport',className:m.ok?'':'warn'}); x.setAttribute('role','status');
      elt('div',x,{textContent:String(m.texte||'')});
      elt('button',x,{type:'button',textContent:'Compris'}).addEventListener('click',function(){ sessionStorage.removeItem(FIN_KEY); x.remove(); });
    }catch(e){ console.warn('ClimPilot (P11) message de fin d\'export :',e); }
  }
  /* téléphone et tablette : rappel dans #bkbanner (du : {jours}, voir exportDu ; null : retiré). Appelé par nxaCarteExport seulement.
     Pas connecté, #bkbanner appartient au rappel de sauvegarde du cœur (checkBackup) : on n'y retire que ce rappel-ci. */
  window.nxaRappelExport=function(du){
    var b=document.getElementById('bkbanner'), btn=document.getElementById('nxaRappelBtn'); if(!b) return;
    if(!du){ if(btn||cloudOk()){ b.className='syncbanner'; b.textContent=''; } return; }
    if(!btn){ b.textContent=''; elt('div',b,{id:'nxaRappelTxt'});
      elt('button',b,{type:'button',id:'nxaRappelBtn',className:'btn-dark',textContent:'⤓ Export complet'}).addEventListener('click',function(){ window.nxaExportComplet(); }); }
    var t='💾 Export complet : '+(du.jours==null?'jamais fait':'le dernier date de '+du.jours+' jours')+'. Tes copies serveur restent dans Supabase : garde aussi un fichier ailleurs.', x=document.getElementById('nxaRappelTxt');
    if(x.dataset.t!==t){ x.dataset.t=t; x.textContent=t; }
    b.className='syncbanner warn';
  };
  function ligneExport(){
    var i=exportInfo(), h='<div class="nxa-sub" style="margin:2px 0 8px">Dernière copie hors Supabase : ';
    if(i&&i.at) h+='<b>export complet du '+esc(quand(i.at))+'</b>'+(i.octets?' ('+Math.max(1,Math.round(i.octets/1024))+' Ko)':'')+(joursDepuis(i.at)>7?' — <b>plus de 7 jours</b>':'');
    else h+='<b>aucune connue</b>';
    if(i&&i.incomplet&&(!i.at||String(i.incomplet.at)>String(i.at))) h+=' · dernier essai INCOMPLET le '+esc(quand(i.incomplet.at));
    return h+'.</div>';
  }
  var TXT_COPIES='Le serveur garde une copie de tes données <b>chaque jour où tu synchronises</b> (45 jours, puis une par mois pendant 13 mois) et une copie <b>avant toute grosse perte</b> (appareil vide qui écraserait le cloud, suppression massive…). '+
    'Ces copies sont <b>dans Supabase</b>, au même endroit que tes données : elles ne protègent ni d\'une perte du compte ou du projet, ni le registre des factures. '+
    'Pour une copie <b>hors Supabase</b>, fais un <b>Export complet</b> (fichier JSON : données, registre des factures, journal, signatures) au moins une fois par semaine et range-le ailleurs.';
  var BTN_EXPORT='<button class="nx-sbtn mar" onclick="nxaExportComplet()">⤓ Export complet (fichier)</button>';
  function renderBackups(){
    var host=document.getElementById('nxaBackups'); if(!host) return;
    if(!cloudOk()){ host.innerHTML='<div class="card"><h2>☁️ Sauvegardes</h2><div class="nxa-sub">Connecte-toi au cloud pour voir les copies du serveur. Sans connexion, l\'export ne contient que les données de cet appareil.</div>'+ligneExport()+'<div class="nxa-act">'+BTN_EXPORT+'</div></div>'; return; }
    host.innerHTML='<div class="card"><h2>☁️ Sauvegardes</h2><div class="nxa-sub">Chargement…</div></div>';
    sb.from('climpilot_backups').select('id,created_at,raison,taille,nb_devis,nb_clients,nb_dep,nb_loc').order('created_at',{ascending:false}).limit(60).then(function(r){
      var rows=(r&&r.data)||[];
      var h='<div class="card"><div class="nxa-hd"><h2 style="margin:0">☁️ Sauvegardes</h2><div>'+BTN_EXPORT+'<button class="nx-sbtn" onclick="nxaBackupNow()">Copie serveur maintenant</button></div></div>'+
        '<div class="nxa-sub" style="margin:4px 0 6px">'+TXT_COPIES+'</div>'+ligneExport();
      if(r&&r.error) h+='<div class="nxa-state warn">⚠ '+esc(r.error.message)+'</div>';
      else if(!rows.length) h+='<div class="empty">Aucune sauvegarde pour l\'instant — la première arrive à la prochaine synchro.</div>';
      else h+=rows.map(function(b){ return '<div class="recap-line"><div style="min-width:0"><b>'+esc(fmtWhen(b.created_at))+'</b><div class="sub2">'+esc(RAISON[b.raison]||b.raison)+' · '+(b.nb_devis||0)+' devis · '+(b.nb_clients||0)+' clients · '+(b.nb_dep||0)+' interv. · '+(b.nb_loc||0)+' loc. · '+Math.max(1,Math.round((b.taille||0)/1024))+' Ko</div></div><button class="nx-sbtn" onclick="nxaRestore('+b.id+')">Restaurer</button></div>'; }).join('');
      host.innerHTML=h+'</div>';
    });
  }
  window.nxaRenderBackups = renderBackups;
  /* ---------- P11-A : bloc « Sauvegardes » des Paramètres, en lecture seule (docs/MISSION-P11.md § 3.2). « Restaurer » reste dans Sécurité & corbeille. */
  var SAUV_N=0;
  function renderSauvParams(){
    var host=document.getElementById('nxaSauvParams'); if(!host) return;
    try{
      var n=++SAUV_N, i=exportInfo(), j=i&&i.at?joursDepuis(i.at):null;
      host.textContent=''; elt('h2',host,{textContent:'💾 Sauvegardes'});
      var ligne=function(nom,titre,texte){ var d=elt('div',host,{className:'nxa-sauv'}); d.dataset.ligne=nom; elt('b',d,{textContent:titre}); return elt('div',d,{textContent:texte}); };
      ligne('supabase','Supabase (l\'hébergeur)','Plan gratuit : Supabase ne fait aucune sauvegarde de ta base. Avec le plan Pro (prévu en juin 2027) : sauvegardes quotidiennes des 7 derniers jours, visibles dans le tableau de bord Supabase (Database › Backups).');
      var copies=ligne('copies','Copies ClimPilot dans Supabase','Lecture…');
      var e=ligne('export','Copie hors Supabase',(j==null?'Dernier export complet : aucun.':'Dernier export complet : le '+quand(i.at)+' ('+(j<=0?'moins d\'un jour':j+' jour'+(j>1?'s':''))+').')+
        (i&&i.incomplet&&(!i.at||String(i.incomplet.at)>String(i.at))?' Dernier essai INCOMPLET le '+quand(i.incomplet.at)+'.':''));
      elt('button',e.parentNode,{type:'button',className:'btn-ghost btn-sm',textContent:'Aller à l\'export complet'}).addEventListener('click',function(){ go('nx_tools'); });
      var indispo=function(raison){ if(n===SAUV_N) copies.textContent='Indisponible : '+raison+'.'; };
      if(!cloudOk()) return indispo('pas connecté au cloud');
      if(navigator.onLine===false) return indispo('pas de réseau');
      var sante=cpSanteLire(), change=sante.dernierEnvoiChange||0, echange=sante.derniereSynchroOk||0; /* lus AVANT la demande : un envoi fini entre-temps ne donne pas de fausse alerte */
      sb.from('climpilot_backups').select('created_at,raison').order('created_at',{ascending:false}).limit(1000).then(function(r){
        if(n!==SAUV_N) return;
        if(!r||r.error){ console.warn('ClimPilot (P11) lecture des copies :',r&&r.error&&(r.error.code||r.error.message)); return indispo('le serveur ne répond pas'); }
        var rows=r.data||[], q=rows.filter(function(b){ return b.raison==='quotidienne'; })[0], t=q?Date.parse(q.created_at):NaN;
        copies.textContent=(q?'Dernière copie quotidienne : le '+quand(q.created_at):'Aucune copie quotidienne pour l\'instant')+(rows.length?' ; '+rows.length+' copie'+(rows.length>1?'s':'')+' en tout':'')+'. Elles sont dans la même base : elles ne protègent ni d\'une suppression du projet, ni le registre des factures.';
        /* le serveur copie l'état au premier changement reçu, au plus toutes les 20 h. Alerte si la dernière copie a plus de 48 h, que cet appareil a parlé au serveur
           depuis moins de 24 h, ET qu'un contenu CHANGÉ est parti d'ici plus de 24 h après cette copie : sans ce dernier point, quelques jours sans travailler donnaient une fausse alerte.
           PETITS-1 (25/12/2026) : dernierEnvoiChange (index.html, pushState) remplace la date de l'état au serveur, qui avance aussi pour un envoi identique. Date inconnue : pas d'alerte. */
        if(q&&change&&Date.now()-t>48*3600000&&Date.now()-echange<86400000&&change-t>86400000){
          var al=elt('div',copies.parentNode,{className:'nxa-state warn',textContent:'⚠ Des données ont été envoyées depuis, mais aucune nouvelle copie quotidienne n\'a été faite : à vérifier avec Claude. En attendant, fais un export complet.'}); al.dataset.alerte='1'; }
      }).then(null,function(x){ console.warn('ClimPilot (P11) lecture des copies :',x); indispo('le serveur ne répond pas'); });
    }catch(x){ console.warn('ClimPilot (P11) bloc Sauvegardes :',x); }
  }
  window.nxaBackupNow = function(){ snapBackup('manuelle').then(function(r){ if(r&&r.error) toastX('⚠ Sauvegarde impossible : '+r.error.message,'warn'); else toastX('☁️ Sauvegarde enregistrée','ok'); renderBackups(); }); };
  window.nxaRestore = function(id){
    if(!cloudOk()) return;
    sb.from('climpilot_backups').select('created_at,data,nb_devis,nb_clients').eq('id',id).maybeSingle().then(function(r){
      var b=r&&r.data; if(!b||!b.data){ toastX('Sauvegarde introuvable','warn'); return; }
      if(!confirm('Restaurer la sauvegarde du '+fmtWhen(b.created_at)+' ?\n('+(b.nb_devis||0)+' devis, '+(b.nb_clients||0)+' clients)\n\nL\'état actuel est d\'abord sauvegardé : tu pourras revenir en arrière.')) return;
      snapBackup('avant_restauration').then(function(r0){
        if(r0&&r0.error){ if(!confirm('La sauvegarde de sécurité a échoué ('+r0.error.message+'). Restaurer quand même ?')) return; }
        try{ SYNC_KEYS.forEach(function(k){ if(b.data[k]!==undefined) localStorage.setItem(k,JSON.stringify(b.data[k])); }); localStorage.setItem('cp2_dirty','1'); }catch(e){ toastX('⚠ Restauration impossible : '+e.message,'warn'); return; }
        Promise.resolve(typeof pushState==='function'?pushState(true,true):null).then(function(){ toastX('✅ Sauvegarde restaurée — rechargement…','ok'); setTimeout(function(){ (window.nxStoreReload?nxStoreReload():location.reload()); },900); });
      });
    });
  };

  /* ---------- 7. Styles ---------- */
  var CSS=
  '.nxa-card{border:1px solid var(--line,#e3e8ef);border-left:4px solid #121417;border-radius:12px;padding:12px 14px;margin:10px 0;background:#fff}'+
  '.nxa-card.k-message{border-left-color:#0d6e7c}.nxa-card.k-intervention{border-left-color:#c77700}.nxa-card.k-site{border-left-color:#1d5fa8}'+
  '.nxa-champs{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:3px 12px;margin:8px 0;font-size:13px;line-height:1.4}.nxa-champs dt{color:var(--muted,#6b7a90)}.nxa-champs dd{margin:0;overflow-wrap:anywhere}'+
  '.nxa-bloque{display:inline-block;background:#b03a2e;color:#fff;font-weight:800;font-size:12px;letter-spacing:.04em;padding:3px 10px;border-radius:6px;margin:8px 0 2px}'+
  '.nxa-rappel{font-size:13px;margin:6px 0;padding:6px 10px;border-radius:8px;background:#eef3f9}.nxa-rappel.jour{background:#fff6e5;color:#7a4b00;font-weight:700}.nxa-rappel.depasse{background:#fde2df;color:#b03a2e;font-weight:800}'+
  '@media (max-width:520px){.nxa-champs{grid-template-columns:minmax(0,1fr)}.nxa-champs dt{margin-top:4px}}'+
  '.nxa-hd{display:flex;justify-content:space-between;align-items:center;gap:10px}.nxa-h{display:flex;gap:10px;align-items:flex-start}.nxa-ico{font-size:20px;line-height:1.2}'+
  '.nxa-sub{font-size:12px;color:var(--muted,#6b7a90)}.nxa-body{margin:8px 0 4px;font-size:13.5px;line-height:1.45}'+
  '.nxa-warn{margin:6px 0;padding:8px 10px 8px 26px;background:#fff6e5;border-radius:8px;font-size:12.5px;color:#7a4b00}'+
  '.nxa-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}'+
  '.nxa-msg{width:100%}.nxa-msg textarea{width:100%;box-sizing:border-box;border:1px solid var(--line2,#cfd8e3);border-radius:10px;padding:10px;font:inherit;font-size:13.5px;line-height:1.45;margin:6px 0}'+
  '.nxa-dict{font-size:12px;color:var(--muted,#6b7a90);margin-top:6px}.nxa-dict summary{cursor:pointer}'+
  '.nxa-row{display:flex;gap:8px;align-items:stretch}.nxa-row textarea{flex:1;border:2px solid var(--line2,#cfd8e3);border-radius:10px;padding:10px;font:inherit;font-size:15px;min-height:52px}'+
  '.nxa-mic{border:none;border-radius:12px;background:#121417;color:#fff;font-size:22px;width:56px;cursor:pointer}.nxa-mic.on{background:#c0392b;animation:nxaP 1s infinite}'+
  '@keyframes nxaP{50%{opacity:.6}}'+
  '.nxa-pv{margin-top:6px;min-height:22px}.nxa-chip{display:inline-block;font-size:11.5px;padding:3px 9px;border-radius:20px;background:#e8eef6;color:#121417;margin:2px 4px 2px 0;white-space:nowrap}'+
  '.nxa-chip.mute{background:#f0f2f5;color:#8a96a8}.nxa-chip.hot{background:#fde2df;color:#b03a2e}'+
  '.nxa-state{padding:10px 14px;border-radius:10px;background:#eef3f9;margin:10px 0;font-size:13px}.nxa-state.warn{background:#fff6e5;color:#7a4b00}'+
  '.nxa-banner{position:relative;background:#eef3f9;border:1px solid #c9d8ea;border-left:4px solid #121417;border-radius:10px;padding:10px 38px 10px 14px;margin:0 0 12px;font-size:13px}'+
  '.nxa-banner ul{margin:6px 0 4px;padding-left:20px;color:#7a4b00}.nxa-x{position:absolute;top:6px;right:8px;border:none;background:none;font-size:15px;cursor:pointer;color:#6b7a90}'+
  '.nxa-fab{position:fixed;right:18px;bottom:18px;z-index:9000;border:none;border-radius:28px;background:#121417;color:#fff;font-weight:700;font-size:14px;padding:13px 18px;box-shadow:0 6px 20px rgba(15,35,65,.35);cursor:pointer}'+
  '.nxa-thread{max-height:46vh;overflow:auto;margin:6px 0 10px;padding:4px 2px;display:flex;flex-direction:column;gap:8px}'+
  '.nxa-bub{max-width:88%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.45;word-wrap:break-word}'+
  '.nxa-bub.me{align-self:flex-end;background:#121417;color:#fff;border-bottom-right-radius:4px}'+
  '.nxa-bub.ia{align-self:flex-start;background:#eef3f9;color:#10243e;border-bottom-left-radius:4px}'+
  '.nxa-bub.sys{align-self:stretch;max-width:100%;background:#fff6e5;color:#7a4b00;font-size:13px}'+
  '.nxa-it{margin-top:6px;font-size:13px}.nxa-typing span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#7d93ad;animation:nxaB 1s infinite}'+
  '.nxa-typing span:nth-child(2){animation-delay:.15s}.nxa-typing span:nth-child(3){animation-delay:.3s}@keyframes nxaB{50%{transform:translateY(-4px);opacity:.5}}'+
  '#nxaSendBtn[disabled]{opacity:.6}'+
  '#nxaCarteExport{border-left:4px solid #1d5fa8;margin-bottom:14px}.nxa-exp-titre{font-size:15px}.nxa-exp-ou{font-size:13px;margin-top:4px;line-height:1.45;overflow-wrap:anywhere}'+
  '#nxaRappelBtn{display:block;width:100%;min-height:44px;margin-top:8px;font-size:14px}'+
  '#nxaFinExport{position:fixed;right:18px;bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:12000;width:min(380px,calc(100vw - 36px));box-sizing:border-box;background:#0f5132;color:#fff;border-radius:12px;padding:14px;font-size:13.5px;line-height:1.45;overflow-wrap:anywhere;box-shadow:0 18px 45px -20px #000}'+
  '#nxaFinExport.warn{background:#8b4e05}#nxaFinExport button{margin-top:10px;min-height:44px;border:0;border-radius:8px;padding:9px 16px;background:#fff;color:#121417;font:inherit;font-weight:700;cursor:pointer}'+
  /* PETITS-1 : au-dessus des barres fixes du bas (Paramètres et devis sur téléphone) et du bouton « Assistant » */
  'body.nx-d2 #nxaFinExport{bottom:calc(140px + env(safe-area-inset-bottom,0px))}@media(max-width:860px){#nxaFinExport{bottom:calc(140px + env(safe-area-inset-bottom,0px))}}'+
  '.nxa-sauv{font-size:13px;line-height:1.5;padding:10px 0;border-top:1px solid var(--line,#e3e8ef);overflow-wrap:anywhere}.nxa-sauv button{margin-top:8px}'+
  '@media print{.nxa-fab,#nxaCarteExport,#nxaFinExport{display:none!important}}';

  /* ---------- 8. Démarrage ---------- */
  function boot(tries){
    tries=tries||0;
    try{
      var nav=document.getElementById('nav');
      if(!nav){ if(tries<40) setTimeout(function(){boot(tries+1);},150); return; }
      if(!nav.querySelector('.nx-nav-section') && tries<20){ setTimeout(function(){boot(tries+1);},150); return; }
      if(!document.getElementById('nxaStyle')){ var st=document.createElement('style'); st.id='nxaStyle'; st.textContent=CSS; document.head.appendChild(st); }
      if(typeof TITLES!=='undefined') TITLES.nx_assist=['Assistant','Tes notes dictées et les propositions de ton assistant IA — à valider en un clic.'];
      if(!nav.querySelector('a[data-v="nx_assist"]')){
        var host=nav.querySelector('.nx-nav-section[data-section="home"] .nx-nav-body')||nav;
        var a=document.createElement('a'); a.setAttribute('data-v','nx_assist');
        a.innerHTML='<span class="ico">🤖</span><span class="txt">Assistant</span><span class="badge" id="nxaBadge" style="display:none">0</span>';
        host.insertBefore(a, host.firstChild);
      }
      if(!document.getElementById('v-nx_assist')){
        var dash=document.getElementById('v-dash'), parent=dash?dash.parentNode:document.querySelector('.content');
        if(parent){ var sec=document.createElement('section'); sec.className='view'; sec.id='v-nx_assist'; sec.innerHTML='<div id="nxAssist"></div>'; parent.appendChild(sec); }
      }
      if(!document.getElementById('nxaFab')){
        var b=document.createElement('button'); b.id='nxaFab'; b.className='nxa-fab'; b.innerHTML='🎙️ Assistant';
        b.onclick=function(){ go('nx_assist'); setTimeout(function(){ var t=document.getElementById('nxaQuick'); if(t) t.focus(); },120); };
        document.body.appendChild(b);
      }
      var _go=window.go;
      window.go=function(v){
        var r=_go.apply(this,arguments);
        try{
          if(v==='nx_assist'){ renderAssist(); fetchInbox(); refreshBudget();
            document.querySelectorAll('.nx-nav-section').forEach(function(s){ var open=s.dataset.section==='home'; s.classList.toggle('open',open); var t=s.querySelector(':scope > .nx-nav-toggle'); if(t) t.setAttribute('aria-expanded',open?'true':'false'); });
          }
          if(v==='nx_tools'){ var vt=document.getElementById('v-nx_tools'); if(vt&&!document.getElementById('nxaBackups')){ var bx=document.createElement('div'); bx.id='nxaBackups'; vt.insertBefore(bx,vt.firstChild); } renderBackups(); }
          if(v==='params') renderSauvParams();
          window.nxaCarteExport(); /* P11-A : la carte suit l'écran (tableau de bord et « Ma journée » seulement) */
          var fab=document.getElementById('nxaFab'); if(fab) fab.style.display=(v==='nx_assist'||v==='wizard'||v==='depform')?'none':'';
        }catch(e){}
        return r;
      };
      wrapSave('saveDevis', function(){ try{ return cur; }catch(e){ return null; } }, function(){ try{ return DEVIS; }catch(e){ return []; } });
      wrapSave('saveDep', function(){ try{ return curDep; }catch(e){ return null; } }, function(){ try{ return DEP; }catch(e){ return []; } });
      publishCatalog();
      /* attend la session cloud puis relève la boîte ; ensuite toutes les 2 min + au retour sur l'appli */
      var w=0, iv=setInterval(function(){ w++; if(cloudOk()||w>30){ clearInterval(iv); fetchInbox(); publishCatalog(); } },1000);
      setInterval(function(){ if(document.visibilityState==='visible') fetchInbox(); }, 120000);
      document.addEventListener('visibilitychange', function(){ if(document.visibilityState==='visible'){ fetchInbox(); window.nxaCarteExport(); } });
      finExport(); /* message de fin d'export pas encore lu avant un rechargement */
    }catch(e){ try{ console.error('ClimPilot next-assistant', e); }catch(_){} }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot,0); });
  else setTimeout(boot,0);
})();
