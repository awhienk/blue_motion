# BiruMotion Studio v2.0.0

Studio web **Motion Graphics Komersial & Video Pendek AI** berbasis React + TypeScript + Vite + HTML5 Canvas 2D + WebCodecs MP4 Exporter. Seluruh pratinjau animasi 60fps hingga ekspor **MP4 (720p / 1080p / 4K)** berjalan langsung di browser tanpa antre server render.

## Fitur Utama v2.0.0
- **9 Template Komersial Siap Jual**: Kuliner UMKM, Skincare Affiliate, Jasa Agensi, Properti, Kelas/Webinar, SaaS Produk, Fakta Dokumenter, Motivasi Kinetik, dan Reel Viral 3D — masing-masing dengan koreografi prosedural `s.*` v2, palet niche, BGM bebas royalti, dan copy sosmed.
- **Procedural Motion Engine `s.*` v2**: 32 ikon vektor tajam, kartu Bento, `priceTag`, `progressRing`, `barChart`, `chatBubble`, `particles`, validasi dry-run kode AI, dan sinkronisasi efek suara `s.sfx(...)`.
- **106+ Gaya Visual & Ekstraktor Warna**: Galeri multi-slide interaktif + pembuat gaya kustom otomatis dari **foto produk** atau **cuplikan video**.
- **Studio Audio Lengkap**: 12 suara narator AI (`gemini-2.5-flash-preview-tts` lewat BYO Key, proxy Vercel `/api/ai`, atau Apps Script), 6 BGM prosedural bebas royalti, **RMS auto-ducking** otomatis, **SFX transisi + kode `s.sfx` ter-mux langsung di file MP4**, dan sinkronisasi kata otomatis.
- **Penyimpanan IndexedDB**: Kapasitas jauh lebih besar dari `localStorage` sehingga audio penuh, BGM, dan foto resolusi tinggi tidak terpotong (otomatis migrasi proyek lama).
- **Siap Dijual (SaaS Commercial)**:
  - **Landing Page** dengan demo kanvas live 60fps & tabel harga 3 paket (`Free Trial`, `Creator / UMKM`, `Agency & Reseller License`).
  - **Free Trial Instan** tanpa menunggu persetujuan Admin.
  - **Brand Kit Multi-Klien** untuk agensi & freelancer.
  - **Mobile-First Responsive UX** (`< 1024px`) dengan navigasi tab bawah (`Langkah` | `Preview` | `Template` | `Proyek`).
  - Format ekspor proyek bersih **`.birumotion.json`** (tetap kompatibel mengimpor file lama).

## Skrip Pengembangan
```bash
npm ci
npm run dev      # Dev server lokal
npm run lint     # Pemeriksaan Oxlint
npm run build    # Type-check TypeScript + build produksi Vite
```

## Deploy ke Vercel
1. Hubungkan repositori GitHub ke **Vercel**.
2. Isi Environment Variables (opsional namun direkomendasikan):
   - `GEMINI_API_KEY`: Mengaktifkan proxy serverless `/api/ai` (TTS & koreografi AI tanpa mengekspos kunci di browser).
   - `VITE_GOOGLE_CLIENT_ID`: Google OAuth 2.0 Client ID (GIS).
   - `VITE_DRIVE_BACKEND_URL`: URL Web App `backend/Code.gs`.
3. Lihat panduan lengkap setup Google Drive, Sheets, dan webhook pembayaran di [Panduan_Instalasi.md](./Panduan_Instalasi.md).
