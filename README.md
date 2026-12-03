# BacaRuang — Website Perpustakaan Digital

Website sederhana dengan HTML, CSS, JavaScript Vanilla dan Supabase.

## Fitur
- Dua role: admin dan pengguna.
- Registrasi, login, logout menggunakan Supabase Auth.
- Katalog buku publik, pencarian, filter kategori, detail buku.
- Admin mengelola buku, melihat pengguna dan permintaan peminjaman.
- Pengguna mengajukan pinjam dan melihat status.
- Persetujuan, penolakan, dan pengembalian mengubah stok melalui fungsi database.
- RLS dan fungsi transaksi PostgreSQL.

## 1. Siapkan Supabase
1. Buat project di https://supabase.com.
2. Buka SQL Editor.
3. Salin seluruh isi `database/schema.sql`, lalu jalankan.
4. Buka Project Settings → API.
5. Salin Project URL dan anon/public key.

## 2. Masukkan konfigurasi
Buka `js/supabase-config.js`, lalu isi:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

Jangan masukkan `service_role` key ke frontend.

## 3. Jalankan website
Jangan membuka file HTML dengan `file://`. Jalankan melalui server lokal sederhana, misalnya:
- VS Code: pasang ekstensi Live Server, klik kanan `index.html` → Open with Live Server.
- Atau gunakan Python hanya sebagai server lokal: buka terminal di folder project, jalankan `python -m http.server 5500`, lalu buka `http://localhost:5500`. (Python tidak menjadi backend aplikasi.)

## 4. Buat akun admin
1. Daftar melalui `register.html` dengan email admin yang akan digunakan.
2. Jika Supabase Email Confirmation aktif, konfirmasi email terlebih dahulu.
3. Di Supabase SQL Editor jalankan, ganti alamat email:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'email-admin-anda@example.com';
   ```
4. Logout lalu login kembali. Akun akan diarahkan ke dashboard admin.

Role admin sengaja tidak tersedia di form registrasi publik.

## 5. Catatan konfigurasi
- Supabase Auth: untuk uji lokal, tambahkan `http://localhost:5500/**` ke URL Configuration → Redirect URLs bila diperlukan.
- Untuk gambar sampul, masukkan URL gambar publik pada form admin. Folder ini belum membuat bucket Storage karena URL gambar publik sudah cukup untuk versi sederhana.
- RLS membatasi data profil dan peminjaman. Operasi persetujuan/pengembalian dan stok dilakukan melalui RPC database.
- Halaman `books.html`, `my-loans.html`, dan `profile.html` merupakan pengarah sederhana ke halaman fitur utama.

## Struktur
```text
perpustakaan-digital/
├── index.html
├── login.html
├── register.html
├── dashboard-admin.html
├── dashboard-user.html
├── books.html
├── book-detail.html
├── my-loans.html
├── profile.html
├── css/
├── js/
├── database/schema.sql
└── README.md
```
