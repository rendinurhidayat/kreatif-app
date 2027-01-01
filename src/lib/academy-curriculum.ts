// Kurikulum versi tetap. Buat edisi baru tanpa menimpa ID edisi lama.
export type TrackId = 'dkv' | 'multimedia' | 'fotografi' | 'videografi';
export type AcademyModule = {
  slot: number; title: string; lesson: string; practice: string;
  evidence: string; criteria: string; check: string;
};
export type AcademyTrack = {
  id: TrackId; label: string; major: string; description: string;
  portfolio: string; capstone: string; modules: readonly AcademyModule[];
};
type Curriculum = {
  version: string; edition: string; orientation: string; period: string;
  slots: readonly { slot: number; phase: string; date: string }[];
  common: readonly AcademyModule[]; tracks: readonly AcademyTrack[];
  rubric: readonly { label: string; weight: number }[];
};

export const curriculum: Curriculum = {
  "version": "2027.1",
  "edition": "2027",
  "orientation": "2 Januari 2027",
  "period": "2 Januari-4 Mei 2027",
  "slots": [
    {
      "slot": 1,
      "phase": "Fondasi",
      "date": "4-10 Jan"
    },
    {
      "slot": 2,
      "phase": "Fondasi",
      "date": "11-17 Jan"
    },
    {
      "slot": 3,
      "phase": "Fondasi",
      "date": "18-24 Jan"
    },
    {
      "slot": 4,
      "phase": "Fondasi",
      "date": "25-31 Jan"
    },
    {
      "slot": 5,
      "phase": "Produksi",
      "date": "1-7 Feb"
    },
    {
      "slot": 6,
      "phase": "Produksi",
      "date": "8-14 Feb"
    },
    {
      "slot": 7,
      "phase": "Produksi",
      "date": "15-21 Feb"
    },
    {
      "slot": 8,
      "phase": "Produksi",
      "date": "22-28 Feb"
    },
    {
      "slot": 9,
      "phase": "Konten & review",
      "date": "1-7 Mar"
    },
    {
      "slot": 10,
      "phase": "Konten & review",
      "date": "8-14 Mar"
    },
    {
      "slot": 11,
      "phase": "Konten & review",
      "date": "15-21 Mar"
    },
    {
      "slot": 12,
      "phase": "Konten & review",
      "date": "22-28 Mar"
    },
    {
      "slot": 13,
      "phase": "Konten & review",
      "date": "29 Mar-4 Apr"
    },
    {
      "slot": 14,
      "phase": "Industri",
      "date": "5-11 Apr"
    },
    {
      "slot": 15,
      "phase": "Industri",
      "date": "12-18 Apr"
    },
    {
      "slot": 16,
      "phase": "Industri",
      "date": "19-25 Apr"
    },
    {
      "slot": 17,
      "phase": "Industri",
      "date": "26 Apr-2 Mei"
    },
    {
      "slot": 18,
      "phase": "Industri",
      "date": "3-4 Mei"
    }
  ],
  "common": [
    {
      "slot": 1,
      "title": "Orientasi, SOP & K3",
      "lesson": "Peran studio; cara aman membawa alat, menata kabel dan daya; izin subjek, akses file, kerahasiaan klien.",
      "practice": "Ikuti tur studio, simulasi brief, setup dan bongkar alat bersama mentor; lakukan diagnostik karya sederhana.",
      "evidence": "Checklist K3, 1 karya diagnostik, catatan kemampuan awal.",
      "criteria": "Alat kembali utuh, paham jalur bantuan dan batas akses; mentor mengesahkan kesiapan.",
      "check": "Sebutkan tiga risiko kerja dan tindakan pencegahannya."
    },
    {
      "slot": 2,
      "title": "Brief & literasi visual",
      "lesson": "Audiens, tujuan, pesan, format; komposisi, hierarki, warna; referensi legal dan prinsip ATM (amati, tiru untuk studi, modifikasi orisinal).",
      "practice": "Analisis dua referensi; buat brief, moodboard, sketsa atau storyboard untuk satu tema studio.",
      "evidence": "Brief 1 halaman, 2 referensi tercatat, 1 konsep.",
      "criteria": "Tujuan, audiens, format, dan sumber referensi jelas; konsep bukan salinan.",
      "check": "Apa beda inspirasi visual dengan menyalin karya?"
    },
    {
      "slot": 9,
      "title": "Evaluasi tengah & revisi",
      "lesson": "Quality control, rubrik, feedback spesifik, perbandingan versi dan target perbaikan.",
      "practice": "Pilih dua tugas dari M03-M08, nilai dengan rubrik bersama mentor, lalu revisi minimal sekali.",
      "evidence": "2 before/after, catatan feedback dan rencana minggu selanjutnya.",
      "criteria": "Ada perbaikan terukur sesuai brief dan alasan keputusan yang jelas.",
      "check": "Feedback mana yang paling berdampak pada kualitas hasilmu?"
    },
    {
      "slot": 13,
      "title": "Layanan & workflow studio",
      "lesson": "Komunikasi klien, batas janji, brief, QC, delivery, nama file, izin publikasi.",
      "practice": "Roleplay klien, kreator dan editor; buat cek kualitas sebelum serah terima.",
      "evidence": "Brief, daftar QC, draft pesan delivery.",
      "criteria": "Hasil sesuai format, data privat tidak dibagikan, komunikasi sopan.",
      "check": "Apa yang harus diperiksa sebelum mengirim hasil ke klien?"
    },
    {
      "slot": 14,
      "title": "Produksi terbimbing",
      "lesson": "Pembagian peran, call sheet/rundown, handoff, risiko lokasi, supervisi.",
      "practice": "Kerjakan mini produksi sesuai jalur atau bantu proyek yang diizinkan; mentor mengawasi alat dan keputusan.",
      "evidence": "Rundown, daftar peran, bukti karya sesuai jalur dan logbook.",
      "criteria": "Tugas aman, tepat peran, dapat ditelusuri dan tidak mengganggu produksi.",
      "check": "Bagaimana cara mengomunikasikan kendala kepada tim?"
    },
    {
      "slot": 15,
      "title": "Pra-produksi capstone",
      "lesson": "Tujuan, audiens, konsep, referensi, jadwal, sumber daya, izin dan risiko.",
      "practice": "Usulkan proyek akhir sesuai jalur, buat moodboard serta shotlist/storyboard/wireframe sederhana; minta persetujuan.",
      "evidence": "Proposal 1 halaman, timeline, konsep dan checklist izin.",
      "criteria": "Ruang lingkup realistis dan persetujuan mentor didapat sebelum eksekusi.",
      "check": "Bagian rencana mana yang paling berisiko dan bagaimana mitigasinya?"
    },
    {
      "slot": 16,
      "title": "Eksekusi capstone & QC",
      "lesson": "Produksi, pengelolaan file, iterasi, ekspor, pemeriksaan kualitas dan backup.",
      "practice": "Eksekusi proyek sesuai proposal; dokumentasikan proses dan minimal satu siklus revisi.",
      "evidence": "File kerja yang diizinkan, output final sesuai jalur, feedback dan QC.",
      "criteria": "Brief terpenuhi, hasil layak dipresentasikan dan arsip tertata.",
      "check": "Apa perubahan paling penting antara versi awal dan final?"
    },
    {
      "slot": 17,
      "title": "Portofolio & laporan PKL",
      "lesson": "Kurasi karya, bangun narasi masalah-proses-hasil, kredit, izin, refleksi dan laporan.",
      "practice": "Pilih karya terbaik jalurmu; susun PDF/album/reel dan laporan dengan logbook.",
      "evidence": "Portofolio sesuai target jalur, laporan, logbook dan daftar izin.",
      "criteria": "Karya relevan, asli/berizin, keputusan bisa dijelaskan, bukti lengkap.",
      "check": "Karya mana yang paling mewakili kemampuanmu, dan kenapa?"
    },
    {
      "slot": 18,
      "title": "Presentasi & evaluasi akhir",
      "lesson": "Presentasi karya, demonstrasi kompetensi, refleksi dan rencana pengembangan.",
      "practice": "Presentasikan 5-10 menit; serahkan arsip latihan dan alat, bahas nilai bersama mentor.",
      "evidence": "Portofolio, lembar nilai, refleksi dan checklist serah terima.",
      "criteria": "Menjawab pertanyaan dengan bukti; status modul dan feedback dituntaskan.",
      "check": "Apa tiga kompetensi yang meningkat dan satu target berikutnya?"
    }
  ],
  "tracks": [
    {
      "id": "dkv",
      "label": "Desain Komunikasi Visual",
      "major": "DKV",
      "description": "Identitas visual, desain promosi, konten digital dan motion dasar.",
      "portfolio": "6-8 desain pilihan, 1 mini brand guide, 1 motion 10-15 detik.",
      "capstone": "Paket kampanye: poster, feed, story dan panduan visual ringkas.",
      "modules": [
        {
          "slot": 3,
          "title": "Komposisi & layout",
          "lesson": "Grid, alignment, proximity, whitespace dan focal point.",
          "practice": "Buat 3 alternatif layout poster dari brief yang sama.",
          "evidence": "3 sketsa + 1 layout final.",
          "criteria": "Hierarki jelas, margin/grid konsisten, pesan terbaca.",
          "check": "Mana elemen pertama yang harus terbaca?"
        },
        {
          "slot": 4,
          "title": "Tipografi & warna",
          "lesson": "Anatomi tipe, pasangan font, contrast, palet, aksesibilitas dan lisensi.",
          "practice": "Rancang poster tipografis; uji tampilan kecil dan kontras.",
          "evidence": "2 poster, swatch, sumber font.",
          "criteria": "Teks utama mudah dibaca, warna sesuai mood, jarak rapi.",
          "check": "Bagaimana ukuran dan bobot font membentuk hierarki?"
        },
        {
          "slot": 5,
          "title": "Identitas visual",
          "lesson": "Logo/wordmark, tone visual, elemen grafis, konsistensi brand.",
          "practice": "Buat identitas untuk proyek simulasi dari sketsa orisinal.",
          "evidence": "Mini brand guide: mark, palet, tipe, contoh aplikasi.",
          "criteria": "Identitas konsisten, tidak meniru logo pihak lain.",
          "check": "Apa aturan penggunaan identitas ini?"
        },
        {
          "slot": 6,
          "title": "Desain promosi",
          "lesson": "Brief kampanye, CTA, copy pendek, format cetak/digital dan safe area.",
          "practice": "Buat paket poster A4 dan konten IG dari satu kampanye.",
          "evidence": "Poster PDF + feed JPG/PNG + story.",
          "criteria": "Pesan dan CTA jelas, ukuran dan margin benar.",
          "check": "Apa perbedaan desain untuk cetak dan layar?"
        },
        {
          "slot": 7,
          "title": "Aset & file kerja",
          "lesson": "Vector/raster, resolusi, warna cetak/layar, layer, versi, sumber legal.",
          "practice": "Rapikan file proyek; buat versi v01/v02 serta backup non-destruktif.",
          "evidence": "Struktur folder, file editable, daftar aset/lisensi.",
          "criteria": "File dapat diedit ulang, sumber dan versi tertelusur.",
          "check": "Kapan sebaiknya memakai vector dibanding raster?"
        },
        {
          "slot": 8,
          "title": "Desain digital & ekspor",
          "lesson": "Layout adaptif untuk feed/story, konsistensi seri, kompresi, QC.",
          "practice": "Adaptasi satu visual ke tiga rasio tanpa merusak pesan.",
          "evidence": "3 output digital + file kerja.",
          "criteria": "Tidak ada crop penting; teks aman dan ukuran sesuai brief.",
          "check": "Bagaimana cara memastikan teks tetap aman di story?"
        },
        {
          "slot": 10,
          "title": "Visual retouch & compositing",
          "lesson": "Masking, seleksi, adjustment non-destruktif, bayangan, etika manipulasi.",
          "practice": "Buat komposit produk latihan dari aset milik sendiri/berizin.",
          "evidence": "1 komposit before/after, layer dan kredit.",
          "criteria": "Tepi bersih, cahaya masuk akal, manipulasi dijelaskan.",
          "check": "Kenapa edit non-destruktif penting?"
        },
        {
          "slot": 11,
          "title": "Kampanye & ATM",
          "lesson": "Analisis sistem visual, variasi desain, kreativitas dan hak cipta.",
          "practice": "Analisis satu referensi, studi struktur lalu buat kampanye orisinal.",
          "evidence": "2 desain satu seri + alasan visual.",
          "criteria": "Konsisten tetapi tidak duplikasi referensi atau aset.",
          "check": "Apa yang kamu modifikasi untuk membuatnya orisinal?"
        },
        {
          "slot": 12,
          "title": "Motion graphic dasar",
          "lesson": "Keyframe, easing, timing, keterbacaan dan ekspor vertikal.",
          "practice": "Animasi judul/CTA 10-15 detik dengan aset legal atau tanpa audio.",
          "evidence": "Storyboard, file kerja, MP4.",
          "criteria": "Gerak mendukung pesan, teks terbaca, tidak ada frame rusak.",
          "check": "Kapan gerak justru mengganggu pesan?"
        }
      ]
    },
    {
      "id": "multimedia",
      "label": "Multimedia",
      "major": "Multimedia / DKV lintas media",
      "description": "Produksi lintas foto, video, desain dan distribusi konten.",
      "portfolio": "4 foto, 3 desain, 2 video pendek dan 1 paket konten.",
      "capstone": "Paket konten terintegrasi: 3 foto, 2 desain, 1 reel 15-30 detik.",
      "modules": [
        {
          "slot": 3,
          "title": "Storytelling lintas media",
          "lesson": "Tujuan konten, narasi visual, shot size, storyboard dan format platform.",
          "practice": "Rancang storyboard 6 panel untuk promosi simulasi.",
          "evidence": "Storyboard + shotlist + tujuan audiens.",
          "criteria": "Urutan awal-isi-akhir jelas, shot punya fungsi.",
          "check": "Apa fungsi shot pembuka?"
        },
        {
          "slot": 4,
          "title": "Produksi gambar & suara",
          "lesson": "Exposure/fokus kamera atau HP, framing, cahaya dasar, suara bersih.",
          "practice": "Rekam 6 shot dan 2 sampel audio pada kondisi aman.",
          "evidence": "6 klip, 2 audio, catatan pengaturan.",
          "criteria": "Subjek jelas, audio dapat dipahami, tidak clipping.",
          "check": "Bagaimana mengurangi noise tanpa mengorbankan subjek?"
        },
        {
          "slot": 5,
          "title": "Foto konten & desain",
          "lesson": "Komposisi, pencahayaan ringan, tipografi, palet, safe area.",
          "practice": "Buat 4 foto untuk konten dan satu visual feed.",
          "evidence": "4 JPG + 1 feed editable.",
          "criteria": "Visual konsisten, teks terbaca, subjek berizin.",
          "check": "Bagaimana foto mendukung pesan desain?"
        },
        {
          "slot": 6,
          "title": "Video pendek",
          "lesson": "Shotlist, coverage B-roll, kontinuitas, framing vertikal.",
          "practice": "Rekam konten 15-30 detik dari brief sederhana.",
          "evidence": "Footage terpilih, working cut, shotlist.",
          "criteria": "Ada alur, framing stabil, setiap shot berguna.",
          "check": "Apa fungsi B-roll dalam video pendek?"
        },
        {
          "slot": 7,
          "title": "Manajemen media",
          "lesson": "Nama file, folder media/proyek/export, backup, proxy dan lisensi.",
          "practice": "Organisasi aset satu proyek; cek jumlah file dan backup.",
          "evidence": "Struktur folder, daftar aset, bukti backup.",
          "criteria": "Media dapat ditemukan; original dipertahankan.",
          "check": "Kenapa jangan menghapus footage sumber saat editing?"
        },
        {
          "slot": 8,
          "title": "Editing & distribusi",
          "lesson": "Cutting, pacing, tone warna, volume, subtitle, format ekspor.",
          "practice": "Edit reel 15-30 detik dengan audio sendiri/berizin atau tanpa audio.",
          "evidence": "MP4 + timeline + subtitle bila dialog.",
          "criteria": "Cut tepat, suara jelas, format sesuai platform.",
          "check": "Bagaimana menyeimbangkan dialog dan musik legal?"
        },
        {
          "slot": 10,
          "title": "Retouch & motion",
          "lesson": "Koreksi foto dasar, keyframe, easing, teks dan masking.",
          "practice": "Buat thumbnail dan bumper 5-10 detik untuk reel sendiri.",
          "evidence": "Thumbnail + bumper + file kerja.",
          "criteria": "Warna konsisten, motion tidak menutup pesan.",
          "check": "Apa beda koreksi warna dan efek dekoratif?"
        },
        {
          "slot": 11,
          "title": "Paket konten kampanye",
          "lesson": "Pilar konten, kalender, CTA, sistem identitas dan ATM orisinal.",
          "practice": "Rancang kalender 1 minggu dan 3 konten lintas format.",
          "evidence": "Kalender, desain feed, story, video.",
          "criteria": "Pesan konsisten, format sesuai, aset legal.",
          "check": "Bagaimana mengadaptasi pesan ke tiga format?"
        },
        {
          "slot": 12,
          "title": "Produksi mini terintegrasi",
          "lesson": "Pre-pro, shooting, edit, QC, delivery per kanal.",
          "practice": "Kerjakan mini paket foto/desain/reel dengan tim kecil.",
          "evidence": "3 JPG, 1 desain, 1 reel 15-30 detik.",
          "criteria": "Paket saling mendukung brief dan terdokumentasi.",
          "check": "Apa hambatan saat handoff antarperan?"
        }
      ]
    },
    {
      "id": "fotografi",
      "label": "Fotografi",
      "major": "Fotografi / Multimedia / DKV",
      "description": "Kamera, lighting, portrait, produk, dokumentasi dan editing.",
      "portfolio": "15-20 foto pilihan lintas jenis, contact sheet dan before/after.",
      "capstone": "Seri 8-12 foto final dengan brief, shotlist dan minimal satu revisi.",
      "modules": [
        {
          "slot": 3,
          "title": "Dasar kamera & exposure",
          "lesson": "ISO, shutter, aperture, mode fokus, white balance, RAW/JPG.",
          "practice": "Foto objek di tiga pengaturan exposure dan uji fokus/gerak.",
          "evidence": "6 foto + EXIF atau catatan pengaturan.",
          "criteria": "Fokus tepat; perubahan exposure dapat dijelaskan.",
          "check": "Kapan shutter lebih cepat diperlukan?"
        },
        {
          "slot": 4,
          "title": "Komposisi & cahaya",
          "lesson": "Framing, angle, wide-detail, arah/kualitas cahaya, modifier dan reflector.",
          "practice": "Buat seri 3 setup aman dengan wide, medium, detail.",
          "evidence": "6 foto + diagram lighting.",
          "criteria": "Subjek jelas, cahaya terkendali, setup aman.",
          "check": "Bagaimana arah cahaya mengubah karakter subjek?"
        },
        {
          "slot": 5,
          "title": "Portrait & posing",
          "lesson": "Komunikasi model, consent, pose, ekspresi, individu/grup.",
          "practice": "Potret individu dan grup simulasi dengan arahan santun.",
          "evidence": "6 foto portrait final.",
          "criteria": "Fokus mata tepat, framing aman, izin didapat.",
          "check": "Bagaimana memberi arahan pose tanpa membuat model tidak nyaman?"
        },
        {
          "slot": 6,
          "title": "Fotografi produk",
          "lesson": "Brief produk, styling, hero-detail, tekstur dan warna.",
          "practice": "Foto satu produk latihan dari beberapa sudut.",
          "evidence": "5 foto produk + brief.",
          "criteria": "Produk terbaca, warna realistis, latar terkontrol.",
          "check": "Apa perbedaan hero shot dan detail shot?"
        },
        {
          "slot": 7,
          "title": "Culling & manajemen file",
          "lesson": "Folder, nama file, seleksi teknis, backup verifikasi dan privasi.",
          "practice": "Susun set latihan, beri rating tanpa menghapus original.",
          "evidence": "Contact sheet, struktur folder, cek backup.",
          "criteria": "Sumber terjaga, hasil pilih dapat ditelusuri.",
          "check": "Apa yang kamu periksa saat culling?"
        },
        {
          "slot": 8,
          "title": "Editing foto dasar",
          "lesson": "Exposure, white balance, tone, crop, konsistensi antarframe, ekspor.",
          "practice": "Edit satu seri 8 foto dengan Lightroom atau setara.",
          "evidence": "8 before/after, JPG final, catatan koreksi.",
          "criteria": "Warna, skin tone bila ada, exposure dan crop konsisten.",
          "check": "Bagaimana menjaga warna seri tetap konsisten?"
        },
        {
          "slot": 10,
          "title": "Retouch natural & etika",
          "lesson": "Spot removal, tekstur kulit, masking, batas manipulasi dan privasi.",
          "practice": "Retouch tiga foto latihan; simpan versi asli.",
          "evidence": "3 before/after + daftar tindakan.",
          "criteria": "Hasil natural, identitas tidak berubah, manipulasi penting dijelaskan.",
          "check": "Apa batas retouch yang wajar?"
        },
        {
          "slot": 11,
          "title": "Foto storytelling & dokumentasi",
          "lesson": "Shot sequence, momen, wide-medium-detail, visual narrative dan consent.",
          "practice": "Buat dokumentasi aktivitas simulasi dari pembuka sampai penutup.",
          "evidence": "8 foto berurutan + caption pendek.",
          "criteria": "Alur jelas, variasi framing, izin terjaga.",
          "check": "Shot apa yang membantu menjelaskan konteks?"
        },
        {
          "slot": 12,
          "title": "Set foto kampanye",
          "lesson": "Moodboard, shotlist, continuity, warna dan adaptasi crop platform.",
          "practice": "Buat set foto promosi satu tema dengan variasi komposisi.",
          "evidence": "6 JPG + shotlist + 1 cover konten.",
          "criteria": "Seri konsisten dan siap pakai sesuai brief.",
          "check": "Bagaimana mengarahkan visual sebelum shooting?"
        }
      ]
    },
    {
      "id": "videografi",
      "label": "Videografi",
      "major": "Videografi / Multimedia / Broadcasting",
      "description": "Kamera video, audio, coverage, editing dan storytelling.",
      "portfolio": "2-3 video pendek, 1 title motion dan showreel 45-60 detik.",
      "capstone": "Satu film/reel recap 60-120 detik atau paket video setara.",
      "modules": [
        {
          "slot": 3,
          "title": "Kamera video & framing",
          "lesson": "Resolusi, frame rate, shutter, exposure, WB, fokus dan shot size.",
          "practice": "Rekam 6 klip dengan variasi framing dan gerak kamera aman.",
          "evidence": "6 klip + catatan pengaturan.",
          "criteria": "Exposure/fokus stabil; frame rate sesuai output.",
          "check": "Kenapa frame rate dan shutter harus dipertimbangkan bersama?"
        },
        {
          "slot": 4,
          "title": "Lighting & audio",
          "lesson": "Cahaya utama/fill, stabilisasi, jarak mic, level audio dan room tone.",
          "practice": "Buat tiga setup cahaya dan rekam dua sampel dialog/ambience.",
          "evidence": "3 klip, 2 audio, diagram setup.",
          "criteria": "Wajah terbaca; suara jelas tanpa clipping; kabel aman.",
          "check": "Bagaimana mendapatkan dialog yang bersih?"
        },
        {
          "slot": 5,
          "title": "Shotlist & coverage",
          "lesson": "Storyboard, continuity, establishing shot, aksi, reaction, B-roll.",
          "practice": "Dokumentasikan kegiatan simulasi dengan wide-medium-detail.",
          "evidence": "Shotlist + minimal 10 klip terpilih.",
          "criteria": "Coverage cukup, kontinuitas logis, izin subjek ada.",
          "check": "Apa risiko jika tidak memiliki B-roll?"
        },
        {
          "slot": 6,
          "title": "Produksi interview & event",
          "lesson": "Brief narasumber, pertanyaan, consent, komposisi dan catatan audio.",
          "practice": "Rekam wawancara simulasi dan aktivitas pendukung.",
          "evidence": "1 interview 30-60 detik raw + 6 B-roll.",
          "criteria": "Suara jelas, pertanyaan santun, footage berizin.",
          "check": "Bagaimana menyiapkan narasumber sebelum rekam?"
        },
        {
          "slot": 7,
          "title": "Media, proxy & backup",
          "lesson": "Folder footage/audio/project, penamaan, proxy, relink dan verifikasi backup.",
          "practice": "Ingest media proyek; buat working copy dan cek relink.",
          "evidence": "Struktur folder, proyek editable, bukti backup.",
          "criteria": "Original utuh, timeline dapat dibuka tanpa media hilang.",
          "check": "Kapan proxy membantu workflow?"
        },
        {
          "slot": 8,
          "title": "Editing video dasar",
          "lesson": "Rough/fine cut, pacing, J/L cut, audio level, ekspor.",
          "practice": "Edit rangkaian latihan menjadi video 30-60 detik.",
          "evidence": "Timeline, MP4, catatan cut dan audio.",
          "criteria": "Alur jelas, cut/audio rapi, tidak ada media offline.",
          "check": "Bagaimana pacing berubah untuk tujuan berbeda?"
        },
        {
          "slot": 10,
          "title": "Color correction & sound",
          "lesson": "Exposure/WB, shot matching, loudness relatif, noise dan mixing dialog.",
          "practice": "Koreksi 5 shot dan seimbangkan dialog/ambience.",
          "evidence": "Before/after 5 shot + versi MP4.",
          "criteria": "Warna antarshot konsisten dan dialog terdengar jelas.",
          "check": "Apa beda color correction dan grading?"
        },
        {
          "slot": 11,
          "title": "Kinetic title & storytelling",
          "lesson": "Tipografi, keyframe, easing, caption, transisi fungsional dan izin audio.",
          "practice": "Buat title 5-10 detik dan masukkan pada video latihan.",
          "evidence": "Title, file kerja, video versi revisi.",
          "criteria": "Judul terbaca, motion mendukung cerita, aset legal.",
          "check": "Kapan transisi sederhana lebih tepat?"
        },
        {
          "slot": 12,
          "title": "Reels & recap",
          "lesson": "Hook visual, alur 15-30 detik, ritme, format vertikal, safe area.",
          "practice": "Buat satu reel dan satu teaser dari footage latihan.",
          "evidence": "2 MP4 + shotlist + thumbnail.",
          "criteria": "Pesan jelas, teks aman, audio legal atau tanpa audio.",
          "check": "Apa yang membuat hook tetap relevan dengan brief?"
        }
      ]
    }
  ],
  "rubric": [
    {
      "label": "Teknik & kualitas",
      "weight": 35
    },
    {
      "label": "Kesesuaian brief",
      "weight": 30
    },
    {
      "label": "Proses & revisi",
      "weight": 20
    },
    {
      "label": "Profesionalisme",
      "weight": 15
    }
  ]
};

export function academyTrack(id: unknown): AcademyTrack | undefined {
  return curriculum.tracks.find((track) => track.id === id);
}

export function modulesFor(id: TrackId): AcademyModule[] {
  const track = academyTrack(id);
  if (!track) return [];
  return [...curriculum.common, ...track.modules].sort((a, b) => a.slot - b.slot);
}

export function moduleCode(slot: number) {
  return 'M' + String(slot).padStart(2, '0');
}

export function validCompletedSlots(id: TrackId, completed: readonly number[]) {
  const allowed = new Set(modulesFor(id).map((module) => module.slot));
  return [...new Set(completed.filter((slot) => allowed.has(slot)))].sort((a, b) => a - b);
}

export function learningProgress(id: TrackId, completed: readonly number[]) {
  const modules = modulesFor(id);
  const slots = validCompletedSlots(id, completed);
  return {
    completed: slots.length,
    total: modules.length,
    percent: modules.length ? Math.round(100 * slots.length / modules.length) : 0,
    next: modules.find((module) => !slots.includes(module.slot))?.slot ?? null,
  };
}
