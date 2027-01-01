# AF1-B2, lot 4 (26/12/2026) — les trois scripts n° 9 que Gab colle dans le SQL Editor, joués sur PostgreSQL local, deux fois de suite.
# Même banc que test_emission_avec_fichiers.py (base neuve à chaque test).
import re
import psycopg, pytest
import test_emission_avec_fichiers as T
from test_emission_avec_fichiers import base_neuve, admin, cnx, ancien, complet, lignes, compteur, definitions, tables, payload, html, xml, SIGNATURE, A, RACINE  # noqa: F401

D = RACINE / 'tests' / 'supabase-test'
TEST, REEL, RETOUR = (D / n for n in ('9-emission-avec-fichiers-TEST.sql', '9-REEL-emission-avec-fichiers.sql', '9-emission-avec-fichiers-retour-arriere.sql'))
MARQUEUR = 'create table if not exists public.climpilot_marqueur_test (note text)'


def resultat_final(c, script):
    """joue un script entier, comme le SQL Editor ; rend les lignes de la dernière lecture"""
    cur, l = c.execute(script), None
    while True:
        if cur.description:
            l = cur.fetchall()
        if not cur.nextset():
            return l


def sans_la_fonction(c):
    """la base telle qu'elle est aujourd'hui, avec une facture dans le registre"""
    c.execute('drop function if exists ' + SIGNATURE)
    with cnx(A) as a:
        ancien(a)
    return definitions(c), tables(c), lignes(), compteur()


def presente(c):
    return c.execute('select to_regprocedure(%s)', (SIGNATURE,)).fetchone()[0] is not None


def nb(script):
    return int(re.search(r'-- VÉRIFICATIONS? : (\d+)', script.read_text()).group(1))


def test_la_migration_est_dans_les_deux_scripts_telle_quelle():
    m = T.MIGRATION.read_text()
    assert m in TEST.read_text() and m in REEL.read_text()


@pytest.mark.parametrize('script,marqueur', [(TEST, True), (REEL, False)], ids=['TEST', 'RÉEL'])
def test_script_joue_deux_fois_toutes_les_lignes_ok_puis_retour_arriere_deux_fois(script, marqueur):
    with admin() as c:
        avant = sans_la_fonction(c)
        if marqueur:
            c.execute(MARQUEUR)
            avant = (avant[0], tables(c), *avant[2:])
        for _ in range(2):
            r = resultat_final(c, script.read_text())
            assert len(r) == nb(script) and all(e == 'OK' for _, e in r), r
            assert presente(c) and (definitions(c), tables(c), lignes(), compteur()) == avant
        with cnx(A) as a:
            assert complet(a, payload('dv2'))[1]['doc']['num'].endswith('-002')
        l = lignes()
        for _ in range(2):
            r = resultat_final(c, RETOUR.read_text())
            assert len(r) == nb(RETOUR) and all(e == 'OK' for _, e in r), r
            assert not presente(c) and (definitions(c), tables(c)) == avant[:2] and lignes() == l and compteur() == 2
        with cnx(A) as a:
            assert ancien(a, payload('dv3'))[1]['doc']['num'].endswith('-003')


@pytest.mark.parametrize('script,marqueur', [(TEST, False), (REEL, True)], ids=['TEST collé dans le réel', 'RÉEL collé dans TEST'])
def test_mauvaise_base_stop_rien_ne_change(script, marqueur):
    with admin() as c:
        sans_la_fonction(c)
        if marqueur:
            c.execute(MARQUEUR)
        avant = (definitions(c), tables(c), lignes())
        with pytest.raises(psycopg.errors.RaiseException, match='STOP'):
            c.execute(script.read_text())
        assert not presente(c) and (definitions(c), tables(c), lignes()) == avant


def remplacer(c, nom, f):
    """change le code d'une fonction en ligne"""
    d = c.execute('select pg_get_functiondef(oid) from pg_proc where proname=%s', (nom,)).fetchone()[0]
    n = f(d)
    assert n != d, 'mise en place : rien n\'a changé'
    c.execute(n)


@pytest.mark.parametrize('nom,f', [
    ('cp_emettre_document', lambda d: d.replace('+ 1;', '+ 2;', 1)),
    ('cp_emettre_document', lambda d: d.replace("d.origine = 'emis' and ", '', 1)),
    ('cp_document_fichiers', lambda d: d.replace('< 50', '< 5')),
    # la ligne de l'empreinte contient « --xml-- » : ce n'est pas un commentaire, ce qui la suit doit être comparé
    ('cp_document_fichiers', lambda d: d.replace("|| coalesce(p_xml, '')", '')),
], ids=['numérotation', 'règle C1', 'taille du PDF', 'formule de l\'empreinte'])
def test_fonction_en_ligne_modifiee_stop(nom, f):
    with admin() as c:
        sans_la_fonction(c)
        remplacer(c, nom, f)
        avant = definitions(c)
        for script, marqueur in ((REEL, False), (RETOUR, False), (TEST, True)):
            if marqueur:
                c.execute(MARQUEUR)
            with pytest.raises(psycopg.errors.RaiseException, match='STOP : ' + nom):
                c.execute(script.read_text())
            assert not presente(c) and definitions(c) == avant


def test_commentaires_espaces_et_fins_de_ligne_ignores():
    """le réel et TEST diffèrent du dépôt par leurs commentaires : ce n'est pas une raison de s'arrêter"""
    with admin() as c:
        sans_la_fonction(c)
        for nom in ('cp_emettre_document', 'cp_document_fichiers'):
            remplacer(c, nom, lambda d: re.sub(r'(?m)^\s*-- .*\n', '', d).replace('begin\n', '  begin   -- autre commentaire, avec un ; et une \'\n\n', 1).replace('\n', '\r\n'))
        r = resultat_final(c, REEL.read_text())
        assert all(e == 'OK' for _, e in r), r
        r = resultat_final(c, RETOUR.read_text())
        assert all(e == 'OK' for _, e in r), r


def test_les_controles_savent_dire_a_revoir():
    verif = 'select controle, etat' + REEL.read_text().split('select controle, etat', 1)[1]
    with admin() as c:
        def rates():
            return [k.split(' : ')[0] + ' : ' + k.split(' : ')[1][:12] for k, e in resultat_final(c, verif) if e != 'OK']
        assert rates() == []
        for casse, remise in (
            (f'grant execute on function {SIGNATURE} to anon', f'revoke execute on function {SIGNATURE} from anon'),
            (f'grant execute on function {SIGNATURE} to public', f'revoke execute on function {SIGNATURE} from public'),
            (f'grant execute on function {SIGNATURE} to service_role', f'revoke execute on function {SIGNATURE} from service_role'),
        ):
            c.execute(casse)
            assert rates() == ['cp_emettre_document_complet : fermée à ano'], casse
            c.execute(remise)
        c.execute('grant update on public.climpilot_documents to authenticated')
        assert [x.split(' : ')[0] for x in rates()] == ['registre et compteur des factures']
        c.execute('revoke update on public.climpilot_documents from authenticated')
        assert rates() == []
        c.execute('drop function ' + SIGNATURE)
        assert len(rates()) == 5
        r = dict(resultat_final(c, RETOUR.read_text()))
        c.execute(T.MIGRATION.read_text())
        verif_retour = 'select controle, etat' + RETOUR.read_text().split('select controle, etat', 1)[1]
        assert all(e == 'OK' for e in r.values()) and [e for _, e in resultat_final(c, verif_retour)] == ['À REVOIR', 'OK', 'OK']
