declare const __APP_VERSION__: string;
declare const __APP_BUILD_TIME__: string;

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'v2.0.0';
export const APP_BUILD_TIME = typeof __APP_BUILD_TIME__ !== 'undefined' ? __APP_BUILD_TIME__ : '';

export const APP_CHANGELOG: { version: string; date: string; notes: string[] }[] = [
  {
    version: 'v2.0.0',
    date: '31/12/2026',
    notes: [
      'Mesin motion prosedural v2: 32 ikon vektor semantik, Bento Card, Price Tag, Progress Ring, Bar Chart, Chat Bubble & partikel ambien.',
      '8 Template Komersial Siap Jual (Kuliner UMKM, Skincare Affiliate, Jasa B2B, Properti, Kelas Online, SaaS, Fakta Editorial, Motivasi Kinetik).',
      'Koreografi AI s.* sesungguhnya di Langkah 4 + transisi lintas scene sejati + 28 template thumbnail lengkap + Safe-Zone TikTok/Reels.',
      'Export MP4 kini menyertakan SFX transisi & s.sfx, 6 musik latar (BGM) bebas royalti bawaan, Auto-Ducking, serta sinkronisasi kata berbasis energi suara.',
      'Tampilan Mobile-First responsif penuh untuk HP, penyimpanan IndexedDB anti-hilang, Multi-Client Brand Kit, Landing Page komersial, proxy AI Vercel (/api/ai), dan dukungan paket Trial/Creator/Agency + webhook pembayaran.',
    ],
  },
  {
    version: 'v1.5.2',
    date: '09/12/2026',
    notes: [
      'Memperlebar jarak spasi antar kata pada subtitle Pop Tebal / Karaoke agar outline tebal tidak saling menempel.',
    ],
  },
  {
    version: 'v1.5.1',
    date: '09/12/2026',
    notes: [
      'Perbaikan kontras otomatis teks di atas kartu putih/terang (Roblox 3D, Pop Ceria, dll.).',
      'Posisi kartu visual & avatar Roblox 3D kini tidak lagi bertumpukan; HUD Obby dipindah ke kiri atas agar rapi dengan watermark.',
      'Menghilangkan bocoran arahan internal (visualNote) pada tampilan video & merapikan latar Hook Cover 0,5 detik.',
      'Fallback otomatis ke mode demo bila Gemini API Key tidak valid + judul proyek pengguna tidak lagi tertimpa saat memilih ide.',
    ],
  },
  {
    version: 'v1.5.0',
    date: '09/12/2026',
    notes: [
      'Cache sesi login 7 hari (tidak perlu login ulang setiap refresh, aman via token sesi server).',
      'Badge versi & waktu build otomatis tampil di Header dan layar Login setiap kali update.',
      'Perbaikan tuntas Hapus Proyek: proyek terakhir benar-benar terhapus (bisa 0/20) tanpa muncul kembali, serta sinkron hapus ke Google Drive & Sheets.',
    ],
  },
  {
    version: 'v1.4.0',
    date: '09/12/2026',
    notes: [
      'Export MP4/WebM kini menyertakan audio penuh (Suara Narator + BGM).',
      'Thumbnail kanvas asli pada kartu Proyek Saya & perbaikan upload multi-foto + subtitle per-scene.',
    ],
  },
  {
    version: 'v1.3.0',
    date: '09/12/2026',
    notes: [
      'Login Google (GIS), Panel Admin Whitelist (2-arah Google Sheets & Drive), multi ADMIN_EMAIL, dan khusus Gemini TTS.',
    ],
  },
  {
    version: 'v1.2.0',
    date: '09/12/2026',
    notes: [
      '106 gaya motion (termasuk 18 gaya 3D & viral seperti Roblox 3D), demo 14 detik 4-adegan, dan impor proyek lintas format (kode s.* + audio).',
    ],
  },
];
