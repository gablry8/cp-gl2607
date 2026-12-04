# FACT-0 (18/11/2026), complété par FACT-0-bis (04/12/2026) — connexion à la plateforme de facturation sur le projet TEST : table climpilot_pdp et fonctions
# pdp_cred_set / pdp_cred_get / pdp_cred_delete, sur un VRAI PostgreSQL (banc local, Supabase imité, coffre imité).
# Lancer : PGHOST=<dossier du socket> PGPORT=54329 pytest -q tests/sql/test_pdp_identifiants.py
# Base neuve à chaque test : 00_supabase_emul.sql (avec le coffre minimal) + 01_base_actuelle.sql + TOUTES les migrations.
# Avant FACT-0, les trois scripts n° 8 n'existent pas : ces tests doivent être ROUGES.
# Couvre (docs/MISSION-FACT.md § 5.2 « FACT-0 » et § 5.3) : verrous du script TEST (marqueur, coffre, rôle) ; script rejouable,
# aucune donnée écrite ; copie conforme du relevé du réel (lecture seule du 18/11/2026) et de supabase/schema.sql ; droits ;
# enregistrer / relire / effacer un identifiant ; retour arrière (refus si la table n'est pas vide) ; script de lecture du réel ;
# contrôles qui savent dire « À REVOIR » ; garde P6 (aucun droit pour le visiteur non connecté dans public).
# FACT-0-bis (relecture de FACT-0) : transactions explicites dans les trois scripts ; retour arrière sous verrou (deux sessions) ;
# droits du coffre et des colonnes, TRIGGER (et MAINTAIN en 17) ; liste fermée des rôles qui exécutent les fonctions ; refus si un
# objet existe déjà autrement ; tout annulé si un contrôle n'est pas « OK ». Le SQL Editor n'affiche que le résultat de la DERNIÈRE
# instruction : resultat_final() fait pareil.
import json, os, re, uuid, pathlib, contextlib, threading, time
import psycopg, pytest
from cible_locale import CibleRefusee, parametres, verifier_connexion

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parent.parent
MIGRATIONS = RACINE / 'supabase' / 'migrations'
SCHEMA = RACINE / 'supabase' / 'schema.sql'
ESSAIS = RACINE / 'tests' / 'supabase-test'
SCRIPT_TEST = ESSAIS / '8-pdp-TEST.sql'
SCRIPT_RETOUR = ESSAIS / '8-pdp-retour-arriere.sql'
SCRIPT_REEL = ESSAIS / '8-REEL-pdp-lecture.sql'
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
NB_CONTROLES = 15
REPERE_VERIF = '-- VÉRIFICATIONS : 15 lignes attendues, TOUTES « OK »'
REPERE_FIN = '-- FIN DES VÉRIFICATIONS'

# Relevé du réel, lecture seule du 18/11/2026 (pg_attribute, pg_constraint, pg_policies, pg_get_functiondef).
COLONNES_REEL = ('user_id uuid not null, client_id text not null, secret_id uuid not null, env text, company jsonb, '
                 'updated_at timestamp with time zone not null default now()')
CONTRAINTES_REEL = 'PRIMARY KEY (user_id) | FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE'
REGLE_REEL = ('pdp lecture proprio', 'SELECT', ['authenticated'], 'PERMISSIVE', '(auth.uid() = user_id)', None)
FONCTIONS = {  # signature → empreinte md5 de pg_get_functiondef relevée sur le réel
    'public.pdp_cred_set(uuid,text,text,text,jsonb)': 'c4dc578e2bf2718bb8fe3a7d022b83b9',
    'public.pdp_cred_get(uuid)': '7e4e584bd684d85af7c5fe26bec0c47d',
    'public.pdp_cred_delete(uuid)': 'e3a97fd402cf201dc24398a732d57c03',
}
PRIV_TABLE = ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER')
# Droits de la table sur le réel : authenticated = rxtm (lecture, plus REFERENCES, TRIGGER et MAINTAIN laissés par défaut ;
# MAINTAIN n'existe qu'à partir de PostgreSQL 17), service_role = tout, anon = rien.
AUTH_TABLE_REEL = {'SELECT', 'REFERENCES', 'TRIGGER'}
# FACT-0-bis, décision de Gab du 04/12/2026 : TEST plus strict que le réel, l'appli connectée n'y garde que la lecture
# (contrôle 8 « À REVOIR » attendu sur le réel tant que FACT-A ne l'a pas aligné).
AUTH_TABLE_TEST = {'SELECT'}

