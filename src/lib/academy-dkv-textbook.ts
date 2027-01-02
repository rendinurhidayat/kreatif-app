import textbook from './academy-dkv-textbook.json' with { type: 'json' };
import { isDkv2027 } from './academy-cohort.ts';
import { createSource, type Module, type Program, type Source } from './academy-lms.ts';

export type TextbookModule = typeof textbook.modules[number];
export type TextbookVisual = TextbookModule['visual'];
export type TextbookVideo = TextbookModule['videos'][number];
export const dkvTextbook = textbook;
export const DKV_TEXTBOOK_PDF = '/academy-dkv-2027-buku-ajar.pdf';

// Companion is version-specific and only matches the published, available module.
// It supplements the mentor's editable content; it never alters activity or grades.
export function lessonCompanion(program: Program, module?: Module): TextbookModule | undefined {
  if (!isDkv2027(program) || !module?.published || module.available === false) return;
  return textbook.modules.find(m => m.week === module.lesson.week && m.title === module.lesson.title);
}
export function companionSources(program: Program, module: Module): {video: TextbookVideo; source: Source; persisted: boolean}[] {
  return (lessonCompanion(program,module)?.videos ?? []).flatMap(video => {
    const source = createSource('youtube',video.title,video.url,'dkv-2027-video-'+video.id);
    if (!source) return [];
    const existing = module.sources.find(s=>s.kind==='youtube' && s.url===source.url);
    return [{video,source:existing??source,persisted:!!existing}];
  });
}
