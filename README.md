# STUDIO 8

Basis aplikasi ini adalah salinan kerja Jobsly Fix, termasuk portal klien, absensi PKL, paket harga dan pengaturan kru. Nama publik berubah, sedangkan slug Expo, ID paket dan scheme autentikasi tetap.

## Penggunaan

- Buka direktori klien dari Studio. Kontak berasal dari job yang dapat dilihat pengguna dan dikelompokkan menurut nomor, atau nama jika nomor kosong.
- Jadwal multi-hari diperiksa sebagai satu rentang. Durasi tanpa jam selesai adalah dua jam mulai pada jam yang sama di tanggal akhir. Peringatan dapat dikonfirmasi setelah cek kru.
- Masukkan total DP dan cicilan di invoice. Catat penerimaan DP secara manual di buku Bisnis. Pelunasan otomatis hanya mencatat sisanya.
- PDF dan Excel mengikuti buku dan periode pilihan. CSV mencakup kedua buku.
- Pengingat lokal mengikuti zona waktu perangkat dan disinkronkan saat aplikasi aktif. Push web tetap menggunakan konfigurasi Jobsly Fix.

## Verifikasi

Jalankan `node --experimental-strip-types --test tests/studio8.test.mjs` dengan Node 22.19+. Setelah memasang dependensi, jalankan `npm run typecheck` dan `npx expo lint`. Uji dengan akun terpisah untuk pemilik, kru dan PKL. Periksa portal klien dengan tautan uji.

Periksa migrasi Supabase 001–008, 010 dan 011 pada lingkungan uji. Nomor 009 tidak ada di arsip sumber. Jangan menjalankan ulang migrasi pada produksi tanpa memeriksa skema yang sudah diterapkan. Konfigurasi lokal dan kredensial tidak disertakan.

## Catatan awal Jobsly Fix

App iPhone (dan nanti Android) untuk mengelola proyek kreatif bersama tim dan keuangan pribadi/bisnis.
Dibuat dengan Expo (React Native) dan Supabase.

## Status

- Tahap 1 (Fondasi): login, daftar akun, dan tiga tab (Proyek, Keuangan, Akun).
- Tahap 2 (Keuangan): buku Bisnis dan Pribadi terpisah, pemasukan dan pengeluaran per kategori, saldo dan ringkasan bulan ini, hutang dan piutang. Tekan lama transaksi untuk menghapus.
- Tahap 3 (Proyek tim): buat tim, undang anggota lewat email, proyek dengan tahapan Brief sampai Lunas, jadwal shooting dan deadline, tugas per anggota, link file. Pemasukan bisnis bisa ditandai ke proyek. Anggota tim tidak bisa melihat keuangan.
- Tahap 4 (Laporan dan rilis): laporan grafik (laba 6 bulan, masuk/keluar per bulan, pengeluaran per kategori, pemasukan per proyek), pengingat jam 09:00 (H-1 shooting dan deadline, hari H tugas dan hutang), invoice PDF dari halaman proyek, serta konfigurasi rilis (EAS).

## Versi lengkap

Tampilan minimalis yang mengikuti mode terang/gelap iPhone, pemilih tanggal bawaan, dan semua data bisa diedit.

- **Proyek**: papan per tahapan, jadwal shooting dan deadline, tugas per anggota, link file, undang tim.
- **Keuangan**: buku Bisnis dan Pribadi, pilih bulan, pindah saldo antar buku, hutang dan piutang, rekap bulan ini/6 bulan/1 tahun, ekspor CSV.
- **Invoice**: nomor otomatis, beberapa baris item, diskon, DP, jatuh tempo, Terms and Conditions, PDF untuk dibagikan, tandai lunas otomatis jadi pemasukan Bisnis.
- **Akun**: profil usaha (nama, kontak, rekening, T&C bawaan), pengingat jam 09:00.

## Update Jobsly: langkah setup

Fitur baru: login gelap dengan Google dan no HP, form job per bagian (klien + no HP/WhatsApp, lokasi Google Maps, jadwal + Google Calendar), filter job, tampilan Kalender dan Jadwal, rekap bulan ini / 6 bulan / 1 tahun, dan foto profil.

