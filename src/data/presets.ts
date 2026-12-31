import type {
  AspectRatio,
  CameraMotion,
  ContentGenre,
  LanguageCode,
  Project,
  SceneVisualType,
  SocialPlatform,
  SubtitleStyleId,
  TransitionType,
} from './types';
import { getDatabaseTimestamp, uid } from '../utils/formatters';

export const LANGUAGES: { code: LanguageCode; badge: string; name: string; desc: string }[] = [
  { code: 'id', badge: 'ID', name: 'Bahasa Indonesia', desc: 'Naskah, subtitle & suara bahasa Indonesia' },
  { code: 'en', badge: 'GB', name: 'English', desc: 'Script, subtitles & voiceover in English' },
  { code: 'ms', badge: 'MY', name: 'Bahasa Melayu', desc: 'Skrip, sari kata & suara bahasa Melayu' },
];

export const CONTENT_GENRES: { id: ContentGenre; icon: string; name: string; desc: string }[] = [
  { id: 'auto', icon: '✨', name: 'Otomatis', desc: 'AI mengikuti gaya & isi tulisanmu' },
  { id: 'motivation', icon: '🔥', name: 'Motivasi', desc: 'Pesan penyemangat, ngena & relatable' },
  { id: 'story', icon: '📖', name: 'Cerita / kisah', desc: 'Kisah pendek: tokoh, konflik, twist, pesan' },
  { id: 'facts', icon: '💡', name: 'Fakta & edukasi', desc: 'Fakta unik & penjelasan yang bikin penasaran' },
  { id: 'tips', icon: '✅', name: 'Tips praktis', desc: 'Langkah konkret yang langsung bisa dicoba' },
];

export const DURATION_PRESETS: { label: string; seconds: number }[] = [
  { label: '30 dtk', seconds: 30 },
  { label: '50 dtk', seconds: 50 },
  { label: '1 mnt', seconds: 60 },
  { label: '1 mnt 30 dtk', seconds: 90 },
  { label: '2 mnt', seconds: 120 },
  { label: '3 mnt', seconds: 180 },
  { label: '5 mnt', seconds: 300 },
  { label: '8 mnt', seconds: 480 },
  { label: '10 mnt', seconds: 600 },
];

export const ASPECT_RATIOS: { id: AspectRatio; label: string; desc: string }[] = [
  { id: '9:16', label: '9:16', desc: 'Vertikal (TikTok, Reels, Shorts)' },
  { id: '16:9', label: '16:9', desc: 'Horizontal (YouTube)' },
  { id: '1:1', label: '1:1', desc: 'Persegi (Feed IG / FB)' },
  { id: '3:4', label: '3:4', desc: 'Potret (Feed IG / FB)' },
];

export const TRANSITION_OPTIONS: { id: TransitionType; label: string; desc: string }[] = [
  { id: 'auto', label: 'Otomatis (bervariasi sesuai gaya video)', desc: 'Kombinasi dinamis antar scene' },
  { id: 'whip-left', label: 'Geser kiri (whip-pan cepat)', desc: 'Gerakan geser kiri dengan garis laju' },
  { id: 'whip-right', label: 'Geser kanan (whip-pan)', desc: 'Gerakan geser kanan energik' },
  { id: 'slide-up', label: 'Geser atas', desc: 'Scene baru masuk dari bawah ke atas' },
  { id: 'slide-down', label: 'Geser bawah', desc: 'Scene baru masuk dari atas ke bawah' },
  { id: 'zoom', label: 'Zoom tembus', desc: 'Transisi zoom halus penuh momentum' },
  { id: 'fade', label: 'Larut lembut (Fade)', desc: 'Cocok untuk cerita dan tempo santai' },
];

export const CAMERA_OPTIONS: { id: CameraMotion; label: string }[] = [
  { id: 'auto', label: 'Kamera: otomatis' },
  { id: 'zoom-in', label: 'Zoom in' },
  { id: 'zoom-out', label: 'Zoom out' },
  { id: 'push', label: 'Push (dorong)' },
  { id: 'pull', label: 'Pull (tarik)' },
  { id: 'crash', label: 'Crash zoom (hentak)' },
  { id: 'pan-left', label: 'Geser kiri' },
  { id: 'pan-right', label: 'Geser kanan' },
  { id: 'tilt-up', label: 'Naik' },
  { id: 'tilt-down', label: 'Turun' },
  { id: 'tilt', label: 'Miring' },
  { id: 'orbit', label: 'Orbit (putar halus)' },
  { id: 'handheld', label: 'Handheld' },
  { id: 'shake', label: 'Shake (getar hentak)' },
];

