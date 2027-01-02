"""Build the original DKV 2027 learning companion (no participant data)."""
import json
from pathlib import Path
videos = {
 'erg': ('Ergonomics: How to Set Up a Computer Workstation','TucsonOrtho','EN','87e1NlZF57E'),
 'fund': ('Beginning Graphic Design: Fundamentals','LearnFree','EN','YqQx75OPRa0'),
 'brief': ('CLIENT : Terserah, Kamu-kan Desainernya','Rio Purba','ID','SP1pJZ1FCmE'),
 'layout': ('Beginning Graphic Design: Layout & Composition','LearnFree','EN','a5KYlHNKQB8'),
 'type': ('Beginning Graphic Design: Typography','LearnFree','EN','sByzHoiYFX0'),
 'color': ('Tips Mudah Kombinasi Warna Dalam Desain Grafis','Rio Purba','ID','J5kCqu6IfhY'),
 'logo': ('Steps to Designing a Logo','Rio Purba','ID','0heQibNmoGY'),
 'poster': ('Cara Membuat Poster di Canva dengan Smartphone','Satoeasa','ID','yjKmY7FkS70'),
 'file': ('Graphic Design Folder Structure and File Naming Organization','Graphic Design How To','EN','D5xoyH7ISxQ'),
 'vector': ('Illustrator for Beginners','Adobe Creative Cloud','EN','BbOXHjEbQVU'),
 'export': ('Export and Share Artwork in Adobe Illustrator','Adobe Creative Cloud','EN','2WZAFwiiKwg'),
 'crit': ('Responding to Criticism – Design From Scratch Ep. 2','The Futur','EN','R8vbQR9et_Y'),
 'mask': ('Adobe Photoshop: Layer Masks Explained in 7 Minutes with Jesús Ramirez','Adobe Live','EN','fE1_nHllIp8'),
 'adjust': ('Intro to Nondestructive Adjustment Layers','Adobe Photoshop','EN','1DYVIaCp6FY'),
 'brand': ('Optimizing brand presence: Keeping it consistent and memorable','Canva','EN','TWvrXGgTg7o'),
 'license': ('Choosing the Right Creative Commons License for You','Iowa State University Library','EN','x4k6O0CwbEU'),
 'motion': ('Adobe After Effects Tutorial for Beginners | A Free 3 Hour Masterclass','Bring Your Own Laptop','EN','bo2oPqridvY'),
 'client': ('Cara Merespon Client Yang Pesan Desain & Minta Revisi Terus','Rio Purba','ID','5P_L-7rnaFc'),
 'process': ('Define Your Creative Process (Ep. 1) | Foundations of Graphic Design','Adobe Creative Cloud','EN','22ikEzNiNyE'),
 'mood': ('How To Design a Mood Board','Adobe Creative Cloud','EN','hEkupmw9BtU'),
 'port': ('Cara Membangun Portfolio Freelance Desain Grafis yang Mendatangkan Client','Rio Purba','ID','ywTaQNZtKRE'),
 'present': ('Cara Presentasi Desain Logo ke Client supaya Diterima','Rio Purba','ID','D4DIBSnOAWQ'),
}
modules=[]
def add(week,title,sections,example,kind,visual_title,items,steps,check,answer,refs):
    modules.append(dict(week=week,title=title,sections=[dict(heading=h,body=b) for h,b in sections],example=example,
      visual=dict(kind=kind,title=visual_title,items=[dict(label=l,detail=d,**({'color':c[0]} if c else {})) for l,d,*c in items]),
      steps=steps,check=dict(question=check,answer=answer),
      videos=[dict(id=videos[key][3],title=videos[key][0],channel=videos[key][1],language=videos[key][2],url='https://www.youtube.com/watch?v='+videos[key][3],focus=focus) for key,focus in refs]))
