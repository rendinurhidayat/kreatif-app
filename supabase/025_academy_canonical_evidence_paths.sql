-- Reject alternate UUID spellings before storage quota checks. No data changes.
begin;
create or replace function public.academy_lms_storage_upload(p_path text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare parts text[]:=string_to_array(p_path,'/'); actor uuid:=auth.uid();
begin
 if p_path is null or cardinality(parts)<>4 or actor is null or parts[2]<>actor::text or parts[4] !~ '^[a-z0-9-]{8,80}\.(jpg|png|pdf)$' then return false; end if;
 -- PostgreSQL accepts several UUID spellings; only canonical paths count toward quota.
 if parts[1]<>((parts[1]::uuid)::text) or parts[3]<>((parts[3]::uuid)::text) then return false; end if;
 if not public.academy_lms_enrolled(parts[1]::uuid,parts[3]::uuid,actor) then return false; end if;
 -- Bound outstanding uploads per enrollment (successful submissions do not count).
 return (select count(*) from storage.objects o where o.bucket_id='academy-evidence'
   and left(o.name,length(parts[1]||'/'||parts[2]||'/'||parts[3]||'/'))=parts[1]||'/'||parts[2]||'/'||parts[3]||'/'
   and not exists(select 1 from public.academy_lms_attempts a where a.enrollment_id=parts[3]::uuid and a.evidence @> jsonb_build_array(jsonb_build_object('path',o.name))))<60;
exception when invalid_text_representation then return false;
end $$;
commit;
