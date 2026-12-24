-- 018: Require and freeze attendance evidence for new API check-ins.
-- Run in staging first; existing attendance records are untouched.
-- Coordinates and a photo are client-supplied evidence, not proof against device spoofing.
create or replace function public.guard_attendance_proof()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  distance double precision;
begin
  -- Administrative corrections without an end-user session are still allowed.
  if auth.uid() is null then return new; end if;

  if tg_op = 'UPDATE' then
    if new.photo_path is distinct from old.photo_path or new.lat is distinct from old.lat
       or new.lng is distinct from old.lng or new.distance_m is distinct from old.distance_m then
      raise exception 'Bukti absensi tidak dapat diubah.' using errcode = '42501';
    end if;
    return new;
  end if;

  -- Izin/sakit must work without a camera or GPS.
  if new.check_in is null then
    new.photo_path := null; new.lat := null; new.lng := null; new.distance_m := null;
    return new;
  end if;

  if new.lat is null or new.lng is null or not (new.lat between -90 and 90)
     or not (new.lng between -180 and 180) then
    raise exception 'Koordinat absensi tidak valid.' using errcode = '22023';
  end if;
  -- Independently calculate the distance; never trust the submitted distance_m.
  distance := 6371000 * 2 * asin(sqrt(least(1.0, greatest(0.0,
    power(sin(radians(new.lat - (-7.376939)) / 2), 2) +
    cos(radians(-7.376939)) * cos(radians(new.lat)) *
    power(sin(radians(new.lng - (108.457123)) / 2), 2)
  ))));
  if distance > 150 then
    raise exception 'Lokasi di luar radius studio.' using errcode = '22023';
  end if;
  if new.photo_path is null
     or new.photo_path !~ ('^' || auth.uid()::text || '/' || new.date::text || '-[0-9]+[.](jpg|png|webp)$')
     or not exists (select 1 from storage.objects o where o.bucket_id = 'absen' and o.name = new.photo_path)
     or exists (select 1 from public.attendance a where a.photo_path = new.photo_path) then
    raise exception 'Foto absensi belum diunggah atau tidak valid.' using errcode = '22023';
  end if;
  new.distance_m := round(distance)::integer;
  return new;
end;
$$;
revoke execute on function public.guard_attendance_proof() from public, anon, authenticated;
-- The existing jaga_absen trigger sets the authoritative user and date first.
drop trigger if exists zz_guard_attendance_proof on public.attendance;
create trigger zz_guard_attendance_proof before insert or update on public.attendance
for each row execute function public.guard_attendance_proof();
