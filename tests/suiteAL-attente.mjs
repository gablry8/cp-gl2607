// Suite AL — AF1-B1b (25/12/2026) : « pas encore envoyé », dit à l'écran sans ouvrir le menu (T17, docs/MISSION-AF1B.md § 3.3), et trois petits restes.
//  AL1 (Node) : cpNbAttente (§ 4.4). AL2 (Node) : ce que l'appli écrit seule ne compte pas, et le geste voisin compte. Fonction EXTRAITE d'index.html au moment du test.
//  AL3 à AL9 : N14 à N19 et B3 du dossier — hors ligne, envoi en échec, réouverture, pas connecté, envoi réussi, plus de 30 s, deux appareils.
//  AL10 : aucune fausse pastille (ouverture sans rien toucher, données pareilles qu'au serveur). AL11 : ordre des alertes. AL12 : frappe et rythme. AL13 : temps de calcul.
//  AL20 à AL22 (lot 2) : export complet au lieu de la sauvegarde JSON partielle. Lot 3 (« réponse perdue » au registre des documents) : suite AK, partie 4.
// Banc : tests/banc-appareils.mjs (vrai démarrage, serveur commun simulé). Horloge : REF.horloge (tests/lib.mjs), avancée par p.clock. Données fictives. Aucun réseau.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { rec, RES, REF, SEED } from './lib.mjs';
import { ecrireResultats, out } from './env.mjs';
import { serveurCommun, appareil, calme, lire, jsonb, couper, retablir, seConnecter, fermerNavigateur } from './banc-appareils.mjs';
const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), G = 'Pas encore envoyé (AF1-B1b)', j = (o) => JSON.stringify(o);
const r = (nom, ok, detail) => rec(G, nom, !!ok, typeof detail === 'string' ? detail : j(detail));
const PARTIES = (process.env.CP_AL_PARTIES || '').split(',').filter(Boolean); // débogage : CP_AL_PARTIES=3,10
const partie = (n) => !PARTIES.length || PARTIES.includes(String(n));
const H = Date.parse(REF.horloge), HEURE = 3600000, JOUR = 24 * HEURE, V1 = new Date(H - HEURE).toISOString();

/* ================= AL1 / AL2 — la fonction pure, dans Node ================= */
const src = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const bloc = (debut, fin) => { const a = src.indexOf(debut); if (a < 0) return ''; const b = src.indexOf(fin, a); return src.slice(a, b < 0 ? undefined : b); };
let nb = null; try { const code = [bloc('\nconst CP_ID_OK', '\n/* S : texte venu'), bloc('\nfunction cpIdDerive(', '\nfunction cpIdsValider('), bloc('\nfunction cpMemeContenu(', '\nfunction cpEnvoiChange('), bloc('\nfunction cpChampCalcule(', '\nfunction cpMergeArr('), bloc('\nconst CP_ATT_CLES', '\n/* P3 (06/11/2026) — seconde passe')].join('\n');
  nb = new Function(code + '\nreturn cpNbAttente;')(); } catch (e) { r('AL1 — cpNbAttente existe dans index.html et se charge seule dans Node', false, String(e.message)); }
