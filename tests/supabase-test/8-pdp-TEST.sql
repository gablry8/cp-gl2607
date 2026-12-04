-- =====================================================================
-- ClimPilot — FACT-0 : connexion à la plateforme de facturation (table climpilot_pdp + fonctions pdp_cred_set,
-- pdp_cred_get, pdp_cred_delete) : à installer sur « ClimPilot-TEST » UNIQUEMENT.
-- Préparé le 18/11/2026 (mission FACT-0, docs/MISSION-FACT.md § 2.1 et § 5.3) ; complété le 04/12/2026 (FACT-0-bis, relecture).
-- À coller dans : supabase.com › projet ClimPilot-TEST › SQL Editor › nouvelle requête › coller TOUT › Run
--
-- VERROU : le script ne fait rien tant que la table-marqueur public.climpilot_marqueur_test n'existe pas.
-- Ce marqueur n'existe que sur le projet de TEST (créé une fois, voir tests/supabase-test/4-une-facture-par-source-TEST.sql).
-- Le projet RÉEL n'a jamais ce marqueur : collé par erreur dans le réel, ce script s'arrête sans rien modifier.
--
-- Pourquoi : la fonction serveur superpdp range la connexion à la plateforme dans la table climpilot_pdp et la valeur
-- secrète dans le coffre de Supabase (Vault), par ces trois fonctions. Le réel les a ; le projet TEST ne les a pas
-- (le script 1 ne les reprend pas) : déployer superpdp sur TEST sans ce script ne suffirait pas.
-- Contenu : 1) verrous (rien n'est modifié s'ils refusent) : marqueur, base ClimPilot, rôle postgres, coffre présent,
--              utilisable par postgres et fermé à anon et authenticated ; table ou fonction déjà présente avec un autre
--              propriétaire ou une autre définition → STOP ;
--           2) UNE SEULE transaction (begin … commit) : la table (créée si absente), sa protection par compte et ses droits
--              (l'appli connectée n'y garde que la lecture : décision de Gab du 04/12/2026, TEST plus strict que le réel) ;
--              les trois fonctions, copie conforme du réel (relu en lecture seule le 18/11/2026 ; identiques à
--              supabase/schema.sql), exécutables par leur propriétaire et service_role seulement ; les 15 vérifications :
--              si une seule n'est pas « OK », TOUT est annulé et le message STOP donne les contrôles en échec ;
--           3) le tableau des 15 vérifications, affiché en dernier (le SQL Editor n'affiche que la dernière instruction).
-- Aucune donnée n'est écrite, aucune valeur n'est posée ni lue dans le coffre. Rejouable : collé deux fois, la 2e fois
-- ne change rien (une connexion déjà enregistrée reste en place).
-- Attendu : 15 lignes, TOUTES « OK ». Un message STOP : rien n'a été modifié ; n'insiste pas, note ce qui est affiché.
-- Si l'éditeur dit ensuite « current transaction is aborted » : colle « rollback; » seul › Run, puis continue.
-- Retour arrière : tests/supabase-test/8-pdp-retour-arriere.sql. Sur le RÉEL : rien à installer ; lecture seule :
-- tests/supabase-test/8-REEL-pdp-lecture.sql.
-- =====================================================================
do $$
declare ko text := '';
begin
  if to_regclass('public.climpilot_marqueur_test') is null then
    raise exception 'STOP : pas de marqueur climpilot_marqueur_test. Ce n''est PAS le projet de test (ou le marqueur n''est pas encore créé). Rien n''a été modifié.';
  end if;
  if to_regclass('public.climpilot_documents') is null then
    raise exception 'STOP : registre des factures (1.10) absent : ce n''est pas la base ClimPilot attendue. Rien n''a été modifié.';
  end if;
  if current_user <> 'postgres' then
    raise exception 'STOP : à exécuter avec le rôle postgres (celui du SQL Editor, propriétaire de ces fonctions sur le réel) ; rôle actuel : %. Rien n''a été modifié.', current_user;
  end if;
  if to_regnamespace('vault') is null
     or to_regprocedure('vault.create_secret(text,text,text,uuid)') is null
     or to_regprocedure('vault.update_secret(uuid,text,text,text,uuid)') is null
     or to_regclass('vault.secrets') is null or to_regclass('vault.decrypted_secrets') is null then
    raise exception 'STOP : coffre de Supabase (Vault) absent ou incomplet sur ce projet (Database › Extensions › supabase_vault). Rien n''a été modifié.';
  end if;
  -- droits dont les trois fonctions se servent vraiment (elles tournent avec les droits de postgres) : le schéma, les deux
  -- fonctions du coffre, la lecture de vault.secrets.id et l'effacement (delete … where id = …), la lecture de id et de
  -- decrypted_secret dans vault.decrypted_secrets
  if not (has_schema_privilege('vault', 'USAGE')
          and has_function_privilege('vault.create_secret(text,text,text,uuid)', 'EXECUTE')
          and has_function_privilege('vault.update_secret(uuid,text,text,text,uuid)', 'EXECUTE')
          and has_table_privilege('vault.secrets', 'DELETE')
          and coalesce((select count(*) = 3 and bool_and(has_column_privilege(a.attrelid, a.attnum, 'SELECT')) from pg_attribute a
                        where not a.attisdropped and (a.attrelid, a.attname) in (('vault.secrets'::regclass::oid, 'id'::name),
                              ('vault.decrypted_secrets'::regclass::oid, 'id'::name), ('vault.decrypted_secrets'::regclass::oid, 'decrypted_secret'::name))), false)) then
    raise exception 'STOP : le rôle postgres ne peut pas se servir du coffre (Vault) sur ce projet. Rien n''a été modifié.';
  end if;
  if exists (select 1 from unnest(array['anon', 'authenticated']) r, unnest(array['vault.secrets'::regclass, 'vault.decrypted_secrets'::regclass]) t,
                    unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']
                           || case when current_setting('server_version_num')::int >= 170000 then array['MAINTAIN'] else array[]::text[] end) p
             where has_table_privilege(r, t, p))
     or exists (select 1 from unnest(array['anon', 'authenticated']) r, unnest(array['vault.secrets'::regclass, 'vault.decrypted_secrets'::regclass]) t,
                       unnest(array['SELECT', 'INSERT', 'UPDATE', 'REFERENCES']) p
                where has_any_column_privilege(r, t, p)) then
    raise exception 'STOP : le coffre (Vault) n''est pas fermé à anon et authenticated sur ce projet. Rien n''a été modifié.';
  end if;
  -- objets déjà présents : acceptés seulement s'ils sont exactement ceux du réel (même propriétaire, même définition)
  if to_regclass('public.climpilot_pdp') is not null
     and ((select pg_get_userbyid(c.relowner) from pg_class c where c.oid = to_regclass('public.climpilot_pdp')) <> 'postgres'
          or (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end
                                || coalesce(' default ' || pg_get_expr(d.adbin, d.adrelid), ''), ', ' order by a.attnum)
              from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
              where a.attrelid = to_regclass('public.climpilot_pdp') and a.attnum > 0 and not a.attisdropped)
             is distinct from 'user_id uuid not null, client_id text not null, secret_id uuid not null, env text, company jsonb, updated_at timestamp with time zone not null default now()'
          or (select string_agg(pg_get_constraintdef(k.oid), ' | ' order by k.contype desc) from pg_constraint k where k.conrelid = to_regclass('public.climpilot_pdp'))
             is distinct from 'PRIMARY KEY (user_id) | FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE') then
    ko := ko || ' table climpilot_pdp ;';
  end if;
  select ko || coalesce(string_agg(' fonction ' || f.nom || ' ;', '' order by f.nom), '') into ko
  from (values ('pdp_cred_set', 'public.pdp_cred_set(uuid,text,text,text,jsonb)', 'c4dc578e2bf2718bb8fe3a7d022b83b9'),
               ('pdp_cred_get', 'public.pdp_cred_get(uuid)', '7e4e584bd684d85af7c5fe26bec0c47d'),
               ('pdp_cred_delete', 'public.pdp_cred_delete(uuid)', 'e3a97fd402cf201dc24398a732d57c03')) f(nom, sig, empreinte)
  join pg_proc p on p.oid = to_regprocedure(f.sig)
  where pg_get_userbyid(p.proowner) <> 'postgres' or md5(pg_get_functiondef(p.oid)) <> f.empreinte;
  if ko <> '' then
    raise exception 'STOP : déjà présent(s) sur ce projet avec un autre propriétaire ou une autre définition :% à regarder avant tout (transmets ce message). Rien n''a été modifié.', ko;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- À PARTIR D'ICI, UNE SEULE TRANSACTION : tout est gardé, ou rien.