add(1,'Orientasi, SOP & K3',[
 ('Standar bekerja di studio','Sebelum menyentuh alat atau membuka proyek, konfirmasi peran, izin, lokasi penyimpanan dan orang yang bertanggung jawab. Desainer PKL tidak mengambil keputusan publikasi sendiri. Laporkan alat rusak, kabel terkelupas atau akses tidak wajar kepada mentor; hentikan aktivitas berisiko.'),
 ('Ruang kerja dan jejak proses','Atur kursi dan layar agar posisi nyaman, sisakan jalur lewat, jauhkan minuman dari perangkat, dan ambil jeda secara berkala. Gunakan folder latihan; jangan menyalin data atau foto klien tanpa persetujuan. Checklist sebelum dan sesudah bekerja membantu mendeteksi masalah.')],
 'Simulasi: kabel charger melintang di jalur lewat. Jangan melanjutkan setup; laporkan dan tata kabel bersama mentor sebelum kerja dimulai.',
 'flow','Siklus kerja aman',[('01 Cek','Izin + ruang kerja'),('02 Siapkan','Alat + folder'),('03 Kerjakan','Sesuai arahan'),('04 Tutup','Backup + serah alat')],
 ['Isi checklist ruang dan perangkat bersama mentor.','Buat satu desain diagnostik tanpa aset klien.','Catat kemampuan awal dan satu risiko beserta pencegahan.'],
 'Apa yang dilakukan saat menemukan kabel rusak?','Hentikan pemakaian, beri tahu mentor, dan gunakan perlengkapan pengganti yang disetujui.',[('erg','Amati penataan layar, kursi, dan ruang kerja; ikuti SOP studio yang berlaku.')])
add(2,'Brief & literasi visual',[
 ('Membaca brief','Brief mengubah permintaan umum menjadi masalah komunikasi. Tanyakan siapa audiensnya, tindakan yang diinginkan, informasi wajib, batas waktu dan media. Bedakan tujuan (misalnya mendaftar) dari format (poster). Jika belum jelas, konfirmasikan sebelum produksi.'),
 ('Menganalisis, bukan menyalin','Pecah referensi menjadi prinsip: fokus, ritme, kontras dan tone. Catat pembuat, sumber dan izin. Buat moodboard yang menjelaskan arah visual, lalu gambar konsep dari awal dengan aset milik sendiri atau berizin.')],
 'Tema latihan: ajakan kunjungan pameran sekolah. Audiens siswa; tujuan mendaftar; informasi wajib tanggal, lokasi, dan QR yang telah diuji.',
 'matrix','Empat pertanyaan brief',[('Siapa?','Siswa sekolah'),('Mengapa?','Mendaftar pameran'),('Apa pesan?','Karya dan jadwal'),('Di mana?','Poster / feed')],
 ['Tulis brief satu halaman dengan tujuan terukur dan batas format.','Catat dua referensi beserta alasan relevansi dan sumber.','Gambar sketsa sendiri, jelaskan prinsip yang diterapkan.'],
 'Apakah menyalin logo atau ilustrasi referensi lalu mengganti warna sudah orisinal?','Tidak. Ambil prinsip umum, bukan ekspresi khas atau aset; rancang dari awal dengan izin yang sesuai.',[('brief','Catat pertanyaan klarifikasi ketika klien berkata “terserah”.'),('fund','Identifikasi bentuk, garis, warna dan tekstur dalam dua referensi.')])
add(3,'Komposisi & layout',[
 ('Membimbing mata','Hierarki menentukan urutan baca: satu focal point, informasi pendukung, lalu tindakan. Gunakan skala, bobot, kontras dan posisi untuk prioritas. Grouping mendekatkan informasi terkait; ruang kosong memisah kelompok.'),
 ('Grid yang fleksibel','Grid adalah kerangka posisi. Tentukan margin, kolom, dan gutter; sejajarkan tepi teks dan gambar. Jangan memaksakan semua elemen sama besar. Uji kecil dan dari jarak normal: jika judul atau CTA hilang, susun ulang.')],
 'Satu poster acara: judul utama paling besar, gambar mendukung, waktu dan tempat dalam satu kelompok, CTA terpisah di bawah.',
 'layout','Contoh hierarki poster',[('JUDUL ACARA','Prioritas 1 / 36 pt'),('Visual utama','Area terbesar'),('Tanggal · Lokasi','Kelompok informasi'),('DAFTAR','CTA / kontras tinggi')],
 ['Buat tiga thumbnail layout untuk brief yang sama.','Terapkan grid pada alternatif terpilih dan uji ukuran kecil.','Simpan sketsa, grid, dan layout akhir untuk mentor.'],
 'Jika semua teks sama besar, apa akibatnya?','Audiens kesulitan menentukan informasi utama; beri prioritas dan kelompok yang jelas.',[('layout','Perhatikan alignment, proximity, whitespace dan visual hierarchy.')])
