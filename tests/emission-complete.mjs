// AF1-B2 (26/12/2026) — cp_emettre_document_complet pour les FAUX serveurs des suites (navigateur et Node) : une seule écriture de ses règles.
// La vraie fonction est testée, elle, sur PostgreSQL : tests/sql/test_emission_avec_fichiers.py.
// Dans la page : injecter EMISSION_COMPLETE (texte) avant le faux serveur ; elle pose window.cpEmissionComplete et window.cpEmpreinteFichiers.

/* sha256 synchrone (hexadécimal) d'un texte UTF-8 : même empreinte que le vrai serveur, sans attendre crypto.subtle */
export function sha256(texte) {
  const o = [...new TextEncoder().encode(String(texte))], n = o.length, K = [], H = [], rot = (x, k) => (x >>> k) | (x << (32 - k));
  for (let i = 2; K.length < 64; i++) { let premier = true; for (let k = 2; k * k <= i; k++) if (i % k === 0) { premier = false; break; }
    if (premier) { const f = (x) => ((x - Math.floor(x)) * 4294967296) | 0; if (H.length < 8) H.push(f(Math.sqrt(i))); K.push(f(Math.cbrt(i))); } }
  o.push(128); while (o.length % 64 !== 56) o.push(0);
  for (let i = 7; i >= 0; i--) o.push(Math.floor((n * 8) / 2 ** (8 * i)) & 255);
  for (let b = 0; b < o.length; b += 64) { const w = []; let [a, c, d, e, f, g, h, k] = H;
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = (o[b + 4 * i] << 24) | (o[b + 4 * i + 1] << 16) | (o[b + 4 * i + 2] << 8) | o[b + 4 * i + 3];
      else { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + w[i - 7] + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10))) | 0; }
      const t1 = (k + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
      k = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0; }
    [a, c, d, e, f, g, h, k].forEach((v, i) => { H[i] = (H[i] + v) | 0; }); }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export function cpEmpreinteFichiers(html, xml) { return sha256((html || '') + '\n--xml--\n' + (xml || '')); }

/* p : paramètres de l'appel ; emettre(p) : la règle de cp_emettre_document du faux serveur, sans attente ({data} ou {error}) ; trouver(request_id) : la ligne du registre */
export function cpEmissionComplete(p, emettre, trouver) {
  const non = (m) => ({ error: { code: 'CPF01', message: 'Fichiers refusés : ' + m }, status: 400 });
  if (!/^PROVISOIRE-[A-Z0-9]{8}$/.test(p.p_marqueur || '')) return non('numéro provisoire mal formé.');
  if (!p.p_html || p.p_html.length < 50 || !p.p_html.includes(p.p_marqueur)) return non('PDF (HTML) manquant ou sans son numéro provisoire.');
  if (p.p_html.length >= 600000 || (p.p_xml || '').length >= 600000) return non('PDF ou XML trop gros (600 000 caractères au plus).');
  const r = emettre(p); if (r.error || !r.data || !r.data.ok) return r;
  const trie = (o) => (Array.isArray(o) ? o.map(trie) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, trie(o[k])])) : o);
  const d = trouver(p.p_request_id), plus = {};
  if (d.fichiers_hash) { plus.html = d.html || null; plus.xml = d.xml || null; }
  else if (!r.data.deja || JSON.stringify(trie(d.payload)) === JSON.stringify(trie(JSON.parse(JSON.stringify(p.p_payload))))) {
    d.html = p.p_html.split(p.p_marqueur).join(d.num); d.xml = p.p_xml == null ? null : p.p_xml.split(p.p_marqueur).join(d.num); d.fichiers_hash = cpEmpreinteFichiers(d.html, d.xml);
  } else return r;
  const doc = Object.assign({}, r.data.doc, { fichiers_hash: d.fichiers_hash }); delete doc.html; delete doc.xml;
  return { data: Object.assign({}, r.data, { doc }, plus) };
}
export const ABSENTE = { error: { code: 'PGRST202', message: 'Could not find the function public.cp_emettre_document_complet in the schema cache' }, status: 404 };
export const EMISSION_COMPLETE = `(function(){ ${sha256} ${cpEmpreinteFichiers} ${cpEmissionComplete} window.cpEmpreinteFichiers=cpEmpreinteFichiers; window.cpEmissionComplete=cpEmissionComplete; })();`;