const DERIVE = (t) => { let h = 5381; for (const c of t) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return 'rep' + h.toString(36); };
const NB = (b, l) => { try { return nb ? nb(b, l, H) : { n: 'cpNbAttente absente' }; } catch (e) { return { n: 'erreur ' + e.message }; } };
const D = (id, x) => Object.assign({ id, num: 'D-' + id, statut: 'envoye', cNom: 'Client Essai', lots: [{ id: 'l1', module: 'mes' }], notes: '' }, x), C = (id, x) => Object.assign({ id, nom: 'Client ' + id, tel: '', type: 'Professionnel' }, x);
if (nb && partie(1)) {
  const B = { cp2_devis: [D('a'), D('b')], cp2_clients: [C('1'), C('2'), C('3')], cp2_params_over: { tva: 20, entreprise: { nom: 'Essai' } }, cp2_dep: [{ id: 'i1', num: 'I-1', statut: 'brouillon' }] }, cl = (o) => JSON.parse(j(o));
  const cas = (nom, f, n, detail) => { const L = cl(B); f(L); const av = j([B, L]), x = NB(B, L); r('AL1 — ' + nom + ' : ' + n, x.n === n && x.jamais === false && (!detail || j(x.detail) === j(detail)) && j([B, L]) === av, x); };
  cas('rien de modifié', () => {}, 0, []);
  cas('même contenu, clés rangées autrement (jsonb)', (L) => { const o = jsonb(L); Object.keys(L).forEach((k) => { L[k] = o[k]; }); }, 0);
  cas('un pointage ajouté (liste sans identifiant)', (L) => { L.cpnext_pointages = [{ k: 'dep:i1', jour: REF.jour, h: 1 }]; }, 1, ['les pointages']);
  cas('un pointage terminé : le pointage et les heures de l\'intervention', (L) => { L.cpnext_pointages = [{ k: 'dep:i1', h: 1 }]; L.cp2_dep[0].hReel = '1'; }, 2, ['1 intervention', 'les pointages']);
  cas('deux clients modifiés', (L) => { L.cp2_clients[0].tel = '0300000000'; L.cp2_clients[2].nom = 'Autre'; }, 2, ['2 clients']);
  cas('un devis supprimé', (L) => { L.cp2_devis.pop(); }, 1, ['1 devis']);
  cas('un devis ajouté, un supprimé, un modifié', (L) => { L.cp2_devis = [D('a', { notes: 'x' }), D('c')]; }, 3, ['3 devis']);
  cas('une clé objet modifiée (Paramètres, trois champs)', (L) => { L.cp2_params_over = { tva: 10, entreprise: { nom: 'X', ville: 'Y' } }; }, 1, ['les paramètres']);
  cas('un champ profond d\'un devis (dans un lot)', (L) => { L.cp2_devis[1].lots[0].module = 'depannage'; }, 1);
  cas('un champ vidé', (L) => { L.cp2_clients[1].nom = ''; }, 1);
  cas('une clé du serveur absente d\'ici : elle repart telle quelle, rien à compter', (L) => { delete L.cp2_params_over; }, 0);
  cas('une liste vide créée ici, inconnue du serveur', (L) => { L.cp2_equip = []; L.cp2_stock = {}; }, 0);
  const x = NB(null, cl(B)); r('AL1 — pas de base : « jamais envoyé »', x.jamais === true && x.n === 7, x);
  const y = NB(null, {}); r('AL1 — pas de base et rien sur l\'appareil : 0', y.jamais === true && y.n === 0, y);
}
if (nb && partie(2)) {
  const SIG = { at: REF.horloge, nom: 'M. Essai', token: 'jeton-essai', png: null }, F = (x) => Object.assign({ num: 'F-' + REF.an + '-007', montant: 100, payeLe: null }, x), DOC = [{ id: 'F-' + REF.an + '-007|devis:a', num: 'F-' + REF.an + '-007', mode: 'reel', sid: 'doc1' }];
  const G1 = { id: 'gai_gaine', nom: 'Gaine', cat: 'Gainable', achat: 0, marge: 35, verif: true, src: 'local', web: 'relevé 1' };
  /* [ce que l'appli fait seule, base, appareil] : 0 attendu */
  const seule = [
    ['relevé mensuel des objectifs (next-objectifs.js)', { cpnext_objsuivi: [{ id: 'hist:2026-01', carnet: 2 }] }, { cpnext_objsuivi: [{ id: 'hist:' + REF.jour.slice(0, 7), carnet: 3 }] }],
    ['tarif de départ, catalogue de l\'assistant, positions des adresses', {}, { cp2_tarif_cache: { a: 1 }, cp2_tarif_cache2: [{ a: 1 }], cp2_agent_catalog: { v: 1 }, cpnext_geo: { x: { lat: 1 } } }],
    ['articles de départ ajoutés, repère « déjà ajoutés »', { cp2_prix_custom: [], cpnext_d2_defaults: { mes: { a: 1 } } }, { cp2_prix_custom: [G1, { id: 'pd_condensateur', nom: 'C', verif: true, src: 'local', achat: 5 }], cpnext_d2_defaults: { mes: { a: 1 }, gainable: { seeded: 3 } } }],
    ['copie d\'un article en double retirée', { cp2_prix_custom: [{ id: 'x1', nom: 'V', cat: 'E', achat: 3 }, { id: 'x2', nom: 'V', cat: 'E', achat: 3 }] }, { cp2_prix_custom: [{ id: 'x1', nom: 'V', cat: 'E', achat: 3 }] }],
    ['prix indicatif d\'un article gainable resté à 0 €', { cp2_prix_custom: [G1] }, { cp2_prix_custom: [Object.assign({}, G1, { achat: 12, web: 'relevé 2' })] }],
    ['montant envoyé retenu et contrat noté « créé » sur un devis', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { figEnv: { bill: 100 }, ctrFaits: ['a:l1'] })] }],
    ['contrat et tâche créés d\'après un devis accepté', { cp2_contrats: [], cpnext_tasks: [] }, { cp2_contrats: [{ id: 'CTR-a-l1', devisId: 'a', lotId: 'l1', facs: [] }], cpnext_tasks: [{ id: 'T-L2151-CTR-a-l1', title: 'x', done: false }] }],
    ['devis remplacé par son avenant (réparation au démarrage)', { cp2_devis: [D('a', { statut: 'accepte' })] }, { cp2_devis: [D('a', { statut: 'remplace', remplacePar: { id: 'b', num: 'D-b', at: H } })] }],
    ['devis signé en ligne par le client', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { statut: 'accepte', signature: SIG, acceptedAt: H, conclusion: { mode: 'a_preciser', date: REF.jour, preuve: { token: 'jeton-essai' } } })] }],
    ['remise de l\'exemplaire signé notée', { cp2_devis: [D('a', { statut: 'accepte', signature: SIG })] }, { cp2_devis: [D('a', { statut: 'accepte', signature: Object.assign({ copieLe: REF.horloge }, SIG) })] }],
    ['devis refusé en ligne par le client', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { statut: 'refuse', refus: { at: REF.horloge, nom: 'M.', motif: '' } })] }],
    ['fiche fluide signée en ligne', { cp2_fluides: [{ id: 'f', num: 'FI-1' }] }, { cp2_fluides: [{ id: 'f', num: 'FI-1', sigDetenteur: SIG }] }],
    ['ancien état « à vérifier » passé en brouillon', { cp2_devis: [D('a', { statut: 'verifier' })] }, { cp2_devis: [D('a', { statut: 'brouillon' })] }],
    ['facture du registre du serveur remise dans son chantier', { cp2_devis: [D('a', { statut: 'accepte' })] }, { cp2_devis: [D('a', { statut: 'accepte', facSolde: F() })], cp2_docs: DOC }],
    ['facture du registre remise dans son intervention, sa location, son contrat', { cp2_dep: [{ id: 'i', statut: 'brouillon', facNum: '', facDate: null }], cp2_loc: [{ id: 'l' }], cp2_contrats: [{ id: 'c', facs: [] }] }, { cp2_dep: [{ id: 'i', statut: 'facturee', facNum: F().num, facDate: REF.jour }], cp2_loc: [{ id: 'l', fac: F() }], cp2_contrats: [{ id: 'c', facs: [F()] }], cp2_docs: DOC }],
    ['calcul figé d\'une ancienne facture d\'intervention', { cp2_dep: [{ id: 'i', facNum: 'F-1' }] }, { cp2_dep: [{ id: 'i', facNum: 'F-1', facFig: { num: 'F-1', migre: true } }] }],
    ['ancienne facture inconnue du serveur classée « ESSAI- »', { cp2_dep: [{ id: 'i', facNum: 'F-2026-900' }], cp2_devis: [D('a', { facSolde: { num: 'F-2026-901', montant: 5 } })], cp2_facturation: { debut: REF.jour, anciens: {}, v: 1 } }, { cp2_dep: [{ id: 'i', facNum: 'ESSAI-F-2026-900' }], cp2_devis: [D('a', { facSolde: { num: 'ESSAI-F-2026-901', montant: 5 } })], cp2_facturation: { debut: REF.jour, anciens: { 'ESSAI-F-2026-900': 'essai' }, renommes: { 'F-2026-900': 'ESSAI-F-2026-900' }, v: 1 } }],
    ['identifiant invalide réparé', { cp2_clients: [{ id: 'a b', nom: 'A' }] }, { cp2_clients: [{ id: DERIVE('a b'), nom: 'A' }] }],
    ['corbeille arrivée à échéance', { cpnext_trash: [{ trashId: 't', type: 'client', item: { id: 'c' }, expiresAt: H - 1 }, { trashId: 'u', expiresAt: H + JOUR }] }, { cpnext_trash: [{ trashId: 'u', expiresAt: H + JOUR }] }],
    ['point de départ déduit de l\'adresse de l\'entreprise', {}, { cpnext_home: { adr: 'x', source: 'entreprise', le: H } }],
    ['protections électriques d\'un devis complétées en mémoire, puis réécrites', { cp2_devis: [D('a', { nbMach: 2, machines: [{ marque: 'M' }] })] }, { cp2_devis: [D('a', { nbMach: 2, machines: [{ marque: 'M', breaker: '', maxCurrent: 0 }], elecMode: 'auto', breakerManual: 'Disjoncteur 20A', breakerQte: 2, differential: false, diffQte: 1, proximity: false })] }],
    ['champs vides complétés en mémoire, puis réécrits', { cp2_clients: [{ id: '1', nom: 'A' }], cp2_fluides: [{ id: 'f', num: 'FI-1' }] }, { cp2_clients: [{ id: '1', nom: 'A', tel: '', mail: '', notes: '', type: 'Particulier' }], cp2_fluides: [{ id: 'f', num: 'FI-1', client: '', qv: 0, charge: 0 }] }],
  ];
  for (const [nom, b, l] of seule) { const x = NB(b, l); r('AL2 — écrit par l\'appli seule, pas compté : ' + nom, x.n === 0, x); }
  /* le geste voisin, lui, compte : la liste ne cache pas une vraie modification */
  const geste = [
    ['case cochée dans « Objectifs »', { cpnext_objsuivi: [] }, { cpnext_objsuivi: [{ id: 'fait:inpi', d: REF.jour }] }, 1],
    ['article de départ dont le prix a été corrigé', { cp2_prix_custom: [G1] }, { cp2_prix_custom: [Object.assign({}, G1, { achat: 14, verif: false })] }, 1],
    ['article supprimé', { cp2_prix_custom: [{ id: 'x1', nom: 'V', cat: 'E' }] }, { cp2_prix_custom: [] }, 1],
    ['devis accepté à la main', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { statut: 'accepte', acceptedAt: H, figEnv: { bill: 1 } })] }, 1],
    ['devis signé sur l\'écran de l\'appareil (sans lien en ligne)', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { statut: 'accepte', signature: { at: REF.horloge, nom: 'M.' } })] }, 1],
    ['signature changée seule, sans lien en ligne (PETITS-2, lot 4)', { cp2_devis: [D('a', { statut: 'accepte', signature: { at: REF.horloge, nom: 'M.' } })] }, { cp2_devis: [D('a', { statut: 'accepte', signature: { at: REF.horloge, nom: 'Mme' } })] }, 1],
    ['devis signé en ligne PUIS planifié', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { statut: 'accepte', signature: SIG, datePlanif: REF.jour })] }, 1],
    ['devis refusé à la main', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { statut: 'refuse' })] }, 1],
    ['facture du registre encaissée', { cp2_devis: [D('a', { facSolde: F() })], cp2_docs: DOC }, { cp2_devis: [D('a', { facSolde: F({ payeLe: REF.jour, mode: 'CB' }) })], cp2_docs: DOC }, 1],
    ['devis facturé et encaissé dans la foulée', { cp2_devis: [D('a')], cp2_docs: DOC }, { cp2_devis: [D('a', { facSolde: F({ payeLe: REF.jour }) })], cp2_docs: DOC }, 1],
    ['location facturée et encaissée dans la foulée', { cp2_loc: [{ id: 'l' }], cp2_docs: DOC }, { cp2_loc: [{ id: 'l', fac: F({ payeLe: REF.jour }) }], cp2_docs: DOC }, 1],
    ['facture encaissée dans la foulée', { cp2_contrats: [{ id: 'c', facs: [] }] }, { cp2_contrats: [{ id: 'c', facs: [F({ payeLe: REF.jour })] }], cp2_docs: DOC }, 1],
    ['document d\'essai (TEST-), inconnu du serveur', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { facSolde: { num: 'TEST-F-1' } })], cp2_docs: [{ id: 'demo|TEST-F-1|devis:a', num: 'TEST-F-1', mode: 'demo' }] }, 2],
    ['élément supprimé mis à la corbeille', { cp2_clients: [C('1')], cpnext_trash: [] }, { cp2_clients: [], cpnext_trash: [{ trashId: 't', expiresAt: H + JOUR }] }, 2],
    ['corbeille vidée à la main avant l\'échéance', { cpnext_trash: [{ trashId: 't', expiresAt: H + JOUR }] }, { cpnext_trash: [] }, 1],
    ['facturation réelle démarrée', {}, { cp2_facturation: { debut: REF.jour, anciens: {}, v: 1 } }, 1],
    ['contrat saisi à la main', { cp2_contrats: [] }, { cp2_contrats: [{ id: 'c1', clientNom: 'X', facs: [] }] }, 1],
    ['point de départ choisi à la main', { cpnext_home: null }, { cpnext_home: { adr: 'x', source: 'manuel' } }, 1],
    ['disjoncteur choisi sur un devis', { cp2_devis: [D('a')] }, { cp2_devis: [D('a', { elecMode: 'manual', breakerManual: 'Disjoncteur 32A' })] }, 1],
    ['quantité de fluide saisie', { cp2_fluides: [{ id: 'f', qv: 0 }] }, { cp2_fluides: [{ id: 'f', qv: 1.2 }] }, 1],
  ];
  for (const [nom, b, l, n] of geste) { const x = NB(b, l); r('AL2 — un geste de Gab compte : ' + nom, x.n === n, x); }
}