export const CHARACTER_PRESETS = [
  { id: 'auto', name: 'Otomatis — sesuai topik', desc: 'Karakter menyesuaikan konteks cerita' },
  { id: 'muslim-male', name: 'Cowok muslim — koko biru/putih, peci hitam', desc: 'Cocok untuk edukasi & kajian' },
  { id: 'hijab-female', name: 'Cewek berhijab — kasual rapi', desc: 'Ramah, modern & relatable' },
  { id: 'creator-casual', name: 'Kreator muda — hoodie biru & kacamata', desc: 'Energik untuk konten tips & tech' },
  { id: 'office-pro', name: 'Profesional kantor — kemeja rapi', desc: 'Pas untuk bisnis, karier & keuangan' },
  { id: 'stickman', name: 'Karakter minimalis — ikonik & ekspresif', desc: 'Ringan & cepat dipahami' },
];

export const BRAND_COLOR_PRESETS = [
  { id: 'auto', name: 'Otomatis — mengikuti gaya animasi', primary: '#2563eb', secondary: '#0284c7', accent: '#38bdf8' },
  { id: 'ocean-blue', name: 'Biru Samudra (Default Studio)', primary: '#1d4ed8', secondary: '#0284c7', accent: '#38bdf8' },
  { id: 'royal-indigo', name: 'Royal Indigo', primary: '#4338ca', secondary: '#2563eb', accent: '#818cf8' },
  { id: 'teal-sky', name: 'Langit Toska', primary: '#0369a1', secondary: '#0d9488', accent: '#2dd4bf' },
  { id: 'emerald-pro', name: 'Zamrud Finansial', primary: '#047857', secondary: '#0284c7', accent: '#34d399' },
  { id: 'amber-bold', name: 'Biru & Emas Kontras', primary: '#1e3a8a', secondary: '#d97706', accent: '#fbbf24' },
];

export const GEMINI_VOICES = [
  { id: 'Charon', gender: 'male' as const, desc: 'berat, dalam · cocok ID · EN', pitch: 0.85, rate: 0.96 },
  { id: 'Fenrir', gender: 'male' as const, desc: 'tegas, bersemangat · cocok ID · EN', pitch: 0.92, rate: 1.04 },
  { id: 'Orus', gender: 'male' as const, desc: 'mantap, profesional · cocok ID', pitch: 0.9, rate: 0.98 },
  { id: 'Iapetus', gender: 'male' as const, desc: 'jernih, informatif · cocok ID', pitch: 1.0, rate: 1.0 },
  { id: 'Algenib', gender: 'male' as const, desc: 'serak hangat, storytelling · cocok ID', pitch: 0.82, rate: 0.93 },
  { id: 'Umbriel', gender: 'male' as const, desc: 'santai, mengalir · cocok ID', pitch: 0.95, rate: 0.95 },
  { id: 'Achird', gender: 'male' as const, desc: 'ramah, bersahabat · cocok ID', pitch: 1.02, rate: 1.0 },
  { id: 'Aoede', gender: 'female' as const, desc: 'lembut, ekspresif · cocok ID · EN', pitch: 1.12, rate: 0.98 },
  { id: 'Kore', gender: 'female' as const, desc: 'tegas, jernih · cocok ID · EN', pitch: 1.08, rate: 1.02 },
  { id: 'Leda', gender: 'female' as const, desc: 'hangat, tenang · cocok ID', pitch: 1.15, rate: 0.95 },
  { id: 'Zephyr', gender: 'female' as const, desc: 'ceria, energik · cocok ID · EN', pitch: 1.18, rate: 1.05 },
  { id: 'Puck', gender: 'female' as const, desc: 'lincah, dinamis · cocok ID', pitch: 1.16, rate: 1.06 },
];

export const VIDEO_FONTS = [
  'Plus Jakarta Sans',
  'Rubik',
  'Archivo Black',
  'Poppins',
  'Montserrat',
  'Bebas Neue',
  'Fredoka',
  'Lilita One',
  'Bangers',
  'Permanent Marker',
  'Caveat',
  'Space Grotesk',
  'Chakra Petch',
  'Playfair Display',
  'Barlow Condensed',
  'Silkscreen',
  'Press Start 2P',
];

