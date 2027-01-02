// UI selectors only. The server remains authoritative for program access and grades.
import { canAccess, latest, programProgress, type DemoWork, type Learner, type Module, type ModuleWork, type Program } from './academy-lms.ts';

export const DKV_2027_KEY = 'pkl-2027-1-dkv';
export const DKV_2027_COHORT = '2027';
export const isActiveLearner = (l: Learner) => l.active !== false;
export const isDkv2027 = (p: Program) => (p.templateKey ?? p.id) === DKV_2027_KEY;
export function preferredProgram(programs: Program[], learners: Learner[], selected: string, mentor: boolean) {
  const active = new Set(learners.filter(isActiveLearner).map(l => l.programId));
  const eligible = mentor ? programs : programs.filter(p => active.has(p.id));
  return eligible.find(p => p.id === selected)
    ?? eligible.find(p => isDkv2027(p) && active.has(p.id))
    ?? eligible.find(p => active.has(p.id))
    ?? eligible.find(isDkv2027)
    ?? eligible[0];
}
export function preferredLearner(program: Program, learners: Learner[], selected: string, mentor: boolean) {
  const list = learners.filter(l => l.programId === program.id && (mentor || isActiveLearner(l)));
  return list.find(l => l.id === selected)
    ?? list.find(l => isActiveLearner(l) && l.cohort === DKV_2027_COHORT)
    ?? list.find(isActiveLearner);
}
export type LearningStatus = 'completed'|'revision'|'waiting'|'locked'|'draft'|'ready';
export function learningStatus(program: Program, module: Module, work: Record<string, ModuleWork>): LearningStatus {
  if (!module.published) return 'draft';
  const attempt = latest(work[module.id]);
  if (attempt?.status === 'lulus') return 'completed';
  if (attempt?.status === 'revisi') return 'revision';
  if (attempt?.status === 'menunggu') return 'waiting';
  return canAccess(program,module.id,work) ? 'ready' : 'locked';
}
export function groupModules(modules: Module[]) {
  const phases: { title:string; modules:Module[] }[] = [];
  for (const module of modules) {
    const title = module.lesson.category || 'Materi';
    const previous = phases.at(-1);
    if (previous?.title === title) previous.modules.push(module);
    else phases.push({title,modules:[module]});
  }
  return phases;
}
export function cohortSummary(program: Program, learners: Learner[], work: DemoWork, cohort?: string) {
  const roster = learners.filter(l => l.programId === program.id && isActiveLearner(l) && (!cohort || l.cohort === cohort));
  const published = program.modules.filter(m => m.published);
  const queue = roster.flatMap(l => published.flatMap(m => {
    const attempt = latest(work[l.id]?.[m.id]);
    return attempt?.status === 'menunggu' ? [{learner:l,module:m,attempt}] : [];
  })).sort((a,b) => a.attempt.createdAt.localeCompare(b.attempt.createdAt));
  const rows = roster.map(l => {
    const current = work[l.id] ?? {};
    return {learner:l,progress:programProgress(program,current),needsRevision:published.filter(m=>latest(current[m.id])?.status==='revisi').length};
  });
  const total = roster.length * published.length;
  const completed = rows.reduce((n,r)=>n+r.progress.done,0);
  return {roster,rows,queue,total,completed,percent:total?Math.round(completed/total*100):0,revision:rows.reduce((n,r)=>n+r.needsRevision,0)};
}