# Libellés des 15 contrôles, dans l'ordre (communs au script TEST et au script de lecture du réel).
L_COFFRE = 'coffre (Vault) : présent, utilisable par le propriétaire des fonctions (postgres), fermé à anon et authenticated'
L_TABLE = 'table climpilot_pdp présente'
L_COLONNES = 'climpilot_pdp : colonnes conformes au réel'
L_CLES = 'climpilot_pdp : clé user_id, liée au compte (effacée avec lui)'
L_RLS = 'climpilot_pdp : protection par compte activée'
L_REGLE = 'climpilot_pdp : une seule règle, chacun lit sa propre ligne (authenticated)'
L_ANON_T = 'climpilot_pdp : aucun droit, même sur une colonne, pour le visiteur non connecté (anon) ni pour public'
L_AUTH_T = 'climpilot_pdp : appli connectée (authenticated) en lecture seule, aucun autre droit, même sur une colonne'
L_SERV_T = 'climpilot_pdp : service_role lit et écrit'
L_SET = 'pdp_cred_set : présente, copie conforme du réel'
L_GET = 'pdp_cred_get : présente, copie conforme du réel'
L_DEL = 'pdp_cred_delete : présente, copie conforme du réel'
L_PROPRIO = 'table et trois fonctions : propriétaire postgres'
L_FERMEES = 'trois fonctions : exécutables seulement par leur propriétaire et service_role (aucun autre rôle, ni public)'
L_SERV_F = 'trois fonctions : exécutables par service_role'
LIBELLES = [L_COFFRE, L_TABLE, L_COLONNES, L_CLES, L_RLS, L_REGLE, L_ANON_T, L_AUTH_T, L_SERV_T,
            L_SET, L_GET, L_DEL, L_PROPRIO, L_FERMEES, L_SERV_F]

BASE = {'nom': None}


@contextlib.contextmanager
def base():
    """Base neuve : Supabase imité (coffre compris) + base actuelle + toutes les migrations du dépôt (comme le projet TEST)."""
    nom = 'cppdp_' + uuid.uuid4().hex[:10]
    with psycopg.connect(**ADMIN, autocommit=True) as c:
        c.execute(f'create database {nom}')
    try:
        with psycopg.connect(**{**ADMIN, 'dbname': nom}, autocommit=True) as c:
            for f in (ICI / '00_supabase_emul.sql', ICI / '01_base_actuelle.sql'):
                c.execute(f.read_text())
            c.execute("insert into auth.users(id,email) values (%s,'a@test'),(%s,'b@test')", (A, B))
            for f in sorted(MIGRATIONS.glob('*.sql')):
                c.execute(f.read_text())
        yield nom
    finally:
        with psycopg.connect(**ADMIN, autocommit=True) as c:
            c.execute(f'drop database {nom} with (force)')


@pytest.fixture(autouse=True)
def base_neuve():
    with base() as nom:
        BASE['nom'] = nom
        yield nom


def admin():
    return psycopg.connect(**{**ADMIN, 'dbname': BASE['nom']}, autocommit=True)


def cnx(user=None, role='authenticated'):
    c = psycopg.connect(**{**ADMIN, 'dbname': BASE['nom']}, autocommit=True)
    c.execute(f'set role {role}')
    claims = {'role': role}
    if user:
        claims['sub'] = user
    c.execute("select set_config('request.jwt.claims', %s, false)", (json.dumps(claims),))
    return c


def resultat_final(c, script):
    """Exécute un script SQL complet d'un seul envoi, comme le SQL Editor, et renvoie ce que l'éditeur affiche : le résultat de la
    DERNIÈRE instruction seulement (None si elle ne renvoie pas de lignes, par exemple un « commit » final). Lignes rendues sous la
    forme (libellé, état), qu'il y ait ou non une colonne de numéro devant."""
    cur = c.execute(script)
    lignes = None
    while True:
        lignes = [tuple(r[-2:]) for r in cur.fetchall()] if cur.description else None
        if not cur.nextset():
            break
    return lignes


def annuler_si_besoin(c):
    """Après un STOP dans une transaction explicite, la session reste « transaction annulée » : on la referme (rollback)."""
    if c.info.transaction_status != psycopg.pq.TransactionStatus.IDLE:
        c.execute('rollback')


def stop(c, script, motif='STOP'):
    """Le script s'arrête sur un STOP (message conforme au motif) ; renvoie le message ; la session est refermée."""
    with pytest.raises(psycopg.errors.RaiseException, match=motif) as e:
        c.execute(script)
    annuler_si_besoin(c)
    return str(e.value)


def lire(f):
    assert f.exists(), f'{f.name} absent'
    return f.read_text()


def verifications(script):
    """Requête des vérifications d'un script : entre le repère et « FIN DES VÉRIFICATIONS », lignes des repères exclues."""
    texte = lire(script)
    assert REPERE_VERIF in texte, f'{script.name} : repère des vérifications absent'
    assert REPERE_FIN in texte, f'{script.name} : repère de fin des vérifications absent'
    return texte.split(REPERE_VERIF, 1)[1].split('\n', 1)[1].split(REPERE_FIN, 1)[0]


def avant_commit(script, ajout=''):
    """Le script coupé juste avant son « commit; » (transaction laissée ouverte), avec un ajout éventuel à cet endroit."""
    texte = lire(script)
    assert texte.count('\ncommit;') == 1, f'{script.name} : un seul « commit; » attendu (transaction explicite)'
    return texte.split('\ncommit;', 1)[0] + ('\n' + ajout if ajout else '')