export const SUBTITLE_STYLES: { id: SubtitleStyleId; name: string; tag: string }[] = [
  { id: 'pop-tebal', name: 'Pop Tebal', tag: 'Populer' },
  { id: 'karaoke', name: 'Karaoke', tag: 'Aktif' },
  { id: 'kotak-putih', name: 'Kotak Putih', tag: 'TikTok' },
  { id: 'kotak-gelap', name: 'Kotak Gelap', tag: 'Rapi' },
  { id: 'sorot-kata', name: 'Sorot Kata', tag: 'Stabilo' },
  { id: 'stiker-kertas', name: 'Stiker Kertas', tag: 'Kreatif' },
  { id: 'tulisan-tangan', name: 'Tulisan Tangan', tag: 'Santai' },
  { id: 'mesin-ketik', name: 'Mesin Ketik', tag: 'Klasik' },
  { id: 'glitch', name: 'Glitch', tag: 'Tech' },
  { id: 'panduan-atas', name: 'Panduan Atas', tag: 'Header' },
  { id: 'elegan-atas', name: 'Elegan Atas', tag: 'Editorial' },
  { id: 'satu-kata', name: 'Satu Kata', tag: 'Cepat' },
  { id: 'neon', name: 'Neon', tag: 'Cahaya' },
  { id: 'kartu-selotip', name: 'Kartu Selotip', tag: 'Craft' },
  { id: 'garis-bawah', name: 'Garis Bawah', tag: 'Minimal' },
  { id: 'karaoke-redup', name: 'Karaoke Redup', tag: 'Fokus' },
  { id: 'tanpa-subtitle', name: 'Tanpa Subtitle', tag: 'Off' },
];

export const THUMBNAIL_TEMPLATES: { id: string; name: string; desc: string }[] = [
  { id: 'stempel', name: 'Stempel', desc: 'Stempel tegas miring di tengah' },
  { id: 'youtube', name: 'YouTube', desc: 'Teks raksasa berkontras tinggi' },
  { id: 'stabilo', name: 'Stabilo', desc: 'Sorotan stabilo pada kata kunci' },
  { id: 'breaking-news', name: 'Breaking News', desc: 'Banner berita darurat bawah' },
  { id: 'tangga', name: 'Tangga', desc: 'Baris teks bertingkat dinamis' },
  { id: 'garis-polisi', name: 'Garis Polisi', desc: 'Pita peringatan diagonal' },
  { id: 'lingkaran', name: 'Lingkaran', desc: 'Fokus cincin sorot di tengah' },
  { id: 'balon-kata', name: 'Balon Kata', desc: 'Gelembung percakapan komik' },
  { id: 'dokumenter', name: 'Dokumenter', desc: 'Letterbox sinematik & serif' },
  { id: 'bingkai', name: 'Bingkai', desc: 'Frame ganda bergaya majalah' },
  { id: 'neon', name: 'Neon', desc: 'Pendaran cahaya biru elektrik' },
  { id: 'tanda-tanya', name: 'Tanda Tanya', desc: 'Siluet tanda tanya misteri' },
  { id: 'kata-kunci', name: 'Kata Kunci', desc: 'Satu kata fokus super besar' },
  { id: 'stiker', name: 'Stiker', desc: 'Teks potongan stiker putih tebal' },
  { id: 'bioskop', name: 'Bioskop', desc: 'Judul poster layar lebar' },
  { id: 'peringatan', name: 'Peringatan', desc: 'Kartu alert tanda seru mencolok' },
  { id: 'glitch', name: 'Glitch', desc: 'Pergeseran RGB biru-merah' },
  { id: 'notifikasi', name: 'Notifikasi', desc: 'Kartu notifikasi layar kunci HP' },
  { id: 'belah-dua', name: 'Belah Dua', desc: 'Split layar kontras kiri-kanan' },
  { id: 'lencana', name: 'Lencana', desc: 'Badge pil di atas judul tegas' },
  { id: 'ledakan-komik', name: 'Ledakan Komik', desc: 'Burst bintang pop-art energik' },
  { id: 'polaroid', name: 'Polaroid', desc: 'Bingkai foto klasik dengan judul' },
  { id: 'kaca-buram', name: 'Kaca Buram', desc: 'Kartu frosted glass modern' },
  { id: 'kamera-rec', name: 'Kamera REC', desc: 'Viewfinder kamera + titik REC' },
  { id: 'koran', name: 'Koran', desc: 'Tajuk utama halaman depan' },
  { id: 'sticky-note', name: 'Sticky Note', desc: 'Catatan tempel sudut miring' },
  { id: 'papan-tulis', name: 'Papan Tulis', desc: 'Judul kapur di papan gelap' },
  { id: 'berkas-rahasia', name: 'Berkas Rahasia', desc: 'Label dokumen rahasia tersensor' },
];

