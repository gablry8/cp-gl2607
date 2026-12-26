# AF1-B2 (26/12/2026) — cp_emettre_document_complet : le numéro, la facture, son PDF (HTML) et son XML dans la MÊME opération.
# Sur un VRAI PostgreSQL local (Supabase imité). Lancer : PGHOST=<dossier du socket> PGPORT=54329 pytest -q tests/sql
# Dossier : docs/MISSION-AF1B.md § 3.1 option (a) et § 4.1 (E1 à E10). Base neuve à chaque test ; la nouvelle migration y est jouée DEUX fois.
# Avant la migration, la fonction n'existe pas : tout est ROUGE, sauf E9 (témoin des deux fonctions d'avant).
import hashlib, json, os, uuid, threading, pathlib
import psycopg, pytest
from cible_locale import CibleRefusee, parametres, verifier_connexion

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parent.parent
MIG = RACINE / 'supabase' / 'migrations'
AVANT = [MIG / n for n in ('20261002120000_documents_emis.sql', '20261021180000_une_facture_par_source.sql', '20261031120000_droits_anon.sql')]
MIGRATION = MIG / '20261226120000_emission_avec_fichiers.sql'
RETOUR = RACINE / 'tests' / 'supabase-test' / '9-emission-avec-fichiers-retour-arriere.sql'
try:
    ADMIN = parametres()
except CibleRefusee as e:
    if not os.environ.get('PGHOST'):
        pytest.skip(str(e), allow_module_level=True)
    pytest.exit(f'CIBLE REFUSÉE : {e}', returncode=3)
with psycopg.connect(**ADMIN, connect_timeout=5) as _c:
    try:
        verifier_connexion(_c)
    except CibleRefusee as e:
        pytest.exit(f'CIBLE REFUSÉE : {e}', returncode=3)
A = '11111111-1111-1111-1111-111111111111'
B = '22222222-2222-2222-2222-222222222222'
V = '1.12.0'
M = 'PROVISOIRE-AB12CD34'
SIGNATURE = 'public.cp_emettre_document_complet(uuid,text,text,date,jsonb,int,text,text,text,text)'
BASE = {'nom': None}


@pytest.fixture(autouse=True)
def base_neuve():
    nom = 'cpaf_' + uuid.uuid4().hex[:10]
    with psycopg.connect(**ADMIN, autocommit=True) as c:
        c.execute(f'create database {nom}')
    BASE['nom'] = nom
    with admin() as c:
        for f in (ICI / '00_supabase_emul.sql', ICI / '01_base_actuelle.sql'):
            c.execute(f.read_text())
        c.execute("insert into auth.users(id,email) values (%s,'a@test'),(%s,'b@test')", (A, B))
        for f in AVANT:
            c.execute(f.read_text())
        if MIGRATION.exists():
            c.execute(MIGRATION.read_text())
            c.execute(MIGRATION.read_text())  # E10 : rejouable
    yield nom
    with psycopg.connect(**ADMIN, autocommit=True) as c:
        c.execute(f'drop database {nom} with (force)')


def admin():
    return psycopg.connect(**{**ADMIN, 'dbname': BASE['nom']}, autocommit=True)


def cnx(user=None, role='authenticated'):
    c = admin()
    c.execute(f'set role {role}')
    claims = {'role': role}
    if user:
        claims['sub'] = user
    c.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps(claims),))
    return c


def payload(id='dv1', w='solde', montant=273.00, total=273.00, k='devis'):
    return {'v': 1, 'app': V, 'src': {'k': k, 'id': id, 'w': w}, 'type': 'acompte' if w == 'acompte' else 'facture',
            'fac': {'num': '', 'montant': montant, 'total': total}}


def html(m=M, plus=''):
    return f'<div style="font-family:Arial"><b>FACTURE N° {m}</b><p>Client d\'essai, 273,00 €</p>{plus}<i>réf. {m}</i></div>'


def xml(m=M, plus=''):
    return f'<?xml version="1.0"?><rsm:CrossIndustryInvoice><ram:ID>{m}</ram:ID>{plus}</rsm:CrossIndustryInvoice>'