def orphelins(c):
    """Valeurs de la plateforme restées dans le coffre sans ligne de climpilot_pdp pour les retrouver."""
    if c.execute("select to_regclass('public.climpilot_pdp') is null").fetchone()[0]:
        return c.execute("select count(*) from vault.secrets where name like 'superpdp\\_%'").fetchone()[0]
    return c.execute("""select count(*) from vault.secrets s where s.name like 'superpdp\\_%'
                        and not exists (select 1 from public.climpilot_pdp p where p.secret_id = s.id)""").fetchone()[0]


def attendre_verrou(pid, delai=20):
    """Attend que la session pid soit bloquée sur un verrou (sondage court, aucune attente fixe)."""
    fin = time.monotonic() + delai
    with psycopg.connect(**{**ADMIN, 'dbname': BASE['nom']}, autocommit=True) as c:
        while time.monotonic() < fin:
            if c.execute("select wait_event_type = 'Lock' from pg_stat_activity where pid = %s", (pid,)).fetchone() == (True,):
                return True
            time.sleep(0.05)
    return False


def en_fond(fn):
    """Lance fn dans un fil ; renvoie (fil, boîte) où boîte reçoit 'ok' ou 'err'."""
    boite = {}
    def corps():
        try:
            boite['ok'] = fn()
        except Exception as e:  # noqa: BLE001 — l'erreur est le résultat attendu de certains essais
            boite['err'] = e
    f = threading.Thread(target=corps, daemon=True)
    f.start()
    return f, boite


def objets(c):
    """(table présente, nombre de fonctions pdp_* dans public)."""
    return c.execute("""select to_regclass('public.climpilot_pdp') is not null,
                               (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                where n.nspname = 'public' and p.proname like 'pdp%%')""").fetchone()


def poser_marqueur(c):
    """Marqueur du projet TEST, fermé au visiteur comme sur le projet TEST depuis P6 (6-droits-anon-TEST.sql)."""
    c.execute('create table if not exists public.climpilot_marqueur_test (note text)')
    c.execute('revoke all on public.climpilot_marqueur_test from public, anon, authenticated')


def installer(c):
    """Marqueur + script TEST ; renvoie les lignes de contrôle."""
    poser_marqueur(c)
    return resultat_final(c, lire(SCRIPT_TEST))


def tous_ok(lignes):
    return lignes is not None and len(lignes) == NB_CONTROLES and all(etat == 'OK' for _, etat in lignes)


def droits_table(c, role):
    return {p for p in PRIV_TABLE if c.execute('select has_table_privilege(%s, %s::regclass, %s)', (role, 'public.climpilot_pdp', p)).fetchone()[0]}


def peut_executer(c, role, f):
    return c.execute('select has_function_privilege(%s, %s::regprocedure, %s)', (role, f, 'EXECUTE')).fetchone()[0]


def beneficiaires(c, f):
    """Rôles qui ont un droit d'exécution écrit sur la fonction (0 = public)."""
    return sorted(('public' if g == 0 else c.execute('select pg_get_userbyid(%s)', (g,)).fetchone()[0])
                  for (g,) in c.execute("""select a.grantee from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                                           where p.oid = %s::regprocedure and a.privilege_type = 'EXECUTE'""", (f,)).fetchall())


def instantane(c):
    """Photo du catalogue et des données concernées (pour prouver qu'un script n'a rien changé)."""
    return c.execute("""
      select json_build_object(
        'rel', (select json_agg(json_build_array(c.oid::regclass::text, c.relacl::text, c.relrowsecurity) order by c.oid::regclass::text)
                from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'vault')),
        'fn', (select json_agg(json_build_array(p.oid::regprocedure::text, p.proacl::text, md5(pg_get_functiondef(p.oid))) order by p.oid::regprocedure::text)
               from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'vault')),
        'pol', (select json_agg(json_build_array(tablename, policyname, qual) order by tablename, policyname) from pg_policies),
        'pdp', (select json_agg(row_to_json(p) order by user_id) from public.climpilot_pdp p),
        'coffre', (select json_agg(row_to_json(s) order by id) from vault.secrets s))::text""").fetchone()[0]


def pdp_set(c, user, client, valeur, env='sandbox'):
    c.execute('select public.pdp_cred_set(%s, %s, %s, %s, %s::jsonb)', (user, client, valeur, env, json.dumps({'env': env, 'env_brut': env})))


# ---------- verrous du script TEST ----------
def test_pdp_01_script_test_sans_marqueur_stop_rien_cree():
    with admin() as c:
        stop(c, lire(SCRIPT_TEST))
        assert objets(c) == (False, 0)


def test_pdp_02_script_test_coffre_absent_stop_rien_cree():
    with admin() as c:
        poser_marqueur(c)
        c.execute('drop schema vault cascade')
        stop(c, lire(SCRIPT_TEST), 'STOP.*coffre')
        assert objets(c) == (False, 0)


def test_pdp_03_script_test_par_un_autre_role_que_postgres_stop_rien_cree():
    with admin() as c:
        poser_marqueur(c)
        c.execute('set role service_role')
        stop(c, lire(SCRIPT_TEST), 'STOP.*postgres')
        c.execute('reset role')
        assert objets(c) == (False, 0)


