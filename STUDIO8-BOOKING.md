# STUDIO 8 · Booking klien

## Penggunaan
1. Masuk sebagai pemilik tim. Pilih **Booking klien** dari Studio, Akun, atau sidebar desktop.
2. Di Pengaturan, sesuaikan nama publik, DP 0–100%, paket yang memang boleh ditampilkan, tanggal blokir, pertanyaan tambahan dan ketentuan. Aktifkan form lalu simpan. Tidak ada paket yang diterbitkan secara otomatis.
3. Salin tautan unik yang dihasilkan (format `/booking?studio=<UUID>`). Tautan membuka form tanpa login. Klien mengisi layanan, paket, nama, WhatsApp, email opsional, jadwal WIB (termasuk beberapa hari), lokasi, pertanyaan, catatan dan tautan referensi opsional.
4. Setelah kirim, simpan tautan status yang privat. Booking menunggu review, bukan reservasi final. Admin menerima indikator pada Studio (refresh fokus / 30 detik) dan pengingat push pagi yang sudah ada jika izin perangkat aktif.
5. Pemilik membuka detail, menyetujui atau menolak. Persetujuan memeriksa ulang jadwal dan secara atomik membuat job dan draft invoice apabila ada paket. Harga dan target DP disalin saat permintaan dikirim; perubahan paket setelah itu tidak mengubah booking.
6. Untuk DP, periksa uang yang diterima, catat pada invoice dan buku Bisnis sesuai alur invoice yang sudah ada, lalu konfirmasi DP. Portal otomatis aktif setelah konfirmasi (atau saat persetujuan jika target DP nol). Penawaran khusus tanpa paket membuat job saja; pemilik dapat membuat invoice manual.
7. Pembatalan mencabut portal, bukan menghapus job/invoice/transaksi. Tinjau jadwal dan rekonsiliasi pembayaran manual. Untuk perubahan jadwal, hubungi klien dan buat permintaan baru setelah penolakan atau ubah job yang sudah diterima melalui alur normal.

## Keamanan dan batasan
- Migrasi 019 menambahkan dua tabel owner-only RLS; anon hanya menjalankan RPC dengan proyeksi data aman. Tidak ada service role key pada client. Tautan status adalah rahasia berbasis UUID, jangan bagikan ke pihak lain.
- Publikasi harga harus opt-in. Harga/DP divalidasi di server. Rate limit per nomor dan per studio, honeypot, validasi panjang, idempotensi pengiriman; belum CAPTCHA/OTP atau perlindungan bot terdistribusi.
- Cek konflik konservatif untuk seluruh agenda shooting tim (termasuk pekerjaan dengan jam kosong dan lintas tengah malam). Persetujuan booking diserialkan. Job yang dibuat manual tetap mengikuti alur peringatan bentrok yang sudah ada; bukan kunci reservasi global.
- Tidak ada pembayaran online, pengiriman WhatsApp otomatis, unggah anonim file, atau penyimpanan data pribadi di browser. Referensi berbentuk tautan HTTPS; admin tidak membuka otomatis URL yang dikirim klien. Notifikasi push mengikuti jadwal pengingat yang ada (09.00 WIB), bukan real-time push.
- Form tidak otomatis aktif pada production. Owner wajib memilih paket dan ketentuan sebelum membagikan tautan. Tidak ada booking contoh yang dibuat pada database production.

## Rilis
Migrasi `supabase/019_client_booking.sql` dijalankan satu kali setelah migrasi 018. Ia menambahkan tabel dan fungsi, serta membungkus RPC pengingat lama tanpa mengganti hasil sebelumnya. Lakukan dry-run dengan ROLLBACK, lalu COMMIT setelah verifikasi. Aplikasi lama tetap dapat berjalan dengan skema baru. Jika rollback frontend diperlukan, pertahankan tabel booking (jangan hapus data).
   
## Pengujian
- `npm run typecheck`, `npm run lint`
- `node --experimental-strip-types --test tests/booking.test.mjs`
- `PGLITE_MODULE=/path/to/pglite/dist/index.js node --experimental-strip-types --test tests/booking-sql.test.mjs`
- Export web dengan Supabase dummy, serve SPA localhost 4173, jalankan `python tests/booking-web.py` dengan Playwright Chromium.
- SQL tests menggunakan database terisolasi; UI tests menggunakan fixture dengan data sintetis. Uji ulang production tanpa pembuatan job/transaksi contoh.
