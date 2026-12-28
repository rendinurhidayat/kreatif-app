import {test} from 'node:test';
import assert from 'node:assert/strict';
import {agents,actions,briefing,labels} from '../src/lib/kanae-core.ts';
import {readFileSync} from 'node:fs';
const m={date_wib:'2026-12-28',active_projects:8,overdue_projects:0,upcoming_projects:0,overdue_tasks:0,overdue_invoices:0};
test('nine specialists / three monitoring / six planned',()=>{
  assert.equal(agents.length,9);assert.equal(agents.filter(x=>x.ready).length,3);
  assert.equal(new Set(agents.map(x=>x.id)).size,9);
});
test('empty briefing does not overclaim',()=>assert.equal(briefing(m),'Tidak ada temuan pada indikator yang diperiksa.'));
test('briefing groups all findings',()=>{
  const s=briefing({...m,overdue_projects:3,upcoming_projects:2,overdue_tasks:4,overdue_invoices:5});
  for(const expected of ['3 job terlambat','2 job dengan deadline','4 tugas terlambat','5 invoice'])assert.ok(s.includes(expected));
});
test('approval navigation is constrained to existing manual modules',()=>{
  assert.deepEqual(Object.values(actions).map(x=>x.route),['/proyek','/invoice','/proyek']);
  assert.equal(labels.expired,'Kedaluwarsa');
});
const sql=readFileSync(new URL('../supabase/023_kanae_core.sql',import.meta.url),'utf8');
test('static SQL safety checks (not a database execution)',()=>{
  assert.match(sql,/owner_id=auth\.uid\(\)/);
  assert.match(sql,/i\.owner_id=auth\.uid\(\)/);
  assert.match(sql,/status='pending' and expires_at>now\(\)/);
  assert.match(sql,/revoke all on all tables in schema kanae_private from public, anon, authenticated/);
  assert.match(sql,/pg_advisory_xact_lock/);
  assert.doesNotMatch(sql,/(?:insert into|update|delete from) public\.(projects|tasks|invoices|transactions)/i);
});
const edge=readFileSync(new URL('../supabase/functions/kanae-summary/index.ts',import.meta.url),'utf8');
test('external model is opt in, bounded and read-only',()=>{
  assert.match(edge,/body\.consent!==true/);assert.match(edge,/KANAE_AI_ENABLED/);
  assert.match(edge,/db\.auth\.getUser/);assert.match(edge,/kanae_ai_context/);
  assert.match(edge,/store:false,max_output_tokens:600/);assert.doesNotMatch(edge,/SUPABASE_SERVICE_ROLE_KEY/);
});
