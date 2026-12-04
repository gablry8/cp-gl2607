-- =====================================================================
-- ClimPilot — FACT-0 : LECTURE SEULE sur le projet RÉEL : connexion à la plateforme de facturation (table climpilot_pdp,
-- fonctions pdp_cred_set, pdp_cred_get, pdp_cred_delete). Préparé le 18/11/2026 (docs/MISSION-FACT.md § 5.3), complété le
-- 04/12/2026 (FACT-0-bis).
-- Où : supabase.com › projet RÉEL (pas ClimPilot-TEST) › SQL Editor › nouvelle requête › coller TOUT › Run.
-- Ce qu'il fait : RIEN n'est modifié, aucune donnée n'est lue (ni ligne de la table, ni coffre) : il relit seulement la
-- structure, les règles et les droits, et les compare au relevé du 18/11/2026 (le même que celui du script TEST).
-- Tout le script est dans UNE transaction en lecture seule (begin read only … commit), ouverte dès la 1re ligne : une
-- écriture serait refusée par la base elle-même. Le tableau s'affiche en dernier, après le commit (il ne fait que relire le
-- résultat rangé le temps de la session dans le réglage climpilot.pdp_controles).
-- Attendu : 15 lignes (les mêmes contrôles que tests/supabase-test/8-pdp-TEST.sql) : 14 « OK » et le n° 8 « À REVOIR ».
-- Le n° 8 est un écart CONNU (décision de Gab du 04/12/2026 : TEST plus strict que le réel ; l'appli connectée garde ici
-- des droits inutiles sur la table, à retirer avec FACT-A). Une autre ligne « À REVOIR », ou un message STOP : n'insiste
-- pas, note ce qui est affiché et transmets-le. Si l'éditeur dit ensuite « current transaction is aborted » : colle
-- « rollback; » seul › Run.
-- =====================================================================
begin read only;
do $$ begin
  if to_regclass('public.climpilot_marqueur_test') is not null then
    raise exception 'STOP : marqueur climpilot_marqueur_test présent = projet de TEST. Ce script est pour le projet RÉEL (sur le test : 8-pdp-TEST.sql). Rien n''a été lu ni modifié.';
  end if;
  if to_regclass('public.climpilot_documents') is null then
    raise exception 'STOP : registre des factures (1.10) absent : ce n''est pas la base ClimPilot attendue. Rien n''a été lu ni modifié.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- VÉRIFICATIONS, dans la transaction en lecture seule : rangées le temps de la session (réglage climpilot.pdp_controles).