def jour(c):
    return c.execute("select (now() at time zone 'Europe/Paris')::date").fetchone()[0]


def complet(c, pl=None, rid=None, h=None, x=None, m=M, serie='F', typ=None, version=V):
    pl = pl or payload()
    rid = rid or str(uuid.uuid4())
    typ = typ or ('avoir' if serie == 'AV' else pl['type'])
    r = c.execute('select public.cp_emettre_document_complet(%s,%s,%s,%s,%s::jsonb,%s,%s,%s,%s,%s)',
                  (rid, serie, typ, jour(c), json.dumps(pl), 0, version, m, html(m) if h is None else h, xml(m) if x is None else x)).fetchone()[0]
    return rid, r


def ancien(c, pl=None, rid=None, serie='F', typ=None):
    pl = pl or payload()
    rid = rid or str(uuid.uuid4())
    r = c.execute('select public.cp_emettre_document(%s,%s,%s,%s,%s::jsonb,%s,%s)',
                  (rid, serie, typ or pl['type'], jour(c), json.dumps(pl), 0, V)).fetchone()[0]
    return rid, r


def empreinte(h, x):
    return hashlib.sha256(((h or '') + '\n--xml--\n' + (x or '')).encode()).hexdigest()


def lignes():
    """le registre tel qu'il est, lu par l'administrateur (tous les comptes)"""
    with admin() as c:
        return c.execute('select user_id::text, num, html, xml, fichiers_hash, payload, payload_hash, request_id::text, fichiers_le '
                         'from public.climpilot_documents order by cree_le, num').fetchall()


def compteur(serie='F'):
    with admin() as c:
        return c.execute('select coalesce(max(dernier),0) from public.climpilot_seq where serie=%s', (serie,)).fetchone()[0]


def refuse(f, motif=None):
    """la demande est refusée par une erreur, et RIEN n'a changé : ni document, ni compteur"""
    avant = (lignes(), compteur(), compteur('AV'))
    with pytest.raises(psycopg.Error) as e:
        f()
    assert not isinstance(e.value, psycopg.errors.UndefinedFunction), 'fonction absente'
    if motif:
        assert motif in str(e.value), str(e.value)
    assert (lignes(), compteur(), compteur('AV')) == avant, 'une demande refusée a laissé une trace'
    return e.value


# ---------- E1 ----------
@pytest.mark.parametrize('serie', ['F', 'AV'])
def test_e1_numero_pdf_et_xml_dans_la_meme_operation(serie):
    pl = payload()
    if serie == 'AV':
        pl = {'v': 1, 'app': V, 'src': {'k': 'avoir', 'id': '', 'w': 'F-2020-001|10|x'}, 'type': 'avoir', 'fac': {'num': '', 'montant': 10}}
    with cnx(A) as c:
        _, r = complet(c, pl, serie=serie)
    num = r['doc']['num']
    assert r['ok'] and r['deja'] is False and num.startswith(serie + '-') and num.endswith('-001')
    (l,) = lignes()
    assert l[1] == num and l[2] == html(num) and l[3] == xml(num) and 'PROVISOIRE' not in l[2] + l[3]
    assert l[4] == empreinte(html(num), xml(num)) == r['doc']['fichiers_hash'] and l[8] is not None
    assert l[5] == pl and l[0] == A and compteur(serie) == 1


# ---------- E2 ----------
def test_e2_meme_demande_rejouee_meme_numero_memes_fichiers():
    with cnx(A) as c:
        rid, r1 = complet(c)
        avant = lignes()
        # rejouée après une réouverture : l'appareil a tiré un autre marqueur, le PDF qu'il envoie n'est pas celui du serveur
        _, r2 = complet(c, rid=rid, m='PROVISOIRE-ZZZZ9999', h=html('PROVISOIRE-ZZZZ9999', '<p>autre</p>'))
    assert r2['ok'] and r2['deja'] is True and r2['doc'] == r1['doc']
    assert r2['html'] == avant[0][2] and r2['xml'] == avant[0][3], 'les fichiers enregistrés ne sont pas rendus tels quels'
    assert lignes() == avant and compteur() == 1


