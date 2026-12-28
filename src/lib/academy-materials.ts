// Bahan ajar orisinal STUDIO 8 Academy • PKL DKV 2027.
// Rentang minggu adalah rencana belajar, bukan hari wajib absen.
export type CheckQuestion = { question:string; choices:readonly string[]; correct:number; explanation:string };
export type Material = {
  reading: readonly [string,string,string];
  practice: readonly string[];
  evidence: readonly string[];
  technique: readonly [string,string,string];
  brief: readonly [string,string,string];
  process: readonly [string,string,string];
  professional: readonly [string,string,string];
  quiz: CheckQuestion;
};
const q=(question:string,choices:string[],correct:number,explanation:string):CheckQuestion=>({question,choices,correct,explanation});
export const MATERIALS: readonly Material[] = [
{
 reading:[
  'SOP adalah urutan kerja yang mengurangi kesalahan dan risiko. Sebelum pemotretan, tanyakan brief, periksa izin, daftar alat dan jalur kabel. Pasang pemberat pada stand sesuai petunjuk mentor, jangan menghalangi jalur keluar, dan laporkan alat rusak. Hentikan kerja jika kondisi tidak aman; jangan mencoba memperbaiki listrik sendiri.',
  'Kenali body kamera, lensa, kartu memori, baterai, tripod, stand, modifier dan lampu. Cek kondisi alat saat mengambil dan mengembalikan; pasang lensa di tempat bersih dengan kamera mati sesuai petunjuk alat. Jangan menyentuh sensor, mengarahkan kamera ke matahari, atau memindahkan lampu panas tanpa pengawasan.',
  'Foto pelanggan adalah data pribadi: minta izin sesuai tujuan yang disepakati, jangan mengunggah ke akun pribadi, dan jangan menyebarkan folder klien. Gunakan folder training berisi objek latihan atau model yang setuju. Salin file ke media yang disetujui, periksa hasil salinan sebelum menghapus kartu, dan laporkan kejadian kepada mentor.'
 ],
 practice:['4 Januari: kenali area studio, alur masuk/pulang, kontak mentor dan aturan privasi.','5 Januari libur nasional: tidak ada kewajiban hadir atau tugas.','6–7 Januari (atau hari yang disepakati): inventaris alat, siapkan set aman dengan mentor, tulis brief objek latihan, ambil satu foto uji.','8 Januari: cek ulang alat dan backup; tulis refleksi dan minta sign-off mentor.'],
 evidence:['Checklist setup dan pengembalian alat','Brief latihan: tujuan, objek, output, tenggat','Catatan foto uji, lokasi backup dan konfirmasi mentor'],
 technique:['Mengidentifikasi kamera, lensa, lampu dan fungsi dasar','Memeriksa kondisi alat sebelum/sesudah digunakan','Menyiapkan stand dan kabel sesuai SOP mentor'],
 brief:['Tujuan foto dan audiens ditulis','Output dan batas waktu jelas','Foto uji sesuai brief'],
 process:['Checklist lengkap dan ditandai','Salinan diperiksa sebelum kartu dibersihkan','Catatan kendala dan solusi ditulis'],
 professional:['Menjaga keselamatan area kerja','Memastikan izin penggunaan objek/foto','Berkomunikasi dan melapor kepada mentor'],
 quiz:q('Setelah menyalin foto dari kartu memori, tindakan tepat sebelum memformat kartu?', ['Langsung format kartu','Periksa file salinan dan backup yang disetujui','Unggah foto pelanggan ke akun pribadi'],1,'Salinan harus bisa dibuka dan diverifikasi; izin penggunaan foto tetap berlaku.')
},
{
 reading:[
  'Aperture (f-number) mengatur ukuran bukaan lensa. Angka kecil seperti f/2.8 memberi bukaan lebih besar dan cenderung menghasilkan ruang tajam lebih tipis dibanding f/8 pada jarak yang sama. Gunakan f-number lebih besar saat beberapa subjek perlu tajam, sambil mengecek cahaya dan fokus.',
  'Shutter speed menentukan lama sensor menerima cahaya. 1/500 detik lebih singkat daripada 1/60; gerakan lebih mungkin beku tetapi cahaya yang masuk berkurang. Untuk objek diam gunakan titik fokus tunggal; untuk objek bergerak coba autofocus kontinu jika kamera mendukung. Perbesar hasil untuk memeriksa fokus, bukan hanya layar kecil.',
  'ISO adalah penguatan sinyal pada kamera digital. ISO lebih tinggi membantu tampilan eksposur saat cahaya terbatas, tetapi dapat memperlihatkan noise dan mengurangi ruang pemulihan highlight. Ubah satu variabel, kompensasi jika perlu, lalu baca histogram dan catat EXIF agar hasil dapat dijelaskan.'
 ],
 practice:['Pilih benda diam dan cahaya tetap; matikan lampu tambahan yang berubah-ubah.','Ambil pasangan f/2.8 (atau bukaan terlebar yang tersedia) dan f/8; kompensasikan eksposur.','Foto gerak aman dengan 1/60 dan 1/500 detik, sesuaikan ISO/bukaan; bandingkan blur.','Ambil pasangan ISO rendah/tinggi, bandingkan noise pada 100%, catat pengaturan dan alasan.'],
 evidence:['6 foto (3 pasang perbandingan), file asli/EXIF','Tabel aperture, shutter speed, ISO dan hasil tiap foto','Kesimpulan: pengaturan yang dipilih untuk dua situasi'],
 technique:['Perubahan depth of field dapat terlihat','Gerak beku/blur sesuai perbandingan shutter','Eksposur dan fokus subjek terkendali'],
 brief:['Enam foto lengkap dan diberi label','Tiga variabel diperbandingkan secara terencana','Alasan hasil dijelaskan dengan benar'],
 process:['EXIF tiap foto dicatat','Variabel lain dikendalikan atau perubahan dijelaskan','File asli dan salinan tersimpan rapi'],
 professional:['Menggunakan alat sesuai instruksi','Memilih latihan gerak tanpa membahayakan orang','Meninjau hasil dan meminta masukan'],
 quiz:q('Jika gerakan tangan kabur pada 1/60 detik, pengaturan pertama untuk membekukannya?', ['Shutter lebih cepat, lalu kompensasi eksposur','Perbesar f-number saja','Turunkan ISO tanpa perubahan lain'],0,'Waktu eksposur lebih singkat mengurangi blur gerak, tetapi cahaya perlu diseimbangkan.')
},
{
 reading:[
  'Rule of thirds membagi bidang menjadi sembilan bagian; meletakkan titik penting dekat garis atau persilangan dapat memberi keseimbangan. Negative space memberi ruang bernapas dan tempat teks. Aturan bukan kewajiban: foto simetris atau centered juga sah jika mendukung pesan.',
  'Framing menggunakan elemen sekitar sebagai bingkai; leading lines membawa mata menuju objek. Sudut rendah memberi kesan dominan, sudut tinggi bisa membuat pola atau jarak terlihat. Jaga tepi frame: garis atau benda yang tumbuh dari kepala subjek dapat mengalihkan perhatian.',
  'Hierarki visual berarti menentukan apa yang harus terlihat pertama, kedua, dan terakhir. Kontras warna/cahaya, ukuran, posisi dan fokus membantu. Mulailah dari satu kalimat pesan, lalu potret alternatif dengan posisi dan crop berbeda; mintalah orang lain menyebutkan fokus pertamanya.'
 ],
 practice:['Pilih satu objek yang aman dengan pesan visual sederhana.','Potret rule of thirds, centered/simetri, framing, leading lines dan negative space.','Bandingkan jarak, sudut tinggi/rendah dan tepi frame; potret ulang bila distraksi mengganggu.','Beri caption tujuan setiap gambar dan uji kepada teman: apakah pesan terbaca?'],
 evidence:['5 foto dengan label teknik komposisi','Tujuan visual 1–2 kalimat per foto','Satu revisi setelah uji pembaca'],
 technique:['Titik fokus jelas di tiap foto','Lima teknik komposisi dapat dibedakan','Tepi frame dan latar tidak mengganggu pesan'],
 brief:['Lima foto menjawab pesan yang ditetapkan','Caption menjelaskan pilihan komposisi','Ruang teks digunakan bila dituju untuk promosi'],
 process:['Mencoba alternatif sudut/framing','Mencatat hasil uji pembaca','Merevisi satu foto berdasarkan feedback'],
 professional:['Menghormati ruang dan privasi subjek','Bersedia menerima kritik spesifik','Tidak mengambil gambar tanpa izin di area terbatas'],
 quiz:q('Foto akan digunakan sebagai poster dengan teks di kanan. Komposisi yang paling berguna?', ['Crop sangat rapat tanpa ruang','Tempatkan subjek di tengah semua foto','Sisakan negative space bersih di kanan'],2,'Ruang kosong yang sengaja disediakan memberi tempat teks tanpa menutupi subjek.')
},
{
 reading:[
  'Arah dan ukuran relatif sumber cahaya menentukan bentuk bayangan. Front light cenderung meratakan bentuk; side light menonjolkan volume; back light membentuk rim/siluet. Sumber besar relatif terhadap subjek (misalnya softbox dekat dalam jarak aman) menghasilkan transisi bayangan lebih lembut. Bedakan arah dari kualitas cahaya.',
  'Key light adalah sumber utama. Fill light atau reflektor mengontrol gelapnya sisi bayangan tanpa harus sama kuat dengan key. Mulai satu lampu, periksa hasil, lalu tambah fill bila detail hilang. Jaga jarak aman, beban stand, suhu lampu dan akses jalan; mentor mengawasi pemindahan.',
  'Bandingkan foto dengan subjek, posisi kamera dan pengaturan sebanding; ubah arah cahaya satu per satu. Amati catchlight, bayangan hidung, detail tekstur, clipping highlight dan separasi latar. Sketsa posisi lampu, subjek, kamera; simpulkan arah mana yang paling sesuai untuk mood brief.'
 ],
 practice:['Gunakan manekin/benda latihan atau model yang setuju; mentor memeriksa stand dan kabel.','Front light: arahkan sumber dari depan, foto sekali, catat arah dan jarak perkiraan.','Side light ±90°: pindahkan lampu bersama mentor, foto; lalu back light, tambah reflektor bila perlu.','Bandingkan tiga hasil pada layar yang sama, jelaskan bayangan, volume, reflektor dan pilihan mood; foto ulang jika perlu.'],
 evidence:['3 foto asli berlabel front, side, back','3 sketsa setup (posisi lampu, subjek, kamera) dan pengaturan','Catatan perbandingan bayangan/detail serta pilihan terbaik'],
 technique:['Tiga arah cahaya terlihat berbeda dan benar','Detail subjek terkontrol, fokus dan exposure wajar','Fill/reflektor digunakan atau kebutuhan dijelaskan'],
 brief:['Tiga foto sesuai arah yang diminta','Mood pilihan akhir dijelaskan dari bukti visual','Diagram setup sesuai hasil foto'],
 process:['Setup dicatat per foto','Ada perbandingan dan evaluasi hasil','File diberi label dan siap review'],
 professional:['Stand, kabel, suhu lampu aman menurut mentor','Izin model atau objek latihan terkonfirmasi','Mengembalikan alat dan menerima koreksi'],
 quiz:q('Untuk menonjolkan tekstur dan volume wajah dibanding cahaya dari depan, coba arah apa?', ['Side light','Cahaya depan persis dari sumbu kamera','Tambah saturasi di editing'],0,'Arah samping membuat perbedaan terang dan bayangan yang menunjukkan volume.')
},
{
 reading:[
  'Moodboard menyatukan arah visual: suasana, warna, framing dan pose. Pilih 3–5 referensi yang boleh digunakan sebagai inspirasi; jangan menyalin karya orang lain secara identik. Tuliskan pesan, misalnya profesional, ramah atau energik, dan sesuaikan latar serta pencahayaan.',
  'Pengarahan pose dimulai dari komunikasi. Tanyakan kenyamanan, beri contoh pose dengan tubuh sendiri, dan hindari menyentuh atau memaksa model. Hormati penolakan; gunakan hanya foto dengan izin yang sesuai. Arahkan bahu, dagu, pandangan dan tangan dengan instruksi pendek.',
  'Close-up menonjolkan ekspresi, medium shot memberi konteks tubuh, dan full body memperlihatkan pose dan busana. Jaga fokus mata terdekat jika itu tujuan foto; perhatikan crop di sendi, proporsi, serta latar. Bandingkan konsistensi seri, bukan membuat semua ekspresi sama.'
 ],
 practice:['Buat moodboard dan daftar 5 pose aman.','Minta persetujuan model atau gunakan manekin/mentor-approved subject.','Potret variasi close-up, medium dan full body; ubah sedikit sudut dan ekspresi.','Pilih lima foto, minta review kenyamanan dan kecocokan mood.'],
 evidence:['Moodboard dan brief pose','5 portrait final beragam framing','Catatan izin dan evaluasi: apa yang berubah setelah pengarahan'],
 technique:['Mata atau titik fokus yang dituju tajam','Pose, ekspresi, framing beragam dan terarah','Exposure dan latar mendukung mood'],
 brief:['Lima portrait sesuai moodboard','Variasi framing terlihat','Pemilihan foto dijelaskan berdasarkan brief'],
 process:['Shot list dipakai saat pemotretan','Seleksi dilakukan dengan kriteria','Masukan model/mentor ditindaklanjuti'],
 professional:['Persetujuan dan kenyamanan model dihormati','Instruksi pose sopan dan jelas','Tidak memublikasikan tanpa izin'],
 quiz:q('Model menolak satu pose yang ada di moodboard. Tindakan terbaik?', ['Paksa karena sudah sesuai brief','Tawarkan pose alternatif yang nyaman','Potret diam-diam'],1,'Persetujuan dan kenyamanan lebih penting daripada meniru pose referensi.')
},
{
 reading:[
  'Brief produk menjawab: apa manfaat produk, siapa targetnya, dan di media apa foto dipakai? Misalnya botol minum untuk mahasiswa: fokus pada ukuran, tutup dan penggunaan sehari-hari. Buat shot list hero shot, detail, tampak samping, dan konteks pemakaian.',
  'Latar netral dan props membantu produk menonjol. Bersihkan objek, hindari bayangan atau refleksi yang menutupi label, atur lampu/reflector dengan mentor. Untuk benda mengilap, ukuran dan posisi modifier memengaruhi pantulan; gunakan kartu putih/hitam untuk membentuk tepi.',
  'Hero shot adalah tampilan utama yang langsung menunjukkan produk; detail shot menampilkan fitur penting; angle lain menjelaskan bentuk atau skala. Jaga warna produk agar tidak menyesatkan. Sisakan ruang untuk teks bila foto akan menjadi iklan, dan cek keterbacaan logo pada ukuran kecil.'
 ],
 practice:['Pilih produk milik sendiri/studio yang diizinkan dan tulis audiens, pesan, media.','Siapkan latar bersih dan cahaya satu lampu; uji refleksi dan label.','Ambil 4 sudut: hero, detail, samping, konteks penggunaan.','Pilih hasil, cek warna dan label, export salinan sesuai brief.'],
 evidence:['Brief produk dan shot list','4 foto dengan label angle','Catatan QC warna, refleksi, detail dan ekspor'],
 technique:['Label dan detail produk jelas','Refleksi/bayangan tidak menutupi fitur','Warna dan ketajaman sesuai objek'],
 brief:['Empat angle punya fungsi berbeda','Hero shot sesuai target audiens','Ruang/layout mendukung media tujuan'],
 process:['Daftar shot digunakan dan diperiksa','Styling/lighting direvisi bila perlu','Output dan file master dipisah'],
 professional:['Produk dipakai dan dikembalikan dengan aman','Tidak membuat klaim produk palsu','Tidak memakai merek/aset klien tanpa izin'],
 quiz:q('Apa fungsi utama detail shot produk?', ['Menampilkan fitur yang sulit terlihat di hero shot','Menggantikan semua angle lain','Memperbanyak props tanpa tujuan'],0,'Detail shot membantu audiens melihat fitur atau bahan yang penting untuk keputusan mereka.')
},
{
 reading:[
  'RAW menyimpan data sensor dengan fleksibilitas pengolahan lebih besar; JPEG sudah dikompresi dan diproses kamera. Simpan file asli saat tersedia. Gunakan nama seperti TRAINING_20270215_001.RAW, bukan IMG_0001 yang berulang. Pisahkan ORIGINAL, SELECT, EDIT, EXPORT, dan DOCUMENTS.',
  'Seleksi dilakukan bertahap: buang dari daftar pilihan (bukan langsung hapus asli) foto salah fokus/duplikat, lalu beri rating berdasar brief, ekspresi, exposure dan komposisi. Buat contact sheet atau daftar nama file final agar mentor bisa melacak pilihan.',
  'Backup berarti memiliki salinan terpisah yang dapat dipulihkan; satu folder lain di disk yang sama bukan perlindungan dari kerusakan disk. Gunakan media/cloud yang disetujui studio, akses minimum, verifikasi jumlah dan beberapa file acak. Jangan gunakan akun pribadi untuk data pelanggan.'
 ],
 practice:['Gunakan 20–30 foto latihan nonklien; buat folder standar.','Salin file asli, beri nama unik tanpa mengubah ekstensi sembarangan.','Pilih 10 terbaik berdasarkan brief; tulis alasan untuk 3 pilihan.','Buat backup terpisah sesuai izin, verifikasi jumlah dan buka file; catat lokasi dan tanggal.'],
 evidence:['Screenshot struktur folder tanpa informasi pribadi','Daftar 10 pilihan/contact sheet','Log backup dan hasil verifikasi'],
 technique:['Folder dan nama file konsisten','Seleksi mampu membedakan kualitas dari duplikat','Backup terpisah dapat dibuka'],
 brief:['10 gambar terbaik sesuai brief','Tiga alasan seleksi spesifik','Folder hasil mudah ditemukan mentor'],
 process:['Master tidak tertimpa','Jumlah file diperiksa','Log lokasi backup dan waktu verifikasi tersedia'],
 professional:['Akses folder dibatasi sesuai SOP','Tidak menggunakan data klien tanpa izin','Menghindari penghapusan sebelum verifikasi'],
 quiz:q('Memindahkan foto ke folder kedua pada drive yang sama termasuk backup yang cukup terhadap kerusakan drive?', ['Ya, selalu','Ya, jika nama folder berbeda','Tidak; perlu salinan pada media/tempat terpisah yang disetujui'],2,'Kerusakan satu drive dapat menghilangkan kedua folder.')
},
{
 reading:[
  'Histogram menggambarkan distribusi tonal: kiri gelap, kanan terang. Bentuknya tidak harus berada di tengah; foto low-key wajar lebih banyak gelap. Periksa clipping highlight/shadow yang tidak disengaja dan gunakan Exposure, Highlights, Shadows, Whites, Blacks sesuai kebutuhan. RAW memberi kelonggaran, bukan jaminan detail dapat dikembalikan.',
  'White balance mengoreksi bias warna cahaya dengan Temperature dan Tint. Gunakan area netral yang seharusnya abu-abu/putih tidak clipping atau gray card, lalu sesuaikan menurut brief. Hindari memaksa semua foto netral jika suasana hangat memang disengaja. Cek warna kulit/produk.',
  'Gunakan crop dan straighten untuk memperbaiki horizon dan menyusun fokus; jangan crop berlebihan hingga resolusi kurang. Editing non-destruktif menyimpan perubahan sebagai instruksi atau layer. Simpan master, export JPEG sRGB untuk latihan web sesuai ukuran brief, dan cek hasil export.'
 ],
 practice:['Pilih 5 foto latihan dengan masalah berbeda; simpan master.','Perbaiki exposure/histogram dan white balance, bandingkan sebelum/sesudah.','Crop/straighten seperlunya, catat parameter yang diubah dan alasannya.','Export 5 JPEG sRGB sesuai ukuran yang disepakati; periksa visual hasil export dan nama file.'],
 evidence:['5 pasang before/after','Catatan pengaturan dan alasan tiap perubahan','5 file ekspor dengan ukuran dan profil yang dicatat'],
 technique:['Clipping tidak disengaja diminimalkan','WB dan warna kulit/produk wajar','Crop, horizon dan resolusi memenuhi kebutuhan'],
 brief:['Lima before/after lengkap','Hasil konsisten dengan tujuan foto','Format, ukuran dan profil mengikuti brief'],
 process:['Master tetap utuh','Parameter editing didokumentasikan','Hasil ekspor dibuka dan diperiksa'],
 professional:['Edit tidak menyesatkan subjek/produk','Menggunakan aset latihan yang diizinkan','Meminta masukan sebelum hasil final'],
 quiz:q('Histogram foto siluet banyak berada di kiri. Apa kesimpulan?', ['Harus dinaikkan hingga semua di tengah','Belum tentu salah; evaluasi sesuai tujuan dan clipping','Pasti kamera rusak'],1,'Histogram harus dibaca bersama pesan foto, tidak dianggap bentuk ideal tunggal.')
},
{
 reading:[
  'Color grading membangun karakter visual setelah koreksi dasar. Pilih mood dan referensi palet; warna hangat biasanya terasa intim, biru dingin bisa memberi kesan tenang, tetapi makna tergantung konteks. Jangan mengejar preset sebelum exposure dan white balance beres.',
  'Tone curve mengatur hubungan input dan output tonal. Kurva S lembut menambah kontras; perubahan berlebihan dapat menghilangkan detail. HSL mengubah hue, saturation, luminance kelompok warna. Jaga kulit dan warna produk; lakukan perubahan kecil lalu bandingkan before/after.',
  'Pilih satu foto referensi yang seimbang, edit foto tersebut, sinkronkan pengaturan yang cocok ke seri, lalu sesuaikan exposure/WB foto individual. Cek seri berdampingan pada monitor yang sama. Warna layar berbeda dapat memengaruhi persepsi, sehingga ekspor dengan profil yang tepat dan QC.'
 ],
 practice:['Pilih enam foto latihan dari konteks cahaya serupa.','Buat palet/mood singkat, koreksi dasar foto referensi.','Uji kurva dan HSL, sinkronkan pengaturan relevan, sesuaikan tiap foto.','Susun contact sheet, nilai konsistensi tanpa menyamarkan detail, export.'],
 evidence:['6 foto final dan contact sheet','Palet/mood dan satu before/after referensi','Catatan kurva/HSL serta penyesuaian individual'],
 technique:['Tone dan kontras konsisten tanpa clipping berlebih','Warna kulit/produk tidak bergeser tak wajar','Kurva/HSL dipakai sesuai tujuan'],
 brief:['Enam foto menyampaikan mood yang ditentukan','Palet dapat dijelaskan','Hasil berdampingan koheren'],
 process:['Koreksi dasar dilakukan sebelum grading','Sinkronisasi disesuaikan per foto','QC contact sheet dan file ekspor dilakukan'],
 professional:['Tidak menyesatkan warna produk','Memakai foto latihan yang diizinkan','Menerima koreksi berdasarkan brief'],
 quiz:q('Mengapa semua foto tidak cukup disalin preset yang sama tanpa cek?', ['Setiap foto bisa punya exposure/WB berbeda','Preset selalu merusak file','Semua foto wajib berbeda tone'],0,'Sinkronisasi membantu konsistensi, tetapi penyesuaian individual tetap dibutuhkan.')
},
{
 reading:[
  'Review formatif bukan ujian menghukum. Pilih foto sebelumnya yang masih kurang dari brief, identifikasi gejala dan sebab: focus miss, blur gerak, exposure, distraksi atau error warna. Bedakan masalah yang perlu pemotretan ulang dari masalah yang cukup diedit.',
  'Bandingkan foto lama dengan target: apakah fokus pembaca, crop, tonalitas, dan warna mendukung pesan? Gunakan histogram dan zoom untuk bukti teknis, diskusi mentor untuk bukti komunikasi. Catat perubahan yang paling berdampak, bukan sekadar filter.',
  'Refleksi memakai pola awal → masalah → tindakan → hasil → rencana. Tulis satu target terukur untuk latihan berikutnya. Pekan 8–12 Maret 2027 adalah buffer libur (Nyepi/Idulfitri dan cuti bersama bila diikuti sekolah); jangan menetapkan kewajiban atau absensi pada hari libur. Sepakati sesi pengganti dengan mentor.'
 ],
 practice:['Pilih 3 karya dan masalah utama pada 1–5 Maret, atau hari kerja yang disepakati.','Tentukan pemotretan ulang atau edit; buat rencana perbaikan yang spesifik.','Kerjakan revisi pada sesi kerja yang disepakati setelah libur (jika cuti sampai 15 Maret, gunakan sesi setelah 15 Maret); susun versi lama dan baru berdampingan.','Tulis refleksi dan diskusikan dengan mentor; jika pekan libur, jadwalkan ulang.'],
 evidence:['3 pasang versi awal dan revisi','Catatan masalah, tindakan, hasil untuk tiap karya','Target peningkatan spesifik dan feedback mentor'],
 technique:['Masalah teknis diidentifikasi secara benar','Revisi menanggapi masalah yang ditemukan','Perbedaan sebelum/sesudah dapat ditunjukkan'],
 brief:['Tiga karya dipilih berdasarkan kebutuhan perbaikan','Perubahan mendukung brief awal','Refleksi berisi target terukur'],
 process:['Master dan versi revisi terpisah','Ada alasan memilih reshoot atau edit','Feedback didokumentasikan'],
 professional:['Menerima kritik tanpa menyalahkan pihak lain','Menyepakati jadwal ulang saat libur','Menggunakan foto yang diizinkan'],
 quiz:q('Foto salah fokus sehingga mata subjek sangat kabur. Strategi perbaikan paling masuk akal?', ['Tambah saturasi','Jika memungkinkan, potret ulang dengan titik fokus yang benar','Ganti nama file'],1,'Sharpening tidak dapat secara andal mengembalikan detail fokus yang tidak terekam.')
},
{
 reading:[
  'Layer memisahkan perubahan dari master. Layer mask mengatur bagian yang terlihat: putih menampilkan, hitam menyembunyikan, abu-abu menampilkan sebagian. Gunakan penyesuaian lokal dan layer terpisah agar koreksi bisa dibatalkan. Di aplikasi lain, cari adjustment dan selective mask setara.',
  'Healing mengambil konteks sekitar untuk menutupi debu/noda sementara; clone menyalin piksel dari area sumber. Zoom seperlunya, gunakan brush kecil, hindari pola berulang dan tepi tidak natural. Untuk koreksi terang/gelap lokal, mask dengan transisi halus dan cek pada ukuran normal.',
  'Retouch etis menjaga identitas, tekstur kulit, bentuk dan warna asli kecuali perubahan diminta serta disetujui. Jangan hilangkan ciri tubuh tanpa persetujuan atau mengubah foto dokumentasi sehingga menyesatkan. Bandingkan before/after dan gunakan foto latihan, bukan klien asli.'
 ],
 practice:['Pilih 3 foto latihan (mis. noda debu produk, distractor kecil, portrait berizin).','Duplikat layer atau gunakan layer koreksi, mask area yang perlu diubah.','Healing/clone seperlunya, cek edge dan tekstur pada zoom 100% serta tampilan normal.','Simpan master/editable dan ekspor before/after; tulis perubahan yang dilakukan.'],
 evidence:['3 pasang before/after','Screenshot layer/mask atau riwayat edit','Catatan perubahan dan batas etika'],
 technique:['Mask rapi tanpa halo/tepi kasar','Noda/distraksi dikoreksi tanpa pola berulang','Tekstur dan warna tetap natural'],
 brief:['Tiga foto memenuhi tujuan retouch','Perubahan wajar dan dapat dijelaskan','Before/after menunjukkan dampak'],
 process:['Edit non-destruktif atau master terpisah','Versi editable disimpan','QC zoom dan ukuran normal dilakukan'],
 professional:['Tidak mengubah identitas tanpa persetujuan','Memakai subjek latihan/berizin','Menjaga kerahasiaan foto'],
 quiz:q('Apa manfaat layer mask dibanding menghapus piksel langsung?', ['Mengunci semua perubahan','Membuat ukuran file selalu lebih kecil','Dapat menyembunyikan area dan memperbaikinya tanpa menghapus piksel master'],2,'Mask memberi kontrol yang dapat direvisi selama sumber/layer tetap tersedia.')
},
{
 reading:[
  'Brief konten menentukan pesan, audiens, media, ajakan bertindak dan aturan merek. Buat dua sketsa tata letak: fokus utama, judul, informasi pendukung, CTA. Gunakan grid, margin dan alignment supaya teks mudah dipindai; jangan menumpuk terlalu banyak informasi.',
  'Tipografi menggunakan hierarki ukuran, bobot dan jarak; pilih maksimal dua jenis font yang sesuai brand dan lisensi. Warna harus cukup kontras, jangan mengandalkan warna saja sebagai tanda. Pilih crop foto yang mendukung pesan; ruang kosong dapat menampung headline.',
  'Untuk latihan Instagram gunakan kanvas feed 1080×1350 (4:5) dan story 1080×1920 (9:16), bukan klaim bahwa semua platform memiliki aturan tunggal. Tempatkan elemen penting dalam area aman dan cek tampilan ukuran HP. Export JPEG/PNG sRGB, cek ejaan, logo, CTA dan keterbacaan.'
 ],
 practice:['Pakai foto produk latihan; buat brief audiens, tujuan dan CTA.','Buat dua sketsa feed dan story; pilih dengan alasan.','Susun desain dengan logo/warna/font latihan yang berizin; adaptasi layout, bukan sekadar meregangkan.','Periksa tampilan HP, ejaan, kontras, dan export ukuran brief. Kerjakan pada hari kerja yang disepakati.'],
 evidence:['Brief singkat dan dua sketsa','Feed 1080×1350 dan story 1080×1920','File editable dan checklist QC'],
 technique:['Hierarki dan alignment konsisten','Teks terbaca pada ukuran HP dan kontras cukup','Kanvas, crop dan export tepat'],
 brief:['Pesan dan CTA jelas','Visual sesuai identitas latihan','Feed dan story diadaptasi ke format masing-masing'],
 process:['Alternatif layout terdokumentasi','File sumber dan ekspor terpisah','QC ejaan dan visual dilakukan'],
 professional:['Font, logo dan foto berizin','Tidak membuat klaim atau harga klien tanpa konfirmasi','Menepati jadwal yang disepakati'],
 quiz:q('Cara adaptasi desain feed 4:5 menjadi story 9:16 yang tepat?', ['Atur ulang crop, grid, margin dan hierarki','Regangkan desain tanpa perubahan','Potong seluruh judul agar muat'],0,'Rasio berbeda perlu komposisi baru agar elemen tetap terbaca.')
},
{
 reading:[
  'Pra-produksi menjabarkan tujuan, audiens, deliverables, peran, waktu dan batas penggunaan aset. Buat moodboard, shot list, daftar alat/izin dan rencana alternatif jika alat atau lokasi tidak tersedia. Minta persetujuan mentor sebelum produksi.',
  'Saat produksi, mulai foto uji, periksa fokus/exposure, cek satu per satu shot list, dan backup saat sesi selesai. Tetapkan peran penata objek, fotografer, penanggung jawab file; rotasi peran hanya bila aman dan disepakati. Catat perubahan dari rencana agar mentor tahu alasannya.',
  'Pascaproduksi memuat seleksi, koreksi, grading, layout, QC dan revisi. Gunakan brief sebagai kriteria akhir. Serahkan master dan eksport final di folder rapi; minta satu putaran masukan, revisi, lalu tandai versi yang disetujui. Jangan menyamakan draft dengan karya final.'
 ],
 practice:['Mentor berperan sebagai pemberi brief mini promosi satu produk latihan.','Buat moodboard, shot list, jadwal, dan daftar alat/izin; minta review.','Produksi 5 foto; pilih, edit, buat 1 desain visual promosi.','Tunjukkan draft, dokumentasikan revisi dan serahkan folder final.'],
 evidence:['Brief, moodboard, shot list dan pembagian peran','5 foto final serta 1 desain promosi','Draft, versi revisi, checklist QC dan log backup'],
 technique:['Foto teknis siap digunakan dan konsisten','Visual promosi punya hierarki dan ukuran tepat','QC menemukan serta memperbaiki masalah teknis'],
 brief:['Deliverables lengkap sesuai target','Pesan kampanye konsisten pada foto/desain','Revisi menyelesaikan masukan mentor'],
 process:['Rencana pra-produksi disetujui','Shot list dan log produksi tersedia','Versi, ekspor, backup dan handoff rapi'],
 professional:['Alat dan izin diperiksa','Komunikasi tim dan peran berjalan baik','Melapor keterlambatan/perubahan sebelum tenggat'],
 quiz:q('Kapan sebaiknya shot list dan izin aset disepakati?', ['Setelah semua hasil dikirim','Saat pra-produksi, sebelum pemotretan','Hanya ketika ada foto gagal'],1,'Pra-produksi mengurangi pemborosan dan risiko ketika sesi berlangsung.')
},
{
 reading:[
  'Pelayanan dimulai dengan menyapa, mengonfirmasi kebutuhan dan menjelaskan alur sesi tanpa janji di luar kewenangan. Dengarkan, ulangi kebutuhan agar jelas, dan eskalasi pertanyaan harga, hak foto, atau keluhan ke mentor. Jangan menyimpan data kontak di perangkat pribadi.',
  'Foto grup perlu penempatan orang supaya semua wajah terlihat, arah cahaya merata, titik fokus dan depth of field memadai. Atur baris, jarak dan posisi dengan instruksi sopan; cek mata tertutup dan wajah terhalang. Untuk latihan gunakan anggota tim yang setuju, bukan pelanggan tanpa izin.',
  'Quality control sebelum serah terima: cocokkan jumlah foto, fokus, exposure, crop, nama file, format dan akses yang benar. Konfirmasi penerima menurut SOP; jangan menyerahkan tautan publik atau menukar folder klien. Catat masalah dan minta mentor memutuskan tindak lanjut.'
 ],
 practice:['Role-play menerima brief grup; teman/mentor bertindak sebagai pelanggan latihan.','Siapkan area aman, susun grup berizin dan beri pengarahan singkat.','Ambil beberapa variasi, pilih 3 foto, cek ketajaman dan seluruh wajah.','Lakukan handoff folder latihan dan role-play respons keluhan melalui mentor.'],
 evidence:['Brief dan catatan komunikasi role-play','3 foto grup latihan atau objek pengganti yang disetujui','Checklist QC/serah terima dan feedback mentor'],
 technique:['Wajah/objek grup terlihat dan fokus sesuai target','Pencahayaan/komposisi grup merata','QC mengecek mata, crop dan file'],
 brief:['Kebutuhan pelanggan latihan dicatat','3 foto sesuai kebutuhan','Handoff sesuai jumlah dan format'],
 process:['Sesi mengikuti urutan pelayanan','QC dan folder penerima diperiksa','Catatan masalah serta eskalasi tersedia'],
 professional:['Bahasa sopan, izin dan kenyamanan dihormati','Tidak menjanjikan hal di luar kewenangan','Data dan akses hasil dilindungi'],
 quiz:q('Pelanggan latihan meminta foto orang lain yang bukan bagian dari sesinya. Respons yang tepat?', ['Kirim agar cepat selesai','Kirim tautan folder seluruh studio','Tolak dengan sopan dan arahkan ke mentor/SOP akses'],2,'Akses hasil harus sesuai penerima yang berhak dan aturan privasi.')
},
{
 reading:[
  'Praktik terarah adalah latihan kerja dengan tanggung jawab meningkat. Minta mentor menyetujui brief, alat, durasi, kriteria dan batas tugas sebelum mulai. Kerjakan bagian yang sudah dikuasai; hentikan dan minta bantuan bila kondisi di luar kompetensi.',
  'Gunakan foto uji untuk cek eksposur, white balance, fokus, arah cahaya dan komposisi. Ikuti shot list, namun jika hasil tidak memenuhi brief, ajukan alternatif. Catat pengaturan dan alasan keputusan agar mentor bisa menilai proses, bukan hanya hasil akhir.',
  'Editing harus konsisten dan tidak berlebihan. Lakukan culling, koreksi, crop, grading jika diperlukan, ekspor, dan QC. Minta umpan balik spesifik: apa yang tepat, apa yang harus diperbaiki, dan kapan dapat direvisi. Simpan file terpisah, jangan overwrite master.'
 ],
 practice:['Pilih brief latihan dengan mentor (produk atau portrait berizin).','Siapkan alat dan shot list; lakukan foto uji lalu produksi dengan pengawasan.','Seleksi dan edit 8 foto, QC dan sisipkan before/after 2 contoh.','Review bersama mentor, revisi 1–2 masalah utama, serahkan file final.'],
 evidence:['Brief, shot list, catatan pengawasan','8 foto final, 2 before/after dan metadata','Feedback, revisi dan checklist QC'],
 technique:['Delapan foto memenuhi fokus/exposure dan komposisi','Editing konsisten sesuai brief','Revisi teknis terlihat dari bukti'],
 brief:['Delapan foto menjawab target pemotretan','Hasil menunjukkan variasi yang relevan','Output final sesuai format dan feedback'],
 process:['Brief dan alat disetujui sebelum praktik','Log setup/seleksi dan versi tersedia','QC serta revisi selesai sesuai kesepakatan'],
 professional:['Mengenali batas kemampuan dan meminta bantuan','Melindungi alat serta izin subjek','Bertanggung jawab terhadap tenggat dan revisi'],
 quiz:q('Ketika menemukan masalah listrik atau alat yang tidak dikuasai saat praktik?', ['Hentikan penggunaan dan panggil mentor','Coba bongkar alat sendiri','Abaikan dan lanjutkan pemotretan'],0,'Praktik PKL membutuhkan batas kompetensi yang aman dan eskalasi masalah.')
},
{
 reading:[
  'Proyek mandiri dimulai dari masalah komunikasi, bukan kamera. Tentukan target audiens, pesan, deliverables, waktu, constraints dan konsep kreatif. Buat moodboard, sketsa, dan shot list; mintalah persetujuan mentor sehingga keputusan dapat dinilai terhadap brief.',
  'Produksi foto yang konsisten membutuhkan pencahayaan, komposisi dan pengaturan kamera yang sesuai. Kelola waktu dan backup. Setelah seleksi, koreksi exposure/WB, grading dan retouch seperlunya; gunakan pendekatan non-destruktif serta dokumentasi before/after.',
  'Desain akhir menerjemahkan foto menjadi komunikasi visual: judul terbaca, pesan dan CTA jelas, layout sesuai media, warna/typografi konsisten. Siapkan draft, uji kepada pembaca, revisi, dan serahkan paket final. Jelaskan pilihan, keterbatasan dan solusi saat presentasi.'
 ],
 practice:['Susun brief proyek promosi produk/studio latihan; pilih audiens dan tujuan.','Buat moodboard, konsep, shot list, draft layout, tenggat dan checklist izin.','Produksi, edit dan pilih 8 foto final; buat 2 desain (feed/story atau media yang disepakati).','Review draft dengan mentor, revisi, export, QC, backup, lalu siapkan studi kasus.'],
 evidence:['Brief, moodboard, sketsa dan shot list','8 foto final + 2 desain promosi + file editable','Log proses/revisi, before/after, QC dan backup'],
 technique:['Foto memenuhi kualitas teknis dan konsistensi','Desain komunikatif, terbaca dan siap ekspor','Revisi menunjukkan pemecahan masalah'],
 brief:['Masalah, audiens dan tujuan jelas','Seluruh 8 foto dan 2 desain memenuhi brief','Konsep dan identitas visual konsisten'],
 process:['Rencana dan versi draft/final dapat ditelusuri','Uji pembaca dan umpan balik ditindaklanjuti','Paket final dan backup rapi'],
 professional:['Aset, subjek, dan akses memiliki izin','Menunjukkan inisiatif tanpa mengabaikan SOP','Menjaga komunikasi jadwal dan meminta feedback'],
 quiz:q('Apa dasar paling adil untuk memilih alternatif visual proyek akhir?', ['Yang paling banyak efek','Yang paling tepat menjawab audiens dan tujuan brief','Yang paling mirip karya referensi'],1,'Efek visual adalah alat; kriteria utama adalah keberhasilan pesan dan kebutuhan brief.')
},
{
 reading:[
  'Portofolio adalah seleksi bukti kompetensi, bukan semua file. Pilih 15–20 foto yang memperlihatkan variasi brief, teknik dan perkembangan. Hilangkan duplikat, prioritaskan karya yang bisa dijelaskan, dan pastikan izin publikasi berbeda dari izin pemotretan. Jika izin belum ada, gunakan portofolio internal atau objek latihan.',
  'Studi kasus satu halaman memuat masalah, peran pribadi, konsep, proses (brief, sketsa, set, edit), hasil dan pembelajaran. Before/after memperlihatkan perbaikan, bukan membesar-besarkan kemampuan. Jelaskan kontribusi tim secara jujur dan sertakan kredit aset yang diperlukan. Tambahkan analisis satu layanan studio: audiens, ruang lingkup, perkiraan waktu/alat, satu risiko serah terima dan satu pilihan kompromi. Gunakan angka latihan atau asumsi yang disetujui mentor.',
  'Laporan PKL merangkum tujuan, tempat/periode, tugas, kegiatan mingguan, keterampilan, kendala/solusi dan refleksi, mengikuti format sekolah jika berbeda. Logbook adalah sumber bukti kronologis. Jangan mengarang hadir atau pekerjaan; data klien disamarkan, lampiran hanya berizin.'
 ],
 practice:['Susun kandidat foto dari minggu sebelumnya dan cek izin.','Pilih 15–20 karya bervariasi; buat urutan yang menunjukkan perkembangan.','Tulis dua studi kasus ringkas termasuk proyek final; pada satu kasus analisis audiens, layanan, waktu/alat, risiko serah terima, dan komprominya memakai asumsi latihan.','Gabungkan logbook, daftar kegiatan, refleksi; minta mentor cek kebenaran sebelum laporan sekolah.'],
 evidence:['Portofolio 15–20 karya dengan caption dan status izin','2 studi kasus (proyek final dan analisis layanan studio dengan asumsi latihan)','Draft laporan PKL dan daftar bukti/logbook'],
 technique:['Seleksi menunjukkan variasi kualitas dan kompetensi','Layout portofolio jelas dan konsisten','Caption/studi kasus menjelaskan keputusan visual'],
 brief:['Jumlah karya dan studi kasus sesuai, termasuk analisis layanan','Laporan mencakup perkembangan dan kendala','Portofolio relevan untuk DKV fotografi/editing'],
 process:['Nama, versi dan izin karya dicatat','Logbook menjadi dasar laporan','Mentor menerima draft untuk review'],
 professional:['Kredit dan kontribusi pribadi jujur','Tidak mencantumkan data/foto klien tanpa izin','Tidak memalsukan catatan atau kehadiran'],
 quiz:q('Foto pelanggan bagus tetapi izin hanya untuk dokumentasi internal. Boleh masuk portofolio publik?', ['Boleh karena hasil sendiri','Boleh asal hapus caption','Tidak tanpa izin publikasi yang sesuai'],2,'Izin pemotretan/dokumentasi bukan otomatis izin publikasi.')
},
{
 reading:[
  'Presentasi menilai kemampuan menjelaskan proses dan keputusan, bukan hanya penampilan slide. Mulai dari brief, tunjukkan beberapa bukti karya, lalu jelaskan tantangan dan revisi. Jelaskan apa yang dikerjakan sendiri, kontribusi tim, dan apa yang masih perlu dipelajari.',
  'Uji praktik singkat menilai kemampuan kerja di depan mentor: baca brief baru, siapkan alat aman, ambil 2–3 foto sesuai kebutuhan, lakukan koreksi dasar, export dan QC. Mentor menyepakati durasi sesuai fasilitas. Gunakan objek latihan, tidak wajib foto pelanggan asli.',
  'Refleksi akhir membandingkan target awal dengan bukti saat ini. Tulis dua kompetensi yang sudah dapat dilakukan dan satu rencana latihan terukur. Mentor menilai berdasarkan rubrik; sekolah menetapkan format dan penyetaraan nilai resmi jika diperlukan. Kehadiran dilaporkan terpisah, bukan bukti kemampuan teknis.'
 ],
 practice:['3 Mei: siapkan portofolio, proyek final, logbook dan presentasi 5–7 menit.','Presentasikan brief, karya, keputusan dan revisi; jawab pertanyaan menggunakan bukti.','4 Mei: uji praktik singkat yang disepakati mentor, mulai dari setup aman sampai export.','Review hasil rubrik, tulis refleksi dan rencana perkembangan; konfirmasi laporan dengan mentor/sekolah.'],
 evidence:['Portofolio/presentasi dan proyek final','2–3 foto dari uji praktik, file dan catatan QC','Refleksi dan lembar penilaian mentor'],
 technique:['Setup, exposure, fokus dan koreksi dasar dilakukan benar','Output uji praktik memenuhi QC','Dapat menjelaskan pilihan teknis dengan bukti'],
 brief:['Presentasi menjawab tujuan dan hasil proyek','Uji praktik memenuhi instruksi baru','Refleksi berisi target perbaikan konkret'],
 process:['Bukti proses dan hasil disiapkan','Uji praktik mengikuti urutan SOP','Catatan penilaian dan refleksi ditinjau'],
 professional:['Menjelaskan kontribusi secara jujur','Menghormati SOP dan waktu presentasi','Menerima feedback dan merencanakan pengembangan'],
 quiz:q('Apakah presentasi bagus saja sudah membuktikan kompetensi teknis?', ['Tidak; perlu bukti karya dan uji praktik yang sesuai rubrik','Ya jika slide profesional','Ya jika kehadiran penuh'],0,'Asesmen membutuhkan bukti kemampuan yang dapat diamati, bukan hanya kehadiran atau presentasi.')
}
];