add(4,'Tipografi & warna',[
 ('Tipe sebagai struktur','Bedakan judul, subjudul dan isi dengan ukuran, ketebalan, dan jarak. Pilih font sesuai fungsi serta lisensi; hindari terlalu banyak keluarga font. Gunakan line spacing yang cukup dan hindari teks panjang di huruf kapital semua.'),
 ('Palet dengan fungsi','Mulai dari warna dominan, warna pendukung, dan aksen. Pastikan teks kontras terhadap bidangnya, termasuk saat ditampilkan kecil dan dalam skala abu-abu. Gunakan label atau ikon selain warna untuk menyampaikan status.')],
 'Palet latihan pameran: biru gelap untuk teks, putih hangat untuk latar, oranye gelap untuk aksen. Uji keterbacaan dan fungsi, bukan sekadar selera.',
 'palette','Palet contoh + peran warna',[('Ink','#172433 · teks','#172433'),('Paper','#F8F4EC · latar','#F8F4EC'),('Accent','#B94A17 · fokus','#B94A17'),('Support','#D6E5E5 · bidang','#D6E5E5')],
 ['Buat dua versi poster dengan sistem judul/isi yang sama.','Buat swatch dengan kode warna dan uji teks kecil.','Catat nama dan lisensi font; pilih satu versi berikut alasan.'],
 'Mengapa memakai warna saja untuk status tidak cukup?','Tidak semua orang membedakan warna dengan cara sama; tambahkan teks, bentuk, atau ikon.',[('type','Amati perbedaan fungsi font, ukuran, spacing dan hierarki.'),('color','Bandingkan pemilihan hue, tint, shade dan kombinasi warna.')])
add(5,'Identitas visual',[
 ('Sistem, bukan hanya logo','Identitas visual mencakup mark, wordmark, warna, tipografi, gaya gambar dan aturan penggunaan. Mulai dari karakter merek dan audiens, bukan tren. Ide awal diuji pada ukuran kecil, satu warna, dan latar berbeda.'),
 ('Brand guide mini','Tetapkan ruang bebas, versi utama dan alternatif, palet dengan kode, tipografi serta contoh aplikasi. Jaga konsistensi tanpa menjadikan semua media identik. Jangan memakai aset atau tanda merek yang menyerupai milik pihak lain.')],
 'Merek latihan “Ruang Tumbuh” untuk pameran: konsep pertumbuhan melalui bentuk modular; buat sketsa orisinal, mark satu warna, dan contoh poster.',
 'matrix','Komponen identitas visual',[('Mark','Simbol orisinal'),('Wordmark','Nama + proporsi'),('Palet','Warna & peran'),('Aplikasi','Aturan + contoh')],
 ['Tuliskan 3 atribut merek dan buat 6 sketsa kecil.','Uji mark kecil, satu warna, dan dua latar.','Susun mini brand guide dengan aplikasi pada media.'],
 'Mengapa logo perlu diuji satu warna?','Untuk memastikan bentuk dan identitas tetap terbaca tanpa bergantung pada palet.',[('logo','Catat tahapan riset, ide, sketsa, dan finalisasi.')])
