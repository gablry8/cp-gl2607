-- ============================================================
-- ClimPilot — AF1-B2 (26/12/2026) : LE NUMÉRO, LA FACTURE, SON PDF ET SON XML DANS LA MÊME OPÉRATION
--
-- Constat (C-N2, dossier docs/MISSION-AF1B.md § 2.1) : l'appli émettait en deux appels. cp_emettre_document donnait le
-- numéro, puis cp_document_fichiers rangeait le PDF (HTML) et le XML. Un appareil perdu, cassé ou vidé entre les deux
-- laissait au serveur une facture numérotée sans son PDF d'origine.
--
-- Ce que fait cette migration (rejouable : create or replace) : UNE fonction de plus, cp_emettre_document_complet(…).
--   1. Contrôle des fichiers AVANT tout : p_marqueur est le numéro provisoire de l'appli (PROVISOIRE- + 8 lettres ou chiffres)
--      et figure dans le HTML ; HTML d'au moins 50 caractères ; HTML et XML de moins de 600 000 caractères chacun.
--      Sinon : erreur CPF01, rien n'est écrit, aucun numéro n'est consommé.
--   2. Appel de cp_emettre_document TELLE QUELLE (version, date, demande rejouée, une facture par source, numérotation).
--      Ses règles ne sont pas recopiées ici. auth.uid() reste celui de l'appelant.
--   3. Facture neuve : dans la même transaction, cp_document_fichiers range le HTML et le XML, le marqueur remplacé par le
--      numéro. Si cette écriture échoue, la facture et le numéro sont annulés avec elle.
--   4. Demande déjà servie : fichiers présents → rendus tels quels (html, xml) ; fichiers absents et même contenu → complétés ;
--      contenu différent → rien n'est écrit, l'appli prévient comme aujourd'hui.
--   5. Refus (ok:false, une facture par source) : rendu tel quel, rien n'est écrit.
--   6. Exécution pour authenticated seulement.
-- Aucune fonction, table ou donnée existante ne change : l'ancien chemin en deux appels reste entier (ancienne appli, repli).
-- L'appli marche avant ET après cette migration.
-- Retour arrière : tests/supabase-test/9-emission-avec-fichiers-retour-arriere.sql (retire la fonction).
-- Tests : tests/sql/test_emission_avec_fichiers.py. À appliquer sur ClimPilot-TEST d'abord
-- (tests/supabase-test/9-emission-avec-fichiers-TEST.sql), puis sur le réel (9-REEL-…) : gestes de Gabriel.
-- ============================================================

create or replace function public.cp_emettre_document_complet(
  p_request_id uuid, p_serie text, p_type text, p_date date, p_payload jsonb,
  p_min_numero int, p_client_version text, p_marqueur text, p_html text, p_xml text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_r jsonb;
  v_doc public.climpilot_documents;
begin
  if v_uid is null then raise exception 'non connecté' using errcode = '28000'; end if;
  if p_marqueur is null or p_marqueur !~ '^PROVISOIRE-[A-Z0-9]{8}$' then
    raise exception 'Fichiers refusés : numéro provisoire mal formé.' using errcode = 'CPF01';
  end if;
  if p_html is null or length(p_html) < 50 or strpos(p_html, p_marqueur) = 0 then
    raise exception 'Fichiers refusés : PDF (HTML) manquant ou sans son numéro provisoire.' using errcode = 'CPF01';
  end if;
  if length(p_html) >= 600000 or length(coalesce(p_xml, '')) >= 600000 then
    raise exception 'Fichiers refusés : PDF ou XML trop gros (600 000 caractères au plus).' using errcode = 'CPF01';
  end if;

  v_r := public.cp_emettre_document(p_request_id, p_serie, p_type, p_date, p_payload, p_min_numero, p_client_version);
  if (v_r->>'ok')::boolean is not true then return v_r; end if;

  select * into v_doc from public.climpilot_documents where user_id = v_uid and request_id = p_request_id for update;
  if not found then raise exception 'document introuvable après son émission'; end if;
  if v_doc.fichiers_hash is not null then
    return v_r || jsonb_build_object('doc', public.cp_doc_json(v_doc), 'html', v_doc.html, 'xml', v_doc.xml);
  end if;
  -- demande déjà servie avec un autre contenu (document modifié depuis) : on ne range pas le PDF d'un autre contenu
  if (v_r->>'deja')::boolean and v_doc.payload_hash is distinct from encode(sha256(convert_to(p_payload::text, 'UTF8')), 'hex') then
    return v_r;
  end if;
  perform public.cp_document_fichiers(v_doc.id, replace(p_html, p_marqueur, v_doc.num), replace(p_xml, p_marqueur, v_doc.num));
  select * into v_doc from public.climpilot_documents where id = v_doc.id;
  return v_r || jsonb_build_object('doc', public.cp_doc_json(v_doc));
end $$;

comment on function public.cp_emettre_document_complet(uuid, text, text, date, jsonb, int, text, text, text, text) is
  'AF1-B2 (26/12/2026) : cp_emettre_document + cp_document_fichiers dans la même transaction ; le numéro provisoire est remplacé par le vrai ; erreur sur les fichiers = ni facture, ni numéro.';
revoke all on function public.cp_emettre_document_complet(uuid, text, text, date, jsonb, int, text, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.cp_emettre_document_complet(uuid, text, text, date, jsonb, int, text, text, text, text) to authenticated;