export const THUMBNAIL_PALETTES = [
  { id: 'cobalt', name: 'Biru Kobalt', accent: '#2563eb', light: '#ffffff', dark: '#0f172a' },
  { id: 'sky-gold', name: 'Biru & Emas', accent: '#facc15', light: '#ffffff', dark: '#0c2d57' },
  { id: 'cyan-dark', name: 'Cyan Neon', accent: '#38bdf8', light: '#f0f9ff', dark: '#030b1c' },
  { id: 'crimson-pop', name: 'Merah Alert', accent: '#ef4444', light: '#ffffff', dark: '#0f172a' },
  { id: 'emerald', name: 'Hijau Data', accent: '#10b981', light: '#ffffff', dark: '#064e3b' },
  { id: 'royal', name: 'Indigo Royal', accent: '#6366f1', light: '#ffffff', dark: '#1e1b4b' },
  { id: 'amber', name: 'Oranye Promo', accent: '#f97316', light: '#ffffff', dark: '#1e293b' },
  { id: 'clean-light', name: 'Putih Bersih', accent: '#1d4ed8', light: '#f8fafc', dark: '#0f172a' },
];

export const CHATGPT_IMAGE_STYLES = [
  'Ikut gaya video',
  'Ilustrasi Flat',
  'Kartun 2D',
  'Sketsa Tangan',
  'Cat Air',
  'Kertas Potong',
  'Minimalis',
  'Poster Bold',
  'Pop Art Komik',
  'Retro Vintage',
  'Pixel Art',
  'Foto Nyata',
  '3D Clay',
  '3D Sinematik',
];

export const VISUAL_TYPES: { id: SceneVisualType; label: string }[] = [
  { id: 'kinetic-hero', label: 'Tipografi Kinetik' },
  { id: 'product-promo', label: 'Promo Produk & Harga' },
  { id: 'bento-grid', label: 'Bento Grid Modern' },
  { id: 'timeline-steps', label: 'Alur Langkah (01→03)' },
  { id: 'chat-story', label: 'Testimoni / Chat Story' },
  { id: 'stat-chart', label: 'Grafik & Statistik' },
  { id: 'ui-card', label: 'Kartu UI / App' },
  { id: 'checklist', label: 'Daftar Poin / Checklist' },
  { id: 'quote-card', label: 'Kartu Kutipan' },
  { id: 'comparison', label: 'Perbandingan 2 Sisi' },
  { id: 'character-story', label: 'Ilustrasi Karakter' },
  { id: 'icon-spotlight', label: 'Sorotan Ikon & Simbol' },
  { id: 'photo-showcase', label: 'Tampilan Foto Proyek' },
  { id: 'chapter-title', label: 'Judul Bab / Hook' },
];

export const SOCIAL_PLATFORMS: { id: SocialPlatform; label: string }[] = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'facebook', label: 'Facebook' },
];

export function computeCumulativeCuts(durations: number[]): number[] {
  const cuts: number[] = [];
  let acc = 0;
  for (const d of durations) {
    cuts.push(Number(acc.toFixed(2)));
    acc += d;
  }
  return cuts;
}