add(6,'Desain promosi',[
 ('Pesan dan tindakan','Pilih satu pesan utama. Buat headline yang menyatakan manfaat; sisipkan informasi wajib dan CTA yang spesifik. Jangan membuat klaim tak terverifikasi. Pastikan tujuan jelas dan tautan atau QR sungguh menuju target.'),
 ('Cetak versus digital','A4 berukuran 210 × 297 mm; konfirmasi bleed, profil warna, dan format PDF kepada percetakan. Untuk digital, ukuran piksel dan rasio mengikuti kontrak brief; re-layout elemen, jangan sekadar potong desain cetak.')],
 'Satu kampanye latihan: “Pameran Karya”, manfaat “Lihat 20 karya siswa” (angka simulasi), CTA “Daftar melalui panitia” dengan jadwal.',
 'compare','Dua tujuan, satu pesan',[('Cetak A4','210 × 297 mm · bleed sesuai vendor'),('Feed contoh','1080 × 1350 px · 4:5'),('Story contoh','1080 × 1920 px · 9:16')],
 ['Rancang headline, informasi inti dan CTA.','Buat poster cetak dan dua versi sosial.','Periksa ejaan, QR/tautan, ukuran, izin aset dan keterbacaan.'],
 'Mengapa feed bukan sekadar crop poster cetak?','Rasio, jarak baca dan antarmuka berbeda; hierarki perlu ditata kembali.',[('poster','Amati alur pembuatan poster; gunakan brief dan aset sendiri.')])
add(7,'Aset & file kerja',[
 ('Vector, raster dan warna','Vector memakai bentuk matematis yang dapat diperbesar tanpa kehilangan ketajaman; raster terdiri dari piksel, cocok untuk foto. Resolusi efektif ditentukan jumlah piksel dan ukuran output; jangan menganggap mengubah angka DPI memperbaiki foto. RGB lazim untuk layar; profil cetak dikonfirmasi vendor.'),
 ('Folder dan revisi','Pisahkan brief, aset, sumber editable, ekspor, dan administrasi izin. Pakai nama konsisten: proyek_media_v01, v02. Simpan versi sebelum revisi dan backup di lokasi yang disetujui, jangan menimpa satu-satunya file asli.')],
 'Contoh nama: pameran_poster_v02.ai, pameran_feed_v02.png. Catatan v02: kontras judul diperbaiki setelah review.',
 'tree','Struktur folder proyek',[('01_Brief','Tujuan + persetujuan'),('02_Assets','Sumber + lisensi'),('03_Work','File editable v01/v02'),('04_Export','Final sesuai brief'),('05_QC','Log + backup')],
 ['Buat struktur folder proyek dengan versi file editable.','Catat daftar sumber aset, pemilik, lisensi dan batas pakai.','Buka kembali file dan backup untuk memastikan dapat diedit.'],
 'Apakah JPG bisa dibuat vector dengan mengganti ekstensi menjadi SVG?','Tidak. JPG tetap raster; vector perlu dibuat sebagai bentuk atau ditelusuri secara tepat.',[('vector','Fokus bagian 02:15 tentang vector dan raster.'),('file','Bandingkan struktur dan penamaan folder dengan contoh studio.')])
add(8,'Desain digital & ekspor',[
 ('Adaptasi berdasarkan rasio','Komposisi adaptif mempertahankan prioritas, bukan posisi absolut. Tentukan ukuran dan rasio dari brief; sisakan ruang untuk elemen antarmuka, khususnya story. Jangan tempatkan CTA dekat area yang dapat tertutup tombol aplikasi.'),
 ('Ekspor dan uji hasil','PNG cocok untuk elemen tajam atau transparansi; JPEG untuk foto dengan kompresi terkendali; PDF untuk kebutuhan dokumen atau cetak sesuai vendor. Lihat file ekspor asli pada layar tujuan, periksa dimensi, warna, crop, artefak dan ukuran file.')],
 'Adaptasi desain pameran ke 1:1, 4:5, 9:16. Geser posisi judul dan CTA agar tetap aman, bukan memperkecil semua elemen.',
 'ratios','Perbandingan rasio bidang (proporsional)',[('1:1','1080 × 1080'),('4:5','1080 × 1350'),('9:16','1080 × 1920')],
 ['Buat artboard tiga ukuran contoh yang sudah dikonfirmasi.','Atur ulang hierarki dan ekspor sesuai format.','Buka ekspor di perangkat tujuan; lampirkan screenshot QC.'],
 'Apa yang harus dicek setelah ekspor selain ukuran piksel?','Keterbacaan, crop, artefak kompresi, warna, transparansi jika diperlukan, dan keterbukaan file.',[('export','Amati perbedaan file editable, output cetak, dan artboard digital.')])
