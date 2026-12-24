# STUDIO 8 – catatan integrasi

Source asal: rendinurhidayat/kreatif-app, branch studio8/jobsly-fix, commit 78f775d8e816ea5aa287a8970fb9126e51d2bce1.

## Urutan aman sebelum deploy
1. Gunakan environment Supabase staging dan buat backup terlebih dahulu. Pastikan migration 001–011 sesuai dengan database. Audit transaksi invoice lama; duplikasi historis tidak dihapus otomatis.
2. Jalankan `supabase/012_invoice_atomic.sql`. RPC pembayaran bergantung pada migration ini. Jangan rilis frontend baru sebelum migration lulus di staging.
3. Salin .env.example ke .env, isi URL dan public/anon key staging; jangan gunakan service-role key di client.
4. `npm ci`, `npm run typecheck`, `node --test tests/studio8.test.mjs`, `npx expo export --platform web`, `npm run web`.
5. Uji login Google/email/OTP, hak akses owner/kru/PKL, invoice DP/lunas/batal/ulang bayar, transaksi linked invoice, ekspor, portal publik, jadwal dan overlap kru, data dan tampilan pada browser desktop/mobile serta perangkat iOS/Android. Gunakan data dummy dan akun staging.
6. Verifikasi preview deploy sebelum produksi. Jangan mengembalikan frontend lama tanpa mempertimbangkan trigger pengaman invoice baru.

Test SQL lokal memakai PGlite (bukan database produksi): install @electric-sql/pglite di folder test terpisah, lalu dari root repo jalankan `PGLITE_MODULE=/absolute/path/to/node_modules/@electric-sql/pglite/dist/index.js node tests/invoice-atomic.test.mjs`.