-- ---------------------------------------------------------------------
begin;

-- ---------------------------------------------------------------------
-- 2) TABLE climpilot_pdp (relevé du réel du 18/11/2026 : colonnes, clé, lien au compte, protection par compte, droits)
-- ---------------------------------------------------------------------
create table if not exists public.climpilot_pdp (
  user_id uuid not null primary key references auth.users(id) on delete cascade,
  client_id text not null,
  secret_id uuid not null,
  env text,
  company jsonb,
  updated_at timestamptz not null default now()
);
alter table public.climpilot_pdp enable row level security;
drop policy if exists "pdp lecture proprio" on public.climpilot_pdp;
create policy "pdp lecture proprio" on public.climpilot_pdp for select to authenticated using (auth.uid() = user_id);
-- Droits : rien pour public ni pour le visiteur non connecté ; l'appli connectée lit sa propre ligne (règle ci-dessus) et
-- n'a AUCUN autre droit, même sur une colonne (décision de Gab du 04/12/2026 : sur ce point, TEST est plus strict que le
-- réel, qui lui laisse aussi REFERENCES, TRIGGER et MAINTAIN ; alignement du réel : FACT-A) ; l'écriture passe par les
-- fonctions ci-dessous, appelées par la fonction serveur. « revoke all » retire aussi les droits posés colonne par colonne.
revoke all on table public.climpilot_pdp from public, anon, authenticated;
grant select on table public.climpilot_pdp to authenticated;
grant all on table public.climpilot_pdp to service_role;