# ---------- script TEST : rejouable, aucune donnée ----------
def test_pdp_04_script_test_joue_deux_fois_quinze_ok_aucune_donnee_ecrite():
    with admin() as c:
        coffre_avant = c.execute('select count(*) from vault.secrets').fetchone()[0]
        lignes = installer(c)
        assert tous_ok(lignes), lignes
        assert [l for l, _ in lignes] == LIBELLES
        assert objets(c) == (True, 3)
        assert c.execute('select count(*) from public.climpilot_pdp').fetchone()[0] == 0
        assert c.execute('select count(*) from vault.secrets').fetchone()[0] == coffre_avant
        photo = instantane(c)
        lignes = resultat_final(c, lire(SCRIPT_TEST))  # rejouable
        assert tous_ok(lignes), lignes
        assert instantane(c) == photo  # la 2e fois ne change rien


def test_pdp_05_script_test_rejoue_apres_une_connexion_garde_la_ligne_et_le_secret():
    with admin() as c:
        assert tous_ok(installer(c))
    with cnx(role='service_role') as c:
        pdp_set(c, A, 'client-essai-fact0', 'valeur-essai-fact0')
    with admin() as c:
        photo = instantane(c)
        assert tous_ok(resultat_final(c, lire(SCRIPT_TEST)))
        assert instantane(c) == photo


# ---------- copie conforme ----------
def test_pdp_06_copie_conforme_du_releve_du_reel():
    with admin() as c:
        assert tous_ok(installer(c))
        col = c.execute("""select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end
                                  || coalesce(' default ' || pg_get_expr(d.adbin, d.adrelid), ''), ', ' order by a.attnum)
                           from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
                           where a.attrelid = 'public.climpilot_pdp'::regclass and a.attnum > 0 and not a.attisdropped""").fetchone()[0]
        assert col == COLONNES_REEL
        cles = c.execute("""select string_agg(pg_get_constraintdef(oid), ' | ' order by contype desc)
                            from pg_constraint where conrelid = 'public.climpilot_pdp'::regclass""").fetchone()[0]
        assert cles == CONTRAINTES_REEL
        assert c.execute("select relrowsecurity, relforcerowsecurity, pg_get_userbyid(relowner) from pg_class where oid = 'public.climpilot_pdp'::regclass").fetchone() == (True, False, 'postgres')
        regles = c.execute("""select policyname, cmd, roles::text[], permissive, qual, with_check from pg_policies
                              where schemaname = 'public' and tablename = 'climpilot_pdp'""").fetchall()
        assert regles == [REGLE_REEL]
        for f, empreinte in FONCTIONS.items():
            assert c.execute('select md5(pg_get_functiondef(%s::regprocedure))', (f,)).fetchone()[0] == empreinte, f
            assert c.execute('select pg_get_userbyid(proowner), prosecdef from pg_proc where oid = %s::regprocedure', (f,)).fetchone() == ('postgres', True), f
            assert beneficiaires(c, f) == ['postgres', 'service_role'], f  # réel : {postgres=X/postgres,service_role=X/postgres}
        assert droits_table(c, 'authenticated') == AUTH_TABLE_TEST  # décision de Gab du 04/12 : TEST plus strict
        assert not c.execute("select has_any_column_privilege('authenticated', 'public.climpilot_pdp'::regclass, 'UPDATE')").fetchone()[0]
        assert droits_table(c, 'service_role') == set(PRIV_TABLE)
        assert droits_table(c, 'anon') == set()


def test_pdp_07_fonctions_de_schema_sql_identiques_au_releve_du_reel():
    """supabase/schema.sql (copie de lecture du 01/10) : les trois fonctions donnent la même définition que le réel du 18/11."""
    texte = SCHEMA.read_text()
    blocs = re.findall(r'CREATE OR REPLACE FUNCTION public\.pdp_cred_\w+\(.*?\$function\$;', texte, flags=re.S)
    assert len(blocs) == 3, blocs
    with admin() as c:
        c.execute("""create table public.climpilot_pdp (user_id uuid not null primary key references auth.users(id) on delete cascade,
                     client_id text not null, secret_id uuid not null, env text, company jsonb, updated_at timestamptz not null default now())""")
        for b in blocs:
            c.execute(b)
        for f, empreinte in FONCTIONS.items():
            assert c.execute('select md5(pg_get_functiondef(%s::regprocedure))', (f,)).fetchone()[0] == empreinte, f


# ---------- droits ----------
def test_pdp_08_trois_fonctions_fermees_a_anon_et_authenticated_service_role_execute():
    with admin() as c:
        assert tous_ok(installer(c))
        for f in FONCTIONS:
            assert peut_executer(c, 'anon', f) is False, f
            assert peut_executer(c, 'authenticated', f) is False, f
            assert peut_executer(c, 'service_role', f) is True, f
            assert 'public' not in beneficiaires(c, f), f
    appels = [("select public.pdp_cred_set(%s, 'x', 'y', 'sandbox', '{}'::jsonb)", (A,)),
              ('select * from public.pdp_cred_get(%s)', (A,)), ('select public.pdp_cred_delete(%s)', (A,))]
    for role, user in (('anon', None), ('authenticated', A)):
        for q, p in appels:
            with cnx(user, role=role) as c:
                with pytest.raises(psycopg.errors.InsufficientPrivilege):
                    c.execute(q, p)
    with cnx(role='service_role') as c:
        for q, p in appels:
            c.execute(q, p)


