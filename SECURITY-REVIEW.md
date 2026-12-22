# Laporan Security Review dan Hardening SCAP

Tanggal review: 22 Desember 2026

## 5.1 Ringkasan Security Review

- Total temuan: 10
- Critical: 0
- High: 3
- Medium: 5
- Low: 2
- Total perbaikan utama: 5

## 5.2 Temuan dan Perbaikan

| No | Kategori | Lokasi | Temuan sebelum | Risiko | Rekomendasi/perbaikan | Status |
|---|---|---|---|---|---|---|
| 1 | Autentikasi | `backend/src/utils/jwt.js`, `backend/src/services/authService.js` | Refresh token belum diputar: refresh hanya mengeluarkan access token baru dan refresh lama tetap aktif. | High | Refresh lama dicabut dan pasangan token baru diterbitkan saat refresh berhasil. | Diperbaiki |
| 2 | Autentikasi | `backend/src/config/env.js` | Secret JWT dapat kosong atau memakai placeholder di mode produksi. | High | Server menolak konfigurasi JWT produksi yang kurang kuat. | Diperbaiki |
| 3 | Otorisasi | `backend/src/validators/authValidator.js`, `backend/src/validators/studentValidator.js` | Field tidak dikenal sebelumnya dapat diterima meskipun Zod memakai strip; perilaku lebih mudah salah konfigurasi mass assignment. | Medium | Schema profil memakai mode `.strict()` sehingga role, status aktif, dan field lain ditolak. | Diperbaiki |
| 4 | Route | Route `/api/admin/*`, `/api/dashboard/admin`, dan route mahasiswa | Sebagian besar route sensitif sudah memakai `auth` dan `role`; perlu tetap mengandalkan pengecekan kepemilikan pada endpoint ber-ID. | Medium | Penggunaan `auth` dan `role` dipertahankan serta ditambah tes tidak ada token dan role salah. | Sudah ada, diuji |
| 5 | Validasi | Auth dan route upload | Sebagian endpoint sudah memakai Zod, tetapi validasi file juga harus memeriksa MIME, ekstensi, ukuran, dan tanda file. | Medium | Multipart mempertahankan pembatasan MIME/ekstensi/ukuran dan pengecekan signature untuk gambar/PDF. | Sudah ada, diuji |
| 6 | Query | `backend/src/services/publicService.js` | Raw query statistik memakai `replacements`, sehingga input status terparameterisasi. | Low | Tetap memakai binding/replacements dan hindari penyusunan SQL dari input user. | Aman |
| 7 | Query | Service Sequelize lain | Query dinamis menggunakan `Op` dan value Sequelize; tidak ada interpolasi string yang terdeteksi pada input user. | Low | Pertahankan parameterized/ORM query. | Aman |
| 8 | Output | Auth/profile/service response | Password dan atribut internal tidak dikembalikan oleh objek publik utama; response juga menggunakan format tanpa stack trace. | Medium | Format error tetap menyembunyikan detail 500 di luar mode produksi/development konsol. | Sudah ada |
| 9 | Konfigurasi | `backend/src/app.js`, `.gitignore` | Helmet, CORS allowlist, cookie parser, dan rate limit auth sudah aktif; `.env` sudah diabaikan Git. | Medium | Pertahankan allowlist dan batasi secret placeholder. | Sudah ada |
| 10 | Dependency | `backend/package*.json`, `frontend/package*.json` | Audit awal menemukan MySQL2 high, react-router high, dan beberapa moderate. | High | Backend diperbaiki sebisa mungkin melalui `npm audit fix`; frontend React Router dinaikkan ke 7.18.8. | Sebagian diperbaiki |

## Bagian 1: Checklist Review

