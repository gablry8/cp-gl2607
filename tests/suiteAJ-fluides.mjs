// Suite AJ — CORRECTIF-FLUIDES (24/12/2026) : défauts de la fiche d'intervention fluides (accords écrits de Gab G1 à G8 du 23/12/2026).
//  TÉMOIN : empreinte du HTML imprimé (printFicheFlu) de trois fiches fixes, prise sur l'ancien code (b4d1279) : la correction ne change pas le document.
//  AJ1 : la fiche garde SON détecteur (retrouvé par n° + modèle, jamais par sa position) ; « aucun » l'enlève ; détecteur par défaut proposé seulement si un contrôle est fait.
//  Chaque contrôle est joué dans les DEUX modes : guidé, et « Tout afficher » (clé cpnext_flu_guide = false).
// Horloge figée sur REF, données fictives, serveur coupé (lib.mjs). « Enregistrer » = le vrai bouton de la fiche, s'il est visible.
import crypto from 'crypto';
import { ecrireResultats } from './env.mjs';
import { page, rec, RES, closeBrowser, seed, REF } from './lib.mjs';
const j = (o) => JSON.stringify(o);
const r = (nom, ok, detail) => rec('Fiche fluide', nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const MODES = [[true, 'guidé'], [false, 'tout afficher']];

const PREP = `(function(){
  window.__dlg=[]; window.__oui=true; window.__msgs=[];
  window.confirm=m=>{ __dlg.push(String(m)); return !!__oui; }; window.alert=m=>{ __dlg.push('A:'+m); }; window.print=()=>{};
  const _t=window.toast; window.toast=function(m){ __msgs.push(String(m)); return _t.apply(this,arguments); };
  const _n=window.nxToast; if(_n) window.nxToast=function(m){ __msgs.push(String(m)); return _n.apply(this,arguments); };
  const $=id=>document.getElementById(id), dodo=ms=>new Promise(z=>setTimeout(z,ms)), vu=e=>!!e&&e.getClientRects().length>0;
  P.entreprise=Object.assign({},P.entreprise||{},{nom:'Froid Fictif',adresse:'1 rue de l\\'Essai',cp:'60000',ville:'Beauvais',siret:'00000000000000',attFluides:'ATT-ESSAI'});
  window.AJ={ dodo, vu,
    copie(o){ return o===undefined?null:JSON.parse(JSON.stringify(o)); },
    mat(m){ save('cpnext_materiel',Object.assign({detecteurs:[],unCodes:{}},m)); },
    DETS(){ return [{ref:'AAA',id:'111',dateCtrl:'2026-01-11'},{ref:'BBB',id:'222',dateCtrl:'2026-02-22'},{ref:'CCC',id:'333',dateCtrl:'2026-03-03'}]; },
    /* fiche déjà au registre (fictive) */
    fiche(x){ const f=Object.assign({id:'aj'+(FLU.length+1),num:'FF-'+__REF.an+'-'+String(100+FLU.length),date:__REF.jour,nature:'entretien',client:'Boulangerie Dupré',equipId:'',desc:'Split fictif — SN 1',fluide:'R32',charge:0.9,ctrl:'ok',
      qv:0,qrec:0,qreg:0,qrt:0,qru:0,bout:'',obs:'',detAdr:'5 Rue de la Gare',detVille:'60600 Clermont',detSiret:'',prg:675,teq:0.61},x||{}); FLU.push(f); save('cp2_fluides',FLU); return f.id; },
    lue(id){ return AJ.copie(FLU.find(f=>f.id===id)); }, stock(){ return localStorage.getItem('cp2_fluides'); },
    async ouvrir(id,pre){ __dlg.length=0; __msgs.length=0; __oui=true; closeModal('mFlu'); if(window._curView!=='fluides') go('fluides'); openFlu(id,pre); await dodo(140); },
    /* une saisie comme au clavier : valeur + événements */
    async mettre(o){ for(const k of Object.keys(o)){ const e=$(k); e.value=o[k]; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } await dodo(40); },
    async nouvelle(o){ await AJ.ouvrir(); await AJ.mettre(Object.assign({fl_client:'Boulangerie Dupré',fl_desc:'Groupe fictif'},o)); },
    /* choix d'un détecteur par son texte */
    async detecteur(re){ const e=$('fl_det'), o=[...e.options].find(x=>re.test(x.textContent)); if(!o) return false; e.value=o.value; e.dispatchEvent(new Event('change',{bubbles:true})); await dodo(30); return true; },
    detVu(){ const e=$('fl_det'), o=e.options[e.selectedIndex]; return o?o.textContent:''; },
    /* messages réellement affichés sur la fiche */
    messages(){ return ['#nxcWarn','#nxcCtrl','#nxfgSum .nxfg-bad','#nxfgSum .nxfg-warn'].map(s=>document.querySelector(s)).filter(vu).map(e=>e.innerText.replace(/\\s+/g,' ').trim()).filter(Boolean).join(' || '); },
    async recap(){ if(nxfgTest.ST.on) nxfgGo(3); await dodo(40); return AJ.messages(); },
    /* le geste « Enregistrer » : bouton visible, puis ce qui a changé */
    async enregistrer(){ if(nxfgTest.ST.on) nxfgGo(3); await dodo(40); const avant=AJ.stock(), n=FLU.length, seq=localStorage.getItem('cp2_fluseq'), b=[...document.querySelectorAll('#mFlu .navbtns button')].find(x=>/Enregistrer$/.test(x.textContent.trim()));
      if(!vu(b)) return {bouton:false}; b.click(); await dodo(160); const reste=$('mFlu').classList.contains('on');
      return {bouton:true,refus:reste&&AJ.stock()===avant&&FLU.length===n&&localStorage.getItem('cp2_fluseq')===seq,fait:!reste,fiche:AJ.copie(FLU[FLU.length-1]),messages:reste?AJ.messages():'',dlg:__dlg.slice(),toasts:__msgs.slice()}; },
    imprimee(id){ printFicheFlu(id); return $('devisDoc').innerHTML; },
    cadre5(id){ const h=/Détecteur manuel de fuite<\\/td><\\/tr>([\\s\\S]*?)<\\/tr>/.exec(AJ.imprimee(id)); return h?h[1].replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim():null; } };
})();`;

const { p, ctx, errs } = await page({ mobile: false, horloge: REF.horloge });
await seed(p); await p.evaluate(PREP);
/* joue f dans la page, dans un mode donné */
const jouer = (guide, f, a) => p.evaluate(async ([g, src, x]) => { save('cpnext_flu_guide', g); return await (0, eval)('(' + src + ')')(x); }, [guide, String(f), a]).catch((e) => ({ ERREUR: String(e.message || e).slice(0, 300) }));
const deuxModes = async (nom, f, ok, a) => { for (const [g, m] of MODES) { const x = await jouer(g, f, a); r(`${nom} [${m}]`, !x || !x.ERREUR ? ok(x, g) : false, x); } };

/* ================= TÉMOIN — le document imprimé ne change pas ================= */
{
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const base = { id: 'temoin', num: 'FF-2026-900', date: '2026-10-12', nature: 'depannage', client: 'Boulangerie Dupré', equipId: '', desc: 'Groupe fictif — SN 9', fluide: 'R410A', charge: 3, ctrl: 'fuite_rep', qv: 0.4, qrec: 0.1, qreg: 0.2, qrt: 0.3, qru: 0.5,
    bout: 'BR-001', obs: 'Raccord repris\nEssai conforme', detAdr: '5 Rue de la Gare', detVille: '60600 Clermont', detSiret: '11111111111111', ident: 'Groupe 1', natAutre: '', prg: 2088, teq: 6.26, detIdx: 1, detId: '222', detRef: 'BBB', detDate: '2026-02-22', sysPerm: 'non', perio: '12',
    fuiteLoc: 'raccord flare', bsff: 'BSFF-ESSAI', un: 'UN 3163', dest: 'Centre fictif — 60000 Beauvais' };
  const CAS = [['fiche complète', base, '405faaaf2c158084'],
    ['fiche signée', { ...base, sigDetenteur: { at: '2026-10-13T08:30:00.000Z', nom: 'M. Détenteur', hash: 'empreinte-essai', png: PNG } }, 'ee10a787da2b3735'],
    ['ancienne fiche « na », annulée', { ...base, ctrl: 'na', detId: '', detRef: '', detDate: '', detIdx: null, nature: 'entretien', annulee: { at: Date.parse('2026-10-14T09:00:00Z'), date: '2026-10-14', motif: 'essai' } }, '01e9d787c8935d49']];
  for (const [nom, f, attendu] of CAS) {
    const x = await p.evaluate((f) => { const n = FLU.length; FLU.push(f); const h = AJ.imprimee(f.id); FLU.length = n; const s = f.sigDetenteur ? new Date(f.sigDetenteur.at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : null;
      return { h: s ? h.split(s).join('<DATE DE SIGNATURE>') : h, n: h.length }; }, f); // l'heure de signature est écrite par le navigateur : sa forme peut varier d'une version à l'autre
    const e = crypto.createHash('sha256').update(x.h.replace(/[\u00a0\u202f]/g, ' ')).digest('hex').slice(0, 16);
    r(`TÉMOIN — ${nom} : document imprimé identique à celui de l'ancien code`, e === attendu, { obtenu: e, attendu, longueur: x.n });
  }
}

/* ================= AJ1 — lot 1 : le détecteur ================= */
const BBB = { detIdx: 1, detId: '222', detRef: 'BBB', detDate: '2026-02-01' }; // la date écrite sur la fiche n'est pas celle du matériel d'aujourd'hui
const estBBB = (f) => !!f && f.detId === '222' && f.detRef === 'BBB' && f.detDate === '2026-02-01';
await deuxModes('AJ1a — fiche avec BBB (222), AAA supprimé de « Mon matériel », fiche rouverte puis enregistrée : toujours BBB (222) et SA date', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 0 }); const id = AJ.fiche(B); go('fluides'); nxcToggleMat(); await AJ.dodo(30); nxcDelDet(0); nxcToggleMat();
  await AJ.ouvrir(id); const vu = AJ.detVu(), e = await AJ.enregistrer(); return { vu, fait: e.fait, f: AJ.lue(id), cadre5: AJ.cadre5(id), reste: nxcMateriel().detecteurs.map((d) => d.ref) }; },