-- ---------------------------------------------------------------------
-- 3) FONCTIONS (copie conforme du réel : texte de pg_get_functiondef relevé le 18/11/2026)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.pdp_cred_set(p_user uuid, p_client_id text, p_secret text, p_env text, p_company jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault'
AS $function$
declare v_old uuid; v_new uuid;
begin
  select secret_id into v_old from public.climpilot_pdp where user_id = p_user;
  if v_old is not null then
    perform vault.update_secret(v_old, p_secret, 'superpdp_' || p_user::text, 'Super PDP client_secret ClimPilot');
    v_new := v_old;
  else
    v_new := vault.create_secret(p_secret, 'superpdp_' || p_user::text || '_' || extract(epoch from now())::bigint, 'Super PDP client_secret ClimPilot');
  end if;
  insert into public.climpilot_pdp(user_id, client_id, secret_id, env, company, updated_at)
  values (p_user, p_client_id, v_new, p_env, p_company, now())
  on conflict (user_id) do update set client_id = excluded.client_id, secret_id = excluded.secret_id, env = excluded.env, company = excluded.company, updated_at = now();
end $function$
;

CREATE OR REPLACE FUNCTION public.pdp_cred_get(p_user uuid)
 RETURNS TABLE(client_id text, client_secret text, env text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault'
AS $function$
  select p.client_id, s.decrypted_secret, p.env
  from public.climpilot_pdp p join vault.decrypted_secrets s on s.id = p.secret_id
  where p.user_id = p_user;
$function$
;

CREATE OR REPLACE FUNCTION public.pdp_cred_delete(p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault'
AS $function$
declare v_old uuid;
begin
  select secret_id into v_old from public.climpilot_pdp where user_id = p_user;
  delete from public.climpilot_pdp where user_id = p_user;
  if v_old is not null then delete from vault.secrets where id = v_old; end if;
end $function$
;

-- Exécution : leur propriétaire et service_role seulement (la fonction serveur superpdp) ; rien pour public, anon,
-- authenticated (comme le réel). Un droit donné à un autre rôle : contrôle 14 « À REVOIR », tout est annulé.
revoke all on function public.pdp_cred_set(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.pdp_cred_get(uuid) from public, anon, authenticated;
revoke all on function public.pdp_cred_delete(uuid) from public, anon, authenticated;
grant execute on function public.pdp_cred_set(uuid, text, text, text, jsonb) to service_role;
grant execute on function public.pdp_cred_get(uuid) to service_role;
grant execute on function public.pdp_cred_delete(uuid) to service_role;

-- ---------------------------------------------------------------------
-- VÉRIFICATIONS, dans la transaction : rangées le temps de la session (réglage climpilot.pdp_controles), puis contrôlées.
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
do $$
declare ko text; nb int;
begin
  select count(*), string_agg(r.n || ' (' || r.controle || ')', ' ; ' order by r.n) filter (where r.etat is distinct from 'OK')
    into nb, ko
  from json_to_recordset(current_setting('climpilot.pdp_controles')::json) as r(n int, controle text, etat text);
  if nb <> 15 or ko is not null then
    raise exception 'STOP : contrôle(s) en échec : %. TOUT est annulé : rien n''a été modifié. Transmets ce message.', coalesce(ko, nb || ' contrôles au lieu de 15');
  end if;
end $$;
commit;

-- Tableau des 15 vérifications (après le commit : c'est la dernière instruction, celle que le SQL Editor affiche).
select r.n, r.controle, r.etat
from json_to_recordset(current_setting('climpilot.pdp_controles')::json) as r(n int, controle text, etat text)
order by r.n;
