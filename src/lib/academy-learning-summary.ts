import { canAccess, latest, programProgress, type Module, type ModuleWork, type Program } from './academy-lms.ts';

export type ModuleStatus = 'competent' | 'review' | 'revision' | 'ready' | 'locked';
export function learningSummary(program: Program, work: Record<string, ModuleWork>, hasEnrollment: boolean) {
  const modules = program.modules.filter(m => m.published);
  const rows = modules.map(module => {
    const attempt = hasEnrollment ? latest(work[module.id]) : undefined;
    const accessible = hasEnrollment && canAccess(program, module.id, work);
    const status: ModuleStatus = attempt?.status === 'lulus' ? 'competent'
      : attempt?.status === 'menunggu' ? 'review' : attempt?.status === 'revisi' ? 'revision'
      : accessible ? 'ready' : 'locked';
    return { module, status, accessible };
  });
  const stats = programProgress(program, hasEnrollment ? work : {});
  const count = (status: ModuleStatus) => rows.filter(r => r.status === status).length;
  const next = rows.find(r => r.accessible && r.status === 'revision')
    ?? rows.find(r => r.accessible && r.status === 'ready')
    ?? rows.find(r => r.accessible && r.status === 'review');
  // Groups derive from the published module sequence, not fabricated hours/week analytics.
  const groupSize = Math.max(1, Math.ceil(rows.length / 5));
  const groups = Array.from({length: Math.ceil(rows.length / groupSize)}, (_, i) => {
    const group = rows.slice(i * groupSize, (i + 1) * groupSize);
    return { label: String(group[0].module.lesson.week) + (group.length > 1 ? '–' + group[group.length - 1].module.lesson.week : ''),
      total: group.length, done: group.filter(r => r.status === 'competent').length,
      review: group.filter(r => r.status === 'review').length, revision: group.filter(r => r.status === 'revision').length };
  });
  return { rows, stats, next: next?.module as Module | undefined,
    pending: count('review'), revision: count('revision'), ready: count('ready'), locked: count('locked'), groups };
}
export type LearningSummary = ReturnType<typeof learningSummary>;