def test_pdp_09_table_lecture_de_sa_ligne_seulement_aucune_ecriture_hors_service():
    with admin() as c:
        assert tous_ok(installer(c))
    with cnx(role='service_role') as c:
        pdp_set(c, A, 'client-a', 'valeur-a')
        pdp_set(c, B, 'client-b', 'valeur-b')
    with cnx(A) as c:  # authenticated : sa propre ligne, rien d'autre
        assert c.execute('select client_id, env from public.climpilot_pdp').fetchall() == [('client-a', 'sandbox')]
    for q in ("insert into public.climpilot_pdp(user_id, client_id, secret_id) values ('%s', 'x', gen_random_uuid())" % A,
              "update public.climpilot_pdp set env = 'production'", 'delete from public.climpilot_pdp',
              'truncate public.climpilot_pdp', 'select count(*) from vault.decrypted_secrets'):
        with cnx(A) as c:
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                c.execute(q)
    for q in ('select count(*) from public.climpilot_pdp', 'select count(*) from vault.secrets'):
        with cnx(None, role='anon') as c:
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                c.execute(q)
    with admin() as c:
        assert c.execute("select env from public.climpilot_pdp where user_id = %s", (A,)).fetchone()[0] == 'sandbox'


# ---------- enregistrer / relire / effacer ----------
def test_pdp_10_enregistrer_relire_remplacer_effacer_un_identifiant():
    with admin() as c:
        assert tous_ok(installer(c))
    with cnx(role='service_role') as c:
        pdp_set(c, A, 'client-essai-1', 'valeur-essai-1')
        pdp_set(c, B, 'client-b', 'valeur-b')
        assert c.execute('select * from public.pdp_cred_get(%s)', (A,)).fetchall() == [('client-essai-1', 'valeur-essai-1', 'sandbox')]
        sid = c.execute('select secret_id from public.climpilot_pdp where user_id = %s', (A,)).fetchone()[0]
        assert sid is not None
        ligne = c.execute('select row_to_json(p)::text from public.climpilot_pdp p where user_id = %s', (A,)).fetchone()[0]
        assert 'valeur-essai-1' not in ligne  # la table ne garde que l'identifiant du coffre
        assert c.execute('select company from public.climpilot_pdp where user_id = %s', (A,)).fetchone()[0] == {'env': 'sandbox', 'env_brut': 'sandbox'}
        # nouvelle connexion du même compte : même place dans le coffre, valeur remplacée
        pdp_set(c, A, 'client-essai-2', 'valeur-essai-2', env='production')
        assert c.execute('select * from public.pdp_cred_get(%s)', (A,)).fetchall() == [('client-essai-2', 'valeur-essai-2', 'production')]
        assert c.execute('select secret_id from public.climpilot_pdp where user_id = %s', (A,)).fetchone()[0] == sid
        assert c.execute('select count(*) from vault.secrets').fetchone()[0] == 2
        # effacer : la ligne ET la valeur du coffre ; l'autre compte n'est pas touché
        c.execute('select public.pdp_cred_delete(%s)', (A,))
        assert c.execute('select * from public.pdp_cred_get(%s)', (A,)).fetchall() == []
        assert c.execute('select count(*) from public.climpilot_pdp where user_id = %s', (A,)).fetchone()[0] == 0
        assert c.execute('select count(*) from vault.secrets where id = %s', (sid,)).fetchone()[0] == 0
        assert c.execute('select * from public.pdp_cred_get(%s)', (B,)).fetchall() == [('client-b', 'valeur-b', 'sandbox')]
        c.execute('select public.pdp_cred_delete(%s)', (A,))  # effacer deux fois : sans erreur


# ---------- retour arrière ----------
def test_pdp_11_retour_arriere_refuse_si_la_table_n_est_pas_vide():
    with admin() as c:
        assert tous_ok(installer(c))
    with cnx(role='service_role') as c:
        pdp_set(c, A, 'client-a', 'valeur-a')
    with admin() as c:
        photo = instantane(c)
        stop(c, lire(SCRIPT_RETOUR), 'STOP.*pas vide')
        assert instantane(c) == photo
        assert objets(c) == (True, 3)


def test_pdp_12_retour_arriere_retire_tout_rejouable_puis_reinstallation():
    with admin() as c:
        assert tous_ok(installer(c))
        for _ in range(2):  # rejouable
            lignes = resultat_final(c, lire(SCRIPT_RETOUR))
            assert lignes and len(lignes) == 4 and all(etat == 'OK' for _, etat in lignes), lignes
            assert objets(c) == (False, 0)
        assert c.execute("select to_regclass('public.climpilot_documents') is not null").fetchone()[0]  # rien d'autre n'est touché
        assert tous_ok(resultat_final(c, lire(SCRIPT_TEST)))  # le script TEST réinstalle


def test_pdp_13_retour_arriere_sans_marqueur_stop_rien_retire():
    with admin() as c:
        assert tous_ok(installer(c))
        c.execute('drop table public.climpilot_marqueur_test')
        stop(c, lire(SCRIPT_RETOUR))
        assert objets(c) == (True, 3)


