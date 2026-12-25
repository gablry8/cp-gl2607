// Suite AJ — CORRECTIF-FLUIDES (24/12/2026) : défauts de la fiche d'intervention fluides (accords écrits de Gab G1 à G8 du 23/12/2026).
//  TÉMOIN : empreinte du HTML imprimé (printFicheFlu) de trois fiches fixes, prise sur l'ancien code (b4d1279) : la correction ne change pas le document.
//  AJ1 : la fiche garde SON détecteur (retrouvé par n° + modèle, jamais par sa position) ; « aucun » l'enlève ; détecteur par défaut proposé seulement si un contrôle est fait.
//  AJ2 : réponse au contrôle d'étanchéité obligatoire, alerte au-dessus du seuil calculé (leak() de next-mod-entretien.js), PRP de l'ancien fluide vidé (4 chemins).
//  AJ3 : fluide vierge à PRP élevé hors mise en service et assemblage → alerte à confirmer (dictée comprise).  AJ4 : recharge avec fuite non réparée → refus sans observations, puis confirmation.
//  AJ5 : code UN proposé qui suit le fluide, quantités jamais cachées ni effacées en silence, fluide hors liste gardé à la réouverture.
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

/* ================= AJ2 — lot 2 : contrôle d'étanchéité et PRP ================= */
const NONREAL = 'Non réalisé lors de cette intervention';
await deuxModes('AJ2a — R410A, 3 kg, PRP 2088, contrôle sans réponse : enregistrement REFUSÉ, message visible, rien d\'écrit', async () => {
  AJ.mat({}); await AJ.nouvelle({ fl_fluide: 'R410A', fl_charge: '3', fl_prg: '2088' }); const v = document.getElementById('fl_ctrl').selectedOptions[0].textContent, e = await AJ.enregistrer(); const w = [...document.querySelectorAll('#nxcWarn,#nxfgSum .nxfg-bad')].find((n) => AJ.vu(n) && n.innerText.trim()), b = w ? w.getBoundingClientRect() : { top: -1 };
  return { v, e, ecran: AJ.vu(w) && b.top >= 0 && b.top < innerHeight }; },
(x, g) => /à renseigner/.test(x.v) && x.e.refus && /Contrôle d'étanchéité/i.test(x.e.messages) && x.ecran && x.e.toasts.some((t) => /non enregistrée/.test(t)));
await deuxModes('AJ2b — même cas, « non réalisé » : ALERTE avec 6,26 t avant d\'enregistrer, enregistrement possible, aucune question posée', async () => {
  AJ.mat({}); await AJ.nouvelle({ fl_fluide: 'R410A', fl_charge: '3', fl_prg: '2088', fl_ctrl: 'na' }); const alerte = await AJ.recap(), e = await AJ.enregistrer(); return { alerte, fait: e.fait, dlg: e.dlg, f: e.fiche }; },
(x) => /6,26\s*t/.test(x.alerte) && /12 mois/.test(x.alerte) && x.fait && x.dlg.length === 0 && x.f.ctrl === 'na' && !x.f.perio);
for (const [n, nom] of [['etancheite', 'périodique'], ['etancheite_np', 'non périodique']])
  await deuxModes(`AJ2c — nature « Contrôle d'étanchéité ${nom} » + « non réalisé » : REFUSÉ ; avec un résultat : enregistrée`, async (n) => {
    AJ.mat({}); await AJ.nouvelle({ fl_nature: n, fl_charge: '0.9', fl_prg: '675', fl_ctrl: 'na' }); const e1 = await AJ.enregistrer(); await AJ.mettre({ fl_ctrl: 'ok' }); const apres = await AJ.recap(), e2 = await AJ.enregistrer(); return { e1, apres, fait: e2.fait }; },
  (x) => x.e1.refus && /nature/i.test(x.e1.messages) && !/refusé|obligatoire/i.test(x.apres) && x.fait, n);
await deuxModes('AJ2 — témoin : R32, 0,9 kg, PRP 675, « non réalisé » : pas d\'alerte de seuil', async () => {
  AJ.mat({}); await AJ.nouvelle({ fl_charge: '0.9', fl_prg: '675', fl_ctrl: 'na' }); const alerte = await AJ.recap(), e = await AJ.enregistrer(); return { alerte, fait: e.fait }; },
(x) => !/éq\. CO|seuil|calcul impossible/i.test(x.alerte) && x.fait);
for (const [o, quoi] of [[{ fl_fluide: 'R410A', fl_charge: '3' }, 'PRP'], [{ fl_fluide: 'R410A', fl_prg: '2088', fl_charge: '0' }, 'charge']])
  await deuxModes(`AJ2 — « non réalisé », ${quoi} absent : « calcul impossible », enregistrement possible`, async (o) => {
    AJ.mat({}); await AJ.nouvelle(Object.assign({ fl_ctrl: 'na' }, o)); const alerte = await AJ.recap(), e = await AJ.enregistrer(); return { alerte, fait: e.fait }; },
  (x) => /calcul impossible/i.test(x.alerte) && new RegExp(quoi, 'i').test(x.alerte) && x.fait, o);
await deuxModes('AJ2 — ancienne fiche « na » : valeur gardée, libellé « ' + NONREAL + ' », enregistrable ; refusée seulement si sa nature est un contrôle', async () => {
  AJ.mat({}); const id = AJ.fiche({ ctrl: 'na' }), s = AJ.stock(); await AJ.ouvrir(id); const v = document.getElementById('fl_ctrl'), lab = v.selectedOptions[0].textContent, val = v.value, intacte = AJ.stock() === s, e = await AJ.enregistrer();
  const id2 = AJ.fiche({ ctrl: 'na', nature: 'etancheite' }); await AJ.ouvrir(id2); const e2 = await AJ.enregistrer(); closeModal('mFlu'); return { lab, val, intacte, fait: e.fait, ctrl: AJ.lue(id).ctrl, e2 }; },
(x) => x.lab === NONREAL && x.val === 'na' && x.intacte && x.fait && x.ctrl === 'na' && x.e2.refus);
{
  const x = await jouer(true, async () => { closeModal('mFlu'); FLU.length = 0; AJ.fiche({ ctrl: 'na' }); go('fluides'); const y = document.getElementById('fluYear'); y.innerHTML = ''; renderFluides(); await AJ.dodo(60); const table = document.getElementById('fluTable').textContent;
    let csv = ''; const B = window.Blob; window.Blob = function (a, o) { csv = a.join(''); return new B(a, o); }; try { exportCSVFlu(); } finally { window.Blob = B; } return { table: table.slice(0, 400), csv: csv.slice(0, 700), ctrl: FLU[0].ctrl }; });
  r('AJ2 — registre à l\'écran et export CSV : « ' + NONREAL + ' » pour une ancienne fiche « na » (la fiche ne change pas)', x.table && x.table.includes(NONREAL) && x.csv.includes(NONREAL) && !/Non requis/.test(x.table + x.csv) && x.ctrl === 'na', x);
}
await deuxModes('AJ2 — fiche SIGNÉE sans réponse au contrôle : aucun message d\'enregistrement affiché', async () => {
  AJ.mat({}); const id = AJ.fiche({ ctrl: undefined, sigDetenteur: { at: __REF.horloge, nom: 'M. Détenteur', hash: 'h', png: null } }); await AJ.ouvrir(id); const m = await AJ.recap(); closeModal('mFlu'); return { m }; },
(x) => !/Contrôle d'étanchéité/i.test(x.m));
await deuxModes('AJ2 — fiche SIGNÉE ou ANNULÉE : aucun refus affiché, même avec une quantité que la nature cache ; objet identique après ouverture et tentative d\'enregistrement', async () => {
  AJ.mat({}); const L = []; for (const v of [{ sigDetenteur: { at: __REF.horloge, nom: 'M. Détenteur', hash: 'h', png: null } }, { annulee: { at: __REF.horloge, motif: 'essai' } }]) {
    const id = AJ.fiche(Object.assign({ nature: 'mes', ctrl: 'na', fluide: 'R404A', prg: 3922, qv: 1, qru: 0.9, un: 'UN 9999' }, v)), s = AJ.stock(), n = FLU.length; await AJ.ouvrir(id); const m = await AJ.recap(), rendu = saveFlu(false); await AJ.dodo(60); closeModal('mFlu'); L.push({ m, rendu, dlg: __dlg.length, intacte: AJ.stock() === s && FLU.length === n }); } return L; },
(x) => x.length === 2 && x.every((y) => y.rendu === false && y.dlg === 0 && y.intacte && !/Obligatoire|cache cette/.test(y.m)));
/* le PRP de l'ancien fluide, sur les quatre chemins */
const VAL = `({ fl: document.getElementById('fl_fluide').value, prp: document.getElementById('fl_prg').value, teq: document.getElementById('fl_teq').value })`;
await deuxModes('AJ2d — liste : PRP 675 saisi en R32, puis R404A choisi : PRP et t éq. CO₂ vides ; le même fluide rechoisi ne vide rien', async (V) => {
  await AJ.nouvelle({ fl_charge: '3', fl_prg: '675' }); const a = eval(V); await AJ.mettre({ fl_fluide: 'R32' }); const b = eval(V); await AJ.mettre({ fl_fluide: 'R404A' }); const c = eval(V); closeModal('mFlu'); return { a, b, c }; },
(x) => x.a.teq === '2.03' && x.b.prp === '675' && x.c.prp === '' && x.c.teq === '', VAL);
await deuxModes('AJ2d — équipement du parc : autre fluide sans PRP connu → vide ; PRP retenu pour son modèle → repris ; même fluide → gardé', async (V) => {
  EQUIP.length = 0; EQUIP.push({ id: 'e1', client: 'Boulangerie Dupré', type: 'Split', marque: 'Fictif', modele: 'MODELE-A', fluide: 'R410A', charge: 3 }, { id: 'e2', client: 'Boulangerie Dupré', type: 'Split', marque: 'Fictif', modele: 'MODELE-B', fluide: 'R134a', charge: 2 }, { id: 'e3', client: 'Boulangerie Dupré', type: 'Split', marque: 'Fictif', modele: 'MODELE-C', fluide: 'R32', charge: 1 });
  save('cpnext_refs', { modeleb: { ref: 'MODELE-B', fluide: 'R134a', charge: 2, prp: 1430 } }); const L = {};
  for (const id of ['e1', 'e2', 'e3']) { await AJ.nouvelle({ fl_charge: '3', fl_prg: '675' }); await AJ.mettre({ fl_equip: id }); L[id] = eval(V); } closeModal('mFlu'); save('cpnext_refs', {}); return L; },
(x) => x.e1.fl === 'R410A' && x.e1.prp === '' && x.e1.teq === '' && x.e2.prp === '1430' && x.e2.teq === '2.86' && x.e3.prp === '675' && x.e3.teq === '0.68', VAL);
await deuxModes('AJ2d — référence connue : fournie avec son PRP → il reste ; sans PRP → vide', async (V) => {
  save('cpnext_refs', { groupex1: { ref: 'GROUPE-X1', fluide: 'R404A', charge: 5, prp: 3922 }, groupey2: { ref: 'GROUPE-Y2', fluide: 'R410A', charge: 3 } }); const L = {};
  for (const q of ['GROUPE-X1', 'GROUPE-Y2']) { await AJ.nouvelle({ fl_charge: '1', fl_prg: '675' }); await AJ.mettre({ nxfg_ref: q }); document.querySelector('#nxfgRefDD .nxcp-it').click(); await AJ.dodo(40); L[q] = eval(V); } closeModal('mFlu'); save('cpnext_refs', {}); return L; },
(x) => x['GROUPE-X1'].fl === 'R404A' && x['GROUPE-X1'].prp === '3922' && x['GROUPE-X1'].teq === '19.61' && x['GROUPE-Y2'].fl === 'R410A' && x['GROUPE-Y2'].prp === '' && x['GROUPE-Y2'].teq === '', VAL);
await deuxModes('AJ2d — référence retenue avec R32 / PRP 675, puis enregistrée en R410A sans PRP : la mémoire ne garde pas 675 pour le R410A', async () => {
  AJ.mat({}); save('cpnext_refs', {}); for (const o of [{ fl_fluide: 'R32', fl_prg: '675' }, { fl_fluide: 'R410A' }]) { await AJ.nouvelle(Object.assign({ nxfg_ref: 'GROUPE-Z9', fl_charge: '2', fl_ctrl: 'ok' }, o)); await AJ.enregistrer(); }
  const m = load('cpnext_refs', {}).groupez9; nxfgTest.learn({ ref: 'GROUPE-Z9', fluide: 'R410A', prp: 2088 }); nxfgTest.learn({ ref: 'GROUPE-Z9', fluide: 'r-410a' }); const meme = load('cpnext_refs', {}).groupez9.prp; save('cpnext_refs', {}); return { m, meme }; },
(x) => x.m && x.m.fluide === 'R410A' && !x.m.prp && x.meme === 2088);
await deuxModes('AJ2d — plaque lue : PRP de la plaque → il reste ; plaque sans PRP → vide ; t éq. CO₂ lues seules → gardées', async (V) => {
  const L = {}; for (const [k, o] of [['avec', { fluide: 'R410A', charge: '3', prg: '2088' }], ['sans', { fluide: 'R410A', charge: '3' }], ['teq', { fluide: 'R410A', charge: '3', teq: '6.26' }]]) {
    await AJ.nouvelle({ fl_charge: '1', fl_prg: '675' }); nxOpenScanner('fluide'); document.getElementById('nxCtxOcrFound').innerHTML = Object.keys(o).map((x) => '<input data-nx-ocr-field="' + x + '" value="' + o[x] + '">').join(''); nxApplyContextOCR(); await AJ.dodo(60); L[k] = eval(V); }
  closeModal('mFlu'); return L; },
(x) => x.avec.fl === 'R410A' && x.avec.prp === '2088' && x.avec.teq === '6.26' && x.sans.prp === '' && x.sans.teq === '' && x.teq.prp === '' && x.teq.teq === '6.26', VAL);
await deuxModes('AJ2e — PRP effacé (ou charge effacée) : t éq. CO₂ vides', async (V) => {
  await AJ.nouvelle({ fl_fluide: 'R410A', fl_charge: '3', fl_prg: '2088' }); const a = eval(V); await AJ.mettre({ fl_prg: '' }); const b = eval(V); await AJ.mettre({ fl_prg: '2088' }); await AJ.mettre({ fl_charge: '' }); const c = eval(V); closeModal('mFlu'); return { a, b, c }; },
(x) => x.a.teq === '6.26' && x.b.teq === '' && x.c.teq === '' && x.c.prp === '2088', VAL);
{
  const x = await jouer(true, async () => { await AJ.ouvrir(); nxfgGo(1); nxfgNext(); await AJ.dodo(30); const a = nxfgTest.ST.step, m = document.getElementById('nxfgMsg').textContent; await AJ.mettre({ fl_ctrl: 'ok' }); nxfgNext(); await AJ.dodo(30); const b = nxfgTest.ST.step; closeModal('mFlu'); return { a, m, b }; });
  r('AJ2 — mode guidé, étape Intervention : « Suivant » demande la réponse au contrôle, puis laisse passer', x.a === 1 && /étanchéité/.test(x.m) && x.b === 2, x);
}

/* ================= AJ3 — lot 3 : fluide vierge à PRP élevé hors mise en service ================= */
const VIERGE = /vierge/i;
const refusPuisOui = async (o) => { AJ.mat({}); await AJ.nouvelle(Object.assign({ fl_ctrl: 'ok' }, o)); const recap = await AJ.recap(); __oui = false; const non = await AJ.enregistrer(); __oui = true; __dlg.length = 0; const oui = await AJ.enregistrer(); return { recap, non, oui, rouvrable: oui.fait }; };
await deuxModes('AJ3 — R404A, 5 kg, PRP 3922, dépannage, 2 kg vierge : alerte à confirmer ; Annuler = retour à la fiche, rien d\'enregistré ; OK = enregistrée', refusPuisOui,
(x, g) => x.non.dlg.length === 1 && VIERGE.test(x.non.dlg[0]) && /3922/.test(x.non.dlg[0]) && x.non.refus && x.oui.fait && x.oui.fiche.qv === 2 && (!g || VIERGE.test(x.recap)), { fl_fluide: 'R404A', fl_charge: '5', fl_prg: '3922', fl_nature: 'depannage', fl_qv: '2' });
await deuxModes('AJ3 — même cas en maintenance, PRP absent : alerte sur le nom R404A', refusPuisOui,
(x) => x.non.dlg.length === 1 && VIERGE.test(x.non.dlg[0]) && x.non.refus && x.oui.fait, { fl_fluide: 'R404A', fl_charge: '5', fl_nature: 'entretien', fl_qv: '2' });
await deuxModes('AJ3 — PRP 2500 tout juste (le seuil est compris) : alerte à confirmer', refusPuisOui,
(x) => x.non.dlg.length === 1 && x.non.refus && x.oui.fait, { fl_fluide: 'Autre', fl_charge: '5', fl_prg: '2500', fl_nature: 'depannage', fl_qv: '1' });
await deuxModes('AJ3 — dépannage dicté (R404A écrit « R-404A », 2 kg, sans PRP) : tout passe en vierge → alerte à confirmer', async () => {
  const L = {}; for (const nom of ['R404A', 'r-404a']) { AJ.mat({}); await AJ.ouvrir(); closeModal('mFlu'); __dlg.length = 0; nxcFromIntervention({ client: 'Boulangerie Dupré', date: __REF.jour, itype: 'dep' }, { nom, charge: 2 }); await AJ.dodo(140); await AJ.mettre({ fl_desc: 'Groupe fictif', fl_charge: '5', fl_ctrl: 'ok' }); __oui = false; const e = await AJ.enregistrer(); __oui = true; closeModal('mFlu'); L[nom] = { fl: document.getElementById('fl_fluide').value, qv: document.getElementById('fl_qv').value, refus: e.refus, dlg: e.dlg }; } return L; },
(x) => ['R404A', 'r-404a'].every((k) => x[k] && x[k].fl === 'R404A' && x[k].qv === '2' && x[k].refus && x[k].dlg.length === 1 && VIERGE.test(x[k].dlg[0])));
for (const [nom, o] of [['2 kg de R404A RÉGÉNÉRÉ en dépannage', { fl_fluide: 'R404A', fl_charge: '5', fl_prg: '3922', fl_nature: 'depannage', fl_qreg: '2' }], ['R32 vierge en dépannage', { fl_fluide: 'R32', fl_charge: '1', fl_prg: '675', fl_nature: 'depannage', fl_qv: '0.5' }],
  ['R404A vierge à la mise en service', { fl_fluide: 'R404A', fl_charge: '5', fl_prg: '3922', fl_nature: 'mes', fl_qv: '5' }], ['R404A vierge à l\'assemblage', { fl_fluide: 'R404A', fl_charge: '5', fl_prg: '3922', fl_nature: 'assemblage', fl_qv: '5' }]])
  await deuxModes(`AJ3 — ${nom} : aucune alerte sur le fluide vierge, enregistrée`, refusPuisOui, (x) => x.non.fait && x.non.dlg.length === 0 && !VIERGE.test(x.recap), o);

/* ================= AJ4 — lot 4 : recharge avec fuite non réparée ================= */
const FUITE = { fl_fluide: 'R32', fl_charge: '1', fl_prg: '675', fl_nature: 'depannage', fl_ctrl: 'fuite_nonrep', fl_fuiteloc: 'raccord flare' };
for (const [q, nom] of [['fl_qv', 'vierge'], ['fl_qrec', 'recyclé'], ['fl_qreg', 'régénéré']])
  await deuxModes(`AJ4 — fuite NON réparée + 0,5 kg ${nom}, observations vides : REFUSÉ ; avec une observation : à confirmer, puis enregistrée`, async (o) => {
    AJ.mat({}); await AJ.nouvelle(o); await AJ.mettre({ fl_obs: '   ' }); const vide = await AJ.enregistrer(); await AJ.mettre({ fl_obs: 'Client prévenu, réparation prévue' }); __oui = false; const non = await AJ.enregistrer(); __oui = true; __dlg.length = 0; const oui = await AJ.enregistrer(); return { vide, non, oui }; },
  (x) => x.vide.refus && x.vide.dlg.length === 0 && /observations/i.test(x.vide.messages) && x.non.refus && x.non.dlg.length === 1 && /fuite/i.test(x.non.dlg[0]) && x.oui.fait && x.oui.dlg.length === 1 && x.oui.fiche.ctrl === 'fuite_nonrep', { ...FUITE, [q]: '0.5' });
await deuxModes('AJ4 — fuite RÉPARÉE + charge, observations vides : ni refus ni question', refusPuisOui, (x) => x.non.fait && x.non.dlg.length === 0, { ...FUITE, fl_ctrl: 'fuite_rep', fl_qv: '0.5' });
await deuxModes('AJ4 — fuite NON réparée sans recharge : ni refus ni question', refusPuisOui, (x) => x.non.fait && x.non.dlg.length === 0, FUITE);
await deuxModes('AJ4 — ancienne fiche non signée dans ce cas : elle s\'ouvre sans rien réécrire, le refus vient au réenregistrement', async () => {
  AJ.mat({}); const id = AJ.fiche({ ctrl: 'fuite_nonrep', qv: 0.5, obs: '' }), s = AJ.stock(); await AJ.ouvrir(id); const ouverte = document.getElementById('mFlu').classList.contains('on'), intacte = AJ.stock() === s, e = await AJ.enregistrer(); closeModal('mFlu'); return { ouverte, intacte, e }; },
(x) => x.ouverte && x.intacte && x.e.refus && /observations/i.test(x.e.messages));
await deuxModes('AJ4 — deux points à confirmer (vierge à PRP élevé ET fuite non réparée) : une seule question qui les cite tous les deux', refusPuisOui,
(x) => x.non.dlg.length === 1 && VIERGE.test(x.non.dlg[0]) && /fuite/i.test(x.non.dlg[0]) && x.non.refus && x.oui.fait, { ...FUITE, fl_fluide: 'R404A', fl_prg: '3922', fl_qv: '0.5', fl_obs: 'Client prévenu' });
await deuxModes('AJ4 — client vide : on demande d\'abord le client, pas la confirmation', async (o) => {
  AJ.mat({}); await AJ.nouvelle(o); await AJ.mettre({ fl_client: '' }); const e = await AJ.enregistrer(); closeModal('mFlu'); return e; },
(x) => x.refus && x.dlg.length === 0, { ...FUITE, fl_fluide: 'R404A', fl_prg: '3922', fl_qv: '0.5', fl_obs: 'Client prévenu' });

/* PETITS-1 (25/12/2026, lot D) : fiche EXISTANTE, client effacé. saveFlu du cœur rend « undefined » (pas « false ») : si l'enveloppe de next-cerfa.js ne s'arrêtait que sur
   « false », les compléments Cerfa (repère, PRP, code UN, détecteur…) seraient quand même écrits sur la fiche refusée. En mode guidé, l'étape 3 ne laisse pas passer : autre chemin. */
for (const [nom, autres] of [['rien d\'autre touché', {}], ['PRP, repère, code UN et destination modifiés aussi', { fl_prg: '700', fl_ident: 'Groupe 9', fl_un: 'UN 9999 TAPÉ', fl_dest: 'Ailleurs' }]]) {
  const x = await jouer(false, async (o) => { AJ.mat({ detecteurs: AJ.DETS() }); const id = AJ.fiche({ ident: 'Groupe 1', un: 'UN 3252 ESSAI', dest: 'Centre fictif' }), s = AJ.stock(), m = localStorage.getItem('cpnext_materiel'); await AJ.ouvrir(id); await AJ.mettre(Object.assign({}, o, { fl_client: '' })); const vide = document.getElementById('fl_client').value === '', e = await AJ.enregistrer(), ouverte = document.getElementById('mFlu').classList.contains('on');
    const r = { vide, bouton: e.bouton, ouverte, toasts: e.toasts, stock: AJ.stock() === s, memoire: JSON.stringify(FLU) === s, mat: localStorage.getItem('cpnext_materiel') === m }; if (!r.stock) r.fiche = AJ.lue(id); closeModal('mFlu'); return r; }, autres);
  r(`AJ4 bis — fiche existante, client effacé puis « Enregistrer » (${nom}) : refusée, fiche inchangée au caractère près [tout afficher]`, x.vide && x.bouton && x.ouverte && x.stock && x.memoire && x.mat && (x.toasts || []).some((t) => /Renseigne le client/.test(t)), x);
}

/* ================= AJ5a — lot 5a : code UN ================= */
const CODES = { R32: 'UN 3252 ESSAI R32', R410A: 'UN 3163 ESSAI R410A' };
await deuxModes('AJ5a — code UN proposé automatiquement : il suit le fluide (code du nouveau fluide, ou vide), et n\'est jamais appris pour un autre fluide', async (c) => {
  AJ.mat({ unCodes: c }); await AJ.nouvelle({ fl_charge: '1', fl_ctrl: 'ok' }); const un = () => document.getElementById('fl_un').value; const a = un(); await AJ.mettre({ fl_fluide: 'R410A' }); const b = un(); await AJ.mettre({ fl_fluide: 'R404A' }); const v = un(); const e = await AJ.enregistrer();
  return { a, b, v, fait: e.fait, un: e.fiche.un, codes: load('cpnext_materiel', {}).unCodes }; },
(x) => x.a === CODES.R32 && x.b === CODES.R410A && x.v === '' && x.fait && x.un === '' && j(x.codes) === j(CODES), CODES);
await deuxModes('AJ5a — fiche rouverte avec le code proposé pour son fluide : le code suit aussi si le fluide change', async (c) => {
  AJ.mat({ unCodes: c }); const id = AJ.fiche({ un: c.R32 }); await AJ.ouvrir(id); const a = document.getElementById('fl_un').value; await AJ.mettre({ fl_fluide: 'R410A' }); const b = document.getElementById('fl_un').value; closeModal('mFlu'); return { a, b }; },
(x) => x.a === CODES.R32 && x.b === CODES.R410A, CODES);
await deuxModes('AJ5a — code TAPÉ : retenu seulement après un enregistrement accepté', async () => {
  AJ.mat({}); const codes = () => AJ.copie(load('cpnext_materiel', {}).unCodes); await AJ.nouvelle({ fl_charge: '1', fl_un: 'UN 9999 TAPÉ' }); const e1 = await AJ.enregistrer(), apresRefus = codes(); await AJ.mettre({ fl_ctrl: 'ok' }); const e2 = await AJ.enregistrer(); return { refus: e1.refus, apresRefus, fait: e2.fait, un: e2.fiche.un, apres: codes() }; },
(x) => x.refus && j(x.apresRefus) === '{}' && x.fait && x.un === 'UN 9999 TAPÉ' && x.apres.R32 === 'UN 9999 TAPÉ');
await deuxModes('AJ5a — code tapé pour le R32, puis fluide changé en R404A : il reste sur la fiche, mais n\'est pas appris pour le R404A', async () => {
  AJ.mat({}); await AJ.nouvelle({ fl_charge: '1', fl_ctrl: 'ok', fl_un: 'UN 9999 TAPÉ' }); await AJ.mettre({ fl_fluide: 'R404A' }); const e = await AJ.enregistrer(); return { fait: e.fait, un: e.fiche.un, codes: load('cpnext_materiel', {}).unCodes }; },
(x) => x.fait && x.un === 'UN 9999 TAPÉ' && !x.codes.R404A);
await deuxModes('AJ5a — fiche ANNULÉE portant un code : tentative d\'enregistrement → ni la fiche ni « Mon matériel » ne changent', async () => {
  AJ.mat({}); const id = AJ.fiche({ un: 'UN 9999 TAPÉ', annulee: { at: __REF.horloge, motif: 'essai' } }), s = AJ.stock(), m = localStorage.getItem('cpnext_materiel'); await AJ.ouvrir(id); const rendu = saveFlu(false); await AJ.dodo(60); closeModal('mFlu'); return { rendu, fiche: AJ.stock() === s, mat: localStorage.getItem('cpnext_materiel') === m }; },
(x) => x.rendu === false && x.fiche && x.mat);

/* ================= AJ5b — lot 5b : quantités cachées en mode guidé ================= */
for (const [nom, q, avant, apres, mot] of [['0,9 kg récupéré puis nature « Mise en service »', 'fl_qru', 'depannage', 'mes', /récupéré/i], ['0,9 kg remis pour traitement puis « Assemblage »', 'fl_qrt', 'depannage', 'assemblage', /récupéré/i], ['0,9 kg chargé puis « Démantèlement »', 'fl_qreg', 'depannage', 'demantelement', /chargé/i]]) {
  const x = await jouer(true, async (a) => { AJ.mat({}); await AJ.nouvelle({ fl_ctrl: 'ok', fl_charge: '1', fl_nature: a.avant }); document.querySelector('#' + (a.q === 'fl_qreg' ? 'nxfg_qc' : 'nxfg_qr')).closest('label').querySelector('button[data-v="1"]').click(); await AJ.mettre({ [a.q]: '0.9' }); await AJ.mettre({ fl_nature: a.apres }); const e1 = await AJ.enregistrer(), reste = document.getElementById(a.q).value; await AJ.mettre({ fl_nature: a.avant }); const e2 = await AJ.enregistrer(); return { e1, reste, fait: e2.fait, q: (e2.fiche || {})[a.q.slice(3)] }; }, { q, avant, apres });
  r(`AJ5b — ${nom} : REFUSÉ avec message, la quantité n'est pas effacée ; nature remise → enregistrée [guidé]`, x.e1 && x.e1.refus && /0,9 kg/.test(x.e1.messages) && mot.test(x.e1.messages) && x.reste === '0.9' && x.fait && x.q === 0.9, x);
}
{
  const x = await jouer(false, async () => { AJ.mat({}); await AJ.nouvelle({ fl_ctrl: 'ok', fl_charge: '1', fl_nature: 'mes', fl_qru: '0.9' }); const vu = AJ.vu(document.getElementById('fl_qru')), e = await AJ.enregistrer(); return { vu, fait: e.fait, qru: e.fiche.qru }; });
  r('AJ5b — même saisie : la quantité est visible, elle s\'enregistre telle quelle [tout afficher]', x.vu && x.fait && x.qru === 0.9, x);
  const y = await jouer(false, async () => { AJ.mat({}); await AJ.nouvelle({ fl_ctrl: 'ok', fl_charge: '1', fl_nature: 'depannage', fl_qru: '0.9', fl_qreg: '0.4' }); nxfgToggle(); nxfgGo(3); await AJ.dodo(40); const recap = document.getElementById('nxfgSum').innerText.replace(/\s+/g, ' '); closeModal('mFlu'); return { recap }; });
  r('AJ5b — quantités saisies en « Tout afficher », puis « Mode guidé » : le récapitulatif les montre (jamais « non »)', /Chargé 0.4 kg/.test(y.recap || '') && /Récupéré 0.9 kg/.test(y.recap || ''), y);
  const z = await jouer(true, async () => { AJ.mat({}); await AJ.nouvelle({ fl_ctrl: 'ok', fl_charge: '1', fl_nature: 'depannage' }); const l = document.querySelector('#nxfg_qr').closest('label'); l.querySelector('button[data-v="1"]').click(); await AJ.mettre({ fl_qru: '0.9' }); __msgs.length = 0; l.querySelector('button[data-v="0"]').click(); await AJ.dodo(40); const q = document.getElementById('fl_qru').value, m = __msgs.join(' | '); closeModal('mFlu'); return { q, m }; });
  r('AJ5b — répondre « Non » à « As-tu récupéré du fluide ? » après 0,9 kg : la remise à 0 est annoncée [guidé]', z.q === '0' && /0,9 kg/.test(z.m), z);
}

/* ================= AJ5c — lot 5c : fluide hors liste ================= */
await deuxModes('AJ5c — fiche en R407F (hors liste) rouverte : le fluide s\'affiche, le réenregistrement le garde ; rien n\'est réécrit à l\'ouverture', async () => {
  AJ.mat({}); const s = document.getElementById('fl_fluide'); [...s.options].filter((o) => o.value === 'R407F').forEach((o) => o.remove()); const id = AJ.fiche({ fluide: 'R407F', prg: 1825, teq: 1.64 }), st = AJ.stock(); await AJ.ouvrir(id); const vu = s.value, prp = document.getElementById('fl_prg').value, intacte = AJ.stock() === st; closeModal('mFlu'); await AJ.ouvrir(id); const n = [...s.options].filter((o) => o.value === 'R407F').length, dernier = s.options[s.options.length - 1].value, e = await AJ.enregistrer(); return { vu, prp, intacte, n, dernier, fait: e.fait, fluide: AJ.lue(id).fluide, prg: AJ.lue(id).prg }; },
(x) => x.vu === 'R407F' && x.prp === '1825' && x.intacte && x.n === 1 && x.dernier === 'Autre' && x.fait && x.fluide === 'R407F' && x.prg === 1825);
await deuxModes('AJ5c — équipement du parc en R407F (hors liste) : repris sur la fiche', async () => {
  const s = document.getElementById('fl_fluide'); [...s.options].filter((o) => o.value === 'R407F').forEach((o) => o.remove()); EQUIP.length = 0; EQUIP.push({ id: 'e9', client: 'Boulangerie Dupré', type: 'Vitrine', marque: 'Fictif', modele: 'MODELE-F', fluide: 'R407F', charge: 2 }); await AJ.nouvelle({}); await AJ.mettre({ fl_equip: 'e9' }); const v = s.value; closeModal('mFlu'); return { v }; },
(x) => x.v === 'R407F');

r('Aucune erreur JavaScript pendant la suite', errs.length === 0, errs.slice(0, 4).join(' | '));
await ctx.close(); await closeBrowser();
ecrireResultats('resAJ.json', RES);
RES.forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