(x) => x.reste.join() === 'BBB,CCC' && x.fait && /BBB — n° 222/.test(x.vu) && estBBB(x.f) && /n° 222/.test(x.cadre5) && /01\/02\/2026/.test(x.cadre5), BBB);
await deuxModes('AJ1b — même liste dans un autre ordre (reçue d\'un autre appareil) : toujours BBB (222) et SA date', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 0 }); const id = AJ.fiche(B), D = AJ.DETS(); AJ.mat({ detecteurs: [D[1], D[0], D[2]], defDet: 0 });
  await AJ.ouvrir(id); const vu = AJ.detVu(), e = await AJ.enregistrer(); return { vu, fait: e.fait, f: AJ.lue(id) }; },
(x) => x.fait && /BBB — n° 222/.test(x.vu) && estBBB(x.f), BBB);
await deuxModes('AJ1c — « aucun » choisi : le détecteur part vraiment de la fiche, cadre 5 « — »', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 0 }); const id = AJ.fiche(B); await AJ.ouvrir(id); const ok = await AJ.detecteur(/aucun/), e = await AJ.enregistrer(); await AJ.ouvrir(id); const vu = AJ.detVu(); closeModal('mFlu');
  return { ok, fait: e.fait, f: AJ.lue(id), cadre5: AJ.cadre5(id), vu }; },