-- ---------------------------------------------------------------------
select set_config('climpilot.pdp_controles', (select json_agg(r order by r.n)::text from (
-- VÉRIFICATIONS : 15 lignes attendues, TOUTES « OK »
select 1 as n, 'coffre (Vault) : présent, utilisable par le propriétaire des fonctions (postgres), fermé à anon et authenticated' as controle,
  case when to_regclass('vault.secrets') is not null and to_regclass('vault.decrypted_secrets') is not null
        and coalesce(has_schema_privilege('postgres', to_regnamespace('vault'), 'USAGE')
                 and has_function_privilege('postgres', to_regprocedure('vault.create_secret(text,text,text,uuid)'), 'EXECUTE')
                 and has_function_privilege('postgres', to_regprocedure('vault.update_secret(uuid,text,text,text,uuid)'), 'EXECUTE')
                 and has_table_privilege('postgres', to_regclass('vault.secrets'), 'DELETE'), false)
        and coalesce((select count(*) = 3 and bool_and(has_column_privilege('postgres', a.attrelid, a.attnum, 'SELECT')) from pg_attribute a
                      where not a.attisdropped and (a.attrelid, a.attname) in ((to_regclass('vault.secrets')::oid, 'id'::name),
                            (to_regclass('vault.decrypted_secrets')::oid, 'id'::name), (to_regclass('vault.decrypted_secrets')::oid, 'decrypted_secret'::name))), false)
        and not exists (select 1 from unnest(array['anon', 'authenticated']) r, unnest(array[to_regclass('vault.secrets'), to_regclass('vault.decrypted_secrets')]) t,
                               unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']
                                      || case when current_setting('server_version_num')::int >= 170000 then array['MAINTAIN'] else array[]::text[] end) p
                        where coalesce(has_table_privilege(r, t, p), true))
        and not exists (select 1 from unnest(array['anon', 'authenticated']) r, unnest(array[to_regclass('vault.secrets'), to_regclass('vault.decrypted_secrets')]) t,
                               unnest(array['SELECT', 'INSERT', 'UPDATE', 'REFERENCES']) p
                        where coalesce(has_any_column_privilege(r, t, p), true))
       then 'OK' else 'À REVOIR' end as etat
union all select 2, 'table climpilot_pdp présente',
  case when to_regclass('public.climpilot_pdp') is not null then 'OK' else 'À REVOIR' end
union all select 3, 'climpilot_pdp : colonnes conformes au réel',
  case when (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end
                               || coalesce(' default ' || pg_get_expr(d.adbin, d.adrelid), ''), ', ' order by a.attnum)
             from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
             where a.attrelid = to_regclass('public.climpilot_pdp') and a.attnum > 0 and not a.attisdropped)
            = 'user_id uuid not null, client_id text not null, secret_id uuid not null, env text, company jsonb, updated_at timestamp with time zone not null default now()'
       then 'OK' else 'À REVOIR' end
union all select 4, 'climpilot_pdp : clé user_id, liée au compte (effacée avec lui)',
  case when (select string_agg(pg_get_constraintdef(k.oid), ' | ' order by k.contype desc) from pg_constraint k where k.conrelid = to_regclass('public.climpilot_pdp'))
            = 'PRIMARY KEY (user_id) | FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE'
       then 'OK' else 'À REVOIR' end
union all select 5, 'climpilot_pdp : protection par compte activée',
  case when coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.climpilot_pdp')), false) then 'OK' else 'À REVOIR' end
union all select 6, 'climpilot_pdp : une seule règle, chacun lit sa propre ligne (authenticated)',
  case when (select count(*) = 1 and coalesce(bool_and(pp.policyname = 'pdp lecture proprio' and pp.cmd = 'SELECT' and pp.roles = array['authenticated']::name[]
                                                  and pp.permissive = 'PERMISSIVE' and pp.qual = '(auth.uid() = user_id)' and pp.with_check is null), false)
             from pg_policies pp where pp.schemaname = 'public' and pp.tablename = 'climpilot_pdp')
            and to_regclass('public.climpilot_pdp') is not null
       then 'OK' else 'À REVOIR' end
union all select 7, 'climpilot_pdp : aucun droit, même sur une colonne, pour le visiteur non connecté (anon) ni pour public',
  case when to_regclass('public.climpilot_pdp') is not null
        and not exists (select 1 from unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']
                                             || case when current_setting('server_version_num')::int >= 170000 then array['MAINTAIN'] else array[]::text[] end) p
                        where has_table_privilege('anon', to_regclass('public.climpilot_pdp'), p))
        and not exists (select 1 from unnest(array['SELECT', 'INSERT', 'UPDATE', 'REFERENCES']) p
                        where has_any_column_privilege('anon', to_regclass('public.climpilot_pdp'), p))
        and not exists (select 1 from pg_class c, aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
                        where c.oid = to_regclass('public.climpilot_pdp') and a.grantee = 0)
        and not exists (select 1 from pg_attribute t, aclexplode(t.attacl) a
                        where t.attrelid = to_regclass('public.climpilot_pdp') and a.grantee = 0)
       then 'OK' else 'À REVOIR' end
union all select 8, 'climpilot_pdp : appli connectée (authenticated) en lecture seule, aucun autre droit, même sur une colonne',
  case when coalesce(has_table_privilege('authenticated', to_regclass('public.climpilot_pdp'), 'SELECT'), false)
        and not exists (select 1 from unnest(array['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']
                                             || case when current_setting('server_version_num')::int >= 170000 then array['MAINTAIN'] else array[]::text[] end) p
                        where coalesce(has_table_privilege('authenticated', to_regclass('public.climpilot_pdp'), p), true))
        and not exists (select 1 from unnest(array['INSERT', 'UPDATE', 'REFERENCES']) p
                        where coalesce(has_any_column_privilege('authenticated', to_regclass('public.climpilot_pdp'), p), true))
       then 'OK' else 'À REVOIR' end