**1. Database (wajib).** Supabase > SQL Editor, tempel isi `supabase/005_jobsly.sql`, klik Run. Ini menambah kolom no HP klien, lokasi, jam shooting, foto profil, dan tempat simpan foto (bucket `avatars`).

**1b. Jenis job dan shooting beberapa hari (wajib).** Jalankan juga `supabase/006_jenis_job.sql` dengan cara yang sama. Ini menambah jenis job (Wedding, Wisuda, Travel, dll, bisa ditulis sendiri) dan tanggal selesai shooting untuk job seperti 2 hari 1 malam.

**1c. Job per orang (wajib).** Jalankan `supabase/007_job_per_orang.sql`. Setelah ini anggota tim hanya melihat job yang dia buat, job yang dia masuk sebagai kru, atau job yang punya tugas untuk dia. Pemilik tim tetap melihat semua job, dan di filter bisa pilih "Job saya". Pilih kru di form job, bagian Kru.

**2. Install ulang paket (wajib).** Di terminal VS Code: `npm install`.

**3. Alamat app untuk login (wajib).** Supabase > Authentication > URL Configuration:
- Site URL: alamat Vercel kamu, misal `https://jobsly.vercel.app`
- Redirect URLs, tambahkan satu per satu: `https://jobsly.vercel.app/**`, `jobsly://**`, dan `exp://**` (untuk Expo Go)

