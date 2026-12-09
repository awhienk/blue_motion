# Product Requirements Document (PRD) — BiruMotion Studio

## 1. Ringkasan Produk
**BiruMotion Studio** adalah aplikasi web *motion graphics* dan pembuat video pendek vertikal/horizontal berbasis AI (hasil rekayasa balik lengkap dari alur kerja Satset Motion) yang seluruh proses pratinjau animasi hingga ekspor **MP4** berjalan langsung di browser pengguna tanpa biaya server render.

## 2. Alur Kerja 4 Langkah (`ide → narasi → suara → animasi`)
1. **Langkah 1 — Ide & Pengaturan Video**:
   - 3 mode mulai: *Minta ide dari topik*, *Pakai narasi sendiri* (opsi dirapikan AI vs persis kata per kata), dan *Promosi produk / jasa*.
   - Pilihan bahasa (`ID`, `EN`, `MY`), 5 genre konten, manajer foto proyek (hingga 8 foto dengan tag `foto1..foto8` & deskripsi AI), preset durasi (`30 dtk` – `10 mnt` + custom), karakter, warna brand kustom, tempo (*Energik* / *Santai*), transisi, dan 4 rasio aspek (`9:16`, `16:9`, `1:1`, `3:4`).
2. **Langkah 2 — Editor Narasi per Scene**:
   - Daftar kartu scene yang dapat diurutkan ulang (`↑` / `↓`), durasi desimal per scene (`1–10 dtk`), teks narasi, catatan arahan visual, pilihan layout grafis (`10 tipe visual`), kata yang ditebalkan di subtitle, gerakan kamera (`9 preset`), penempatan foto proyek, serta tambah scene massal (`1 baris = 1 scene`).
3. **Langkah 3 — Studio Suara & Sinkronisasi Waveform**:
   - 12 suara narator AI (Pria & Wanita) dengan tombol pratinjau sampel gratis, pengaturan gaya bicara, integrasi TTS API (OpenAI-compatible `/audio/speech` & Google Gemini TTS) + fallback demo lokal.
   - Unggah audio sendiri (`WAV`/`MP3`/`M4A`) dan perekam mikrofon langsung di browser.
   - Pemutar audio interaktif lengkap dengan **grafik gelombang suara (*waveform*)** yang memiliki garis batas potong *scene* yang dapat digeser (*drag-to-cut*) dan transkrip klik per kata.
4. **Langkah 4 — Studio Animasi, Kustomisasi & Export MP4**:
   - Antrean batch animasi (`Scene 1–3`, dst.) dan pemutar kanvas HTML5 60fps real-time.
   - **36+ Gaya Visual Prosedural** dalam 9 kategori + **Pembuat Gaya Sendiri** (*Tulis sendiri*, *Dari foto*, *Dari video*).
   - **5 Tab Kustomisasi**:
     1. *Subtitle*: 17 gaya animasi subtitle, 17 font, ukuran, lebar, jumlah kata per tampil, posisi 3×3 + geser langsung di kanvas + rotasi.
     2. *Latar*: Otomatis mengikuti gaya atau warna kustom.
     3. *Watermark & Logo*: Teks watermark (Pil/Polos) dan unggah logo PNG global yang dapat digeser di kanvas.
     4. *Thumbnail*: Cover hook otomatis 0,5 detik pertama, 28 template overlay, palet warna, unduh gambar PNG, dan dukungan cover kustom.
     5. *Judul & Deskripsi*: Generator caption & hashtag untuk 5 platform (`TikTok`, `Instagram`, `Shorts`, `YouTube`, `Facebook`).
   - **Audio Mixer & Client-Side Export MP4**: Kontrol SFX (*Sinematik* / *Klasik*), Ambience, unggah musik latar (BGM), pilihan resolusi (`720p`, `1080p`, `4K`), dan render MP4 langsung via WebCodecs + `mp4-muxer` (dengan fallback otomatis `MediaRecorder`).

## 3. Arsitektur AI Universal (Multi-Provider + Zero-Cost BYO-AI)
- **Universal API Endpoint**: Mendukung URL OpenAI-compatible apa pun (contoh: `https://router.ariaseta.com/v1`, OpenAI resmi, OpenRouter, Groq, DeepSeek, LiteLLM/Ollama) serta Google Gemini Native API — lengkap dengan fitur ambil daftar `/models` dan **Tes Koneksi API**.
- **Mode Zero-Cost BYO-AI**: Pengguna tetap bisa memakai aplikasi tanpa API key dengan tombol `Kirim ke Claude / ChatGPT / Gemini`, `Salin prompt`, unduh `.md`, dan `Tempel jawaban`, maupun **Mode Demo Lokal** bawaan.
