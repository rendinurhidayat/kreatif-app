// Annual catalog adapter. Each new edition receives immutable template keys.
// The existing LMS programs and their grading rules remain unchanged.
import { curriculum, modulesFor, type AcademyModule } from './academy-curriculum.ts';
import { createSource, type Learner, type Module, type Program } from './academy-lms.ts';

const prefix = 'pkl-' + curriculum.version.replaceAll('.', '-') + '-';
const reference = createSource(
  'reference',
  'STUDIO 8 · Naskah kurikulum PKL 2027',
  'https://github.com/rendinurhidayat/kreatif-app/blob/16c1a1b1ecaf1fa1b67ff8983f492d41c3583071/src/lib/academy-curriculum.ts',
  'studio8-pkl-2027',
)!;
export const annualKeys = curriculum.tracks.map(t => prefix + t.id);
function adapt(m: AcademyModule, program: string): Module {
  const slot = curriculum.slots.find(s => s.slot === m.slot)!;
  const topicParts = m.lesson.split(';').map(s => s.trim()).filter(Boolean);
  const topics = topicParts.length >= 3
    ? [topicParts[0], topicParts[1], topicParts.slice(2).join('; ')]
    : [topicParts[0], topicParts[1] ?? 'Penerapan materi berdasarkan brief', 'Quality control dan refleksi praktik'];
  const correct = (m.slot - 1) % 3;
  const choices = ['Hanya mengirim file tanpa penjelasan atau pemeriksaan.', 'Menyerahkan karya lain yang tidak sesuai brief.'];
  choices.splice(correct, 0, m.evidence);
  return {
    id: program + '-m' + String(m.slot).padStart(2, '0'),
    published: true,
    sources: [{ ...reference }],
    lesson: {
      week: m.slot,
      dates: slot.date + ' ' + curriculum.edition + ' · sesuaikan kalender mentor',
      title: m.title,
      category: slot.phase,
      goal: m.criteria,
      topics,
      assignment: m.practice,
    },
    material: {
      reading: [m.lesson, 'Target kompetensi: ' + m.criteria, 'Refleksi mandiri (bukan nilai mentor): ' + m.check],
      practice: [
        'Baca brief bersama mentor. Siapkan aset, izin dan alat yang sesuai.',
        m.practice,
        'Periksa hasil sebelum menyerahkan: ' + m.criteria,
        'Catat feedback, revisi dan jawaban refleksi: ' + m.check,
      ],
      evidence: [
        'Hasil tugas sesuai modul: ' + m.evidence + ' (untuk karya video, lampirkan screenshot dan PDF berisi tautan privat yang dapat diakses mentor).',
        'Dokumentasi proses: screenshot kerja, sketsa, setup, atau draft yang relevan.',
        'Catatan QC, logbook dan refleksi/revisi dalam JPG, PNG atau PDF.',
      ],
      technique: [
        m.criteria,
        'Teknik yang dipelajari terlihat pada hasil atau demonstrasi: ' + m.lesson,
        'Hasil diperiksa dan tidak ada kesalahan teknis yang mengganggu tujuan.',
      ],
      brief: [
        'Hasil menjawab brief: ' + m.practice,
        'Output dan format sesuai bukti yang diminta: ' + m.evidence,
        'Peserta mampu menjelaskan alasan keputusan kreatif kepada mentor.',
      ],
      process: ['Proses persiapan dan pengerjaan terdokumentasi.', 'QC dan feedback dicatat; revisi dibandingkan dengan versi awal bila diperlukan.', 'Refleksi menjawab: ' + m.check],
      professional: ['SOP, keselamatan dan izin terverifikasi.', 'Aset dan data klien dijaga; file ditata sesuai arahan mentor.', 'Komunikasi, ketepatan waktu dan tanggung jawab kerja terjaga.'],
      quiz: {
        question: 'Bukti inti apa yang perlu disiapkan untuk modul ' + m.title + '?',
        choices, correct, explanation: 'Bukti sesuai brief membantu mentor memeriksa kompetensi. Lengkapi dokumentasi proses dan refleksi; kuis tidak menggantikan penilaian mentor.',
      },
    },
  };
}
export function editionPrograms(): Program[] {
  return curriculum.tracks.map(t => {
    const id = prefix + t.id;
    return {
      id, templateKey: id, name: t.label + ' · PKL ' + curriculum.edition,
      description: t.description + ' Target portofolio: ' + t.portfolio + ' · 18 modul.',
      sequential: true, modules: modulesFor(t.id).map(m => adapt(m, id)),
    };
  });
}
export function editionLearners(): Learner[] {
  return editionPrograms().flatMap(p => {
    const isDkv=p.templateKey===prefix+'dkv';
    const label=curriculum.tracks.find(t=>prefix+t.id===p.templateKey)?.id??'pkl';
    return Array.from({length:isDkv?4:1},(_,i)=>({
      id:'demo-'+p.id+(isDkv?'-'+(i+1):''),programId:p.id,
      label:isDkv?'Demo DKV '+(i+1):'Demo '+label,
      cohort:curriculum.edition,
    }));
  });
}