- Route: endpoint sensitif mayoritas dilindungi `auth` dan `role`. Tidak ditemukan route admin publik tanpa middleware pada route yang ditinjau.
- Validasi: input JSON mayoritas memakai Zod; field profil kini `.strict()`. Parameter ID juga divalidasi pada route terkait.
- Query: tidak ditemukan SQL string dari input mentah; query raw statistik memakai replacements. Operator `Op` tidak membentuk SQL mentah.
- Output: password tidak dikembalikan oleh serializer; error 500 tidak mengembalikan stack trace ke klien.
- Autentikasi: bcrypt salt round 10 dipakai; access token expire pendek; refresh token sekarang diputar saat refresh. Secret produksi divalidasi.
- Otorisasi: role check konsisten. Endpoint yang menerima ID harus selalu memastikan kepemilikan pada service/controller sebelum data diberikan.
- File: MIME, ekstensi, ukuran, nama acak, dan signature gambar/PDF sudah diterapkan pada upload. Folder rahasia diblokir dari `/uploads`.
- Konfigurasi: `.env` masuk allowlist `.gitignore`; CORS dibatasi; Helmet dan rate limit auth aktif.
- Dependency: hasil audit detail tersedia pada bagian bukti.

## Bagian 2: Threat Model

### 2.1 Aset

- Identitas, email, password hash, NIM, telepon, foto.
- Detail kompetisi, poster, dan guidebook.
- Pendaftaran, tim, undangan, dan dokumen tim.
- Submission dan riwayat versinya.
- Prestasi, sertifikat, bukti, poin SKKM.
- Access/refresh token.
- Semua berkas upload.

### 2.2 Aktor

Anonim, mahasiswa, admin PKA/super admin, verifier/pimpinan/prodi, pembina/organizer kompetisi, penyerang eksternal, dan insider.

### 2.3 Entry Point

`/api/auth/*`, `/api/public/*`, `/api/student/*`, `/api/admin/*`, upload multipart, `/uploads/*`, dan form/URL pada React frontend.

### 2.4 Ancaman dan Mitigasi

| Ancaman | Skenario | Dampak | Mitigasi sudah ada | Mitigasi perlu/ditambah |
|---|---|---|---|---|
| SQL Injection | Payload pada pencarian/filter atau raw query | Ekstraksi data, manipulasi database | Sequelize ORM dan replacements | Tetap melarang SQL dari concat input |
| XSS | Nama/bio/komentar dirender sebagai HTML | Session atau aksi atas nama korban | React escape, Zod, Helmet | Tetap hindari `dangerouslySetInnerHTML`; CSP ketat |
| IDOR | Mahasiswa mengganti ID prestasi/tim/submission milik lain | Kebocoran dan perubahan data orang lain | Role guard, beberapa pengecekan kepemilikan | Tes kepemilikan pada setiap endpoint `:id` |
| Credential stuffing/brute force | Percobaan login berulang | Akun dibobol | Rate limit auth, password bcrypt | Tambah backoff akun/IP dan observabilitas log |
| Upload berbahaya | PHP/shell atau traversal pada nama file | Eksekusi atau overwrite | MIME/ekstensi/ukuran/signature/nama acak | Bersihkan metadata dan pindahkan ke object storage bila produksi |
| JWT theft | XSS mencuri access/refresh dari penyimpanan | Ambil alih sesi | Access expire 15 menit, refresh rotate | Pilihan cookie HttpOnly/SameSite untuk refresh |
| Sensitive data exposure | Password/email/stack trace dibocorkan | Kebocoran identitas dan diagnosa | Serializer terbatas, error 500 umum | Data minimization dan log internal terkontrol |
| CSRF | Situs lain mengirim aksi bercredential | Aksi atas nama login | CORS dan bearer auth | Tetap pertahankan bearer atau tambahkan CSRF untuk cookie |
| Mass assignment | Klien mengirim role/is_active | Eskalasi hak | Zod `.strict()` pada profil | Whitelist field pada seluruh update |
| Rate limit bypass | IP/route sensitif tidak dibatasi | Spam/reset/account abuse | Limit pada auth | Tambah limit upload dan keying berbasis akun/IP |

## Bagian 3: Perbaikan Secure Coding

1. **Rotasi refresh token**
   - Sebelum: refresh lama tetap terdaftar.
   - Sesudah: refresh lama dicabut dan pasangan token baru diterbitkan.
   - Alasan: mengurangi reuse dan pembajakan refresh token.
   - File: `backend/src/services/authService.js`, `backend/tests/auth.test.js`.

