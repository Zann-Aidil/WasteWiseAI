# WasteWise 🌿

Aplikasi manajemen & pelacakan sampah terpadu berbasis **Expo (React Native)**, **FastAPI (Python)**, dan **MySQL (XAMPP)** dengan sinkronisasi real-time.

## Fitur Utama (1x Scan → Real-time ke Semua Fitur)

- **Auth & Profil Warga:** Registrasi (dengan Kelurahan & RT) dan Login menggunakan JWT + password hashing aman di server FastAPI.
- **Scan Real-time (`Scan`):** Scan QR/Barcode, foto sampah, pilih dari galeri, atau input manual. Satu kali simpan langsung memperbarui:
  - **Beranda:** Total kg mingguan, CO₂ dihemat, XP, level, Green Points, dan riwayat scan terbaru.
  - **Reward & Misi:** Saldo poin bertambah, riwayat mutasi tercatat, progress misi harian/mingguan naik otomatis, dan penukaran menghasilkan kode voucher (`WW-XXXXXX`).
  - **Peta Persebaran:** Opsi melaporkan *hotspot* sampah langsung dari hasil scan maupun dari peta.
  - **Komunitas:** Leaderboard warga dan kompetisi antar-RT terhitung otomatis dari database MySQL, dilengkapi forum posting, like, dan komentar.
  - **Analitik:** Grafik pemilahan (`7 Hari`, `30 Hari`, `3 Bulan`, `1 Tahun`), komposisi kategori, dampak kumulatif, perbandingan rata-rata komunitas, dan skor SDGs.

---

## Cara Menjalankan Proyek

### 1. Nyalakan MySQL (XAMPP) & Backend FastAPI
1. Buka **XAMPP Control Panel**, klik **Start** pada **Apache** dan **MySQL**.
2. Jalankan backend FastAPI:
   ```powershell
   cd backend
   pip install -r requirements.txt
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
3. Database `wastewise_db` dan seluruh tabel + data awal otomatis dibuat saat FastAPI menyala.
4. Pantau data melalui **phpMyAdmin** (`http://localhost/phpmyadmin`) atau **Swagger Docs** (`http://127.0.0.1:8000/docs`).

### 2. Jalankan Aplikasi Mobile / Web (Expo)
```powershell
npm install
npx expo start
```
- Tekan `w` untuk mode Web, `a` untuk Android Emulator, atau scan QR dengan Expo Go di HP.
- Jika demo presentasi memakai kabel USB + `scrcpy`:
  ```powershell
  adb reverse tcp:8000 tcp:8000
  ```
  Lalu atur URL server di layar Login (`⚙️ Server API`) menjadi `http://127.0.0.1:8000` jika diperlukan.

## Akun Demo Awal
- **Email:** `budi@wastewise.id`
- **Password:** `123456`
