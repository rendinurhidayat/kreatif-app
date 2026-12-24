// Run using PGLITE_MODULE as described in STUDIO8-RELEASE.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE ?? '@electric-sql/pglite');

test('server check-in requires an existing same-user photo and valid coordinates; proof is immutable', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create schema storage;
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create table storage.objects(bucket_id text, name text);
      create table public.attendance(id serial primary key, user_id uuid, date date, status text, check_in timestamptz, check_out timestamptz, logbook text, photo_path text, lat float8, lng float8, distance_m int);
      insert into public.attendance(user_id,date,status) values ('11111111-1111-4111-8111-111111111111','2026-12-20','hadir');
    `);
    await db.exec(await fs.readFile('supabase/018_attendance_proof.sql','utf8'));
    const uid='11111111-1111-4111-8111-111111111111', date='2026-12-24';
    const photo=uid+'/'+date+'-123.jpg';
    const { STUDIO_LOCATION: loc } = await import('../src/lib/attendance-proof.ts');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [uid]);
    await db.query("insert into storage.objects values ('absen',$1)", [photo]);
    const insert = (lat,lng,path,distance=9999) => db.query("insert into public.attendance(user_id,date,status,check_in,lat,lng,photo_path,distance_m) values($1,$2,'hadir',now(),$3,$4,$5,$6) returning distance_m", [uid,date,lat,lng,path,distance]);
    await assert.rejects(insert(loc.latitude,loc.longitude,null),/Foto absensi/);
    await assert.rejects(insert(loc.latitude,loc.longitude,uid+'/'+date+'-456.jpg'),/Foto absensi/);
    await assert.rejects(insert(loc.latitude,loc.longitude,'22222222-2222-4222-8222-222222222222/'+date+'-123.jpg'),/Foto absensi/);
    await assert.rejects(insert(loc.latitude+0.005,loc.longitude,photo,0),/radius/);
    await assert.rejects(insert(null,loc.longitude,photo,0),/Koordinat/);
    assert.equal((await insert(loc.latitude,loc.longitude,photo)).rows[0].distance_m,0);
    await assert.rejects(insert(loc.latitude,loc.longitude,photo),/Foto absensi/);
    await assert.rejects(db.query("update public.attendance set distance_m=5 where photo_path=$1",[photo]),/tidak dapat diubah/);
    await db.query("update public.attendance set logbook='QA' where photo_path=$1",[photo]);
    await db.query("insert into public.attendance(user_id,date,status,logbook,photo_path) values($1,'2026-12-25','sakit','QA',$2)",[uid,photo]);
    assert.equal((await db.query("select photo_path from public.attendance where status='sakit'")).rows[0].photo_path,null);
    assert.equal((await db.query("select count(*)::int as n from public.attendance where date='2026-12-20'")).rows[0].n,1);
  } finally { await db.close(); }
});