# ---------- script de lecture du réel ----------
def test_pdp_14_script_reel_lecture_seule_quinze_ok_rien_modifie():
    with admin() as c:  # base « comme le réel » : objets installés, une connexion enregistrée, pas de marqueur
        assert tous_ok(installer(c))
        c.execute('drop table public.climpilot_marqueur_test')
    with cnx(role='service_role') as c:
        pdp_set(c, A, 'client-a', 'valeur-a')
    with admin() as c:
        photo = instantane(c)
        lignes = resultat_final(c, lire(SCRIPT_REEL))
        assert tous_ok(lignes), lignes
        assert [l for l, _ in lignes] == LIBELLES
        assert instantane(c) == photo
        assert c.info.transaction_status == psycopg.pq.TransactionStatus.IDLE  # transaction refermée
        # tout le script est dans une transaction explicite en lecture seule (begin read only … commit) : une écriture ajoutée
        # juste avant le « commit » est refusée par la base
        texte = lire(SCRIPT_REEL)
        assert re.match(r'(?:\s*--[^\n]*\n)*\s*begin read only;', texte), 'la 1re instruction doit être « begin read only; »'
        with pytest.raises(psycopg.errors.ReadOnlySqlTransaction):
            c.execute(avant_commit(SCRIPT_REEL, 'create table public.zz_ecriture (x int);'))
        annuler_si_besoin(c)
        assert c.execute("select to_regclass('public.zz_ecriture')").fetchone()[0] is None
        assert instantane(c) == photo


def test_pdp_14b_script_reel_droits_du_releve_du_reel_seul_le_controle_8_a_revoir():
    """Décision de Gab du 04/12 : TEST plus strict que le réel. Avec les droits relevés sur le réel le 18/11 (l'appli connectée
    garde REFERENCES et TRIGGER ; MAINTAIN n'existe pas en 16), le script du réel affiche le contrôle 8 « À REVOIR », lui seul."""
    with admin() as c:
        assert tous_ok(installer(c))
        c.execute('drop table public.climpilot_marqueur_test')
        c.execute('grant references, trigger on public.climpilot_pdp to authenticated')
        assert droits_table(c, 'authenticated') == AUTH_TABLE_REEL
        lignes = resultat_final(c, lire(SCRIPT_REEL))
        assert [l for l, _ in lignes] == LIBELLES
        assert {l for l, e in lignes if e != 'OK'} == {L_AUTH_T}, lignes


def test_pdp_15_script_reel_refuse_le_projet_test():
    with admin() as c:
        assert tous_ok(installer(c))  # le marqueur reste
        stop(c, lire(SCRIPT_REEL), 'STOP.*TEST')


def test_pdp_16_memes_controles_dans_les_deux_scripts():
    assert verifications(SCRIPT_TEST) == verifications(SCRIPT_REEL)
    assert verifications(SCRIPT_TEST).count('union all select') == NB_CONTROLES - 1


# ---------- les contrôles savent dire « À REVOIR » ----------
def test_pdp_17_controles_a_revoir_sur_une_base_sans_les_objets():
    with admin() as c:
        lignes = dict(resultat_final(c, verifications(SCRIPT_REEL)))
        assert sorted(lignes) == sorted(LIBELLES)
        assert lignes[L_COFFRE] == 'OK'  # le coffre, lui, est là
        assert all(lignes[l] == 'À REVOIR' for l in LIBELLES if l != L_COFFRE), lignes