# ---------- E3 ----------
def test_e3_refus_une_facture_par_source_rendu_tel_quel():
    with cnx(A) as c:
        _, r1 = complet(c)
        avant = lignes()
        _, r2 = complet(c)  # autre demande, même chantier
        _, r3 = ancien(c)   # la même règle, vue par l'ancienne fonction
    assert r2 == r3 and r2['ok'] is False and r2['raison'] == 'deja_facture' and r2['doc'] == r1['doc']
    assert lignes() == avant and compteur() == 1


# ---------- E4 et E5 : aucune facture, aucun numéro ----------
@pytest.mark.parametrize('m,h', [
    (M, html('F-2026-001')),                          # marqueur absent du PDF
    (None, None), ('', None),                         # pas de marqueur
    ('PROVISOIRE-AB12CD3', None), ('PROVISOIRE-AB12CD345', None), ('PROVISOIRE-ab12cd34', None), ('PROVISOIRE-AV', None),
    ('XPROVISOIRE-AB12CD34', None), ('PROVISOIRE-AB12CD34\n', None), ('PROVISOIRE-AB12%_34', None), ('a', None),
], ids=['absent du PDF', 'nul', 'vide', '7 caractères', '9 caractères', 'minuscules', 'ancien marqueur des avoirs', 'préfixe', 'saut de ligne', 'jokers', 'une lettre'])
def test_e4_marqueur_absent_ou_mal_forme(m, h):
    with cnx(A) as c:
        e = refuse(lambda: complet(c, m=m, h=h if h is not None else html(m or M), x=xml(m or M)))
        assert e.sqlstate == 'CPF01'
        _, r = complet(c)
    assert r['doc']['num'].endswith('-001'), 'le refus a laissé un trou dans la série'


@pytest.mark.parametrize('h,x', [
    (html(plus='a' * 600000), None), (None, xml(plus='a' * 600000)), (M, None),
    (M + 'a' * (600000 - len(M)), None), (None, M + 'é' * (600000 - len(M))),
], ids=['PDF trop gros', 'XML trop gros', 'PDF trop court', 'PDF, 600 000 tout juste', 'XML, 600 000 tout juste'])
def test_e5_fichiers_trop_gros_ou_trop_courts(h, x):
    with cnx(A) as c:
        e = refuse(lambda: complet(c, h=h, x=x))
        assert e.sqlstate == 'CPF01'
        _, r = complet(c)
    assert r['doc']['num'].endswith('-001')


def test_e5_juste_sous_la_limite_accepte():
    h, x = M + 'é' * (599999 - len(M)), M + 'a' * (599999 - len(M))
    with cnx(A) as c:
        _, r = complet(c, h=h, x=x)
    (l,) = lignes()
    assert l[2] == h.replace(M, r['doc']['num']) and l[3] == x.replace(M, r['doc']['num']) and l[4] == empreinte(l[2], l[3])


def test_e5_ecriture_des_fichiers_en_echec_annule_la_facture_et_le_numero():
    """panne provoquée au moment d'écrire les fichiers, APRÈS la création du document : tout doit être annulé"""
    with admin() as c:
        c.execute("create function public.panne() returns trigger language plpgsql as $$ begin raise exception 'panne provoquée'; end $$;"
                  "create trigger zz_panne before update of html on public.climpilot_documents for each row execute function public.panne()")
    with cnx(A) as c:
        refuse(lambda: complet(c), 'panne provoquée')
        with admin() as a:
            a.execute('drop trigger zz_panne on public.climpilot_documents')
        _, r = complet(c)
    assert r['doc']['num'].endswith('-001')


# ---------- E6 ----------
def test_e6_document_de_l_ancien_chemin_sans_fichiers_meme_contenu_complete():
    with cnx(A) as c:
        rid, r1 = ancien(c)
        assert r1['doc']['fichiers_hash'] is None
        # mêmes valeurs, clés dans un autre ordre : c'est le même contenu
        pl = dict(reversed(list(payload().items())))
        _, r2 = complet(c, pl, rid=rid)
    num = r1['doc']['num']
    (l,) = lignes()
    assert r2['ok'] and r2['deja'] is True and r2['doc']['num'] == num and r2['doc']['fichiers_hash'] == l[4]
    assert l[2] == html(num) and l[3] == xml(num) and l[4] == empreinte(l[2], l[3]) and compteur() == 1


