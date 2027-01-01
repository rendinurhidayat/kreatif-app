import { PGlite } from '@electric-sql/pglite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Fixture-only isolated Postgres. No production URLs or credentials.
test('Academy RLS scopes enrollment, progress, edition, and historical access', async () => {
  const db = new PGlite();
  const [team1, team2, owner1, owner2, student1, student2, crew] = Array.from({ length: 7 }, (_, i) =>
    `00000000-0000-4000-8000-00000000000${i+1}`);
  const edition = '2027.1';
  try {
    await db.exec(`
      create role authenticated; create role anon;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      grant usage on schema auth to authenticated, anon;
      create table public.teams (id uuid primary key, owner_id uuid not null);
      create table public.profiles (id uuid primary key);
      create table public.team_members (team_id uuid, user_id uuid, role text, primary key(team_id,user_id));
      insert into public.teams values ('${team1}','${owner1}'), ('${team2}','${owner2}');
      insert into public.profiles values ('${owner1}'), ('${owner2}'), ('${student1}'), ('${student2}'), ('${crew}');
      insert into public.team_members values
        ('${team1}','${owner1}','member'), ('${team1}','${student1}','pkl'), ('${team1}','${crew}','member'),
        ('${team2}','${owner2}','member'), ('${team2}','${student2}','pkl');
    `);
    const migration = await readFile(new URL('../supabase/020_studio8_academy.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    await db.exec(migration); // idempotent on the same schema
    async function auth(uid, role='authenticated') {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid??'']);
      await db.exec(`set role ${role}`);
    }
    const plan = (t,s,tr='fotografi',v=edition) => `insert into public.academy_enrollments (team_id,student_id,edition,track) values ('${t}','${s}','${v}','${tr}')`;
    const mark = (t,s,tr='fotografi',slot=1,v=edition) => `insert into public.academy_progress (team_id,student_id,edition,track,slot) values ('${t}','${s}','${v}','${tr}',${slot})`;
    const count = async (table) => Number((await db.query(`select count(*) from public.${table}`)).rows[0].count);

    await auth(owner1);
    await db.exec(plan(team1,student1));
    await assert.rejects(db.exec(plan(team2,student2)));
    await assert.rejects(db.exec(plan(team1,crew)));
    await assert.rejects(db.exec(mark(team1,student1))); // owner cannot impersonate student
    assert.equal(await count('academy_enrollments'),1);

    await auth(owner2);
    await db.exec(plan(team2,student2,'dkv'));
    assert.equal(await count('academy_enrollments'),1);

    await auth(student1);
    assert.equal(await count('academy_enrollments'),1);
    await assert.rejects(db.exec(plan(team1,student1,'dkv','2028.1')));
    const rewrite = await db.query("update public.academy_enrollments set track='dkv' returning track");
    assert.equal(rewrite.rows.length,0);
    await db.exec(mark(team1,student1));
    await assert.rejects(db.exec(mark(team1,student1,'dkv')));
    await assert.rejects(db.exec(mark(team1,student1,'fotografi',19)));
    await assert.rejects(db.exec(mark(team1,student1,'fotografi',2,'2028.1')));
    await assert.rejects(db.exec(mark(team2,student2,'dkv')));
    await assert.rejects(db.exec("update public.academy_progress set slot=2"));
    await assert.rejects(db.exec(mark(team1,student1))); // duplicate PK
    assert.equal(await count('academy_progress'),1);

    await auth(student2);
    assert.equal(await count('academy_progress'),0);
    await db.exec(mark(team2,student2,'dkv',3));
    assert.equal(await count('academy_progress'),1);

    await auth(owner1);
    assert.equal(await count('academy_progress'),1);
    await assert.rejects(db.exec(`update public.academy_enrollments set student_id='${crew}'`)); // identity is immutable
    await db.exec("update public.academy_enrollments set track='videografi'");
    const blocked = await db.query('delete from public.academy_progress returning slot');
    assert.equal(blocked.rows.length,0); // no owner delete
    assert.equal(await count('academy_progress'),1); // old track archived

    await auth(student1);
    await assert.rejects(db.exec(mark(team1,student1,'fotografi',2)));
    await db.exec(mark(team1,student1,'videografi',1));
    const undone = await db.query("delete from public.academy_progress where track='videografi' returning slot");
    assert.equal(undone.rows.length,1);
    const old = await db.query("delete from public.academy_progress where track='fotografi' returning slot");
    assert.equal(old.rows.length,0);
    assert.equal(await count('academy_progress'),1);

    await auth(crew);
    assert.equal(await count('academy_enrollments'),0);
    assert.equal(await count('academy_progress'),0);
    await assert.rejects(db.exec(mark(team1,student1,'videografi')));
    await auth(null,'anon');
    await assert.rejects(db.exec('select * from public.academy_progress'));
    await assert.rejects(db.exec(`select academy_private.academy_can_read('${team1}','${student1}')`));

    await db.exec('reset role');
    await db.exec(`update public.team_members set role='member' where user_id='${student1}'`);
    await auth(student1);
    assert.equal(await count('academy_enrollments'),0);
    assert.equal(await count('academy_progress'),0);
    await assert.rejects(db.exec(mark(team1,student1,'videografi')));
    await db.exec('reset role');
    await db.exec(`delete from public.team_members where user_id='${student1}'`);
    await auth(owner1);
    assert.equal(await count('academy_enrollments'),1);
    assert.equal(await count('academy_progress'),1);
  } finally {
    await db.close();
  }
});
