# STUDIO 8 Academy — review-only branch (2027 PKL DKV)

**Audit:** The initial prototype had 18 titles, topic labels and assignment briefs, but no teaching explanations, concrete evidence requirements, or consistent scoring criteria. A mentor could enter any number and declare a student passed. It was not adequate as a teaching and assessment system.

## Learning design now implemented

- Dates: 4 January – 4 May 2027, 18 week ranges. The school/mentor should confirm working days. 5 January is a national holiday; the 8–12 March window is flexible. Do not turn holidays into attendance obligations.
- 54 original reading sections; each module has outcomes, 3 topic explanations, a practical exercise with ordered instructions, three kinds of evidence, a formative multiple-choice check with explanation, and 12 observable rubric indicators.
- Students work on actual training objects and projects: exposure comparison, composition, lighting, portraits, products, file backup, editing/retouch/grading, content design, supervised job, final DKV project, portfolio and practical assessment. Images showing clients or private records must not be used in the preview.
- Week 1 orientation/SOP, weeks 2–6 photography, 7 file workflow, 8–11 editing/reflection, 12–16 communication visual/production, 17 portfolio/report, 18 practical evaluation and presentation.
- The student starts at zero. The progress percentage is the count of distinct competent modules divided by 18, not time spent reading, attendance, or quiz clicks. Formative checks give immediate explanations and may be retried; they do not contribute to the internal grade.
- Actual JPG/PNG selection is supported only within the current local demo session; no upload, cloud storage or live grade submission. Use non-sensitive training images/screenshots/contact sheets. Up to 20 files, each <=10 MiB, total <=50 MiB per attempt. A student checklist is self-report, not validation that the evidence is sufficient. Mentor should inspect actual evidence and observe safety/professionalism.

## Proposed internal scoring standard (confirm with school)

For **each** week, the app shows four criteria and three task-specific observations per criterion:

| Criterion | Weight |
| --- | ---: |
| Technically correct, quality results | 35% |
| Meets brief and communicates visually | 30% |
| Process, documentation and revision | 20% |
| Professionalism, SOP and ethics | 15% |

Every criterion uses a level 0–4: 0 no evidence; 1 one of three observations; 2 two of three; 3 all three accomplished with minor guidance; 4 all three accomplished independently and consistently. A mentor chooses each level and adds fact-based feedback (strengths, gaps, specific next action). The application computes sum(weight * level / 4). For example 4, 3, 3, 3 = 83.75/100.

Competent requires score >=75 AND technical and brief levels >=3 AND process and professionalism levels >=2 AND safety/permission/privacy verified. Unknown or failed safety/ethics always requires revision. Revision can also be requested at mentor discretion; a new submission has an incremented version and retains the earlier scoring record. The instructor should calibrate borderline examples together before applying these proposed criteria to actual students.

A final internal score appears only once all 18 modules are competent: mean of weeks 1–15 ×50% + week 16 independent project ×30% + week 17 portfolio/report ×10% + week 18 practical/defense ×10%. Missing modules are pending, not zero or silently dropped from the denominator. Attendance and work logbook remain separate; do not equate presence or this internal score with official school grades. School and industry supervisor agree competency targets, report format, remedial opportunities, and grade conversion.

## Safety and rollout status

- Base: deployed source revision 6dabc675b5e5f0c5f822a594b35f86a0e26d1810 (booking v2 QA). UI uses native STUDIO 8 theme, shared cards/buttons/tabs and original portal navigation: Belajar, Absen, Tugas, Logbook, Riwayat.
- Preview is deliberately isolated: hardcoded ACADEMY_PREVIEW_ONLY, reserved .invalid Supabase URL and rejecting fetch; no login or real DB writes. Local exercise results and selected images reset on refresh. The role switch is only for demo; **never use it to grant mentor access in live app**.
- For real deployment: separate staging backend, assign student/mentor by team and cohort, database migrations and RLS, versioned module and rubric, attempt + evidence + mentor review records, private object storage with validation and scoped URLs, audit trail, policy for consent/retention, report export and school sign-off. Test cross-student access, mentor authorization, file content/size/type, revision history, concurrent edits, backup and actual device behavior. Never enable live writes or promote this preview build without approval. Existing GPS/selfie/leave/attendance histories remain unchanged.
- Preview test: open week 1 or any module, read, answer quiz, select Practical, check delivered evidence and use locally created PNG/JPEG exercise screenshots; send task; switch to mentor, open Penilaian, choose all rubric ratings, safety and feedback. Try a below-threshold or unverified safety score; approval stays disabled. Request revision, switch back, submit revised version; valid competency updates progress. Reload resets demo.