add(9,'Evaluasi tengah & revisi',[
 ('Feedback yang dapat dikerjakan','Pisahkan masalah, dampak, dan tindakan. “Judul kurang terbaca saat dilihat kecil; naikkan kontras dan buat ruang kosong” lebih berguna daripada “kurang bagus”. Prioritaskan hambatan terhadap tujuan, kemudian detail estetika.'),
 ('Membuktikan perbaikan','Gunakan rubrik yang sama untuk membandingkan versi; jangan mengubah skor tanpa evaluasi mentor. Simpan v01, v02, catatan perubahan, alasan dan uji ulang. Revisi adalah siklus pembelajaran bukan kegagalan.')],
 'Latihan simulasi: v01 (judul terbaca kecil: tidak), v02 (ya). Bukti: screenshot ukuran yang sama dan catatan perubahan.',
 'compare','Before / after yang dapat diuji',[('V01 · masalah','Judul dan CTA berkompetisi'),('Feedback','Judul utama perlu kontras'),('V02 · hasil','Judul dominan, CTA terpisah')],
 ['Pilih dua tugas M03–M08 dan catat masalah spesifik.','Diskusikan prioritas dengan mentor dan buat versi baru.','Bandingkan ukuran tampilan, brief, dan feedback; tulis target lanjutan.'],
 'Kapan revisi dianggap selesai?','Ketika perbaikan diuji terhadap brief dan rubrik serta mentor memeriksa hasilnya.',[('crit','Catat cara membedakan kritik karya dari kritik pribadi.')])
add(10,'Visual retouch & compositing',[
 ('Edit tanpa merusak sumber','Simpan foto asli. Gunakan adjustment layer untuk mengubah terang atau warna; mask menentukan bagian yang terlihat (putih tampil, hitam tersembunyi, abu-abu sebagian). Jangan menghapus piksel sumber jika perubahan masih perlu direvisi.'),
 ('Membangun komposit masuk akal','Periksa arah cahaya, temperatur warna, perspektif, tepi, skala, dan bayangan kontak. Manipulasi tidak boleh menyesatkan konteks; gunakan aset milik sendiri atau berizin dan dokumentasikan perubahan.')],
 'Gabungkan foto botol latihan dengan bidang warna. Sesuaikan cahaya, buat bayangan kontak halus dan cek tepi pada pembesaran 100%.',
 'layers','Tumpukan layer (atas → bawah)',[('Adjustment','Warna / exposure','#B94A17'),('Produk + mask','Seleksi non-destruktif','#D6E5E5'),('Bayangan','Kontak + arah cahaya','#849999'),('Latar','Bidang / foto asli','#172433')],
 ['Siapkan foto asli, duplikat kerja dan kredensial izin.','Buat mask, adjustment dan bayangan pada layer terpisah.','Simpan file berlayer serta before/after dan catatan manipulasi.'],
 'Apa keuntungan mask dibanding Eraser permanen?','Area tersembunyi dapat dikembalikan dan direvisi tanpa menghapus piksel sumber.',[('mask','Amati hubungan mask dan area yang terlihat.'),('adjust','Amati cara adjustment layer mempertahankan file asli.')])