(x) => x.ok && x.fait && !x.f.detId && !x.f.detRef && !x.f.detDate && /aucun/.test(x.vu) && x.cadre5 === 'Identification : — Contrôlé le : —', BBB);
await deuxModes('AJ1d — détecteur par défaut BBB, AAA supprimé : la nouvelle fiche propose BBB (222) quand un contrôle est fait', async () => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 1 }); go('fluides'); nxcToggleMat(); await AJ.dodo(30); nxcDelDet(0); const defaut = document.getElementById('nxcDefDet').selectedOptions[0].textContent; nxcToggleMat();
  await AJ.nouvelle({ fl_charge: '0.9', fl_prg: '675', fl_ctrl: 'ok' }); const vu = AJ.detVu(), date = document.getElementById('fl_detdate').value, e = await AJ.enregistrer(); return { defaut, vu, date, fait: e.fait, f: e.fiche }; },
(x) => /BBB n° 222/.test(x.defaut) && /BBB — n° 222/.test(x.vu) && x.date === '2026-02-22' && x.fait && x.f.detId === '222' && x.f.detDate === '2026-02-22');
for (const [nom, defDet, del, attendu] of [['le détecteur par défaut (CCC) est après celui qu\'on supprime', 2, 0, 'CCC n° 333'], ['le détecteur par défaut (AAA) est avant celui qu\'on supprime', 0, 1, 'AAA n° 111'], ['le détecteur par défaut lui-même est supprimé : le premier de la liste', 2, 2, 'AAA n° 111']]) {
  const x = await jouer(true, async (a) => { AJ.mat({ detecteurs: AJ.DETS(), defDet: a.defDet }); go('fluides'); nxcToggleMat(); await AJ.dodo(30); nxcDelDet(a.del); const o = document.getElementById('nxcDefDet').selectedOptions[0].textContent; nxcToggleMat(); return { o, m: nxcMateriel() }; }, { defDet, del });
  r('AJ1d — ' + nom, x.o === attendu && x.m.detecteurs[x.m.defDet] && x.m.detecteurs[x.m.defDet].ref + ' n° ' + x.m.detecteurs[x.m.defDet].id === attendu, x);
}
{
  const x = await jouer(true, async () => { AJ.mat({ detecteurs: AJ.DETS(), defDet: 0 }); go('fluides'); nxcToggleMat(); await AJ.dodo(30); const L = document.querySelectorAll('#nxcDets .nxc-det')[1]; L.querySelector('.nxc-dref').value = ''; L.querySelector('.nxc-did').value = '';
    nxcDelDet(2); nxcToggleMat(); return nxcMateriel().detecteurs.map((d) => d.ref); });
  r('AJ1d — une ligne vidée au-dessus : la corbeille supprime bien la ligne touchée (CCC), pas une autre', j(x) === '["AAA"]', x);
}
await deuxModes('AJ1e — fiche SIGNÉE avec BBB, AAA supprimé : l\'écran montre 222 ; la fiche reste identique après la tentative d\'enregistrement', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS().slice(1), defDet: 0 }); const id = AJ.fiche(Object.assign({ sigDetenteur: { at: __REF.horloge, nom: 'M. Détenteur', hash: 'h', png: null } }, B)), a = JSON.stringify(AJ.lue(id)), s = AJ.stock(), m = localStorage.getItem('cpnext_materiel');
  await AJ.ouvrir(id); const vu = AJ.detVu(), ouverte = JSON.stringify(AJ.lue(id)) === a && AJ.stock() === s; saveFlu(false); await AJ.dodo(120); const messages = AJ.messages();
  const o = { vu, ouverte, apres: JSON.stringify(AJ.lue(id)) === a && AJ.stock() === s, materiel: localStorage.getItem('cpnext_materiel') === m, messages }; closeModal('mFlu'); return o; },
