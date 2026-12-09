# Panduan Instalasi & Deploy — BiruMotion Studio (Google Drive + Google Login + Vercel)

Panduan langkah demi langkah untuk menjalankan **BiruMotion Studio** secara gratis (\$0 biaya server) menggunakan **GitHub + Vercel** (Frontend HTTPS) dan **Google Drive + Google Apps Script** (penyimpanan data login, whitelist Admin, dan proyek video `.satset.json`).

---

## Ringkasan Arsitektur
```text
[ Browser / HP Pengguna ]
        │
        ▼ (HTTPS di Vercel + Sign In With Google / GIS)
[ Frontend React + Vite (Vercel) ]
        │
        ├──► Gemini API (khusus TTS suara narator Indonesia: gemini-2.5-flash-preview-tts)
        │
        ▼ (POST text/plain;charset=utf-8)
[ Backend Google Apps Script (backend/Code.gs) ]
        │
        ▼ (1 Folder Google Drive Eksisting: DRIVE_FOLDER_ID)
[ Google Drive ]
  ├── birumotion_users.json           (Daftar akun Google: Admin / Approved / Pending / Blocked)
  ├── birumotion_projects_index.json  (Indeks daftar proyek lintas perangkat)
  └── proj_<id>.satset.json           (Data proyek lengkap: scene, kode s.*, foto, audio)
```

---

## Langkah 1: Siapkan 1 Folder Google Drive Eksisting
1. Buka [Google Drive](https://drive.google.com).
2. Buat 1 folder baru secara manual (misalnya: `BiruMotion_Database`).
3. Buka folder tersebut lalu salin **Folder ID** dari URL browser:
   - Contoh URL: `https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz`
   - **DRIVE_FOLDER_ID** = `1AbCdEfGhIjKlMnOpQrStUvWxYz`

---

## Langkah 2: Buat Google OAuth 2.0 Client ID (Login Akun Google)
1. Buka [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Buat Project baru (misal: `BiruMotion Studio`) atau pilih project yang sudah ada.
3. Buka **OAuth consent screen** → pilih **External** → isi nama aplikasi (`BiruMotion Studio`) dan email dukungan → Simpan.
4. Kembali ke **Credentials** → klik **+ CREATE CREDENTIALS** → **OAuth client ID**:
   - Application type: **Web application**
   - Name: `BiruMotion Web`
   - **Authorized JavaScript origins** — tambahkan keduanya:
     - `http://localhost:5173` (untuk pengembangan lokal)
     - `https://nama-app-anda.vercel.app` (nanti setelah deploy Vercel)
5. Klik **Create**, lalu salin **Client ID** (`xxxx.apps.googleusercontent.com`).

---

## Langkah 3: Deploy Backend Google Drive (`backend/Code.gs`)
1. Buka [Google Apps Script](https://script.google.com) → klik **New Project** → beri nama `BiruMotion Drive Backend`.
2. Hapus isi `Code.gs` bawaan, lalu salin seluruh isi file **`backend/Code.gs`** dari proyek ini ke editor Apps Script dan simpan (`Ctrl+S`).
3. Klik ikon roda gigi **Project Settings** di sidebar kiri → gulir ke **Script Properties** → klik **Add script property** sebanyak 3 kali:
   | Property | Value |
   | :--- | :--- |
   | `DRIVE_FOLDER_ID` | ID Folder Google Drive dari Langkah 1 |
   | `GOOGLE_CLIENT_ID` | Client ID OAuth dari Langkah 2 |
   | `ADMIN_EMAIL` | Alamat Gmail utama Anda (otomatis jadi Super Admin!) |
4. Kembali ke menu **Editor** → pilih fungsi `setupDatabase` di dropdown atas → klik **Run** (izinkan akses Google Drive saat popup otorisasi muncul).
5. Klik **Deploy** → **New deployment**:
   - Select type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Klik **Deploy**, lalu salin **Web App URL** (`https://script.google.com/macros/s/.../exec`).

---

## Langkah 4: Ambil Google Gemini API Key (Khusus Suara AI / TTS)
1. Buka [Google AI Studio — API Keys](https://aistudio.google.com/apikey).
2. Klik **Create API key** (gratis kuota free tier).
3. Kunci ini digunakan khusus untuk menghasilkan suara narator Indonesia yang natural (`gemini-2.5-flash-preview-tts`, 12 suara) — sementara ide/naskah/animasi tetap bisa 100% gratis lewat salin-tempel prompt ke Claude / ChatGPT / Gemini.

---

## Langkah 5: Push ke GitHub & Deploy Gratis ke Vercel
1. Pastikan file `.env` TIDAK ikut ter-commit (sudah terdaftar di `.gitignore`).
2. Push repositori proyek ini ke **GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Deploy BiruMotion Studio dengan Google Login, Panel Admin, & Google Drive Sync"
   git branch -M main
   git remote add origin https://github.com/USERNAME/birumotion-studio.git
   git push -u origin main
   ```
3. Buka [Vercel](https://vercel.com) → **Add New Project** → pilih repo `birumotion-studio`.
4. Di bagian **Environment Variables**, tambahkan 3 variabel berikut:
   - `VITE_GOOGLE_CLIENT_ID` = Client ID dari Langkah 2
   - `VITE_DRIVE_BACKEND_URL` = Web App URL dari Langkah 3
   - `VITE_GEMINI_API_KEY` = *(Opsional)* Gemini API Key default dari Langkah 4
5. Klik **Deploy**!
6. Setelah mendapat URL Vercel (misalnya `https://birumotion-studio.vercel.app`), pastikan URL tersebut sudah didaftarkan di **Authorized JavaScript origins** pada Langkah 2 agar tombol **Masuk dengan Google** bekerja sempurna.

> File `vercel.json` sudah otomatis menyertakan header `Cross-Origin-Opener-Policy: same-origin-allow-popups` sesuai standar keamanan resmi Google Identity Services (GIS).

---

## Alur Persetujuan Akun oleh Admin
1. **Admin Login Pertama Kali:** Login dengan Gmail yang didaftarkan di `ADMIN_EMAIL` → otomatis masuk sebagai **Admin (`Approved`)**.
2. **User Baru Login:** Jika orang lain login dengan akun Gmail mereka, akun otomatis tercatat di `birumotion_users.json` (Google Drive) dengan status **`Pending`** dan layar mereka menampilkan pesan **Menunggu Persetujuan Admin**.
3. **Admin Menyetujui:** Admin membuka tombol **Admin** di kanan atas header → klik **Setujui** pada akun yang menunggu (atau tambahkan alamat Gmail mereka secara manual terlebih dahulu lewat form **Izinkan Email Google**).
4. **Sinkronisasi Proyek:** Setiap akun yang disetujui dapat klik **Simpan Drive** di header untuk menyimpan proyeknya ke Google Drive dan membukanya kembali dari komputer/HP lain.