export function createStarterProject(title = 'Rahasia Fokus 90 Menit Tanpa Distraksi'): Project {
  const now = getDatabaseTimestamp();
  const scenes = [
    {
      id: uid('sc'),
      duration: 4.2,
      narration: 'Pernah merasa sibuk seharian tapi pekerjaan utama justru belum selesai?',
      visualNote: 'Judul hook besar dengan jam berdetak cepat dan notifikasi HP melayang.',
      highlightWord: 'seharian',
      camera: 'zoom-in' as CameraMotion,
      photoId: null,
      themeOverride: 'auto' as const,
      visualType: 'chapter-title' as SceneVisualType,
      metricBadge: 'HOOK 01',
      animated: true,
    },
    {
      id: uid('sc'),
      duration: 4.6,
      narration: 'Riset menunjukkan otak butuh 23 menit untuk kembali fokus setelah satu kali terdistraksi.',
      visualNote: 'Grafik batang naik drastis menampilkan angka 23 MENIT dengan sorotan biru terang.',
      highlightWord: '23 menit',
      camera: 'pan-right' as CameraMotion,
      photoId: null,
      themeOverride: 'auto' as const,
      visualType: 'stat-chart' as SceneVisualType,
      metricBadge: '23 MENIT',
      animated: true,
    },
    {
      id: uid('sc'),
      duration: 4.5,
      narration: 'Bukan karena kamu malas, melainkan karena energi mentalmu habis untuk berpindah-pindah tugas.',
      visualNote: 'Perbandingan dua sisi: multitasking bercabang kacau vs satu jalur fokus lurus.',
      highlightWord: 'berpindah-pindah',
      camera: 'zoom-out' as CameraMotion,
      photoId: null,
      themeOverride: 'auto' as const,
      visualType: 'comparison' as SceneVisualType,
      metricBadge: 'VS',
      animated: true,
    },
    {
      id: uid('sc'),
      duration: 4.8,
      narration: 'Coba terapkan aturan blok 90 menit: matikan notifikasi, pilih satu target, dan pasang timer.',
      visualNote: 'Kartu checklist tiga langkah interaktif muncul satu per satu dengan centang biru.',
      highlightWord: '90 menit',
      camera: 'tilt-up' as CameraMotion,
      photoId: null,
      themeOverride: 'auto' as const,
      visualType: 'checklist' as SceneVisualType,
      metricBadge: '3 LANGKAH',
      animated: true,
    },
    {
      id: uid('sc'),
      duration: 4.4,
      narration: 'Dalam satu blok fokus penuh, hasil kerjamu sering kali setara dengan setengah hari kerja biasa.',
      visualNote: 'Kartu UI dashboard produktivitas menampilkan progres melonjak ke 100%.',
      highlightWord: 'setengah hari',
      camera: 'pan-left' as CameraMotion,
      photoId: null,
      themeOverride: 'auto' as const,
      visualType: 'ui-card' as SceneVisualType,
      metricBadge: '+300%',
      animated: true,
    },
    {
      id: uid('sc'),
      duration: 4.5,
      narration: 'Simpan video ini untuk dicoba besok pagi, dan follow untuk tips kerja cerdas lainnya!',
      visualNote: 'Kartu kutipan penutup dengan tombol simpan & ajakan follow berkilau lembut.',
      highlightWord: 'Simpan',
      camera: 'zoom-in' as CameraMotion,
      photoId: null,
      themeOverride: 'auto' as const,
      visualType: 'quote-card' as SceneVisualType,
      metricBadge: 'ACTION',
      animated: true,
    },
  ];

  const totalDur = scenes.reduce((sum, s) => sum + s.duration, 0);

  return {
    id: uid('proj'),
    title,
    createdAt: now,
    updatedAt: now,
    updatedTs: Date.now(),
    activeStep: 4,
    startMode: 'topic',
    language: 'id',
    genre: 'tips',
    topicInput: 'Cara fokus kerja 90 menit tanpa distraksi HP dan multitasking',
    rawNarrative: scenes.map((s) => s.narration).join('\n\n'),
    productName: '',
    productBenefit: '',
    productPrice: '',
    fidelity: 'polish',
    targetDurationSec: 30,
    customSceneCount: null,
    ctaNotes: 'Tutup dengan ajakan simpan video dan follow akun ini.',
    styleId: 'scribble-3d',
    character: {
      presetId: 'creator-casual',
      narratorGender: 'male',
      displayMode: 'props',
    },
    brandColor: {
      enabled: true,
      presetId: 'ocean-blue',
      primary: '#1d4ed8',
      secondary: '#0284c7',
      accent: '#38bdf8',
    },
    tempo: 'energetic',
    transition: 'auto',
    aspectRatio: '9:16',
    backgroundOverrideMode: 'auto',
    backgroundCustomColor: '#eff6ff',
    photos: [],
    ideas: [
      {
        id: 'idea-1',
        title: 'Rahasia Fokus 90 Menit Tanpa Distraksi',
        hook: 'Pernah merasa sibuk seharian tapi pekerjaan utama justru belum selesai?',
        angle: 'Edukasi produktivitas + langkah praktis langsung dicoba',
        estimatedScenes: 6,
      },
      {
        id: 'idea-2',
        title: 'Kenapa Multitasking Diam-Diam Merusak Fokusmu',
        hook: 'Satu notifikasi 3 detik bisa menghancurkan fokusmu selama 23 menit!',
        angle: 'Fakta sains otak dengan visual grafik perbandingan',
        estimatedScenes: 7,
      },
      {
        id: 'idea-3',
        title: '3 Kebiasaan Pagi Orang yang Kerjanya Selalu Efektif',
        hook: 'Rahasia mereka selesai jam 2 siang bukan karena lembur, tapi pola pagi ini.',
        angle: 'Tips langkah konkret berbentuk checklist cepat',
        estimatedScenes: 6,
      },
    ],
    selectedIdeaId: 'idea-1',
    scenes,
    batchSize: 3,
    audio: {
      voiceId: 'Fenrir',
      speakingStyle: 'Bawakan dengan nada antusias, jelas, artikulasi rapi, beri jeda alami 0.3 detik antar kalimat penting.',
      audioDataUrl: null,
      audioFileName: 'narasi-demo-sintesis.wav',
      audioFileSize: 0,
      audioDuration: totalDur,
      voiceVolume: 100,
      sfxEnabled: true,
      sfxVolume: 60,
      sfxMode: 'cinematic',
      ambienceVolume: 85,
      bgmDataUrl: null,
      bgmFileName: '',
      bgmVolume: 28,
      builtInBgmId: 'tech-pulse',
      bgmAutoDuck: true,
      synced: true,
      sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)),
    },
    subtitle: {
      styleId: 'pop-tebal',
      font: 'Rubik',
      maxWidthPct: 84,
      sizePct: 95,
      wordsPerChunk: '3',
      scope: 'all',
      anchor: 'bottom-center',
      posX: 50,
      posY: 74,
      rotation: 0,
      dragEnabled: false,
      sceneOverrides: {},
    },
    watermark: {
      textEnabled: true,
      text: '@birumotion.id',
      textAnchor: 'top-right',
      textSizePct: 95,
      textOpacityPct: 75,
      textStyle: 'pill',
      logoDataUrl: null,
      logoAnchor: 'top-left',
      logoSizePct: 16,
      logoOpacityPct: 90,
      logoPosX: 14,
      logoPosY: 10,
      logoDragEnabled: false,
    },
    thumbnail: {
      enabled: true,
      sceneIndex: 0,
      templateId: 'stempel',
      headlineOverride: 'FOKUS 90 MENIT TANPA DISTRAKSI',
      paletteMode: 'auto',
      accentColor: '#2563eb',
      lightColor: '#ffffff',
      darkColor: '#0f172a',
      customCoverDataUrl: null,
      chatgptStyleId: 'Ikut gaya video',
    },
    socialCopy: {
      tiktok: {
        caption:
          'Sibuk seharian tapi kerjaan inti belum kelar? Coba teknik blok 90 menit ini biar kerjamu jauh lebih fokus tanpa distraksi! Simpan dulu buat besok pagi.',
        hashtags: '#produktivitas #tipskerja #fokus #deepwork #birumotion #motiongraphics',
      },
      instagram: {
        caption:
          'Tahukah kamu otak butuh 23 menit untuk pulih dari satu notifikasi? Mulai besok, coba satu blok fokus 90 menit penuh dan rasakan bedanya.',
        hashtags: '#reelsedukasi #produktivitas #kerjacerdas #selfimprovement #birumotion',
      },
      shorts: {
        caption: 'Cara fokus kerja 90 menit tanpa distraksi HP & multitasking. Langsung praktikkan besok pagi!',
        hashtags: '#shorts #produktivitas #tipskerja #fokus #birumotion',
      },
      youtube: {
        caption:
          'Rahasia Fokus 90 Menit Tanpa Distraksi — Penjelasan singkat mengapa multitasking menguras energi mental dan 3 langkah mudah menerapkan deep work.',
        hashtags: '#deepwork #manajemenwaktu #produktivitas #edukasi #birumotion',
      },
      facebook: {
        caption:
          'Sering merasa sudah bekerja keras dari pagi tapi progres terasa lambat? Mungkin bukan kurang rajin, tapi terlalu sering berpindah fokus. Coba trik 90 menit ini!',
        hashtags: '#tipskerja #produktivitas #inspirasi #birumotion',
      },
    },
  };
}

export function createBlankProject(count: number, globalLogo: string | null, globalCta: string): Project {
  const base = createStarterProject(`Proyek Animasi #${count + 1}`);
  base.id = uid('proj');
  base.activeStep = 1;
  base.topicInput = '';
  base.rawNarrative = '';
  base.ideas = [];
  base.selectedIdeaId = null;
  base.ctaNotes = globalCta || base.ctaNotes;
  base.watermark.logoDataUrl = globalLogo;
  return base;
}
