# Product Requirements Document (PRD) — BiruMotion Studio v2.0.0

## 1. Ringkasan Produk
**BiruMotion Studio** adalah aplikasi web *motion graphics* komersial dan pembuat video pendek vertikal/horizontal berbasis AI yang seluruh proses pratinjau animasi hingga ekspor **MP4 (720p / 1080p / 4K)** berjalan langsung di browser pengguna tanpa biaya server render.

## 2. Positioning Komersial & Paket SaaS
1. **Landing Page Konversi**: Demo kanvas HTML5 live 60fps yang menampilkan 4 template komersial unggulan, segmen target (UMKM, Affiliate, Kreator, Agensi), grid fitur v2.0, dan tabel harga 3 paket.
2. **Tier Paket (`Trial` / `Creator` / `Agency`)**:
   - **Free Trial (`Rp 0`)**: Akses instan di browser tanpa menunggu Admin, maks 3 proyek, seluruh 9 template & 106+ gaya, export MP4 `720p` dengan badge kecil `"Dibuat dengan BiruMotion"`.
   - **Creator / UMKM (`Rp 79.000/bln`)**: Hingga 50 proyek + sinkron Google Drive, export `1080p Full HD` tanpa watermark, 6 BGM bebas royalti + SFX penuh, 1 Brand Kit.
   - **Agency & Reseller License (`Rp 199.000/bln`)**: Proyek tak terbatas, export `4K Ultra HD` tanpa watermark, lisensi komersial jual ulang ke klien, multi Brand Kit tak terbatas, prioritas AI proxy.

## 3. Alur Kerja 4 Langkah (`ide → narasi → suara → animasi`)
1. **Langkah 1 — Ide, Template & Brand Kit**:
   - Tombol cepat **9 Template Komersial** & dropdown **Brand Kit Klien**.
   - 3 mode mulai (*Topik*, *Narasi sendiri*, *Promosi produk/jasa*), bahasa (`ID`, `EN`, `MY`), 5 genre, hingga 8 foto proyek (`foto1..foto8`), durasi fleksibel (`30 dtk – 10 mnt`), karakter, warna brand, tempo, transisi, dan 4 rasio aspek (`9:16`, `16:9`, `1:1`, `3:4`).
2. **Langkah 2 — Editor Narasi per Scene**:
   - 14 tipe layout visual (`kinetic-hero`, `product-promo`, `bento-grid`, `timeline-steps`, `chat-story`, `stat-chart`, `ui-card`, `checklist`, `quote-card`, `comparison`, `character-story`, `icon-spotlight`, `photo-showcase`, `chapter-title`).
3. **Langkah 3 — Studio Suara & Word Sync Otomatis**:
   - 12 suara narator AI (`gemini-2.5-flash-preview-tts` via BYO Key, proxy `/api/ai`, atau Apps Script), unggah audio, rekam mikrofon, waveform drag-to-cut, dan **penyelarasan timestamp kata otomatis (`alignScenesWordTimestamps`)**.
4. **Langkah 4 — Animasi `s.*` v2, Audio Mixer & Export MP4**:
   - Koreografi AI & fallback prosedural `s.*` v2 (32 ikon vektor, kartu Bento, `priceTag`, `progressRing`, `barChart`, `chatBubble`, `particles`, `validateSatsetSceneCode`).
   - **106+ gaya visual** + ekstraktor warna otomatis dari foto/video.
   - **17 gaya subtitle**, **Watermark & Logo**, **28 template thumbnail hook** berbeda, **Safe-Zone TikTok/Reels/Shorts**, dan copy sosmed 5 platform.
   - **6 BGM prosedural bebas royalti** + unggah BGM kustom + **RMS auto-ducking** + **muxing SFX transisi & `s.sfx` langsung ke MP4**.

## 4. Arsitektur Penyimpanan, Mobile UX & AI
- **Penyimpanan Lokal**: **IndexedDB** (`birumotion_studio_db`) untuk kapasitas audio/foto penuh dengan migrasi otomatis dari `localStorage`.
- **Cloud Sync & Webhook**: `backend/Code.gs` (Google Drive + Sheets 2-arah, batas 2000 sesi aktif, kolom `Plan`, auto-approve Trial opsional via `REQUIRE_ADMIN_APPROVAL`, webhook pembayaran Mayar/Lynk/Xendit/Midtrans via `WEBHOOK_SECRET`).
- **Format Proyek**: `.birumotion.json` (tetap mendukung impor file `.json` / format lama).
- **AI Multi-Jalur**: Prioritas BYO Key → Proxy Serverless Vercel `/api/ai` (`GEMINI_API_KEY`) → Apps Script `generateGeminiJson` → Koreografi prosedural lokal / BYO-AI salin-tempel.
- **Mobile-First (`< 1024px`)**: Navigasi tab bawah (`Langkah` | `Preview` | `Template` | `Proyek`).
