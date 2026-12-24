import { parseDate } from './import-date.ts';

export type AssistantDraft = {
  title: string;
  client?: string;
  job_type?: string;
  kind?: 'video' | 'foto' | 'editing' | 'lainnya';
  shoot_date?: string;
  deadline?: string;
  shoot_time?: string;
  location?: string;
  notes?: string;
};

export function validateAssistantDraft(value: unknown): AssistantDraft | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const str = (key: string, max: number) => typeof raw[key] === 'string' ? raw[key].trim().slice(0, max) : '';
  const title = str('title', 180);
  if (!title) return null;
  const result: AssistantDraft = { title };
  for (const key of ['client', 'job_type', 'location', 'notes'] as const) {
    const text = str(key, key === 'notes' ? 2000 : 180);
    if (text) result[key] = text;
  }
  if (raw.kind === 'video' || raw.kind === 'foto' || raw.kind === 'editing' || raw.kind === 'lainnya') result.kind = raw.kind;
  for (const key of ['shoot_date', 'deadline'] as const) {
    const text = str(key, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text) && parseDate(text) === text) result[key] = text;
  }
  const time = str('shoot_time', 8);
  if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) result.shoot_time = time;
  return result;
}

// Keep client details out of URL parameters and persistent browser storage.
let pending: { key: string; uid: string; draft: AssistantDraft; expiresAt: number } | null = null;

export function stageAssistantDraft(uid: string, draft: AssistantDraft): string {
  const key = Date.now().toString(36) + Math.random().toString(36).slice(2);
  pending = { key, uid, draft, expiresAt: Date.now() + 15 * 60 * 1000 };
  return key;
}

export function readAssistantDraft(uid: string | undefined, key: string | undefined): AssistantDraft | null {
  if (!uid || !key || !pending || pending.uid !== uid || pending.key !== key || pending.expiresAt < Date.now()) return null;
  return pending.draft;
}

export function clearAssistantDraft() { pending = null; }