**4. Login Google (gratis).**
1. Buka [console.cloud.google.com](https://console.cloud.google.com), buat project baru (nama bebas, misal Jobsly).
2. APIs & Services > OAuth consent screen: pilih External, isi nama app "Jobsly" dan email kamu, simpan. Di bagian Audience/Test users tambahkan email kamu dan tim, atau tekan Publish app supaya semua orang bisa login.
3. APIs & Services > Credentials > Create Credentials > OAuth client ID. Application type: **Web application**.
4. Authorized redirect URIs: `https://<id-project>.supabase.co/auth/v1/callback` (alamat persisnya ada di Supabase > Authentication > Sign In / Providers > Google, bagian Callback URL). Klik Create.
5. Salin **Client ID** dan **Client secret**, tempel di Supabase > Authentication > Sign In / Providers > Google, nyalakan, lalu Save. Client secret cukup ditempel di Supabase, jangan taruh di app atau GitHub.

**5. Login no HP (berbayar per SMS, opsional).** Supabase tidak mengirim SMS sendiri, perlu penyedia SMS.
1. Daftar di [twilio.com](https://www.twilio.com) (akun trial dapat saldo gratis untuk mencoba, tapi hanya bisa kirim ke nomor yang sudah diverifikasi). Setelah itu bayar per SMS; harga SMS ke Indonesia cek di halaman Pricing Twilio. Alternatif lain yang didukung Supabase: MessageBird, Vonage, Textlocal.
2. Dari Twilio salin Account SID, Auth Token, dan Message Service SID.
3. Supabase > Authentication > Sign In / Providers > Phone: nyalakan, pilih Twilio, tempel tiga data tadi, Save.
Kalau belum disiapkan, tombol No HP akan menampilkan pesan error; login email dan Google tetap jalan.

**6. Deploy ulang ke Vercel.** `git add .`, `git commit -m "Jobsly"`, `git push` (Vercel otomatis build ulang), atau `npx vercel --prod`.

**7. Asisten AI (opsional).** Supaya asisten tahu lokasi, jam, dan no HP klien, tempel ulang `supabase/functions/asisten/index.ts` di editor fungsi `asisten` lalu Deploy.

Catatan: ikon app di layar utama iPhone baru berganti setelah ikon lama dihapus lalu "Add to Home Screen" lagi. Foto profil diganti dengan mengetuk foto di menu Akun; kalau login Google, fotonya otomatis terpakai.

## Fitur kerja: langkah pasang

Fitur: pengingat WhatsApp ke klien, checklist alat, paket harga, link portal klien, fee kru dan laba per job, notifikasi push.

**1. Database (wajib).** Supabase > SQL Editor, jalankan `supabase/008_fitur_kerja.sql` (setelah 006 dan 007).

**2. Alamat web untuk link klien (wajib).** Di Vercel: Project > Settings > Environment Variables, tambahkan `EXPO_PUBLIC_WEB_URL` berisi alamat app kamu, misal `https://jobsly.vercel.app`. Tambahkan juga di file `.env` di laptop. Lalu deploy ulang.

**3. Notifikasi push (opsional).**
1. Di terminal VS Code: `npx web-push generate-vapid-keys`. Keluar dua kunci: Public Key dan Private Key.
2. Public Key: tambahkan sebagai `EXPO_PUBLIC_VAPID_KEY` di Vercel (Environment Variables) dan di `.env`, lalu deploy ulang.
3. Supabase > Edge Functions > Secrets, tambahkan:
   - `VAPID_PUBLIC_KEY` = Public Key
   - `VAPID_PRIVATE_KEY` = Private Key (jangan taruh di app, `.env`, atau GitHub)
   - `CRON_SECRET` = kata rahasia bebas, misal 30 huruf acak
4. Edge Functions > Deploy a new function > Via Editor. Nama `notifikasi`, tempel isi `supabase/functions/notifikasi/index.ts`, Deploy. Di pengaturan fungsinya, matikan **Verify JWT** (fungsi ini dijaga oleh `CRON_SECRET`).
5. Supabase > Integrations > Cron > Create job. Nama `pengingat-pagi`, jadwal `0 2 * * *` (jam 09.00 WIB), tipe **Supabase Edge Function**, method POST, fungsi `notifikasi`, lalu tambahkan header `x-cron-secret` berisi `CRON_SECRET` tadi.
6. Di iPhone: buka app dari layar utama (bukan dari Safari biasa), Akun > Notifikasi di HP ini > nyalakan. Butuh iOS 16.4 atau lebih baru.

Cara pakai singkat:
- **Pengingat WhatsApp**: di Beranda bagian "Perlu diingatkan", di halaman job (kartu klien), dan di invoice. Pesan sudah terisi, tinggal kirim di WhatsApp.
- **Checklist alat**: di halaman job, ketuk nama alat untuk menambah, centang saat sudah masuk tas.
- **Paket harga**: Akun > Paket harga. Di invoice, ketuk paket untuk mengisi rincian.
- **Link klien**: di halaman job > Buat link klien > Bagikan atau WhatsApp. Klien melihat tahapan, jadwal, lokasi, dan link file, tanpa catatan internal dan tanpa harga.
- **Fee kru dan laba**: di halaman job bagian Keuangan job (hanya pemilik tim dan pembuat job). Tandai transaksi Bisnis ke job supaya laba per job terhitung.

## Tampilan interaktif

Teks memakai Helvetica Neue, angka memakai Plus Jakarta Sans. Kartu pastel, tab bar gelap, animasi halus.

- **Beranda**: ringkasan pemasukan, laba, invoice belum dibayar, proyek aktif, grafik pendapatan, cashflow, dan pengeluaran. Ketuk grafik untuk melihat angka detail.
- **Geser** baris transaksi, hutang, invoice, dan tugas ke kiri atau kanan untuk tandai lunas/selesai atau hapus.
- **Tekan lama** kartu proyek untuk memindahkan tahapannya.
- Form tambah cepat muncul sebagai lembar dari bawah yang bisa ditarik.

## Pakai di iPhone lewat web (tanpa Apple Developer)

App ini bisa dibuka di Safari dan dipasang di layar utama seperti app biasa.

1. Di terminal VS Code (folder project, file `.env` sudah berisi URL dan key Supabase):
   `npm install` lalu `npx expo export --platform web`. Hasilnya folder `dist`.
2. Buka [app.netlify.com/drop](https://app.netlify.com/drop), daftar gratis, lalu seret folder `dist` ke halaman itu. Kamu dapat alamat seperti `nama-acak.netlify.app` (bisa diganti di Site configuration > Change site name).
3. Di Supabase: Authentication > URL Configuration, isi Site URL dengan alamat Netlify tadi supaya link konfirmasi email mengarah ke app.
4. Di iPhone, buka alamat itu di Safari, tekan tombol Bagikan, lalu "Add to Home Screen".

Update versi: ulangi langkah 1, lalu di Netlify buka site-nya > Deploys dan seret folder `dist` yang baru.

Yang berbeda di versi web: pengingat jam 09:00 tidak ada, getaran halus tidak ada, PDF invoice dibuka lewat dialog cetak (pilih Simpan sebagai PDF atau Bagikan), dan CSV langsung terunduh.

## Impor proyek dari CSV

Di tab Proyek, tekan ikon awan. Kolom yang dikenali: Nama (wajib), Klien, No HP, Jenis job, Layanan, Tahapan, Shooting, Sampai, Jam, Lokasi, Deadline, Link, Catatan. Dari Google Sheets: File > Download > CSV. Tombol "Unduh template" memberi contoh file.

## Asisten AI (opsional)

Asisten menjawab pertanyaan soal proyek dan keuangan. Bisa memakai Gemini (ada kuota gratis) atau Claude (berbayar, jawaban lebih teliti). API key disimpan di Supabase, tidak pernah ada di app.

1. Ambil API key:
   - Gemini gratis: [aistudio.google.com/apikey](https://aistudio.google.com/apikey), lalu Create API key.
   - Atau Claude: [console.anthropic.com](https://console.anthropic.com), isi saldo di Billing, lalu buat API key.
2. Di Supabase: Edge Functions > Secrets, tambahkan `GEMINI_API_KEY` (atau `ANTHROPIC_API_KEY`) berisi key tadi. Kalau dua-duanya diisi, Claude yang dipakai.
3. Edge Functions > Deploy a new function > Via Editor. Beri nama `asisten`, tempel isi `supabase/functions/asisten/index.ts`, lalu Deploy.
4. Buka app, tekan ikon ✨ di Beranda.

Catatan Gemini gratis: ada batas jumlah pertanyaan per menit dan per hari, dan Google boleh memakai data yang dikirim untuk melatih modelnya. Kalau keberatan data keuangan ikut terkirim, aktifkan billing di Google AI Studio atau pakai Claude.

## Menyiapkan Supabase (sekali saja)

1. Buat proyek baru di https://supabase.com (paket gratis cukup).
2. Buka **SQL Editor**, jalankan file di folder `supabase/` berurutan: tempel isi `001_profiles.sql`, klik **Run**, lalu ulangi untuk `002_keuangan.sql`, `003_proyek.sql`, `004_lengkap.sql`, `005_jobsly.sql`, `006_jenis_job.sql`, `007_job_per_orang.sql`, dan `008_fitur_kerja.sql`. Skrip aman dijalankan ulang.
3. Supaya cepat saat mencoba, matikan konfirmasi email: **Authentication > Sign In / Providers > Email > Confirm email** (off).
4. Buka **Project Settings > API**, salin **Project URL** dan **anon / publishable key**.

## Menjalankan di iPhone

Butuh laptop (Windows atau Mac) dengan [Node.js](https://nodejs.org) versi LTS, dan app **Expo Go** di iPhone.

```bash
npm install
cp .env.example .env   # lalu isi URL dan key dari Supabase
npx expo start
```

Scan QR code yang muncul dengan kamera iPhone. Laptop dan iPhone harus di Wi-Fi yang sama.

## Rilis ke iPhone tim (TestFlight)

Selama masih mencoba, Expo Go sudah cukup. Supaya tim bisa memasang app seperti app biasa:

1. Daftar [Apple Developer Program](https://developer.apple.com/programs/) ($99/tahun).
2. Di laptop: `npm install -g eas-cli`, lalu `eas login` (akun Expo gratis).
3. Simpan URL dan key Supabase di Expo: `eas env:create` untuk `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_KEY` (pilih environment preview dan production).
4. `eas build --platform ios --profile production`, ikuti pertanyaannya (login Apple).
5. `eas submit --platform ios`, lalu undang tim di App Store Connect > TestFlight.

Android: `eas build --platform android --profile preview` menghasilkan file APK yang bisa langsung dipasang.

## Struktur

- `src/app/` layar app (Expo Router): `login.tsx`, `(tabs)/` untuk Proyek, Keuangan, Akun, plus layar transaksi, hutang, proyek, tim, laporan, invoice
- `src/lib/` koneksi Supabase, status login, data keuangan dan proyek, pengingat, komponen tampilan
- `supabase/` skrip SQL database, dijalankan berurutan
