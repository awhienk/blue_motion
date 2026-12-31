# Design System — BiruMotion Studio v2.0.0

## 1. Arah Visual & Filosofi Desain
**BiruMotion Studio** mengusung tema **Ocean Cobalt Architectural Studio**: ruang kerja terang yang presisi, berpusat pada **Biru Kobalt (`#1d4ed8` / `#2563eb`)** dan **Biru Langit (`#0284c7` / `#38bdf8`)** di atas panggung kanvas berpola titik halus (*blueprint dot-grid*).

## 2. Token Warna Utama
| Token | Hex | Peran |
| :--- | :--- | :--- |
| `--brand-primary` | `#1d4ed8` / `#2563eb` | Tombol aksi utama, indikator langkah aktif, garis bawah tab aktif |
| `--brand-sky` | `#0284c7` / `#38bdf8` | Aksen gradien, playhead waveform, sorotan kata subtitle |
| `--brand-tint` | `#eff6ff` | Kartu terpilih, latar sekunder lembut |
| `--surface-canvas` | `#eef4fc` | Latar panggung kerja berpola titik arsitektural |
| `--surface-panel` | `#ffffff` | Panel inspektor kiri, drawer proyek kanan, kartu & dialog modal |
| `--ink-primary` | `#0f172a` | Judul utama, teks narasi |
| `--ink-muted` | `#475569` | Label kontrol, catatan visual, metadata |

## 3. Tipografi
- **Antarmuka UI**: `Plus Jakarta Sans` (400–800) untuk keterbacaan optimal Bahasa Indonesia.
- **Timestamp & Kode/Prompt**: `JetBrains Mono` (400–600).
- **Font Kanvas Video (17 Font)**: `Plus Jakarta Sans`, `Rubik`, `Archivo Black`, `Poppins`, `Montserrat`, `Bebas Neue`, `Fredoka`, `Lilita One`, `Bangers`, `Permanent Marker`, `Caveat`, `Space Grotesk`, `Chakra Petch`, `Playfair Display`, `Barlow Condensed`, `Silkscreen`, `Press Start 2P`.

## 4. Arsitektur Tata Letak Responsif
### Desktop (`>= 1024px` — 3 Kolom)
1. **Top Studio Header (`56px`)**: Logo BiruMotion `v2.0.0`, input nama proyek inline, tombol **Template**, badge **Paket** (Trial/Creator/Agency), Simpan Drive, Pengaturan (AI/TTS, Brand Kit, Billing), Panel Admin, Export MP4, dan toggle Drawer Proyek.
2. **Left Inspector (`330–350px`)**: Stepper horizontal 4 langkah (`1. Ide` → `2. Narasi` → `3. Suara` → `4. Animasi`), panel kontrol dinamis, serta *Sticky AI Dispatch Bar*.
3. **Center Stage (`flex-1`)**: Panggung kanvas HTML5 60fps, Safe-Zone overlay, pemilih ide/narasi/waveform, 5 tab kustomisasi, dan *filmstrip timeline*.
4. **Right Projects Drawer (`276px`)**: Manajemen multi-proyek (IndexedDB + Google Drive), pencarian, duplikat, ekspor/impor `.birumotion.json`, dan hapus aman.

### Mobile & Tablet (`< 1024px` — Mobile-First Bottom Tabs)
- Satu panel penuh tanpa squishing kanvas (`Langkah` | `Preview` | `Template` | `Proyek`).
- Bar navigasi bawah tetap (`h-14`, `lg:hidden`) untuk berpindah cepat antara inspektor langkah, kanvas pratinjau penuh, galeri 9 template komersial, dan daftar proyek.

## 5. Pola Modern Web & Aksesibilitas
- Seluruh modal (Galeri Gaya, Galeri Template, Buat Gaya Sendiri, Pengaturan/Brand Kit, Panel Admin, Tempel Jawaban AI, Upgrade Paket) memakai elemen native `<dialog>` dengan `showModal()` dan penutupan standar `Esc`.
- Tab kustomisasi memakai pola ARIA `role="tablist"` / `role="tab"` / `aria-selected`.
- Visualisasi kanvas memisahkan area grafis (`y: 220..780`) dan area subtitle (`posY ≈ 74%`) agar teks narasi tidak pernah terduplikasi di atas kartu.