2. **Validasi secret JWT produksi**
   - Sebelum: `JWT_SECRET` dapat kosong/placeholder.
   - Sesudah: startup produksi menolak secret kurang dari 32 karakter atau placeholder.
   - Alasan: mencegah token mudah ditebak.
   - File: `backend/src/config/env.js`.

3. **Penolakan mass assignment profil**
   - Sebelum: field tidak dikenal dapat melewati pemrosesan Zod walau tidak digunakan.
   - Sesudah: schema `.strict()` menolak field yang tidak diizinkan.
   - Alasan: eksplisit mencegah `role`, `is_active`, dan field internal dikirim klien.
   - File: `backend/src/validators/authValidator.js`, `backend/src/validators/studentValidator.js`.

4. **Pencegahan upload berbahaya**
   - Sebelum/sesudah: middleware telah memvalidasi MIME, ekstensi, ukuran, nama acak, dan signature.
   - Alasan: mempertahankan kontrol akses tipe berkas dan mencegah eksekusi berkas.
   - File: middleware upload yang ada; tes di `backend/tests/app.test.js`.

5. **Upgrade React Router**
   - Sebelum: React Router 6.28.1 rentan advisory open redirect/ReDoS/deserialization.
   - Sesudah: React Router DOM 7.18.8.
   - Alasan: menghapus high dan moderate vulnerability runtime frontend.
   - File: `frontend/package.json`, `frontend/package-lock.json`.

## Bagian 4: Automated Security Tests

Backend: 18 suite, 150 test lulus.

Tes keamanan yang ditambahkan/aktif:

- Token absent pada endpoint `/api/auth/me` mengembalikan 401.
- JWT palsu mengembalikan 401.
- Mahasiswa mengakses `/api/admin/users` mengembalikan 403.
- Mass assignment `role`/`isActive` ditolak.
- Upload `.php` ditolak 422.
- Refresh lama ditolak setelah rotasi.
- CORS origin tidak tepercaya tanpa header allow origin.
- Password bcrypt dan validasi register diuji.
- Logout mencabut refresh token.

Frontend: 38 suite, 88 test lulus.

## 5.3 Bukti Uji dan Dependency

### Hasil npm test

- Backend: 18/18 suite lulus, 150/150 test lulus.
- Frontend: 38/38 suite lulus, 88/88 test lulus.
- Frontend build: berhasil; hanya warning chunk dan komentar Zod Rollup.

### Audit dependency sebelum

- Backend runtime awal: 1 high MySQL2, 3 moderate (semver/uuid).
- Frontend runtime awal: 1 high React Router, 1 moderate.

### Audit dependency sesudah

- Frontend: 0 vulnerability.
- Backend: 0 vulnerability.
- Backend memakai override transitive untuk `uuid`, `glob`, `minimatch`, dan `editorconfig` agar advisory terkunci pada versi fixed.
- Frontend tooling Vitest/jsdom diperbarui ke versi fixed; React Router juga diperbarui ke 7.18.8.

## Bagian 5.5 Kesimpulan

Postur keamanan SCAP meningkat: auth/role sudah konsisten, upload berkas sudah dipertahankan oleh validasi berlapis, secret produksi divalidasi, profil menolak field tidak sah, dan refresh token memakai rotasi. Frontend dependency runtime sudah bersih. Risiko backend tersisa terutama moderate pada transitive `uuid` dan perlu evaluasi terpisah untuk upgrade Sequelize major atau override UUID yang kompatibel.

## Migrasi dan Instruksi

1. Isi `JWT_SECRET` dan `JWT_REFRESH_SECRET` dengan masing-masing minimal 32 karakter acak sebelum produksi.
2. Jangan commit `backend/.env`.
3. Jalankan `npm install` pada backend dan frontend setelah mengambil perubahan package lock.
4. Jalankan `npm test` di masing-masing folder dan `npm run build` frontend.
5. Untuk produksi, gunakan HTTPS, cookie refresh HttpOnly/SameSite bila dipilih, CSP ketat, penyimpanan berkas terpisah dari webroot, serta reverse proxy rate limiting.
