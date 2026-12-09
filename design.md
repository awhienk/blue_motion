# Design System — BiruMotion Studio

## 1. Arah Visual & Filosofi Desain
**BiruMotion Studio** mengusung tema **Ocean Cobalt Architectural Studio**: antarmuka ruang kerja terang yang presisi, berpusat pada warna dasar **Biru Kobalt (`#1d4ed8` / `#2563eb`)** dan **Biru Langit (`#0284c7` / `#38bdf8`)** di atas permukaan kanvas berpola titik halus (*blueprint dot-grid*).

## 2. Token Warna Utama
| Token | Hex | Peran |
| :--- | :--- | :--- |
| `--brand-primary` | `#1d4ed8` / `#2563eb` | Tombol aksi utama, indikator langkah aktif, garis bawah tab aktif |
| `--brand-sky` | `#0284c7` / `#38bdf8` | Aksen gradien, playhead gelombang suara, sorotan kata subtitle |
| `--brand-tint` | `#eff6ff` | Kartu terpilih, latar sekunder lembut |
| `--surface-canvas` | `#eef4fc` | Latar panggung kerja berpola titik arsitektural |
| `--surface-panel` | `#ffffff` | Panel inspektor kiri, drawer proyek kanan, kartu & dialog modal |
| `--ink-primary` | `#0f172a` | Judul utama, teks narasi |
| `--ink-muted` | `#475569` | Label kontrol, catatan visual, metadata |

## 3. Tipografi
- **Antarmuka UI**: `Plus Jakarta Sans` (400–800) untuk keterbacaan optimal Bahasa Indonesia.
- **Timestamp & Kode/Prompt**: `JetBrains Mono` (400–600).
- **Font Kanvas Video (17 Font)**: `Plus Jakarta Sans`, `Rubik`, `Archivo Black`, `Poppins`, `Montserrat`, `Bebas Neue`, `Fredoka`, `Lilita One`, `Bangers`, `Permanent Marker`, `Caveat`, `Space Grotesk`, `Chakra Petch`, `Playfair Display`, `Barlow Condensed`, `Silkscreen`, `Press Start 2P`.

## 4. Arsitektur Tata Letak 3 Kolom
1. **Top Studio Header (`56px`)**: Logo BiruMotion, input nama proyek inline (sekaligus nama file ekspor), tombol Panduan, tombol status API Universal, tombol cepat Export MP4, dan toggle Drawer Proyek.
2. **Left Inspector (`330–350px`)**: Stepper horizontal 4 langkah (`1. Ide` → `2. Narasi` → `3. Suara` → `4. Animasi`), panel kontrol dinamis per langkah, serta *Sticky AI Dispatch Bar* pada Langkah 1 & 2.
3. **Center Stage (`flex-1`)**: Panggung kanvas utama yang menampilkan pemilih ide, daftar kartu *scene*, editor gelombang suara (*waveform*), atau pemutar kanvas HTML5 langsung lengkap dengan 5 tab kustomisasi dan *filmstrip timeline*.
4. **Right Projects Drawer (`276px`)**: Manajemen multi-proyek lokal (`localStorage`), pencarian, duplikat, ekspor/impor cadangan `.satset.json`, dan hapus aman (SweetAlert2).

## 5. Pola Modern Web & Aksesibilitas
- Seluruh modal (Galeri Gaya, Buat Gaya Sendiri, Pengaturan API, Tempel Jawaban AI) memakai elemen native `<dialog>` dengan `showModal()`, `overscroll-behavior: contain`, dan penutupan standar `Esc`.
- Tab kustomisasi memakai pola ARIA `role="tablist"` / `role="tab"` / `aria-selected` dengan indikator garis bawah (*shape + color*).
- Scrollbar memakai properti standar `scrollbar-width` & `scrollbar-color` disertai fallback `@supports not (scrollbar-color: auto)`.
