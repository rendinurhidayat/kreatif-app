import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAssistantDraft, stageAssistantDraft, readAssistantDraft, clearAssistantDraft } from '../src/lib/assistant-draft.ts';

test('AI draft whitelists fields and validates dates and time', () => {
  const result = validateAssistantDraft({ title: '  Contoh QA  ', client: 'Klien uji', shoot_date: '2028-02-29',
    deadline: '2026-02-30', shoot_time: '25:00', kind: 'video', team_id: 'not-allowed', status: 'lunas', client_phone: 'private', created_by: 'bad' });
  assert.deepEqual(result, { title: 'Contoh QA', client: 'Klien uji', kind: 'video', shoot_date: '2028-02-29' });
  assert.equal(validateAssistantDraft({ title: ' ' }), null);
  assert.equal(validateAssistantDraft(null), null);
});
test('draft is held in memory and limited to its user and key', () => {
  const draft = { title: 'QA' };
  const key = stageAssistantDraft('owner', draft);
  assert.equal(readAssistantDraft('other', key), null);
  assert.equal(readAssistantDraft('owner', 'wrong'), null);
  assert.deepEqual(readAssistantDraft('owner', key), draft);
  clearAssistantDraft();
  assert.equal(readAssistantDraft('owner', key), null);
});