add(11,'Kampanye & ATM',[
 ('Sistem visual kampanye','Tetapkan elemen tetap (palet, tipe, gaya gambar, aturan margin) dan elemen berubah (headline, foto, format). Dengan sistem ini, audiens mengenali seri meskipun informasi berbeda. Selalu sesuaikan dengan brief.'),
 ('ATM sebagai metode analisis','Amati fungsi dan struktur; tiru hanya sebagai studi privat prinsip umum, bukan menyalin aset atau ekspresi khas; modifikasi melalui konsep dan eksekusi sendiri. Tidak ada persentase perubahan yang otomatis membuat penyalinan sah. Cek izin setiap aset.')],
 'Seri pameran: konten A mengumumkan acara, konten B mengajak daftar. Sistem warna dan tipografi sama; ilustrasi, copy dan susunan dibuat sendiri.',
 'matrix','Elemen tetap vs berubah',[('Tetap','Palet dan tipe'),('Tetap','Margin / gaya ilustrasi'),('Berubah','Headline dan pesan'),('Berubah','Komposisi / media')],
 ['Analisis satu referensi dan catat tujuan visualnya.','Rancang dua konten seri dengan konsep orisinal.','Lampirkan kredensial aset serta alasan perbedaan dari referensi.'],
 'Apa beda konsistensi kampanye dan duplikasi?','Konsistensi punya aturan yang berulang; duplikasi menyalin karya tanpa solusi baru atau izin.',[('brand','Amati cara aturan merek diterapkan pada berbagai konten.'),('license','Pahami jenis izin, atribusi, dan pembatasan; cek lisensi aset asli.')])
add(12,'Motion graphic dasar',[
 ('Gerak yang memiliki fungsi','Keyframe menyimpan nilai properti pada waktu tertentu. Antara dua titik, perangkat membuat interpolasi. Easing membuat perubahan lebih bertahap. Gunakan gerak untuk mengenalkan informasi, menekankan fokus, atau menutup dengan CTA, bukan sekadar dekorasi.'),
 ('Timing dan keterbacaan','Pertahankan judul cukup lama untuk dibaca. Batasi perubahan simultan; hindari kilatan mengganggu. Untuk video vertikal, cek safe area, frame rate dan format berdasarkan brief. Gunakan aset legal atau tanpa audio.')],
 'Contoh durasi 12 detik: judul masuk 0–2, pesan bertahan 2–8, CTA 8–12. Putar tanpa audio agar pesan tetap dimengerti.',
 'timeline','Storyboard waktu · contoh 12 detik',[('0–2 s','Judul masuk'),('2–8 s','Pesan bertahan'),('8–12 s','CTA + penutup')],
 ['Gambar storyboard tiga adegan.','Animasikan posisi/opacity menggunakan keyframe dan easing.','Ekspor 10–15 detik; uji keterbacaan, safe area dan frame.'],
 'Mengapa animasi cepat pada seluruh elemen tidak selalu baik?','Gerak berebut perhatian dan mengurangi waktu membaca pesan.',[('motion','Coba segmen 13:44–17:34 untuk keyframe dasar; lanjutkan 22:21 jika diperlukan.')])
add(13,'Layanan & workflow studio',[
 ('Komunikasi profesional','Konfirmasi permintaan, ruang lingkup, deadline dan format. Jika kendala muncul, laporkan dampak dan opsi sebelum berjanji. Catat persetujuan dan revisi; keputusan ruang lingkup atau biaya dikembalikan kepada mentor.'),
 ('Quality control sebelum delivery','Periksa konten, format, ejaan, izin, file yang terbuka, nama dan versi. Serahkan hanya file yang disetujui melalui kanal resmi; jangan mengirim sumber editable atau materi klien ke akun pribadi tanpa izin.')],
 'Pesan draft: “Versi v02 telah direvisi pada hierarki CTA. Mohon tinjau sebelum Jumat. File ini masih draft, belum untuk publikasi.”',
 'flow','Alur layanan dari brief ke arsip',[('Brief','Konfirmasi'),('Produksi','Update progres'),('Review','QC + revisi'),('Delivery','Persetujuan + arsip')],
 ['Roleplay penanggung jawab klien, kreator dan reviewer.','Buat checklist delivery dan pesan konfirmasi.','Simulasikan kendala jadwal dengan dua alternatif.'],
 'Apa yang dilakukan bila klien meminta perubahan di luar brief?','Catat permintaan, jelaskan dampaknya, dan minta mentor menyetujui ruang lingkup baru.',[('client','Perhatikan cara menanyakan ulang kebutuhan dan mengelola revisi.')])