/* ================= banc : données fabriquées par l'appli, puis posées sur chaque appareil ================= */
const ENTREPRISE = { nom: 'Froid Essai (fictif)', siret: '12345678900012', adresse: "1 rue de l'Exemple", cp: '60000', ville: 'Beauvais', natureChantier: 'S', assurance: 'Assureur fictif n° 0001', assuranceZone: 'France métropolitaine', mediateur: 'Médiateur fictif' };
const besoinBanc = !PARTIES.length || PARTIES.some((n) => +n > 2);
let K = null;
if (besoinBanc) { const S = serveurCommun(REF.horloge), A = await appareil(S, 'fabrique', { mobile: false, horloge: REF.horloge }); await A.p.evaluate(SEED);
  K = await A.p.evaluate((E) => { const jour = todayISO();
    DEP.push({ id: 'dep-al', num: 'I-AL', cNom: 'Boulangerie Dupré', cType: 'Professionnel', cAdr: '5 Rue de la Gare', cVille: '60600 Clermont', date: jour, statut: 'brouillon', itype: 'dep', heures: 2, zone: 'z1', pieces: [], desc: 'Essai' }); save(LS.dep, DEP);
    CTR.push({ id: 'ctr-al', clientNom: 'Boulangerie Dupré', type: 'Clim split', prix: 150, visites: 1, prochaineVisite: jour, actif: true, facs: [] }); save('cp2_contrats', CTR);
    Object.assign(P.entreprise, E); const ov = load(LS.over, {}); ov.entreprise = Object.assign({}, ov.entreprise || {}, P.entreprise); save(LS.over, ov); nxEmisDemarrer(jour, {}); return cpLocalData(); }, ENTREPRISE);
  await A.ctx.close(); }

/* o : tel, connecte, donnees (état du serveur ET de l'appareil), local (clés posées en plus sur l'appareil seulement), hl (hors ligne dès l'ouverture), adresse */
async function ouvrir(nom, o = {}) {
  const donnees = JSON.parse(j(o.donnees || K)), S = o.S || serveurCommun(REF.horloge); if (!S.etat && !o.serveurVide) S.etat = { data: jsonb(donnees), updated_at: V1 };
  /* envoi qui ne revient pas (serveur muet) : S.pendu */
  if (!S.muet) { S.muet = {}; const ap = S.appel; S.appel = async (dev, sorte, a, b, jt) => { if (S.muet[dev] && sorte === 'rpc' && a === 'cp_state_push') await new Promise(() => {}); return ap(dev, sorte, a, b, jt); }; }
  const local = Object.assign({}, o.vide ? {} : donnees, o.jamais ? {} : { cp2_sync: { lastRemote: V1 }, cp2_sync_base: donnees, cpnext_sante: { derniereSynchroOk: H - HEURE } }, o.local || {}); if (o.hl) S.coupe[nom] = true;
  const avant = async (p) => { await p.addInitScript(([L, hl]) => {
    if (!localStorage.getItem('__al')) { localStorage.setItem('__al', '1'); Object.entries(L).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' && k === 'cp2_dirty' ? v : JSON.stringify(v))); if (hl) localStorage.setItem('__hl', '1'); }
    const reseau = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine'); Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get() { return localStorage.getItem('__hl') ? false : reseau.get.call(this); } });
    const noter = () => { const e = document.querySelector('#cpPanne.attente'), t = e ? e.innerText.trim() : '', V = JSON.parse(sessionStorage.getItem('__vus') || '[]'); if (t && V[V.length - 1] !== t) { V.push(t); sessionStorage.setItem('__vus', JSON.stringify(V)); } };
    new MutationObserver(noter).observe(document, { childList: true, subtree: true, characterData: true }); window.print = function () {}; }, [local, !!o.hl]); if (o.avant) await o.avant(p); };
  const A = await appareil(S, nom, { mobile: !!o.tel, connecte: o.connecte !== false, horloge: REF.horloge, attente: 1200, avant, contexte: Object.assign({ serviceWorkers: 'block' }, o.tel ? { viewport: { width: 390, height: 664 } } : { viewport: { width: 1440, height: 900 } }) });
  A.S = S; await A.p.waitForFunction(() => window.nxStore && nxStore.ready, null, { timeout: 15000 }); await A.p.waitForTimeout(300); return A;
}
/* l'appareil perd ou retrouve le réseau (lu par navigator.onLine, même après un rechargement de la page) */
const reseau = async (A, ok) => { A.S.coupe[A.dev] = !ok; await A.p.evaluate((v) => { if (v) localStorage.removeItem('__hl'); else localStorage.setItem('__hl', '1'); window.dispatchEvent(new Event(v ? 'online' : 'offline')); }, ok); };
const lireUn = () => { const e = document.getElementById('cpPanne'), T = document.querySelector('.topbar'), t = document.querySelector('#ttl'); const o = { txt: e ? e.innerText.replace(/\s+/g, ' ').trim() : '', type: e ? e.className : '', nb: document.querySelectorAll('#cpPanne,.cp-panne-ligne').length, lbl: document.getElementById('cloudLbl').textContent, sale: !!localStorage.getItem('cp2_dirty'), session: !!document.getElementById('cpBandeauSession') };
  if (e) { const b = e.getBoundingClientRect(), s = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2), m = document.querySelector('.side'), mb = m.getBoundingClientRect(); o.visible = b.width > 100 && b.height >= 28 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth + 1 && !!s && e.contains(s) && !!e.closest('.topbar') && e.scrollWidth <= e.clientWidth + 1;
    o.tiroirFerme = innerWidth > 860 || mb.right <= 0 || getComputedStyle(m).transform !== 'none' && mb.right <= 1; o.debord = document.documentElement.scrollWidth - innerWidth; o.barre = T.scrollWidth - T.clientWidth; o.role = e.parentNode.getAttribute('role'); o.fond = getComputedStyle(e).backgroundColor;
    if (t) { const tb = t.getBoundingClientRect(); o.titre = { t: t.innerText.trim().slice(0, 40), l: Math.round(tb.width), h: Math.round(tb.height), coupe: t.scrollWidth > t.clientWidth + 1 }; } } return o; };