## Reference sources

These are alignment and technical references, not a claim of school accreditation or official weighting. Explanations and rubrics are internally authored.
- BSKAP, Capaian Pembelajaran DKV Fase F: https://kurikulum.kemdikbud.go.id/file/cp/smk/164.%20CP%20Mata%20Pelajaran%20Desain%20Komunikasi%20Visual.pdf
- Nikon, A Basic Look at the Basics of Exposure: https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/a-basic-look-at-the-basics-of-exposure
- Adobe, Lightroom Classic tone and color: https://helpx.adobe.com/id_id/lightroom-classic/desktop/process-and-develop-photos/image-tone-color.html
- Setneg, SKB 3 Menteri libur nasional dan cuti bersama 2027: https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027

## LMS multi-program (QA 2026-12-28)

Branch ini memakai root Academy preview yang sudah terisolasi, bukan root aplikasi production. Tidak ada reset database, perubahan akun, atau pemakaian kredensial production. 
- DKV: pertahankan 18 modul, seluruh materi asli, kuis, rubrik, serta bobot nilai akhir semula. Prasyarat modul berurutan sekarang berlaku dalam demo.
- Broadcasting & Multimedia, PPLG/RPL, Bisnis Digital: masing-masing satu modul awal khusus bidang dengan sumber resmi Adobe, React, Google Search Central. Ini **bukan** kurikulum lengkap; mentor harus menyusun/meninjau materi lanjutan dan izin sumber.
- Mode mentor: buat program (urutan fleksibel/berurutan), peserta demo per angkatan, modul/draf, sumber, soal dan indikator rubrik. Modul dengan pengumpulan terkunci di UI agar nilai sebelumnya tidak berubah.
- Mode siswa: pilih program/peserta demo, belajar, buka/tandai referensi, kuis formatif, kirim praktik dengan tiga kategori bukti berbeda (JPG/PNG/PDF), revisi versi baru, penilaian kompetensi, portofolio.
- YouTube menggunakan URL kanonik dan pemutar privacy-enhanced pada web yang baru dimuat setelah persetujuan klik; fallback buka di penyedia. Tidak melakukan unduh video atau klaim riwayat tonton. Google Drive/Classroom membuka tautan valid langsung ke penyedia; akses tetap mengikuti izin Google. Tidak ada sinkronisasi Classroom/API atau OAuth tambahan.
- Tutor referensi adalah pencarian katalog terkurasi (bukan model AI). Tidak ada pemanggilan provider AI. 
- Seluruh perubahan/peserta/berkas di demo hanya selama sesi browser. Pergantian peran merupakan simulasi, bukan otorisasi yang siap production. Gunakan data dummy; upload baru bersifat pemilihan lokal, belum tersimpan server. 
- supabase/021_academy_lms_staging.sql adalah migrasi **proposal staging**, belum diterapkan. RLS per team/enrollment; draf tersembunyi; tidak ada direct write attempt/review bagi authenticated; belum ada bucket storage atau RPC penilaian/submit. Sequential gating, pembekuan versi, permission mentor spesifik, validasi jenis/isi file server-side dan riwayat bukti wajib diimplementasikan pada RPC/backend sebelum integrasi data nyata. Jangan merilis root demo sebagai production.

### Verifikasi
```sh
npm run typecheck
npm run lint
node --experimental-strip-types --test tests/academy.test.mjs tests/academy-lms.test.mjs
# SQL: gunakan PostgreSQL lokal/disposable atau PGlite yang diinstal di direktori sementara
PGLITE_MODULE=/path/to/pglite/dist/index.js node --test tests/academy-lms-rls.test.mjs
# Export dan serve lokal di port 4191 (SPA fallback), gunakan dummy env:
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 EXPO_PUBLIC_SUPABASE_KEY=local-test-public-key npx expo export --platform web
python tests/academy-lms-web.py
```