@pytest.mark.parametrize('degat, revoir', [
    ('drop function public.pdp_cred_get(uuid)', {L_GET, L_PROPRIO, L_FERMEES, L_SERV_F}),
    ('grant execute on function public.pdp_cred_set(uuid,text,text,text,jsonb) to authenticated', {L_FERMEES}),
    ('grant execute on function public.pdp_cred_delete(uuid) to public', {L_FERMEES}),
    ('revoke execute on function public.pdp_cred_delete(uuid) from service_role', {L_SERV_F}),
    ('grant insert on public.climpilot_pdp to authenticated', {L_AUTH_T}),
    ('grant select on public.climpilot_pdp to anon', {L_ANON_T}),
    ('revoke delete on public.climpilot_pdp from service_role', {L_SERV_T}),
    ('alter table public.climpilot_pdp disable row level security', {L_RLS}),
    ('create policy autre on public.climpilot_pdp for update to authenticated using (true)', {L_REGLE}),
    ('alter table public.climpilot_pdp alter column client_id drop not null', {L_COLONNES}),
    ('alter table public.climpilot_pdp drop constraint climpilot_pdp_user_id_fkey', {L_CLES}),
    ("create or replace function public.pdp_cred_delete(p_user uuid) returns void language plpgsql security definer "
     "set search_path to 'public', 'vault' as $f$ begin delete from public.climpilot_pdp where user_id = p_user; end $f$", {L_DEL}),
    ('drop schema vault cascade', {L_COFFRE}),
    # FACT-0-bis : coffre ouvert à l'appli ou au visiteur (table entière ou une colonne)
    ('grant select on vault.secrets to authenticated', {L_COFFRE}),
    ('grant select (id) on vault.decrypted_secrets to anon', {L_COFFRE}),
    ('grant delete on vault.decrypted_secrets to authenticated', {L_COFFRE}),
    # FACT-0-bis : droits colonne par colonne, TRIGGER et REFERENCES sur la table
    ('grant select (client_id) on public.climpilot_pdp to anon', {L_ANON_T}),
    ('grant trigger on public.climpilot_pdp to anon', {L_ANON_T}),
    ('grant references (env) on public.climpilot_pdp to public', {L_ANON_T, L_AUTH_T}),
    ('grant update (env) on public.climpilot_pdp to authenticated', {L_AUTH_T}),
    ('grant insert (client_id) on public.climpilot_pdp to authenticated', {L_AUTH_T}),
    ('grant trigger on public.climpilot_pdp to authenticated', {L_AUTH_T}),
    ('grant references on public.climpilot_pdp to authenticated', {L_AUTH_T}),
    # FACT-0-bis : un autre rôle que le propriétaire et service_role peut exécuter une fonction
    ('grant execute on function public.pdp_cred_get(uuid) to pg_monitor', {L_FERMEES}),
])
def test_pdp_18_controles_a_revoir_quand_un_objet_ou_un_droit_manque(degat, revoir):
    with admin() as c:
        assert tous_ok(installer(c))
        c.execute(degat)
        lignes = dict(resultat_final(c, verifications(SCRIPT_REEL)))
        assert {l for l, e in lignes.items() if e != 'OK'} == revoir, lignes
        assert all(e in ('OK', 'À REVOIR') for e in lignes.values()), lignes


# ---------- garde P6 ----------
def test_pdp_19_garde_p6_aucun_droit_anon_dans_public_apres_le_script():
    with admin() as c:
        assert tous_ok(installer(c))
        ouverts = c.execute("""
          select c.oid::regclass::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind in ('r','p','v','m','S')
            and exists (select 1 from unnest(case when c.relkind = 'S' then array['USAGE','SELECT','UPDATE']
                                                  else array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] end) p
                        where case when c.relkind = 'S' then has_sequence_privilege('anon', c.oid, p) else has_table_privilege('anon', c.oid, p) end)
          union all
          select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'EXECUTE')""").fetchall()
        assert ouverts == [], ouverts


# ---------- FACT-0-bis : retour arrière sous verrou (deux sessions) ----------
def test_pdp_20_retour_arriere_et_connexion_en_cours_jamais_de_valeur_orpheline():
    """Une connexion s'enregistre (2e session, transaction encore ouverte) pendant que le retour arrière démarre. Avant le verrou,
    le comptage voyait 0 ligne, la table partait avec la ligne validée entre-temps et la valeur restait dans le coffre."""
    with admin() as c:
        assert tous_ok(installer(c))
    s2 = cnx(role='service_role')
    s1 = admin()
    try:
        s2.execute('begin')
        pdp_set(s2, A, 'client-a', 'valeur-a')  # pas encore validée
        fil, boite = en_fond(lambda: resultat_final(s1, lire(SCRIPT_RETOUR)))
        assert attendre_verrou(s1.info.backend_pid), 'le retour arrière devait attendre la 2e session'
        s2.execute('commit')
        fil.join(30)
        assert not fil.is_alive()
        annuler_si_besoin(s1)
    finally:
        s1.close()
        s2.close()
    with admin() as c:
        assert orphelins(c) == 0, 'ligne supprimée et valeur restée dans le coffre'
        # issue attendue : refus « pas vide » (STOP), la connexion reste entière
        assert isinstance(boite.get('err'), psycopg.errors.RaiseException) and 'pas vide' in str(boite['err']), boite
        assert objets(c) == (True, 3)
        assert c.execute('select count(*) from public.climpilot_pdp p join vault.secrets s on s.id = p.secret_id').fetchone()[0] == 1


def test_pdp_21_pendant_le_retour_arriere_une_ecriture_attend_puis_echoue_sans_rien_laisser():
    """Le verrou est pris AVANT le comptage et gardé jusqu'au « commit » : une 2e session qui veut enregistrer une connexion attend ;
    à la fin, la table et les fonctions sont parties, l'écriture échoue, rien ne reste dans le coffre."""
    with admin() as c:
        assert tous_ok(installer(c))
    s1 = admin()
    s2 = cnx(role='service_role')
    try:
        s1.execute(avant_commit(SCRIPT_RETOUR))  # comptage fait, suppressions faites, transaction ouverte
        assert s1.info.transaction_status == psycopg.pq.TransactionStatus.INTRANS
        fil, boite = en_fond(lambda: pdp_set(s2, A, 'client-a', 'valeur-a'))
        assert attendre_verrou(s2.info.backend_pid), "l'écriture devait attendre la fin du retour arrière"
        s1.execute('commit')
        fil.join(30)
        assert not fil.is_alive()
        assert isinstance(boite.get('err'), psycopg.Error), boite
    finally:
        s1.close()
        s2.close()
    with admin() as c:
        assert objets(c) == (False, 0)
        assert orphelins(c) == 0
        assert c.execute('select count(*) from vault.secrets').fetchone()[0] == 0


