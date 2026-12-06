# WasteWise Backend (FastAPI + MySQL XAMPP)

## Menjalankan di Laptop Windows (XAMPP)

1. Buka **XAMPP Control Panel**, lalu klik **Start** pada **Apache** dan **MySQL**.
2. Pastikan dependensi Python terpasang:
   ```powershell
   cd backend
   pip install -r requirements.txt
   ```
3. (Opsional) Salin `.env.example` menjadi `.env` jika MySQL XAMPP kamu memakai port atau password khusus (default XAMPP: user `root`, password kosong, port `3306`, database `wastewise_db` otomatis dibuat saat server menyala).
4. Jalankan server FastAPI agar bisa diakses oleh HP/Emulator dan Laptop:
   ```powershell
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
5. Cek tampilan API & Database:
   - **Swagger API Docs:** `http://127.0.0.1:8000/docs`
   - **phpMyAdmin (MySQL XAMPP):** `http://localhost/phpmyadmin` → pilih database `wastewise_db`

## Akun Demo Awal (Auto-Seed)
- Email: `budi@wastewise.id`
- Password: `123456`