add(14,'Produksi terbimbing',[
 ('Pembagian peran dan handoff','Sebelum kerja, tetapkan PIC, operator/desainer, reviewer, aset yang dibolehkan, dan target waktu. Rundown memberi urutan kerja; handoff mencantumkan folder, versi, status dan yang belum tuntas. Jangan mengambil peralatan atau akun klien tanpa supervisi.'),
 ('Bekerja dengan batas aman','Tentukan titik pemeriksaan bersama mentor; jika aset belum tersedia, risiko meningkat atau timeline bergeser, hentikan bagian terdampak dan laporkan. Catat keputusan agar anggota berikutnya tidak memulai dari nol.')],
 'Produksi mini: tiga peserta membuat aset visual, layout dan QC; mentor menyetujui brief serta final. Peran dapat berganti dalam sesi latihan.',
 'matrix','Matriks peran · simulasi',[('PIC / mentor','Setujui brief + final'),('Desainer','Layout + file kerja'),('Aset','Sumber + izin'),('Reviewer','QC + catatan revisi')],
 ['Buat rundown, pembagian peran dan aturan akses.','Kerjakan bagian latihan di bawah supervisi.','Serahkan handoff dengan versi, folder dan daftar pekerjaan tersisa.'],
 'Kapan harus eskalasi kendala?','Segera saat keselamatan, izin, kualitas atau jadwal terancam; jangan menunggu deadline.',[('process','Identifikasi titik review dan bagian alur kreatif yang perlu persetujuan.')])
add(15,'Pra-produksi capstone',[
 ('Proposal dan scope','Capstone adalah proyek akhir yang menunjukkan kompetensi, bukan proyek terbesar. Tentukan pemilik masalah, audiens, hasil, format, batas waktu, aset yang sah, alat yang tersedia dan ukuran keberhasilan. Pangkas ruang lingkup jika tidak realistis.'),
 ('Rencana yang bisa dinilai','Moodboard dan sketsa menunjukkan arah, timeline menunjukkan urutan, dan checklist izin mengurangi risiko. Siapkan waktu revisi. Rencanakan bukti proses serta output akhir; minta persetujuan mentor sebelum eksekusi.')],
 'Proyek latihan: satu identitas mini dan tiga media promosi pameran. Batas: aset ciptaan sendiri, tanpa data klien; satu siklus review.',
 'timeline','Rencana capstone · empat tahap contoh',[('Tahap 1','Brief + izin'),('Tahap 2','Konsep + sketsa'),('Tahap 3','Produksi + review'),('Tahap 4','Final + arsip')],
 ['Tulis proposal 1 halaman dengan deliverable dan batasnya.','Buat moodboard, sketsa serta timeline yang sudah memasukkan review.','Catat risiko, mitigasi, izin dan tanda persetujuan mentor.'],
 'Mengapa proposal harus disetujui sebelum membuat final?','Agar tujuan, scope, sumber daya, risiko, dan kriteria hasil disepakati sebelum waktu habis.',[('mood','Fokus cara menata referensi untuk menjelaskan arah visual.')])
add(16,'Eksekusi capstone & QC',[
 ('Dari versi awal ke final','Kerjakan tahap kecil sesuai proposal. Simpan versi stabil, lakukan review pada titik yang disepakati dan catat perubahan. Jika scope bergeser, minta persetujuan. Periksa desain pada media target, bukan hanya kanvas aplikasi.'),
 ('Gate kualitas','Uji pesan, ejaan, ukuran/format, warna, izin dan akses file. Periksa semua keluaran, bukan hanya desain contoh terbaik. Simpan file kerja, final yang disetujui, log revisi dan backup yang dapat dibuka.')],
 'V01 poster diuji di layar kecil; CTA tertutup. V02 memindahkan CTA, lalu tiga format diuji ulang. Final hanya setelah mentor menyetujui.',
 'flow','Gate QC sebelum final',[('Draft','Uji brief'),('Review','Catat feedback'),('Revisi','Bandingkan versi'),('Final','QC + backup')],
 ['Kerjakan output yang disetujui dan simpan versi.','Lakukan setidaknya satu review dengan bukti before/after.','Uji file final, format dan izin, lalu backup dengan mentor.'],
 'Apakah file yang tampak bagus di aplikasi otomatis siap dikirim?','Tidak. File ekspor perlu dibuka dan diuji terhadap brief, format dan izin.',[('export','Ulangi cek output dan format; cocokkan dengan deliverable capstone.')])
