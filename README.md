# WasteWise 🌿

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
