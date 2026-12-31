# Panduan Instalasi & Deploy — BiruMotion Studio v2.0.0

Panduan lengkap menjalankan **BiruMotion Studio v2.0.0** di **GitHub + Vercel** (Frontend HTTPS + Proxy Serverless `/api/ai`) serta **Google Drive + Google Sheets + Apps Script** (Auth Google, sinkronisasi proyek `.birumotion.json`, dan webhook pembayaran otomatis).

---

## Ringkasan Arsitektur
```text
[ Browser / HP Pengguna (Desktop 3-Kolom & Mobile Tab Bawah) ]
        │
        ├──► IndexedDB Lokal (`birumotion_studio_db`: full audio, BGM & foto)
        │
        ├──► Vercel Serverless Proxy (`/api/ai` — GEMINI_API_KEY aman di server)
        │         └── Gemini 2.5 Flash (Koreografi s.* & TTS suara Indonesia)
        │
        ▼ (POST text/plain;charset=utf-8)
[ Backend Google Apps Script (`backend/Code.gs`) ]
        ├──► Webhook Pembayaran (Mayar.id / Lynk.id / Xendit / Midtrans via WEBHOOK_SECRET)
        ▼ (1 Folder Google Drive Eksisting: DRIVE_FOLDER_ID)
[ Google Drive + Mirror Google Sheets ]
  ├── birumotion_users.json           (Admin / Approved / Pending / Blocked + Plan)
  ├── birumotion_projects_index.json  (Indeks daftar proyek lintas perangkat)
  ├── birumotion_sessions.json        (Hingga 2.000 sesi aktif)
  └── proj_<id>.birumotion.json       (Kompatibel mundur membaca format lama)
```

---

## Langkah 1: Siapkan 1 Folder Google Drive Eksisting
1. Buat 1 folder manual di [Google Drive](https://drive.google.com) (misal: `BiruMotion_Database`).
2. Salin **Folder ID** dari URL browser untuk variabel `DRIVE_FOLDER_ID`.

## Langkah 2: Buat Google OAuth 2.0 Client ID (GIS)
1. Buka [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Buat OAuth Client ID tipe **Web application**.
3. Tambahkan **Authorized JavaScript origins**:
   - `http://localhost:5173`
   - `https://bluemotion-dusky.vercel.app` (atau domain Vercel Anda)
4. Salin **Client ID** (`*.apps.googleusercontent.com`).

## Langkah 3: Deploy `backend/Code.gs` (Google Apps Script)
1. Buka [Google Apps Script](https://script.google.com) → **New Project** → salin seluruh isi **`backend/Code.gs`**.
2. Di **Project Settings → Script Properties**, tambahkan properti berikut:
   | Property | Keterangan |
   | :--- | :--- |
   | `DRIVE_FOLDER_ID` | *(Wajib)* ID folder Google Drive dari Langkah 1 |
   | `GOOGLE_CLIENT_ID` | *(Wajib)* Client ID OAuth dari Langkah 2 |
   | `ADMIN_EMAIL` | *(Wajib)* Gmail utama Super Admin (otomatis `Agency`) |
   | `SPREADSHEET_ID` | *(Opsional)* ID Google Spreadsheet untuk mirror tab `Users` & `Projects` |
   | `GEMINI_API_KEY` | *(Opsional)* Kunci Gemini untuk proxy TTS & JSON lewat Apps Script |
   | `REQUIRE_ADMIN_APPROVAL` | *(Opsional)* Default `false` (akun Google baru otomatis `Approved` + `Trial`). Isi `true` untuk wajib persetujuan manual Admin |
   | `WEBHOOK_SECRET` | *(Opsional)* Rahasia verifikasi webhook pembayaran Mayar/Lynk/Xendit/Midtrans |
3. Jalankan fungsi **`setupDatabase`** sekali dari editor untuk membuat file indeks & tab Google Sheets (`Users` otomatis memiliki 9 kolom termasuk `Plan`).
4. **Deploy → New deployment → Web app**: Execute as **Me**, Who has access **Anyone**. Salin **Web App URL**.

## Langkah 4: Setup Environment Variables di Vercel
Di dashboard **Vercel → Project Settings → Environment Variables**, tambahkan:
- `GEMINI_API_KEY`: Kunci Gemini server-side untuk endpoint `/api/ai` (TTS & koreografi `s.*` otomatis tanpa mengekspos kunci ke browser).
- `VITE_GOOGLE_CLIENT_ID`: Client ID OAuth dari Langkah 2.
- `VITE_DRIVE_BACKEND_URL`: Web App URL `Code.gs` dari Langkah 3.
- *(Opsional)* `VITE_GEMINI_API_KEY`: Hanya jika ingin menyertakan key default sisi klien.

> File `vercel.json` sudah mengecualikan `/api/` dari rewrite SPA (`"/((?!api/).*)"`) dan menyertakan header COOP untuk popup Sign In With Google.

## Langkah 5: Hubungkan Webhook Pembayaran Otomatis (Opsional)
1. Isi `WEBHOOK_SECRET` di Script Properties `backend/Code.gs`.
2. Di dashboard **Mayar.id / Lynk.id / Xendit / Midtrans**, arahkan URL Webhook ke:
   ```text
   https://script.google.com/macros/s/ID_DEPLOYMENT/exec?secret=RAHASIA_WEBHOOK_ANDA
   ```
3. Ketika pembeli membayar paket:
   - Nominal ≥ Rp 150.000 atau nama produk mengandung `agency`/`reseller` → otomatis **Approved** + paket **`Agency`**.
   - Pembayaran lainnya → otomatis **Approved** + paket **`Creator`**.
4. Di menu **Pengaturan → Login, Drive & Billing (Admin)**, Anda juga dapat mengisi URL Checkout Creator/Agency & nomor WhatsApp Admin agar tombol di **Landing Page** langsung mengarah ke halaman bayar Anda.
