-- =====================================================================
-- ClimPilot — AF1-B2 : RETOUR ARRIÈRE de la migration 20261226120000_emission_avec_fichiers.sql (une fonction)
-- Préparé le 26/12/2026. À coller dans le SQL Editor du projet concerné (TEST d'abord ; RÉEL seulement si la
-- fonction doit être retirée), nouvelle requête, Run.
--
-- Ce qu'il fait : retire la fonction public.cp_emettre_document_complet. L'appli reprend d'elle-même l'ancien chemin
-- en deux appels (numéro, puis PDF), avec son alerte.
-- Ce qu'il ne touche pas : cp_emettre_document, cp_document_fichiers, les factures, leurs PDF, les numéros. Aucune donnée.
-- Rejouable : collé deux fois, la 2e fois ne change rien.
-- =====================================================================
do $$ begin
  if to_regclass('public.climpilot_documents') is null or to_regclass('public.climpilot_seq') is null
     or to_regprocedure('public.cp_emettre_document(uuid,text,text,date,jsonb,int,text)') is null
     or to_regprocedure('public.cp_document_fichiers(uuid,text,text)') is null then
    raise exception 'STOP : registre des factures, cp_emettre_document ou cp_document_fichiers absent : ce n''est pas la base ClimPilot attendue. Rien n''a été modifié.';
  end if;
  -- les deux fonctions existantes doivent être celles du dépôt (comparées sans leurs commentaires ni leurs espaces :
  -- le réel et TEST diffèrent par leurs commentaires). La nouvelle fonction les appelle : si elles ont changé, on s'arrête.
  if (select md5(regexp_replace(regexp_replace(prosrc, '(^|\s)--[^\n]*', '', 'g'), '\s+', '', 'g')) from pg_proc where oid = to_regprocedure('public.cp_emettre_document(uuid,text,text,date,jsonb,int,text)'))
     is distinct from 'b26b47948b79ab149bb74cb85e5dc1bd' then
    raise exception 'STOP : cp_emettre_document n''est pas la version attendue (C1, 21/10/2026). Rien n''a été modifié : note ce message.';
  end if;
  if (select md5(regexp_replace(regexp_replace(prosrc, '(^|\s)--[^\n]*', '', 'g'), '\s+', '', 'g')) from pg_proc where oid = to_regprocedure('public.cp_document_fichiers(uuid,text,text)'))
     is distinct from '97fc67bc72132ef116a4c035e505748c' then
    raise exception 'STOP : cp_document_fichiers n''est pas la version attendue (1.10). Rien n''a été modifié : note ce message.';
  end if;
end $$;

drop function if exists public.cp_emettre_document_complet(uuid,text,text,date,jsonb,int,text,text,text,text);

-- VÉRIFICATION : 3 lignes « OK » attendues
select controle, etat from (
  select 1 as o, 'cp_emettre_document_complet : retirée' as controle,
    case when to_regprocedure('public.cp_emettre_document_complet(uuid,text,text,date,jsonb,int,text,text,text,text)') is null then 'OK' else 'À REVOIR' end as etat
  union all select 2, 'cp_emettre_document : inchangée (empreinte b26b4794…), appelable par ton compte, pas par anon',
    case when (select md5(regexp_replace(regexp_replace(prosrc, '(^|\s)--[^\n]*', '', 'g'), '\s+', '', 'g')) from pg_proc where oid = to_regprocedure('public.cp_emettre_document(uuid,text,text,date,jsonb,int,text)'))
              = 'b26b47948b79ab149bb74cb85e5dc1bd'
          and has_function_privilege('authenticated', to_regprocedure('public.cp_emettre_document(uuid,text,text,date,jsonb,int,text)'), 'execute')
          and not has_function_privilege('anon', to_regprocedure('public.cp_emettre_document(uuid,text,text,date,jsonb,int,text)'), 'execute') then 'OK' else 'À REVOIR' end
  union all select 3, 'cp_document_fichiers : inchangée (empreinte 97fc67bc…), appelable par ton compte, pas par anon',
    case when (select md5(regexp_replace(regexp_replace(prosrc, '(^|\s)--[^\n]*', '', 'g'), '\s+', '', 'g')) from pg_proc where oid = to_regprocedure('public.cp_document_fichiers(uuid,text,text)'))
              = '97fc67bc72132ef116a4c035e505748c'
          and has_function_privilege('authenticated', to_regprocedure('public.cp_document_fichiers(uuid,text,text)'), 'execute')
          and not has_function_privilege('anon', to_regprocedure('public.cp_document_fichiers(uuid,text,text)'), 'execute') then 'OK' else 'À REVOIR' end
) v order by o;