const etat = (A) => lire(A.S, A, lireUn);
async function attendre(A, f, ms = 9000) { const fin = Date.now() + ms; let e; do { e = await etat(A); if (f(e)) return e; await A.p.waitForTimeout(100); } while (Date.now() < fin); return e; }
const vus = (A) => A.p.evaluate(() => JSON.parse(sessionStorage.getItem('__vus') || '[]'));
const pointer = async (A, k = 'dep:dep-al') => { await A.p.evaluate((x) => nxtrPointer(x), k); await A.p.clock.fastForward(HEURE); await A.p.evaluate((x) => nxtrTerminer(x), k); };
const toucher = async (A, sel) => { try { if (A.mobile) await A.p.tap(sel, { timeout: 3000 }); else await A.p.click(sel, { timeout: 3000 }); return true; } catch (e) { return String(e.message).split('\n')[0]; } };
const fenetre = (A) => A.p.evaluate(() => { const m = document.getElementById('mPanne'); if (!m || !m.classList.contains('on')) return null; const t = (i) => (document.getElementById(i) || {}).textContent || ''; return { titre: t('cpPanneTitre'), fait: t('cpPanneFait'), detail: [...m.querySelectorAll('#cpPanneDetail li')].map((x) => x.textContent), msg: t('cpPanneMsg'), boutons: [...m.querySelectorAll('button')].map((b) => b.innerText.trim()) }; });
const taches = [], auPlus = (q, ms) => { let m; return Promise.race([q, new Promise((_, ko) => { m = setTimeout(() => ko(new Error('bloqué plus de ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(m)); };
const essai = (n, nom, f) => { if (partie(n)) taches.push(async () => { const L = [], t0 = Date.now();
  try { await auPlus(f(async (dev, o) => { const A = await ouvrir(dev, o); L.push(A); return A; }), 90000); } catch (e) { r(nom + ' — essai interrompu', false, String((e && e.stack) || e).slice(0, 380)); }
  /* AL3 bis parcourt tous les écrans, réseau coupé : une couche existante (carte, météo) laisse passer un « Failed to fetch », déjà vu sur main ; ignoré dans cet essai seulement */
  const errs = L.flatMap((A) => A.errs).filter((x) => !(/^AL3 bis/.test(nom) && /^PAGEERR (TypeError: )?Failed to fetch$/.test(x))); r(nom + ' : aucune erreur JavaScript', errs.length === 0, errs.join(' | '));
  for (const A of L) await A.ctx.close().catch((e) => console.log('INFO  fermeture : ' + e.message)); console.log('INFO  ' + nom + ' : ' + Math.round((Date.now() - t0) / 1000) + ' s'); }); };
const HL2 = 'Hors ligne : 2 modifications pas encore envoyées', KO2 = 'Envoi en échec : 2 modifications pas encore envoyées', gris = (e) => e.type === 'attente' && e.nb === 2 && e.role === 'status';

/* ---------- AL3 = N14 : hors ligne, pointage terminé ---------- */
for (const tel of [true, false]) { const ou = tel ? 'iPhone 390 × 664' : 'PC 1440 × 900';
  essai(3, 'AL3 — ' + ou, async (O) => {
    const A = await O('tel', { tel }); await calme(A.S, A); await reseau(A, false); await pointer(A); const e = await attendre(A, (x) => x.txt);
    r(`AL3 (N14) — ${ou} : hors ligne, pointage terminé → « ${HL2} », dans la barre du haut, menu fermé, gris`, e.txt.replace(' ›', '') === HL2 && gris(e) && e.visible && e.tiroirFerme && e.sale, e);
    r(`AL3 — ${ou} : la barre du haut ne dépasse pas, le titre reste lisible`, e.type === 'attente' && e.debord <= 1 && e.barre <= 1 && e.titre && e.titre.t && e.titre.h >= 14 && !e.titre.coupe, e);
    await A.p.screenshot({ path: out('suiteAL-pastille-' + (tel ? 'tel' : 'pc') + '.png') });
    const c = await toucher(A, '#cpPanne'); await A.p.waitForTimeout(150); const m = await fenetre(A); await A.p.screenshot({ path: out('suiteAL-fenetre-' + (tel ? 'tel' : 'pc') + '.png') });
    r(`AL3 — ${ou} : au toucher, la fenêtre dit ce qui attend (1 intervention, les pointages) et garde les deux boutons`, c === true && m && m.titre === 'Pas encore envoyé' && j(m.detail) === j(['1 intervention', 'les pointages']) && m.boutons.includes('Réessayer') && m.boutons.some((x) => /Export complet/.test(x)), { c, m });
    await A.p.evaluate(() => { localStorage.setItem('cpnext_emission_attente', JSON.stringify({ a: { rid: '1' }, b: { rid: '2', vu: 'F-1' } })); localStorage.setItem('cpnext_events_attente', JSON.stringify([{ rid: '3' }, { rid: '4' }])); cpPanneAfficher(); }); const m2 = await fenetre(A);
    r(`AL3 — ${ou} : factures en attente d'émission et paiements pas encore au journal, dans la même fenêtre`, m2 && j(m2.detail.slice(2)) === j(['1 facture ou avoir en attente d\'émission', '2 paiements pas encore au journal du serveur']), m2); });
  /* tous les écrans : la pastille est là, touchable, sans déborder */
  essai(3, 'AL3 bis — ' + ou, async (O) => {
    const A = await O('tel', { tel }); await calme(A.S, A); await reseau(A, false); await pointer(A); await attendre(A, (x) => x.txt);
    const m = await A.p.evaluate(async () => { const L = [...new Set([...document.querySelectorAll('.view')].map((v) => v.id.replace(/^v-/, '')).filter(Boolean))], ko = []; let n = 0;
      for (const v of L) { go(v); document.body.scrollTop = 0; window.scrollTo(0, 0); await new Promise((z) => setTimeout(z, 80)); n++; const e = document.getElementById('cpPanne'); if (!e || e.className !== 'attente') { ko.push(v + ' : absente'); continue; }
        const b = e.getBoundingClientRect(), s = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2), T = e.closest('.topbar'); if (!(b.top >= 0 && b.bottom <= innerHeight && b.right <= innerWidth + 1 && s && e.contains(s) && T && T.scrollWidth <= T.clientWidth + 1)) ko.push(v); } return { n, ko }; });
    r(`AL3 bis — ${ou} : la pastille est visible et touchable en haut de chaque écran`, m.n >= 15 && m.ko.length === 0, m); });
}
essai(3, 'AL3 ter', async (O) => {
  const A = await O('pc', {}); await calme(A.S, A); await reseau(A, false); await A.p.evaluate(() => { window.__n = CLIENTS[0].notes; CLIENTS[0].notes = 'note d\'essai'; save(LS.clients, CLIENTS); }); const e = await attendre(A, (x) => x.txt);
  r('AL3 — une seule modification : singulier', e.txt.replace(' ›', '') === 'Hors ligne : 1 modification pas encore envoyée', e);
  await A.p.evaluate(() => { CLIENTS[0].notes = window.__n; save(LS.clients, CLIENTS); }); const f = await attendre(A, (x) => !x.txt);
  r('AL3 — modification annulée à la main (contenu revenu comme au serveur) : plus de pastille', !f.txt && f.sale, f); });

/* ---------- AL4 = N15 : envoi en échec ---------- */
essai(4, 'AL4', async (O) => {
  const A = await O('tel', { tel: true }); await calme(A.S, A); A.S.etatBloque.tel = true; await pointer(A); await A.p.clock.runFor(5000); const e = await attendre(A, (x) => x.txt);
  r(`AL4 (N15) — réseau présent, envoi refusé → « ${KO2} »`, e.txt.replace(' ›', '') === KO2 && gris(e) && e.visible, e);
  await toucher(A, '#cpPanne'); await toucher(A, '#cpPanneReessayer'); await A.p.waitForTimeout(500); const m = await fenetre(A);
  r('AL4 — « Réessayer », serveur toujours en panne : le dit, la pastille reste', m && /Pas encore envoyé/.test(m.msg) && (await etat(A)).type === 'attente', m);
  const n0 = A.S.ecritures; A.S.etatBloque.tel = false; await toucher(A, '#cpPanneReessayer'); const f = await attendre(A, (x) => !x.txt && !x.sale);
  r('AL4 (N15) — « Réessayer », serveur revenu : l\'envoi repart, la pastille disparaît, « ✓ synchronisé »', !f.txt && !f.sale && A.S.ecritures > n0 && /✓ synchronisé/.test(f.lbl) && A.S.etat.data.cp2_dep.find((d) => d.id === 'dep-al').hReel === '1', { f, n: A.S.ecritures - n0 });
  /* même ouverture : le compte repart de ce que le serveur vient de recevoir */
  await reseau(A, false); await A.p.evaluate(() => { closeModal('mPanne'); CLIENTS[0].notes = 'après envoi'; save(LS.clients, CLIENTS); }); const g = await attendre(A, (x) => x.txt);
  r('AL4 — après un envoi réussi, une nouvelle modification compte 1, pas ce qui est déjà parti', g.txt.replace(' ›', '') === 'Hors ligne : 1 modification pas encore envoyée', g.txt); });

/* ---------- AL5 = N16 : réouverture hors ligne ---------- */
essai(5, 'AL5', async (O) => {
  const A = await O('tel', { tel: true }); await calme(A.S, A); await reseau(A, false); await pointer(A); const e0 = await attendre(A, (x) => x.txt); await A.p.reload(); await A.p.waitForTimeout(1500); const e = await attendre(A, (x) => x.txt);
  r('AL5 (N16) — appli fermée puis rouverte hors ligne : la pastille est toujours là, même nombre', e0.txt.replace(' ›', '') === HL2 && e.txt === e0.txt && gris(e), { e0: e0.txt, e });
  await reseau(A, true); const f = await attendre(A, (x) => !x.txt && !x.sale); r('AL5 (N18) — réseau revenu : envoyé tout seul, pastille partie, « ✓ synchronisé »', !f.txt && !f.sale && /✓ synchronisé/.test(f.lbl), f); });

/* ---------- AL6 = N17 : pas connecté ---------- */
essai(6, 'AL6', async (O) => {
  const A = await O('pc', { connecte: false }); await A.p.evaluate(() => cpLoginSansConnexion()); await A.p.waitForTimeout(500); const e0 = await etat(A); await pointer(A); const e = await attendre(A, (x) => x.txt);
  r('AL6 (N17) — « Continuer sans connexion », rien de fait : pas de pastille', !e0.txt, e0);
  r('AL6 (N17) — un pointage → « Pas connecté : 2 modifications seulement sur cet appareil »', e.txt.replace(' ›', '') === 'Pas connecté : 2 modifications seulement sur cet appareil' && gris(e), e);
  await toucher(A, '#cpPanne'); const m = await fenetre(A); await toucher(A, '#cpPanneReessayer'); const login = await A.p.evaluate(() => getComputedStyle(document.getElementById('loginScreen')).display !== 'none');
  r('AL6 — la fenêtre le dit, « Réessayer » ouvre l\'écran de connexion', m && /pas connecté/.test(m.fait) && login, { m, login });
  await seConnecter(A.S, A); const f = await attendre(A, (x) => !x.txt && !x.sale && /✓/.test(x.lbl)); r('AL6 — connecté : tout part, la pastille disparaît', !f.txt && !f.sale && A.S.ecritures >= 1, f); });
essai(6, 'AL6 bis', async (O) => {
  /* connecté, mais aucune version du serveur connue ici : pas de nombre, « jamais envoyées » */
  const S = serveurCommun(REF.horloge); S.etatBloque.pc = true; const A = await O('pc', { S, jamais: true, serveurVide: true }); await A.p.evaluate(() => { CLIENTS[0].notes = 'x'; save(LS.clients, CLIENTS); }); await A.p.clock.runFor(5000); const e = await attendre(A, (x) => x.txt);
  r('AL6 bis — jamais synchronisé : « jamais envoyées », sans nombre', /^Envoi en échec : données jamais envoyées au serveur/.test(e.txt) && e.type === 'attente', e); });

/* ---------- AL7 : attente de plus de 30 s, serveur muet ---------- */
essai(7, 'AL7', async (O) => {
  const A = await O('tel', { tel: true }); await calme(A.S, A); A.S.muet.tel = true; await pointer(A); await A.p.clock.runFor(20000); await A.p.waitForTimeout(200); const e = await etat(A);
  r('AL7 (Q6) — envoi en cours depuis 20 s : rien', !e.txt && e.sale, e);
  await A.p.clock.runFor(25000); const f = await attendre(A, (x) => x.txt); r('AL7 — plus de 30 s : « 2 modifications pas encore envoyées »', f.txt.replace(' ›', '') === '2 modifications pas encore envoyées' && gris(f), f); });
essai(7, 'AL7 bis', async (O) => {
  const A = await O('tel', { tel: true }); await calme(A.S, A); await pointer(A); await A.p.clock.runFor(6000); const e = await attendre(A, (x) => !x.sale); await A.p.waitForTimeout(300);
  r('AL7 bis (N18, Q6) — envoi normal : aucune pastille, même une seconde, puis « ✓ synchronisé »', !e.sale && /✓ synchronisé/.test(e.lbl) && (await vus(A)).length === 0, { e, vus: await vus(A) }); });

/* ---------- AL8 = B3 : deux appareils ---------- */
essai(8, 'AL8', async (O) => {
  const S = serveurCommun(REF.horloge), T = await O('tel', { S, tel: true }), P = await O('pc', { S }); await calme(S, T); await calme(S, P); await couper(S, T); await pointer(T); const e = await attendre(T, (x) => x.txt);
  r('AL8 (B3) — téléphone coupé, pointage terminé : pastille « 2 »', e.txt.replace(' ›', '') === HL2, e);
  await retablir(S, T); const f = await attendre(T, (x) => !x.txt && !x.sale), srv = S.etat.data; const aussi = srv.cpnext_pointages && srv.cpnext_pointages.length === 1 && srv.cp2_dep.find((d) => d.id === 'dep-al').hReel === '1';
  r('AL8 (B3) — réseau revenu : le serveur a le pointage, la pastille est partie', !f.txt && aussi, { f, aussi });
  await P.p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }); await P.p.waitForTimeout(1500); await calme(S, P); const pc = await lire(S, P, () => ({ n: nxtrPointages('dep:dep-al').length, h: DEP.find((d) => d.id === 'dep-al').hReel }));
  r('AL8 (B3) — le PC reçoit le pointage', pc.n === 1 && pc.h === '1', pc); });

/* ---------- AL10 : aucune fausse pastille ---------- */
/* données telles que l'appli ait beaucoup à écrire toute seule au démarrage */
function aEcrire() { const d = JSON.parse(j(K)); ['cp2_prix_custom', 'cpnext_objsuivi', 'cp2_agent_catalog', 'cp2_tarif_cache', 'cp2_tarif_cache2', 'cpnext_d2_defaults'].forEach((k) => { delete d[k]; });
  d.cp2_devis.forEach((x) => { delete x.figEnv; delete x.ctrFaits; }); d.cp2_clients.forEach((c) => { ['tel', 'mail', 'notes'].forEach((k) => { if (!c[k]) delete c[k]; }); }); d.cpnext_trash = [{ trashId: 'vieux', type: 'client', item: { id: 'zz', nom: 'Ancien' }, expiresAt: H - JOUR, deletedAt: H - 40 * JOUR }];
  d.cp2_dep.push({ id: 'dep-vieux', num: 'I-0', cNom: 'Boulangerie Dupré', cType: 'Professionnel', date: REF.jour, statut: 'facturee', facNum: 'F-' + REF.an + '-900', facDate: REF.jour, itype: 'dep', heures: 1, zone: 'z1', pieces: [] });
  const a = d.cp2_devis.find((x) => x.statut === 'accepte'); if (a) { d.cp2_devis.push(Object.assign(JSON.parse(j(a)), { id: 'av-al', num: a.num + '-A', avenantDe: a.id, statut: 'accepte' })); } return d; }
const ecrites = (A) => A.p.evaluate(() => { const b = JSON.parse(localStorage.getItem('cp2_sync_base') || '{}'), l = cpLocalData(); return Object.keys(l).filter((k) => !cpMemeContenu(l[k], b[k])); });
const ECRANS = ['dash', 'contrats', 'nx_obj', 'nx_journee', 'tous', 'recettes', 'nx_docs', 'commander', 'planning', 'dash'];
for (const [cas, o] of [['hors ligne', { hl: true, tel: true }], ['serveur en panne', { bloque: true }]]) essai(10, 'AL10 — ' + cas, async (O) => {
  const S = serveurCommun(REF.horloge); if (o.bloque) S.etatBloque.dev = true; const A = await O('dev', Object.assign({ S, donnees: aEcrire() }, o)); await A.p.waitForTimeout(4000); await A.p.clock.runFor(45000); await A.p.waitForTimeout(500);
  for (const v of ECRANS) { await A.p.evaluate((x) => { try { go(x); } catch (e) { /* écran absent : sans effet sur l'essai */ console.info('go ' + x + ' ' + e.message); } }, v); await A.p.waitForTimeout(120); } await A.p.clock.runFor(12000); await A.p.waitForTimeout(400);
  const e = await etat(A), k = await ecrites(A), d = await A.p.evaluate(() => typeof cpNbAttente === 'function' ? cpNbAttente(JSON.parse(localStorage.getItem('cp2_sync_base')), cpLocalData()) : null);
  r(`AL10 — ${cas}, appli ouverte et parcourue sans rien toucher : aucune pastille, alors que l'appli a écrit seule (${k.length} données)`, !e.txt && (await vus(A)).length === 0 && e.sale && k.length >= 6 && d && d.n === 0, { d, txt: e.txt, ecrites: k, vus: await vus(A) });
  await A.p.evaluate(() => { CLIENTS[0].notes = 'un geste'; save(LS.clients, CLIENTS); }); const f = await attendre(A, (x) => x.txt);
  r(`AL10 — ${cas}, puis UN geste (note d'un client) : la pastille compte 1, pas ce que l'appli a écrit`, /: 1 modification pas encore envoyée/.test(f.txt), f); });
essai(10, 'AL10 — identique', async (O) => {
  const A = await O('pc', { hl: true, local: { cp2_dirty: '1' } }); await A.p.waitForTimeout(2500); await A.p.evaluate(() => markDirty()); await A.p.clock.runFor(45000); await A.p.waitForTimeout(400); const e = await etat(A);
  r('AL10 — « à envoyer » posé, mais mêmes données qu\'au serveur (clés rangées autrement) : aucune pastille', !e.txt && e.sale && (await vus(A)).length === 0, { e, k: await ecrites(A) });
  /* contenu différent mais plus rien à envoyer (drapeau baissé par un envoi réussi) */
  await A.p.evaluate(() => { CLIENTS[0].notes = 'x'; save(LS.clients, CLIENTS); }); const e1 = await attendre(A, (x) => x.txt); await A.p.evaluate(() => { localStorage.removeItem('cp2_dirty'); cpPanneAfficher(); }); const e2 = await etat(A);
  r('AL10 — drapeau « à envoyer » baissé : la pastille part', e1.type === 'attente' && !e2.txt, { e1: e1.txt, e2: e2.txt }); });

/* ---------- AL11 : ordre des alertes ---------- */
essai(11, 'AL11', async (O) => {
  const A = await O('tel', { tel: true }); await calme(A.S, A); await reseau(A, false); await pointer(A); const e0 = await attendre(A, (x) => x.txt);
  await A.p.evaluate(() => { window.__pdf = window.nxEmisPdfEnAttente; window.nxEmisPdfEnAttente = () => ({ nums: ['F-2027-001'], refus: [], ecart: [] }); cpPanneAfficher(); }); const e1 = await etat(A);
  await A.p.evaluate(() => { window.nxEmisPdfEnAttente = window.__pdf; cpPanneAfficher(); }); const e2 = await etat(A);
  r('AL11 — PDF d\'une facture pas au serveur : il passe avant la pastille, qui revient ensuite', e0.type === 'attente' && e1.type === 'pdf' && e1.role === 'alert' && e1.nb === 2 && e2.type === 'attente' && e2.role === 'status', { e0: e0.type, e1, e2: e2.type });
  await A.p.evaluate(() => { cpBandeauSession(true); }); const e3 = await etat(A); await A.p.evaluate(() => { cpBandeauSession(false); }); const e4 = await etat(A);
  r('AL11 — connexion fermée : son bandeau seul, puis la pastille revient', e3.session && !e3.txt && !e4.session && e4.type === 'attente', { e3, e4: e4.type });
  await A.p.clock.runFor(35000); const e5 = await etat(A); await A.p.evaluate((h) => { const s = JSON.parse(localStorage.getItem('cpnext_sante')); s.derniereSynchroOk -= h; localStorage.setItem('cpnext_sante', JSON.stringify(s)); cpPanneAfficher(); }, 30 * HEURE); const e6 = await etat(A);
  r('AL11 — serveur pas joint depuis plus de 24 h ET une modification d\'aujourd\'hui : la pastille passe avant l\'orange', e5.type === 'attente' && e6.type === 'attente', { e5: e5.type, e6: e6.type });
  await A.p.evaluate((h) => { const s = JSON.parse(localStorage.getItem('cpnext_sante')); s.nonEnvoyeDepuis -= h; localStorage.setItem('cpnext_sante', JSON.stringify(s)); cpPanneAfficher(); }, 25 * HEURE); const e7 = await etat(A);
  r('AL11 — 25 h sans envoi : le rouge remplace la pastille', e7.type === 'rouge' && e7.role === 'alert' && e7.nb === 2 && /Non envoyé depuis 1 jour/.test(e7.txt), e7); });

/* ---------- AL12 : jamais pendant la frappe, au plus une fois toutes les 2 s ---------- */
essai(12, 'AL12', async (O) => {
  const A = await O('pc', {}); await calme(A.S, A); await reseau(A, false); await pointer(A); await attendre(A, (x) => x.txt);
  await A.p.evaluate(() => { window.__calculs = []; const f = window.cpNbAttente; window.cpNbAttente = function () { window.__calculs.push(Date.now()); return f.apply(this, arguments); }; });
  await A.p.evaluate(async () => { for (let i = 0; i < 30; i++) { CLIENTS[0].notes = 'n' + i; save(LS.clients, CLIENTS); cpPanneAfficher(); await new Promise((z) => setTimeout(z, 200)); } }); await A.p.waitForTimeout(2500);
  const c = await A.p.evaluate(() => window.__calculs.slice()), ecart = Math.min(...c.slice(1).map((x, i) => x - c[i]));
  r('AL12 — 30 enregistrements en 6 s : au plus un calcul toutes les 2 s, et le dernier est compté', c.length >= 2 && c.length <= 5 && ecart >= 1950 && /: 3 modifications/.test((await etat(A)).txt), { n: c.length, ecart, txt: (await etat(A)).txt });
  await A.p.evaluate(() => { go('clients'); }); await A.p.waitForTimeout(300); await A.p.evaluate(() => { const i = document.createElement('input'); i.id = 'alFrappe'; document.querySelector('.view.active').prepend(i); i.focus(); window.__calculs = []; });
  await A.p.evaluate(() => { window.__t = setInterval(() => { CLIENTS[0].notes = 'f' + Math.random(); save(LS.clients, CLIENTS); }, 500); }); await A.p.keyboard.type('une frappe assez longue pour durer', { delay: 150 }); const pendant = await A.p.evaluate(() => { clearInterval(window.__t); return window.__calculs.length; });
  await A.p.waitForTimeout(3500); const apres = await A.p.evaluate(() => window.__calculs.length); r('AL12 — pendant 5 s de frappe : aucun calcul ; juste après : un calcul', pendant === 0 && apres === 1, { pendant, apres }); });

/* ---------- AL13 : temps de calcul, 2 000 objets, processeur ralenti 4 fois ---------- */
if (process.env.CP_NAVIGATEUR === 'webkit') console.log('INFO  AL13 non joué : le ralentissement du processeur demande Chromium');
else essai(13, 'AL13', async (O) => {
  /* sous faketime, le ralentissement bloque Chromium (vérifié sur des pages vides, sans l'appli) : la mesure s'y fait à vitesse normale */
  const RATE = process.env.FAKETIME ? 1 : 4; if (RATE === 1) console.log('INFO  AL13 : date truquée, processeur non ralenti');
  const gros = JSON.parse(j(K)), m = gros.cp2_devis.find((d) => d.v === 2) || gros.cp2_devis[0]; for (let i = 0; i < 500; i++) { gros.cp2_devis.push(Object.assign(JSON.parse(j(m)), { id: 'gd' + i, num: 'D-G' + i, statut: 'envoye' })); gros.cp2_clients.push(C('gc' + i, { type: 'Professionnel', adr: i + ' rue de l\'Exemple', ville: 'Beauvais', notes: 'note' }));
    gros.cp2_dep.push({ id: 'gi' + i, num: 'I-G' + i, cNom: 'Client gc' + i, cType: 'Professionnel', date: REF.jour, statut: 'brouillon', itype: 'dep', heures: 2, zone: 'z1', pieces: [{ nom: 'Condensateur', qte: 1 }], desc: 'Essai' }); (gros.cp2_equip = gros.cp2_equip || []).push({ id: 'ge' + i, client: 'Client gc' + i, type: 'Clim', marque: 'M', modele: 'X' + i, fluide: 'R32', serie: 'S' + i }); }
  const A = await O('pc', { donnees: gros, hl: true }); await A.p.waitForTimeout(3000); const cdp = await A.ctx.newCDPSession(A.p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  /* premier calcul (lecture de la version du serveur, puis comparaison de tout), puis calculs après l'enregistrement d'un devis ; neuf fois chacun */
  const t = await A.p.evaluate(async () => { const X = _cpNonEnv, mesurer = () => { X.quand = 0; X.frappe = 0; X.ecr = -1; const a = performance.now(), c = cpAttenteCompte(); return [Math.round((performance.now() - a) * 10) / 10, c && c.n]; }; const L = [], L1 = [], L2 = []; let n = 0;
    for (let i = 0; i < 9; i++) { X.base = undefined; X.pareil = {}; L1.push(mesurer()[0]); L2.push(mesurer()[0]); await new Promise((z) => setTimeout(z, 60)); }
    for (let i = 0; i < 9; i++) { DEVIS[i].notes = 'mesure ' + i; save(LS.devis, DEVIS); await new Promise((z) => setTimeout(z, 60)); const m = mesurer(); L.push(m[0]); n = m[1]; } const tri = (T) => T.sort((x, y) => x - y), R = (T) => ({ min: tri(T)[0], mediane: T[4], max: T[8] });
    return { lecture: R(L1), premier: R(L2), suivants: R(L), n, octets: JSON.stringify(cpLocalData()).length, objets: DEVIS.length + CLIENTS.length + DEP.length + EQUIP.length }; });
  /* jugé sur le meilleur des 9 : le coût du calcul, sans le bruit d'une machine d'essai partagée ; la médiane et le maximum sont affichés */
  console.log('INFO  AL13 mesure (ms) : ' + j(t)); r('AL13 — 2 000 objets, processeur ' + (RATE > 1 ? 'ralenti 4 fois' : 'non ralenti (date truquée)') + ' : moins de 50 ms, au premier calcul (en deux temps) comme aux suivants', [t.lecture, t.premier, t.suivants].every((x) => x.min > 0 && x.min < 50) && t.n === 9 && t.objets >= 2000, t); });

/* ---------- AL14 = N19 : témoins ---------- */
essai(14, 'AL14', async (O) => {
  const A = await O('pc', {}); await calme(A.S, A); const k = await A.p.evaluate(() => ({ n: SYNC_KEYS.length, sante: SYNC_KEYS.some((x) => /sante|attente/.test(x)), envoye: Object.keys(cpLocalData()).some((x) => /sante|attente|__/.test(x)) }));
  r('AL14 (N19) — aucune clé synchronisée nouvelle (51), rien de local n\'est envoyé', k.n === 51 && !k.sante && !k.envoye, k); });

/* ================= lot 2 : sauvegarde partielle (JSON) et export complet ================= */
/* session : 'lente' (jamais lue tant que window.__lacher n'est pas appelé) ou 'reseau' (jeton expiré, serveur injoignable : « connexion au retour du réseau ») */
const sessionQui = (quoi) => async (p) => { await p.addInitScript((q) => { const a = window.supabase.createClient().auth, vrai = a.getSession; let tenue = q === 'lente' ? new Promise((z) => { window.__lacher = z; }) : null;
  a.getSession = () => q === 'reseau' && !window.__retour ? Promise.resolve({ data: { session: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' } }) : tenue ? tenue.then(() => vrai()) : vrai(); }, quoi); };
/* toute apparition du bandeau « Sauvegarde », même brève */
const guet = (suite) => async (p) => { await p.addInitScript(() => { const noter = () => { const b = document.getElementById('bkbanner'); if (b && b.getClientRects().length && /Sauvegarder maintenant/.test(b.textContent)) sessionStorage.setItem('__bandeau', '1'); };
  new MutationObserver(noter).observe(document, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] }); }); if (suite) await suite(p); };
const sauv = (A, v = 'nx_tasks') => lire(A.S, A, (x) => { if (window._curView !== x) go(x); const b = document.getElementById('bkbanner'), T = document.getElementById('nxTasks').innerText; return { cloud: _cpCloud, bandeau: b.getClientRects().length ? b.innerText.replace(/\s+/g, ' ').trim() : '', bref: !!sessionStorage.getItem('__bandeau'), json: /Faire une sauvegarde JSON/.test(T), complet: /Faire l.export complet/.test(T), detail: (T.match(/Jamais fait[^\n]*|Dernier export[^\n]*/) || [''])[0] }; }, v);
const lancer = async (A, titre) => { await A.p.evaluate(() => { window.__lance = ''; window.nxaExportComplet = () => { window.__lance += 'complet'; }; window.exportJSON = () => { window.__lance += 'json'; }; }); await A.p.locator('#nxTasks :is(.next-row,.next-task,div)', { hasText: titre }).last().locator('xpath=ancestor-or-self::*[.//button][1]').locator('button').first().click({ timeout: 3000 }); return A.p.evaluate(() => window.__lance); };
const exporte = (at) => ({ cpnext_dernier_export: { at: new Date(at).toISOString(), octets: 5 } }), VIEUX = { cp2_lastbackup: H - 9 * JOUR };
essai(20, 'AL20 — connecté', async (O) => {
  const a = await O('pc', { local: VIEUX }); await calme(a.S, a); const e = await sauv(a); r('AL20 — connecté, export jamais fait : « Faire l\'export complet » dans « À faire », plus de « sauvegarde JSON »', e.complet && !e.json && /^Jamais fait/.test(e.detail), e);
  const l = await lancer(a, 'export complet'); r('AL20 — la ligne lance l\'export complet', l === 'complet', { l }); });
essai(20, 'AL20 — connecté, dates', async (O) => {
  const a = await O('pc', { local: Object.assign({}, VIEUX, exporte(H - 8 * JOUR)) }), b = await O('tel', { tel: true, local: Object.assign({}, VIEUX, exporte(H - 6 * JOUR)) }); await calme(a.S, a); await calme(b.S, b); const ea = await sauv(a), eb = await sauv(b);
  r('AL20 — connecté, export de 8 jours : proposé ; de 6 jours : rien, même si la sauvegarde JSON est ancienne', ea.complet && !ea.json && /plus de 7 jours/.test(ea.detail) && !eb.complet && !eb.json, { ea, eb }); });
essai(20, 'AL20 — pas connecté', async (O) => {
  const a = await O('pc', { connecte: false, local: VIEUX }), b = await O('tel', { tel: true, connecte: false, local: { cp2_lastbackup: H - JOUR } }); await a.p.evaluate(() => cpLoginSansConnexion()); await b.p.evaluate(() => cpLoginSansConnexion()); const ea = await sauv(a), eb = await sauv(b);
  r('AL20 — pas connecté : comme avant (« Faire une sauvegarde JSON » après 7 jours, rien avant)', ea.json && !ea.complet && !eb.json && !eb.complet, { ea, eb }); const l = await lancer(a, 'sauvegarde JSON'); r('AL20 — pas connecté : la ligne lance la sauvegarde JSON', l === 'json', { l }); });
essai(21, 'AL21 — session longue à lire', async (O) => {
  const a = await O('tel', { tel: true, local: VIEUX, avant: guet(sessionQui('lente')) }); await a.p.waitForTimeout(1500); const e0 = await sauv(a), d0 = await sauv(a, 'dash'); await a.p.evaluate(() => { go('nx_tasks'); window.__lacher(); }); await attendre(a, (x) => /✓/.test(x.lbl)); const e1 = await a.p.evaluate(() => document.getElementById('nxTasks').innerText), e2 = await sauv(a, 'dash');
  r('AL21 — session pas encore lue : ni bandeau « Sauvegarde », ni ligne dans « À faire »', e0.cloud === 'demarrage' && !e0.bandeau && !d0.bandeau && !e0.json && !e0.complet, { e0, d0 });
  r('AL21 — session lue : « À faire » déjà ouvert se met à jour seul, le bandeau « Sauvegarde » n\'est pas apparu, pas même une seconde', /Faire l.export complet/.test(e1) && !/sauvegarde JSON/.test(e1) && !e2.bref && !/Sauvegarder maintenant/.test(e2.bandeau), { e1: e1.slice(-300), e2 }); });
essai(21, 'AL21 — attente du réseau', async (O) => {
  const a = await O('pc', { local: VIEUX, avant: guet(sessionQui('reseau')) }); await a.p.waitForTimeout(800); const d = await sauv(a, 'dash'); await a.p.clock.fastForward(45000); await a.p.waitForTimeout(500); const e = await sauv(a);
  r('AL21 — connexion en attente du réseau, même après 45 s : rien, ni bandeau, ni ligne', d.cloud === 'attente' && !d.bandeau && e.cloud === 'attente' && !e.bandeau && !e.bref && !e.json && !e.complet, { d, e }); });
essai(21, 'AL21 — pas connecté', async (O) => {
  const a = await O('pc', { connecte: false, local: VIEUX, avant: guet() }); await a.p.evaluate(() => cpLoginSansConnexion()); const e = await sauv(a, 'dash'); r('AL21 — pas connecté : le bandeau « Sauvegarde » est là tout de suite, comme avant', e.cloud === 'local' && /^(💾 )?Sauvegarde : dernière il y a 9 jours/.test(e.bandeau) && /Sauvegarder maintenant/.test(e.bandeau), e);
  const b = await O('tel', { tel: true, connecte: false, vide: true, jamais: true, serveurVide: true }), eb = await sauv(b, 'dash'); r('AL21 — appareil neuf : « Appareil vide » ne change pas', /^👋 Appareil vide\. Tes devis et clients/.test(eb.bandeau), eb); });
essai(22, 'AL22', async (O) => {
  const a = await O('pc', {}); await calme(a.S, a); const t = await a.p.evaluate(() => { go('nx_help'); const L = []; for (const k of ['security', 'trouble']) { const n = [...document.querySelectorAll('#nxHelp [onclick]')].find((x) => x.getAttribute('onclick').includes(k)); if (n) n.click(); L.push(document.getElementById('nxHelp').textContent); } return L; });
  r('AL22 — aide « Sécurité et sauvegardes » et « En cas de problème » : export complet (Réglages › Sécurité & corbeille), plus de « sauvegarde JSON »', t.every((x) => /export complet \(Réglages › Sécurité & corbeille\)/.test(x) && !/sauvegarde JSON/.test(x)), t.map((x) => (x.match(/.{60}(JSON|export complet).{60}/g) || []))); });

const f3 = async () => { while (taches.length) await taches.shift()(); }; await Promise.all([f3(), f3(), f3()]);
await fermerNavigateur();
ecrireResultats('resAL.json', RES);
[...RES].sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true })).forEach((x) => console.log(x.ok.padEnd(5), '[' + x.group + ']', x.name, x.ok !== 'PASS' ? '— ' + x.detail : ''));