def test_e6_contenu_different_rien_n_est_ecrit():
    with cnx(A) as c:
        rid, r1 = ancien(c)
        avant = lignes()
        _, r2 = complet(c, payload(montant=300, total=300), rid=rid)
    assert r2['ok'] and r2['deja'] is True and r2['doc'] == r1['doc'] and r2['doc']['fichiers_hash'] is None
    assert not r2.get('html') and lignes() == avant and avant[0][2] is None


def test_e6_rejouee_apres_un_depot_par_l_ancien_chemin_fichiers_rendus_tels_quels():
    with cnx(A) as c:
        rid, r1 = ancien(c)
        h, x = html(r1['doc']['num'], '<p>déposé par l\'ancien chemin</p>'), xml(r1['doc']['num'])
        c.execute('select public.cp_document_fichiers(%s,%s,%s)', (r1['doc']['id'], h, x))
        avant = lignes()
        for pl in (payload(), payload(montant=300, total=300)):  # même contenu, puis contenu modifié depuis
            _, r = complet(c, pl, rid=rid)
            assert r['ok'] and r['deja'] is True and r['html'] == h and r['xml'] == x and r['doc']['fichiers_hash'] == empreinte(h, x)
    assert lignes() == avant and compteur() == 1


# ---------- E7 ----------
@pytest.mark.parametrize('meme_demande', [False, True], ids=['deux appareils', 'double clic'])
def test_e7_demandes_simultanees_une_facture_un_pdf(meme_demande):
    rid, res, barriere = str(uuid.uuid4()), [], threading.Barrier(6)

    def lancer(i):
        m = f'PROVISOIRE-APPAREI{i}'
        with cnx(A) as c:
            barriere.wait()
            try:
                res.append(complet(c, rid=rid if meme_demande else None, m=m)[1])
            except psycopg.Error as e:
                res.append(e)
    ts = [threading.Thread(target=lancer, args=(i,)) for i in range(6)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert all(isinstance(r, dict) for r in res), res
    (l,) = lignes()
    assert {r['doc']['num'] for r in res} == {l[1]} and compteur() == 1
    assert l[2] == html(l[1]) and l[3] == xml(l[1])
    if meme_demande:
        assert all(r['ok'] for r in res) and sum(1 for r in res if not r['deja']) == 1
    else:
        assert sum(1 for r in res if r['ok']) == 1 and all(r['raison'] == 'deja_facture' for r in res if not r['ok'])


# ---------- E8 ----------
def test_e8_droits_authenticated_seulement():
    with admin() as c:
        d = {r: c.execute('select has_function_privilege(%s,%s,%s)', (r, SIGNATURE, 'execute')).fetchone()[0]
             for r in ('anon', 'authenticated', 'service_role', 'public')}
        definer, conf = c.execute('select prosecdef, proconfig from pg_proc where oid=%s::regprocedure', (SIGNATURE,)).fetchone()
    assert d == {'anon': False, 'authenticated': True, 'service_role': False, 'public': False}
    assert definer and conf == ['search_path=""']
    with cnx(None, role='anon') as c, pytest.raises(psycopg.errors.InsufficientPrivilege):
        complet(c)
    assert lignes() == [] and compteur() == 0


def test_non_connecte_refus():
    with cnx(None) as c:
        assert refuse(lambda: complet(c)).sqlstate == '28000'


def test_document_d_un_autre_utilisateur_jamais_touche_ni_rendu():
    with cnx(A) as a, cnx(B) as b:
        rid, r1 = ancien(a)          # A : sans fichiers
        avant = lignes()
        _, r2 = complet(b, rid=rid)  # B rejoue exactement la même demande
        assert r2['ok'] and r2['deja'] is False and r2['doc']['id'] != r1['doc']['id'] and not r2.get('html')
        assert [l for l in lignes() if l[0] == A] == avant and avant[0][2] is None
        rid3, r3 = complet(a, payload('dv2'), h=html(plus='<p>secret de A</p>'))
        _, r4 = complet(b, payload('dv2'), rid=rid3)
    assert 'secret de A' not in json.dumps(r4) and r4['deja'] is False and r4['doc']['id'] != r3['doc']['id']


def test_seul_le_marqueur_exact_est_remplace():
    piege = '<p>Devis PROVISOIRE — PROVISOIRE-AB12CD3 — PROVISOIRE-AB12CD35 — provisoire-ab12cd34 — PROVISOIRE 273,00 € — \\1 &amp; %</p>'
    with cnx(A) as c:
        _, r = complet(c, h=html(plus=piege), x=xml(plus=piege))
    num = r['doc']['num']
    (l,) = lignes()
    assert l[2] == html(num, piege) and l[3] == xml(num, piege) and M not in l[2] + l[3]


@pytest.mark.parametrize('cas', ['version', 'date', 'type', 'payload'])
def test_regles_de_l_ancienne_fonction_appliquees(cas):
    """les règles ne sont pas recopiées : elles viennent de cp_emettre_document"""
    with cnx(A) as c:
        if cas == 'version':
            refuse(lambda: complet(c, version='1.9.0'), 'doit être mis à jour')
        if cas == 'type':
            refuse(lambda: complet(c, typ='avoir'), 'type incohérent')
        if cas == 'payload':
            refuse(lambda: complet(c, {'type': 'facture', 'x': 'é' * 1200000}))
        if cas == 'date':
            refuse(lambda: c.execute("select public.cp_emettre_document_complet(gen_random_uuid(),'F','facture','2020-01-01',%s::jsonb,0,%s,%s,%s,%s)",
                                     (json.dumps(payload()), V, M, html(), xml())), 'date du document')


# ---------- E9 (témoin, vert avant et après) ----------
def test_e9_ancien_chemin_en_deux_appels_inchange():
    with cnx(A) as c:
        rid, r1 = ancien(c)
        num, id_ = r1['doc']['num'], r1['doc']['id']
        f = c.execute('select public.cp_document_fichiers(%s,%s,%s)', (id_, html(num), xml(num))).fetchone()[0]
        g = c.execute('select public.cp_document_fichiers(%s,%s,%s)', (id_, html(num), xml(num))).fetchone()[0]
        with pytest.raises(psycopg.Error, match='déjà enregistrés'):
            c.execute('select public.cp_document_fichiers(%s,%s,%s)', (id_, html(num, 'x'), xml(num)))
        _, r2 = ancien(c, rid=rid)
        _, r3 = ancien(c)
    assert r1['ok'] and r1['deja'] is False and f['deja'] is False and g['deja'] is True
    assert f['fichiers_hash'] == empreinte(html(num), xml(num)) and r2['deja'] is True and r3['raison'] == 'deja_facture'
    assert compteur() == 1 and len(lignes()) == 1


# ---------- E10 ----------
def definitions(c):
    return c.execute("select p.oid::regprocedure::text, pg_get_functiondef(p.oid), p.proacl::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace "
                     "where n.nspname='public' and p.proname<>'cp_emettre_document_complet' order by 1").fetchall()


def tables(c):
    return c.execute("select table_name, column_name, data_type, column_default from information_schema.columns where table_schema='public' order by 1,2").fetchall()


def test_e10_rejouable_et_rien_d_autre_ne_change():
    with admin() as c:
        c.execute('drop function ' + SIGNATURE)
        avant = (definitions(c), tables(c))
        with cnx(A) as a:
            ancien(a)
        l0 = lignes()
        c.execute(MIGRATION.read_text())
        c.execute(MIGRATION.read_text())
        assert (definitions(c), tables(c)) == avant and lignes() == l0


def test_e10_retour_arriere_retire_la_fonction_et_garde_l_ancienne():
    with admin() as c:
        with cnx(A) as a:
            complet(a)
        l0, avant = lignes(), definitions(c)
        c.execute(RETOUR.read_text())
        c.execute(RETOUR.read_text())
        assert c.execute('select to_regprocedure(%s)', (SIGNATURE,)).fetchone()[0] is None
        assert definitions(c) == avant and lignes() == l0
        with cnx(A) as a:
            assert ancien(a, payload('dv2'))[1]['doc']['num'].endswith('-002')