(x) => /BBB — n° 222/.test(x.vu) && x.ouverte && x.apres && x.materiel, BBB);
await deuxModes('AJ1 — fiche ANNULÉE : identique après ouverture et tentative d\'enregistrement', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS().slice(1), defDet: 0 }); const id = AJ.fiche(Object.assign({ annulee: { at: Date.parse(__REF.horloge), date: __REF.jour, motif: 'essai' } }, B)), a = JSON.stringify(AJ.lue(id)), s = AJ.stock(), m = localStorage.getItem('cpnext_materiel');
  await AJ.ouvrir(id); saveFlu(false); await AJ.dodo(120); const o = { memoire: JSON.stringify(AJ.lue(id)) === a, stock: AJ.stock() === s, materiel: localStorage.getItem('cpnext_materiel') === m }; closeModal('mFlu'); return o; },
(x) => x.memoire && x.stock && x.materiel, BBB);
await deuxModes('AJ1f — contrôle non réalisé : aucun détecteur par défaut enregistré', async () => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 1 }); await AJ.nouvelle({ fl_charge: '0.9', fl_prg: '675', fl_ctrl: 'na' }); const vu = AJ.detVu(), e = await AJ.enregistrer(); return { vu, fait: e.fait, f: e.fiche, cadre5: AJ.cadre5(e.fiche.id) }; },
(x) => x.fait && /aucun/.test(x.vu) && !x.f.detId && !x.f.detRef && !x.f.detDate && x.cadre5 === 'Identification : — Contrôlé le : —');
await deuxModes('AJ1f — contrôle « réalisé » puis « non réalisé » : le détecteur proposé tout seul repart ; un détecteur choisi à la main reste', async () => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 1 }); await AJ.nouvelle({ fl_ctrl: 'ok' }); const a = AJ.detVu(); await AJ.mettre({ fl_ctrl: 'na' }); const b = AJ.detVu(), d = document.getElementById('fl_detdate').value;
  await AJ.mettre({ fl_ctrl: 'ok' }); await AJ.detecteur(/CCC/); await AJ.mettre({ fl_ctrl: 'na' }); const c = AJ.detVu(); closeModal('mFlu'); return { a, b, d, c }; },