add(17,'Portofolio & laporan PKL',[
 ('Kurasi dengan alasan','Pilih karya relevan yang memperlihatkan masalah, proses, hasil dan kontribusi pribadi. Karya tim harus menjelaskan peran sendiri; jangan mengaku kontribusi orang lain. Hilangkan data klien dan pilih materi publik atau berizin untuk portofolio.'),
 ('Laporan berbasis bukti','Hubungkan logbook dengan modul, tanggal, keputusan, refleksi dan bukti. Tunjukkan tantangan, solusi dan perkembangan, bukan daftar aktivitas saja. Susun laporan sistematis: pendahuluan, tujuan, kegiatan/hasil, evaluasi, kesimpulan dan lampiran sesuai format sekolah.')],
 'Studi kasus poster: masalah informasi tercecer → sketsa dan uji hierarki → revisi berdasarkan mentor → final dan refleksi keterbacaan.',
 'flow','Narasi satu studi kasus',[('Masalah','Brief + audiens'),('Proses','Sketsa + keputusan'),('Hasil','Final + bukti'),('Refleksi','Pelajaran + peran')],
 ['Pilih karya terbaik yang diizinkan dan buat credit list.','Tulis narasi singkat tiap studi kasus dengan bukti revisi.','Susun logbook/laporan, cek izin dan siapkan PDF portofolio.'],
 'Bolehkah portofolio mengandung karya proyek tim tanpa menjelaskan kontribusi?','Tidak; tuliskan peran, kredit dan izin secara jelas.',[('port','Catat cara memilih karya terbaik dan menyusun portofolio.')])
add(18,'Presentasi & evaluasi akhir',[
 ('Presentasi dengan bukti','Susun narasi singkat: tujuan, konsep, proses, hasil, pelajaran. Tampilkan perbandingan revisi dan kriteria brief. Jawab pertanyaan dengan bukti; jika belum tahu, akui dan jelaskan cara mengecek. Latih durasi 5–10 menit.'),
 ('Evaluasi dan serah terima','Periksa status modul, arsip, izin dan bukti. Kembalikan alat dan akses sesuai SOP. Mentor menilai rubrik yang berlaku; peserta membuat refleksi konkret tentang kemampuan meningkat dan satu rencana belajar berikutnya.')],
 'Contoh presentasi 8 menit: 1 menit masalah, 2 konsep, 3 proses/hasil, 2 refleksi. Waktu dapat disesuaikan dengan mentor.',
 'timeline','Alokasi presentasi contoh 8 menit',[('1 menit','Masalah + tujuan'),('2 menit','Konsep'),('3 menit','Proses dan hasil'),('2 menit','Refleksi')],
 ['Siapkan presentasi dengan file yang sudah diuji.','Latihan tanya jawab dan buat refleksi 3 kompetensi + 1 target.','Lengkapi checklist arsip, alat, dan evaluasi bersama mentor.'],
 'Apa bukti terbaik bahwa kompetensi berkembang?','Karya dan proses yang memenuhi brief, revisi berdasarkan feedback, serta penilaian mentor.',[('present','Amati cara mempresentasikan alasan konsep dan aplikasi, bukan hanya gambar final.')])
Path('src/lib/academy-dkv-textbook.json').write_text(json.dumps({'edition':'2027','revision':'1.0','modules':modules},ensure_ascii=False,indent=2)+'\n')