def test_pdp_22_retour_arriere_transaction_explicite_resultat_affiche_en_dernier():
    with admin() as c:
        assert tous_ok(installer(c))
        texte = lire(SCRIPT_RETOUR)
        assert 'in access exclusive mode' in texte
        assert texte.index('in access exclusive mode') < texte.index('count(*)')  # verrou AVANT le comptage
        assert texte.index('\nbegin;') < texte.index('in access exclusive mode') < texte.index('drop table') < texte.index('\ncommit;')
        lignes = resultat_final(c, texte)  # ce que le SQL Editor affiche : la dernière instruction
        assert lignes and len(lignes) == 4 and all(e == 'OK' for _, e in lignes), lignes
        assert c.info.transaction_status == psycopg.pq.TransactionStatus.IDLE


# ---------- FACT-0-bis : script TEST, une seule transaction, refus des objets déjà présents autrement ----------
TABLE_CONFORME = """create table public.climpilot_pdp (user_id uuid not null primary key references auth.users(id) on delete cascade,
    client_id text not null, secret_id uuid not null, env text, company jsonb, updated_at timestamptz not null default now())"""


@pytest.mark.parametrize('prepa, motif', [
    ([TABLE_CONFORME, 'alter table public.climpilot_pdp owner to service_role'], 'climpilot_pdp'),
    (["create table public.climpilot_pdp (user_id uuid primary key, client_id text, secret_id uuid, env text, company jsonb, updated_at timestamptz)"],
     'climpilot_pdp'),
    ([TABLE_CONFORME, "create or replace function public.pdp_cred_delete(p_user uuid) returns void language plpgsql security definer "
      "set search_path to 'public', 'vault' as $f$ begin delete from public.climpilot_pdp where user_id = p_user; end $f$"], 'pdp_cred_delete'),
    ([TABLE_CONFORME, "create or replace function public.pdp_cred_get(p_user uuid) returns table(client_id text, client_secret text, env text) "
      "language sql security definer set search_path to 'public', 'vault' as $f$ select null::text, null::text, null::text $f$",
      'alter function public.pdp_cred_get(uuid) owner to service_role'], 'pdp_cred_get'),
])
def test_pdp_23_script_test_refuse_un_objet_deja_present_autrement_rien_modifie(prepa, motif):
    with admin() as c:
        poser_marqueur(c)
        for q in prepa:
            c.execute(q)
        photo = instantane(c)
        msg = stop(c, lire(SCRIPT_TEST), 'STOP.*déjà présent')
        assert motif in msg, msg
        assert instantane(c) == photo  # rien modifié : ni fonction créée, ni droit changé, ni corps remplacé


def test_pdp_24_script_test_meme_fonction_meme_proprietaire_deja_presente_accepte():
    """Une installation conforme (même propriétaire, même définition) n'est pas refusée : le script est rejouable."""
    with admin() as c:
        assert tous_ok(installer(c))
        assert tous_ok(resultat_final(c, lire(SCRIPT_TEST)))


def test_pdp_25_script_test_un_controle_en_echec_tout_est_annule_et_liste():
    """Table conforme déjà là, mais avec une 2e règle : le contrôle 6 échoue à la fin → STOP qui le nomme, rien n'est gardé
    (ni fonctions, ni droits, ni règle recréée)."""
    with admin() as c:
        poser_marqueur(c)
        c.execute(TABLE_CONFORME)
        c.execute('create policy autre on public.climpilot_pdp for update to authenticated using (true)')
        photo = instantane(c)
        msg = stop(c, lire(SCRIPT_TEST), 'STOP.*échec')
        assert '6' in msg and L_REGLE in msg, msg
        assert L_TABLE not in msg and L_SET not in msg, msg  # seuls les contrôles en échec sont listés
        assert instantane(c) == photo
        assert objets(c) == (True, 0)


def test_pdp_26_script_test_coffre_ouvert_a_l_appli_stop_rien_cree():
    with admin() as c:
        poser_marqueur(c)
        c.execute('grant select (id) on vault.secrets to authenticated')
        stop(c, lire(SCRIPT_TEST), "STOP : le coffre .*n'est pas fermé")  # refus dès le précontrôle, avant la transaction
        assert objets(c) == (False, 0)


def test_pdp_27_script_test_une_seule_transaction_resultat_affiche_en_dernier():
    texte = lire(SCRIPT_TEST)
    debut, fin = texte.index('\nbegin;'), texte.index('\ncommit;')
    for morceau in ('create table if not exists public.climpilot_pdp', 'CREATE OR REPLACE FUNCTION public.pdp_cred_set',
                    'grant execute on function public.pdp_cred_delete', REPERE_VERIF):
        assert debut < texte.index(morceau) < fin, morceau
    with admin() as c:
        lignes = installer(c)  # ce que le SQL Editor affiche : la dernière instruction, après le « commit »
        assert tous_ok(lignes), lignes
        assert [l for l, _ in lignes] == LIBELLES
        assert c.info.transaction_status == psycopg.pq.TransactionStatus.IDLE