(x) => /BBB/.test(x.a) && /aucun/.test(x.b) && x.d === '' && /CCC/.test(x.c));
await deuxModes('AJ1 — « aucun » choisi à la main, puis une autre réponse au contrôle : le détecteur par défaut ne revient pas', async () => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 1 }); await AJ.nouvelle({ fl_ctrl: 'ok' }); await AJ.detecteur(/aucun/); await AJ.mettre({ fl_ctrl: 'fuite_rep' }); const a = AJ.detVu(); closeModal('mFlu'); return { a }; },
(x) => /aucun/.test(x.a));
await deuxModes('AJ1 — détecteur retiré de « Mon matériel » : la fiche le garde, et l\'écran l\'affiche « (enregistré sur la fiche) »', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS().filter((d) => d.id !== '222'), defDet: 0 }); const id = AJ.fiche(B); await AJ.ouvrir(id); const vu = AJ.detVu(), e = await AJ.enregistrer(); return { vu, fait: e.fait, f: AJ.lue(id), cadre5: AJ.cadre5(id) }; },
(x) => x.vu === 'BBB — n° 222 (enregistré sur la fiche)' && x.fait && estBBB(x.f) && /BBB — n° 222/.test(x.cadre5), BBB);
await deuxModes('AJ1 — autre détecteur choisi : n°, modèle et date du nouveau ; retour au premier : SA date revient', async (B) => {
  AJ.mat({ detecteurs: AJ.DETS(), defDet: 0 }); const id = AJ.fiche(B); await AJ.ouvrir(id); await AJ.detecteur(/CCC/); const d1 = document.getElementById('fl_detdate').value; await AJ.detecteur(/BBB/); const d2 = document.getElementById('fl_detdate').value;
  await AJ.detecteur(/CCC/); const e = await AJ.enregistrer(); return { d1, d2, fait: e.fait, f: AJ.lue(id) }; },
(x) => x.d1 === '2026-03-03' && x.d2 === '2026-02-01' && x.fait && x.f.detId === '333' && x.f.detRef === 'CCC' && x.f.detDate === '2026-03-03', BBB);

r('Aucune erreur JavaScript pendant la suite', errs.length === 0, errs.slice(0, 4).join(' | '));
await ctx.close(); await closeBrowser();
ecrireResultats('resAJ.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