union all select 9, 'climpilot_pdp : service_role lit et écrit',
  case when to_regclass('public.climpilot_pdp') is not null
        and not exists (select 1 from unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) p
                        where not has_table_privilege('service_role', to_regclass('public.climpilot_pdp'), p))
       then 'OK' else 'À REVOIR' end
union all select 10, 'pdp_cred_set : présente, copie conforme du réel',
  case when md5(pg_get_functiondef(to_regprocedure('public.pdp_cred_set(uuid,text,text,text,jsonb)'))) = 'c4dc578e2bf2718bb8fe3a7d022b83b9' then 'OK' else 'À REVOIR' end
union all select 11, 'pdp_cred_get : présente, copie conforme du réel',
  case when md5(pg_get_functiondef(to_regprocedure('public.pdp_cred_get(uuid)'))) = '7e4e584bd684d85af7c5fe26bec0c47d' then 'OK' else 'À REVOIR' end
union all select 12, 'pdp_cred_delete : présente, copie conforme du réel',
  case when md5(pg_get_functiondef(to_regprocedure('public.pdp_cred_delete(uuid)'))) = 'e3a97fd402cf201dc24398a732d57c03' then 'OK' else 'À REVOIR' end
union all select 13, 'table et trois fonctions : propriétaire postgres',
  case when (select count(*) = 3 and bool_and(pg_get_userbyid(f.proowner) = 'postgres') from pg_proc f
             where f.oid in (to_regprocedure('public.pdp_cred_set(uuid,text,text,text,jsonb)'), to_regprocedure('public.pdp_cred_get(uuid)'), to_regprocedure('public.pdp_cred_delete(uuid)')))
        and coalesce((select pg_get_userbyid(c.relowner) = 'postgres' from pg_class c where c.oid = to_regclass('public.climpilot_pdp')), false)
       then 'OK' else 'À REVOIR' end
union all select 14, 'trois fonctions : exécutables seulement par leur propriétaire et service_role (aucun autre rôle, ni public)',
  case when (select count(*) = 3 and bool_and(not has_function_privilege('anon', f.oid, 'EXECUTE') and not has_function_privilege('authenticated', f.oid, 'EXECUTE')
                                              and not exists (select 1 from aclexplode(coalesce(f.proacl, acldefault('f', f.proowner))) a
                                                              where a.privilege_type = 'EXECUTE' and a.grantee <> f.proowner
                                                                and not (a.grantee <> 0 and pg_get_userbyid(a.grantee) = 'service_role')))
             from pg_proc f
             where f.oid in (to_regprocedure('public.pdp_cred_set(uuid,text,text,text,jsonb)'), to_regprocedure('public.pdp_cred_get(uuid)'), to_regprocedure('public.pdp_cred_delete(uuid)')))
       then 'OK' else 'À REVOIR' end
union all select 15, 'trois fonctions : exécutables par service_role',
  case when (select count(*) = 3 and bool_and(has_function_privilege('service_role', f.oid, 'EXECUTE')) from pg_proc f
             where f.oid in (to_regprocedure('public.pdp_cred_set(uuid,text,text,text,jsonb)'), to_regprocedure('public.pdp_cred_get(uuid)'), to_regprocedure('public.pdp_cred_delete(uuid)')))
       then 'OK' else 'À REVOIR' end
order by n
-- FIN DES VÉRIFICATIONS
) r), false);
commit;

-- Tableau des 15 vérifications (après le commit : c'est la dernière instruction, celle que le SQL Editor affiche).
select r.n, r.controle, r.etat
from json_to_recordset(current_setting('climpilot.pdp_controles')::json) as r(n int, controle text, etat text)
order by r.n;
