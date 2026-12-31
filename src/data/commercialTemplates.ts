import type {
  AspectRatio,
  BuiltInBgmId,
  CameraMotion,
  ContentGenre,
  Project,
  SceneItem,
  SceneVisualType,
  SocialCopyItem,
  SocialPlatform,
  SubtitleStyleId,
} from './types';
import { computeCumulativeCuts, createStarterProject } from './presets';
import { getDatabaseTimestamp, uid } from '../utils/formatters';

export type CommercialTemplateCategory =
  | 'Semua'
  | 'UMKM & Produk'
  | 'Affiliate & E-Commerce'
  | 'Bisnis & Jasa'
  | 'Properti'
  | 'Edukasi & Kursus'
  | 'Teknologi & SaaS'
  | 'Konten Kreator'
  | 'Storytelling & Dakwah';

export const TEMPLATE_CATEGORIES: CommercialTemplateCategory[] = [
  'Semua',
  'UMKM & Produk',
  'Affiliate & E-Commerce',
  'Bisnis & Jasa',
  'Properti',
  'Edukasi & Kursus',
  'Teknologi & SaaS',
  'Konten Kreator',
  'Storytelling & Dakwah',
];

interface TemplateSceneSpec {
  duration: number;
  narration: string;
  visualNote: string;
  highlightWord: string;
  camera: CameraMotion;
  visualType: SceneVisualType;
  metricBadge: string;
  satsetTheme?: 'paper' | 'dusk' | 'night';
  code: string;
}

export interface CommercialTemplateDefinition {
  id: string;
  name: string;
  category: Exclude<CommercialTemplateCategory, 'Semua'>;
  tagline: string;
  badge: string;
  styleId: string;
  genre: ContentGenre;
  aspectRatio: AspectRatio;
  bgmId: BuiltInBgmId;
  subtitleStyle: SubtitleStyleId;
  subtitleFont: string;
  thumbnailTemplate: string;
  thumbnailHeadline: string;
  accentColor: string;
  secondaryColor: string;
  lightColor: string;
  darkColor: string;
  bgSpec: Record<string, { top: string; bottom: string; pattern?: string }>;
  scenes: TemplateSceneSpec[];
  ctaNotes: string;
  socialCopy: Record<SocialPlatform, SocialCopyItem>;
}

/**
 * 9 Commercial Niche Templates ready to customize, preview & resell to clients/UMKM.
 * Each scene includes verified s.* v2 procedural motion choreography using the new
 * vector icons, Bento cards, price tags, progress rings, bar charts, chat bubbles & particles.
 */
export const COMMERCIAL_TEMPLATES: CommercialTemplateDefinition[] = [
  {
    id: 'tpl-kuliner-umkm',
    name: 'Promo Kuliner & F&B Flash Sale',
    category: 'UMKM & Produk',
    tagline: 'Harga coret Rp 45.000 → Rp 24.900, badge diskon berputar & CTA order WhatsApp.',
    badge: 'Terlaris UMKM',
    styleId: 'promo-heboh',
    genre: 'tips',
    aspectRatio: '9:16',
    bgmId: 'umkm-upbeat',
    subtitleStyle: 'pop-tebal',
    subtitleFont: 'Archivo Black',
    thumbnailTemplate: 'ledakan-komik',
    thumbnailHeadline: 'FLASH SALE HARI INI DISKON 45%!',
    accentColor: '#f97316',
    secondaryColor: '#facc15',
    lightColor: '#ffffff',
    darkColor: '#1e1b18',
    bgSpec: {
      paper: { top: '#fff7ed', bottom: '#ffedd5', pattern: 'dots' },
      dusk: { top: '#9a3412', bottom: '#431407', pattern: 'bigGrid' },
      night: { top: '#1c1917', bottom: '#292524', pattern: 'halftone' },
    },
    ctaNotes: 'Klik link di bio atau chat WhatsApp sekarang sebelum kuota promo hari ini habis!',
    scenes: [
      {
        duration: 4.0,
        narration: 'Laper jam segini tapi pengen makan enak tanpa bikin dompet menjerit?',
        visualNote: 'Hook starburst oranye-kuning dengan ikon kopi/makanan & badge FLASH SALE.',
        highlightWord: 'makan enak',
        camera: 'crash',
        visualType: 'product-promo',
        metricBadge: 'FLASH SALE',
        satsetTheme: 'dusk',
        code: `
s.sfx("boom", 0.1, 0.75);
s.sfx("pop", 0.55, 0.7);
s.particles(18, { color: "#fde047", alpha: 0.45, speed: 1.2 });
const bk = s.pop(0.08, 0.45);
s.group({ x: 360, y: 460, scale: bk * (1 + 0.03 * s.wave(3.4, 1)), rotate: s.t * 0.2 }, () => {
  s.shape(s.shapes.star(16, 225, 178), { fill: "#facc15", stroke: "#1c1917", width: 6 });
});
s.group({ x: 360, y: 455, scale: bk }, () => {
  s.icon("fire", 0, -56, { size: 78, color: "#ea580c", bg: "#fff7ed" });
  s.text3d("DISKON 45%", 0, 56, { size: 58, depth: 4, color: "#1c1917", maxWidth: 340 });
});
s.badge("HANYA HARI INI", 360, 725 + s.wave(3, 5), { fill: "#ea580c", color: "#ffffff", size: 28, icon: "clock", alpha: s.at(0.5, 0.35) });`,
      },
      {
        duration: 4.3,
        narration: 'Paket Spesial Kopi Aren dan Croissant Hangat kini cukup dua puluh empat ribu sembilan ratus!',
        visualNote: 'Kartu harga coret Rp 45.000 menjadi Rp 24.900 dengan animasi pop tegas.',
        highlightWord: 'Rp 24.900',
        camera: 'zoom-in',
        visualType: 'product-promo',
        metricBadge: 'HEMAT 45%',
        satsetTheme: 'dusk',
        code: `
s.sfx("whoosh", 0.05, 0.6);
s.sfx("ding", 0.85, 0.85);
s.particles(14, { color: "#fed7aa", alpha: 0.35, speed: 0.8 });
s.badge("PAKET SPESIAL F&B", 360, 265, { fill: "#facc15", color: "#1c1917", size: 26, icon: "coffee", alpha: s.at(0.1, 0.35) });
s.bentoCard(70, 325, 580, 440, { r: 34, fill: "#ffffff", stroke: "#fdba74", shadow: true, accentTop: "#f97316", alpha: s.at(0.05, 0.35) });
s.icon("coffee", 215, 455, { size: 96, color: "#c2410c", bg: "#ffedd5" });
s.text3d("KOPI AREN + PASTRY", 440, 430, { size: 34, color: "#1c1917", maxWidth: 270 });
s.text3d("Fresh dibuat tiap pagi", 440, 488, { size: 24, color: "#78716c", maxWidth: 260 });
s.priceTag("Rp 45.000", "Rp 24.900", 360, 640, { accent: "#ea580c", color: "#ffffff", scale: s.pop(0.45, 0.45) });`,
      },
      {
        duration: 4.2,
        narration: 'Tiga alasan pelanggan selalu balik: bahan segar harian, racikan barista, dan porsi mengenyangkan.',
        visualNote: 'Tiga kartu keunggulan bertingkat muncul berurutan dengan ikon centang oranye.',
        highlightWord: 'bahan segar',
        camera: 'pan-right',
        visualType: 'checklist',
        metricBadge: '3 KEUNGGULAN',
        satsetTheme: 'paper',
        code: `
s.sfx("tick", 0.25, 0.65);
s.sfx("tick", 0.85, 0.65);
s.sfx("tick", 1.45, 0.65);
s.badge("KENAPA WAJIB COBA?", 360, 260, { fill: "#ea580c", color: "#ffffff", size: 26, icon: "star", alpha: s.at(0.05, 0.35) });
const pts = [
  ["check", "Bahan Segar Harian", "Tanpa pengawet & buatan pagi"],
  ["trophy", "Racikan Barista Asli", "Rasa konsisten & wangi gula aren"],
  ["gift", "Porsi Puas & Hemat", "Pas untuk kerja atau nongkrong"],
];
pts.forEach(([ic, title, sub], i) => {
  const k = s.pop(0.2 + i * 0.55, 0.42);
  const y = 345 + i * 145;
  s.group({ x: 360, y: y + (1 - Math.min(1, k)) * 30, scale: Math.min(1.03, k), alpha: Math.min(1, k * 2) }, () => {
    s.bentoCard(-290, -56, 580, 112, { r: 26, fill: "#ffffff", stroke: "#fed7aa", shadow: true });
    s.icon(ic, -220, 0, { size: 60, color: "#ea580c", bg: "#fff7ed" });
    s.text3d(title, 40, -16, { size: 34, color: "#1c1917", align: "center", maxWidth: 390 });
    s.text3d(sub, 40, 24, { size: 22, color: "#78716c", align: "center", maxWidth: 390 });
  });
});`,
      },
      {
        duration: 4.0,
        narration: 'Stok promo cuma tersisa lima belas paket saja untuk pemesanan hari ini.',
        visualNote: 'Progress ring kuota tersisa dengan hitung mundur animasi tegas.',
        highlightWord: 'lima belas',
        camera: 'zoom-out',
        visualType: 'stat-chart',
        metricBadge: 'SISA 15',
        satsetTheme: 'night',
        code: `
s.sfx("tick", 0.3, 0.7);
s.sfx("warning", 0.9, 0.7);
s.particles(16, { color: "#fb923c", alpha: 0.35, speed: 1.0 });
const left = Math.max(15, 50 - Math.round(35 * s.at(0.15, 1.4)));
s.badge("STOK TERBATAS", 360, 260, { fill: "#ef4444", color: "#ffffff", size: 26, icon: "warning", alpha: s.at(0.1, 0.3) });
s.progressRing(82 * s.at(0.15, 1.2), 360, 495, 155, { stroke: "#f97316", track: "rgba(255,255,255,0.14)", width: 28, label: left + " PAKET", color: "#ffffff" });
s.text3d("82% SUDAH TERJUAL", 360, 725, { size: 38, color: "#fde047", alpha: s.at(0.6, 0.4) });`,
      },
      {
        duration: 4.2,
        narration: 'Order sekarang lewat tombol WhatsApp di bio sebelum promo ditutup malam ini!',
        visualNote: 'Tombol CTA ORDER SEKARANG hijau-oranye dengan animasi kursor klik & ripple.',
        highlightWord: 'Order sekarang',
        camera: 'zoom-in',
        visualType: 'product-promo',
        metricBadge: 'ORDER NOW',
        satsetTheme: 'dusk',
        code: `
s.sfx("click", 1.15, 0.85);
s.sfx("tada", 1.45, 0.85);
s.particles(20, { color: "#facc15", alpha: 0.45, speed: 1.3 });
s.icon("store", 360, 330, { size: 112, color: "#ea580c", bg: "#fff7ed" });
s.text3d("PESAN SEBELUM HABIS", 360, 445, { size: 46, color: "#ffffff", depth: 3, maxWidth: 620 });
const press = s.t > 1.1 && s.t < 1.35 ? 0.92 : 1;
const btn = s.pop(0.25, 0.45);
s.group({ x: 360, y: 585, scale: btn * press }, () => {
  s.rect(-250, -68, 500, 136, { r: 68, fill: "#22c55e", stroke: "#ffffff", width: 8 });
  s.text3d("ORDER VIA WA", 0, 4, { size: 46, color: "#ffffff" });
});
const rp = s.at(1.15, 0.55);
if (rp > 0 && rp < 1) s.circle(360, 585, 65 + 135 * rp, { stroke: "#fde047", width: 8, alpha: 1 - rp });
const cm = s.ease.inOut(s.clamp((s.t - 0.5) / 0.65, 0, 1));
s.group({ x: 560 - 150 * cm, y: 785 - 160 * cm, scale: press }, () => {
  s.shape([[0,0],[0,68],[18,52],[30,82],[44,74],[30,48],[56,48]], { fill: "#ffffff", stroke: "#1c1917", width: 5 });
});`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Flash Sale Hari Ini! Paket Kopi Aren + Croissant Hangat cuma Rp 24.900 (dari Rp 45.000). Stok terbatas 15 paket saja!',
        hashtags: '#promokuliner #umkmindonesia #flashsale #kopiaren #birumotion',
      },
      instagram: {
        caption: 'Waktunya jajan hemat tanpa rasa bersalah! Pesan paket spesial hari ini langsung lewat link bio atau WA kami.',
        hashtags: '#reelskuliner #promo #umkm #kulinerlokal #birumotion',
      },
      shorts: {
        caption: 'Diskon 45% Paket Kopi Aren + Pastry cuma hari ini. Cek bio sekarang!',
        hashtags: '#shorts #kuliner #promo #birumotion',
      },
      youtube: {
        caption: 'Promo Kuliner Spesial — Hemat 45% paket kopi & pastry fresh buatan tiap pagi. Buruan pesan sebelum kuota habis!',
        hashtags: '#umkm #promokuliner #kuliner #birumotion',
      },
      facebook: {
        caption: 'Kabar gembira buat pecinta kopi & roti hangat! Khusus hari ini paket combo hanya Rp 24.900. Langsung chat kami untuk pemesanan cepat.',
        hashtags: '#promohariini #umkm #kuliner #birumotion',
      },
    },
  },
  {
    id: 'tpl-skincare-affiliate',
    name: 'Skincare & Fashion Affiliate Viral',
    category: 'Affiliate & E-Commerce',
    tagline: 'Bento 3 kandungan aktif, chat testimoni pembeli & ajakan cek keranjang kuning.',
    badge: 'Konversi Tinggi',
    styleId: 'kaca-aurora',
    genre: 'tips',
    aspectRatio: '9:16',
    bgmId: 'acoustic-warm',
    subtitleStyle: 'kotak-putih',
    subtitleFont: 'Poppins',
    thumbnailTemplate: 'polaroid',
    thumbnailHeadline: 'GLOWING DALAM 14 HARI?',
    accentColor: '#0284c7',
    secondaryColor: '#38bdf8',
    lightColor: '#f8fafc',
    darkColor: '#0f172a',
    bgSpec: {
      paper: { top: '#f0f9ff', bottom: '#e0f2fe', pattern: 'dots' },
      dusk: { top: '#0c4a6e', bottom: '#1e3a8a', pattern: 'halftone' },
      night: { top: '#0f172a', bottom: '#1e293b', pattern: 'dots' },
    },
    ctaNotes: 'Langsung klik keranjang kuning kiri bawah selagi voucher gratis ongkir masih aktif!',
    scenes: [
      {
        duration: 4.1,
        narration: 'Kulit masih kusam padahal sudah ganti banyak produk setiap bulan?',
        visualNote: 'Hook editorial bersih dengan ikon sparkles & kartu pertanyaan utama.',
        highlightWord: 'kusam',
        camera: 'zoom-in',
        visualType: 'kinetic-hero',
        metricBadge: 'REVIEW JUJUR',
        satsetTheme: 'paper',
        code: `
s.sfx("whoosh", 0.05, 0.5);
s.particles(18, { color: "#38bdf8", alpha: 0.4, speed: 0.65 });
s.badge("HONEST REVIEW 14 HARI", 360, 275, { fill: "#0284c7", color: "#ffffff", size: 24, icon: "sparkles", alpha: s.at(0.05, 0.35) });
s.bentoCard(80, 345, 560, 390, { r: 36, fill: "#ffffff", stroke: "#bae6fd", shadow: true, accentTop: "#38bdf8", alpha: s.at(0.1, 0.35) });
s.icon("sparkles", 360, 465, { size: 92, color: "#0284c7", bg: "#e0f2fe" });
s.text3d("KULIT MASIH KUSAM?", 360, 585, { size: 46, color: "#0f172a", maxWidth: 480, alpha: s.at(0.25, 0.35) });
s.text3d("Cek 3 kandungan kuncinya →", 360, 650, { size: 28, color: "#0284c7", maxWidth: 460, alpha: s.at(0.6, 0.35) });`,
      },
      {
        duration: 4.5,
        narration: 'Formula ringannya memadukan lima persen Niacinamide, Ceramide, dan Hyaluronic Acid.',
        visualNote: 'Bento Grid 3 tile menampilkan komposisi bahan aktif dan persentase.',
        highlightWord: 'Niacinamide',
        camera: 'pan-left',
        visualType: 'bento-grid',
        metricBadge: '3 ACTIVES',
        satsetTheme: 'paper',
        code: `
s.sfx("pop", 0.2, 0.6);
s.sfx("pop", 0.6, 0.6);
s.sfx("pop", 1.0, 0.6);
const a = s.pop(0.15, 0.4), b = s.pop(0.55, 0.4), c = s.pop(0.95, 0.4);
s.group({ x: 205, y: 400, scale: a }, () => {
  s.bentoCard(-135, -105, 270, 210, { r: 28, fill: "#0284c7", stroke: "#7dd3fc", shadow: true });
  s.text3d("5%", 0, -25, { size: 78, color: "#ffffff" });
  s.text3d("NIACINAMIDE", 0, 52, { size: 24, color: "#e0f2fe" });
});
s.group({ x: 515, y: 400, scale: b }, () => {
  s.bentoCard(-135, -105, 270, 210, { r: 28, fill: "#ffffff", stroke: "#bae6fd", shadow: true });
  s.icon("shield", 0, -28, { size: 74, color: "#0284c7", bg: "#e0f2fe" });
  s.text3d("CERAMIDE", 0, 54, { size: 26, color: "#0f172a" });
});
s.group({ x: 360, y: 635, scale: c }, () => {
  s.bentoCard(-290, -85, 580, 170, { r: 28, fill: "#ffffff", stroke: "#bae6fd", shadow: true });
  s.icon("heart", -210, 0, { size: 68, color: "#0ea5e9", bg: "#e0f2fe" });
  s.text3d("HYALURONIC ACID", 40, -20, { size: 34, color: "#0f172a", maxWidth: 380 });
  s.text3d("Lembap & cepat meresap tanpa lengket", 40, 28, { size: 22, color: "#475569", maxWidth: 400 });
});`,
      },
      {
        duration: 4.3,
        narration: 'Banyak pembeli bilang bekas jerawat memudar halus hanya dalam dua minggu rutin.',
        visualNote: 'Dua gelembung chat testimoni pembeli bintang 5 muncul bergantian.',
        highlightWord: 'dua minggu',
        camera: 'tilt-up',
        visualType: 'chat-story',
        metricBadge: '4.9 ★ RATING',
        satsetTheme: 'dusk',
        code: `
s.sfx("pop", 0.25, 0.65);
s.sfx("ding", 1.1, 0.7);
s.badge("★ 4.9 / 5.0 · 2.400+ ULASAN", 360, 270, { fill: "#facc15", color: "#0f172a", size: 24, icon: "star", alpha: s.at(0.1, 0.35) });
s.chatBubble("Baru 10 hari pakai, kulit bangun pagi berasa lebih kenyal & cerah banget!", 90, 355, { sender: "Nadia · Pembeli Terverifikasi", align: "left", fill: "#ffffff", color: "#0f172a", maxW: 490, alpha: s.at(0.2, 0.4) });
s.chatBubble("Aman dipakai sebelum makeup, gak bikin pilling sama sekali. Fix repurchase!", 150, 560, { sender: "Rani · Repeat Order", align: "right", fill: "#38bdf8", color: "#0f172a", maxW: 480, alpha: s.at(0.95, 0.45) });`,
      },
      {
        duration: 4.0,
        narration: 'Cek keranjang kuning sekarang mumpung ada diskon bundel dan gratis ongkir hari ini!',
        visualNote: 'Ikon keranjang belanja & badge voucher gratis ongkir berkilau.',
        highlightWord: 'keranjang kuning',
        camera: 'zoom-in',
        visualType: 'product-promo',
        metricBadge: 'CHECKOUT',
        satsetTheme: 'dusk',
        code: `
s.sfx("click", 0.9, 0.75);
s.sfx("tada", 1.3, 0.8);
s.particles(20, { color: "#7dd3fc", alpha: 0.45, speed: 1.0 });
s.icon("cart", 360, 350, { size: 120, color: "#0f172a", bg: "#facc15" });
s.priceTag("Rp 189.000", "Rp 99.000", 360, 550, { accent: "#38bdf8", color: "#0f172a", scale: s.pop(0.3, 0.45) });
s.badge("GRATIS ONGKIR · KLIK KERANJANG", 360, 725 + s.wave(3, 5), { fill: "#facc15", color: "#0f172a", size: 24, icon: "tag", alpha: s.at(0.6, 0.35) });`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Rahasia kulit cerah & kenyal dalam 14 hari dengan 3 bahan aktif lengkap. Klik keranjang kuning sebelum voucher habis!',
        hashtags: '#skincare #affiliate #racuntiktok #glowing #birumotion',
      },
      instagram: {
        caption: 'Review jujur serum ringan dengan Niacinamide 5%, Ceramide & Hyaluronic Acid. Link pembelian ada di bio ya!',
        hashtags: '#skincarereview #beautytips #reelsindonesia #birumotion',
      },
      shorts: {
        caption: '3 kandungan aktif buat bantu kulit tampak cerah & sehat. Cek deskripsi!',
        hashtags: '#shorts #skincare #review #birumotion',
      },
      youtube: {
        caption: 'Review Jujur Skincare Harian: Kombinasi Niacinamide, Ceramide & Hyaluronic Acid untuk hasil kulit lebih cerah & lembap.',
        hashtags: '#skincare #reviewproduk #birumotion',
      },
      facebook: {
        caption: 'Lagi cari perawatan harian yang ringan dan cepat meresap? Ini ringkasan manfaat & ulasan pembelinya.',
        hashtags: '#skincareindonesia #rekomendasi #birumotion',
      },
    },
  },
  {
    id: 'tpl-jasa-agensi',
    name: 'Jasa Profesional & Agensi B2B',
    category: 'Bisnis & Jasa',
    tagline: 'Pitch layanan agensi dengan grafik ROI +240%, perbandingan sistem & CTA konsultasi.',
    badge: 'B2B Premium',
    styleId: 'swiss-kinetic',
    genre: 'facts',
    aspectRatio: '9:16',
    bgmId: 'cinematic-inspire',
    subtitleStyle: 'garis-bawah',
    subtitleFont: 'Space Grotesk',
    thumbnailTemplate: 'youtube',
    thumbnailHeadline: 'OMZET NAIK +240% DENGAN SISTEM',
    accentColor: '#1d4ed8',
    secondaryColor: '#0ea5e9',
    lightColor: '#ffffff',
    darkColor: '#0f172a',
    bgSpec: {
      paper: { top: '#f8fafc', bottom: '#e2e8f0', pattern: 'grid' },
      dusk: { top: '#1e3a8a', bottom: '#0f172a', pattern: 'bigGrid' },
      night: { top: '#090d16', bottom: '#111827', pattern: 'grid' },
    },
    ctaNotes: 'Jadwalkan sesi audit bisnis gratis 15 menit bersama tim kami lewat link di profil.',
    scenes: [
      {
        duration: 4.1,
        narration: 'Biaya iklan terus naik tapi penjualan masih jalan di tempat?',
        visualNote: 'Tipografi Swiss tebal kontras tinggi dengan garis aksen merah-biru.',
        highlightWord: 'jalan di tempat',
        camera: 'crash',
        visualType: 'chapter-title',
        metricBadge: 'B2B AUDIT',
        satsetTheme: 'paper',
        code: `
s.sfx("impact", 0.12, 0.75);
s.rect(0, 0, 26, 1280, { fill: "#1d4ed8" });
s.badge("STRATEGI PERTUMBUHAN", 360, 290, { fill: "#0f172a", color: "#ffffff", size: 24, icon: "chart", alpha: s.at(0.05, 0.35) });
s.text3d("IKLAN NAIK,", 360, 445, { size: 78, color: "#0f172a", alpha: s.at(0.15, 0.3) });
s.text3d("OMZET STAGNAN?", 360, 545, { size: 64, color: "#1d4ed8", maxWidth: 620, alpha: s.at(0.45, 0.3) });
s.rect(140, 625, 440 * s.at(0.75, 0.45), 10, { r: 5, fill: "#ef4444" });`,
      },
      {
        duration: 4.4,
        narration: 'Perbedaannya bukan di budget, tapi di alur funnel dan kualitas konten konversi.',
        visualNote: 'Perbandingan dua kolom: Manual Tanpa Data vs Sistem Terukur.',
        highlightWord: 'kualitas konten',
        camera: 'pan-right',
        visualType: 'comparison',
        metricBadge: 'SEBELUM VS SESUDAH',
        satsetTheme: 'paper',
        code: `
s.sfx("whip", 0.1, 0.65);
s.sfx("ding", 0.9, 0.7);
const k1 = s.pop(0.15, 0.4), k2 = s.pop(0.55, 0.45);
s.group({ x: 195, y: 500, scale: k1 }, () => {
  s.bentoCard(-145, -170, 290, 340, { r: 26, fill: "#ffffff", stroke: "#fecaca", shadow: true, accentTop: "#ef4444" });
  s.text3d("TANPA SISTEM", 0, -95, { size: 28, color: "#ef4444" });
  s.icon("warning", 0, -5, { size: 76, color: "#ef4444", bg: "#fee2e2" });
  s.text3d("Tebak-tebakan", 0, 95, { size: 26, color: "#475569" });
});
s.group({ x: 525, y: 500, scale: k2 }, () => {
  s.bentoCard(-145, -170, 290, 340, { r: 26, fill: "#0f172a", stroke: "#3b82f6", shadow: true, accentTop: "#38bdf8" });
  s.text3d("TERSTRUKTUR", 0, -95, { size: 28, color: "#38bdf8" });
  s.icon("target", 0, -5, { size: 76, color: "#ffffff", bg: "#1d4ed8" });
  s.text3d("Berbasis Data", 0, 95, { size: 26, color: "#e2e8f0" });
});
s.circle(360, 500, 34, { fill: "#1d4ed8", stroke: "#ffffff", width: 5 });
s.text3d("VS", 360, 504, { size: 22, color: "#ffffff" });`,
      },
      {
        duration: 4.4,
        narration: 'Dalam sembilan puluh hari, klien kami rata-rata mencatat lonjakan prospek dua ratus empat puluh persen.',
        visualNote: 'Bar chart interaktif 4 bulan naik drastis dengan headline +240% ROI.',
        highlightWord: '+240%',
        camera: 'zoom-in',
        visualType: 'stat-chart',
        metricBadge: '+240% LEADS',
        satsetTheme: 'dusk',
        code: `
s.sfx("pop", 0.2, 0.65);
s.sfx("ding", 1.2, 0.8);
s.badge("RATA-RATA KLIEN · 90 HARI", 360, 265, { fill: "#38bdf8", color: "#0f172a", size: 24, icon: "trophy", alpha: s.at(0.1, 0.35) });
s.text3d("+240%", 360, 360, { size: 108, color: "#ffffff", depth: 6, alpha: s.at(0.2, 0.4) });
s.bentoCard(70, 430, 580, 320, { r: 28, fill: "rgba(255,255,255,0.08)", stroke: "rgba(125,211,252,0.35)" });
s.barChart([0.28, 0.46, 0.72, 0.96], ["Bln 1", "Bln 2", "Bln 3", "Target"], 115, 480, 490, 225, { accent: "#38bdf8", secondary: "#64748b", textColor: "#f8fafc", progress: s.at(0.3, 1.3) });`,
      },
      {
        duration: 4.2,
        narration: 'Hubungi tim kami hari ini untuk jadwal sesi audit strategi gratis lima belas menit.',
        visualNote: 'Kartu CTA konsultasi profesional dengan ikon kalender/telepon & tombol aksi.',
        highlightWord: 'audit strategi',
        camera: 'zoom-out',
        visualType: 'ui-card',
        metricBadge: 'FREE AUDIT',
        satsetTheme: 'night',
        code: `
s.sfx("click", 0.9, 0.75);
s.sfx("tada", 1.3, 0.8);
s.bentoCard(75, 315, 570, 420, { r: 34, fill: "#ffffff", stroke: "#bfdbfe", shadow: true, accentTop: "#1d4ed8" });
s.icon("phone", 360, 425, { size: 84, color: "#1d4ed8", bg: "#dbeafe" });
s.text3d("KONSULTASI GRATIS", 360, 530, { size: 42, color: "#0f172a", maxWidth: 480 });
s.text3d("Audit 15 Menit · Tanpa Komitmen", 360, 582, { size: 24, color: "#64748b" });
s.group({ x: 360, y: 660, scale: s.pop(0.45, 0.4) }, () => {
  s.rect(-190, -38, 380, 76, { r: 38, fill: "#1d4ed8" });
  s.text3d("JADWALKAN SEKARANG", 0, 2, { size: 26, color: "#ffffff" });
});`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Iklan terus jalan tapi leads seret? Yuk audit funnel bisnis Anda gratis selama 15 menit bersama tim kami.',
        hashtags: '#bisnisindonesia #digitalmarketing #agensi #b2b #birumotion',
      },
      instagram: {
        caption: 'Pertumbuhan omzet lahir dari sistem yang terukur. Lihat bagaimana tim kami membantu bisnis naik +240% prospek.',
        hashtags: '#marketingstrategy #bisnisonline #agensidigital #birumotion',
      },
      shorts: {
        caption: 'Kenapa budget iklan besar tetap boncos? Ini solusinya.',
        hashtags: '#shorts #bisnis #marketing #birumotion',
      },
      youtube: {
        caption: 'Strategi B2B & Digital Marketing: Cara menghentikan boncos iklan dengan alur funnel & konten konversi terstruktur.',
        hashtags: '#bisnis #digitalmarketing #growth #birumotion',
      },
      facebook: {
        caption: 'Pemilik bisnis & UMKM: jadwalkan sesi audit strategi gratis bersama kami minggu ini!',
        hashtags: '#konsultasibisnis #marketing #umkm #birumotion',
      },
    },
  },
  {
    id: 'tpl-properti-hunian',
    name: 'Listing Properti & Hunian Modern',
    category: 'Properti',
    tagline: 'Showcase rumah modern, grid keunggulan lokasi, simulasi cicilan & CTA survei.',
    badge: 'High-Ticket',
    styleId: 'modern-flat',
    genre: 'facts',
    aspectRatio: '9:16',
    bgmId: 'acoustic-warm',
    subtitleStyle: 'elegan-atas',
    subtitleFont: 'Montserrat',
    thumbnailTemplate: 'bingkai',
    thumbnailHeadline: 'HUNIAN MODERN 5 MENIT KE TOL',
    accentColor: '#0369a1',
    secondaryColor: '#0d9488',
    lightColor: '#f8fafc',
    darkColor: '#0f172a',
    bgSpec: {
      paper: { top: '#f0f9ff', bottom: '#e2e8f0', pattern: 'grid' },
      dusk: { top: '#0c4a6e', bottom: '#0f172a', pattern: 'dots' },
      night: { top: '#0f172a', bottom: '#1e293b', pattern: 'grid' },
    },
    ctaNotes: 'Hubungi konsultan properti kami untuk jadwal survei lokasi akhir pekan ini!',
    scenes: [
      {
        duration: 4.1,
        narration: 'Cari rumah siap huni yang hanya lima menit dari akses tol utama?',
        visualNote: 'Bingkai arsitektural bersih dengan sorotan badge 5 MENIT KE TOL.',
        highlightWord: 'lima menit',
        camera: 'zoom-in',
        visualType: 'chapter-title',
        metricBadge: 'OPEN HOUSE',
        satsetTheme: 'dusk',
        code: `
s.sfx("whoosh", 0.05, 0.55);
s.particles(12, { color: "#7dd3fc", alpha: 0.3, speed: 0.5 });
s.badge("OPEN HOUSE MINGGU INI", 360, 270, { fill: "#0d9488", color: "#ffffff", size: 24, icon: "sparkles", alpha: s.at(0.1, 0.35) });
s.bentoCard(80, 340, 560, 395, { r: 32, fill: "#ffffff", stroke: "#bae6fd", shadow: true, accentTop: "#0369a1" });
s.icon("store", 360, 455, { size: 92, color: "#0369a1", bg: "#e0f2fe" });
s.text3d("HUNIAN MODERN", 360, 565, { size: 48, color: "#0f172a" });
s.text3d("5 Menit ke Akses Tol & Stasiun", 360, 635, { size: 28, color: "#0d9488", maxWidth: 480 });`,
      },
      {
        duration: 4.4,
        narration: 'Dilengkapi dua lantai lega, taman belakang pribadi, dan keamanan satu gerbang dua puluh empat jam.',
        visualNote: 'Timeline 3 fitur hunian muncul rapi dengan ikon masing-masing.',
        highlightWord: 'dua lantai',
        camera: 'pan-left',
        visualType: 'timeline-steps',
        metricBadge: 'SPEC UNGGUL',
        satsetTheme: 'paper',
        code: `
s.sfx("tick", 0.25, 0.6);
s.sfx("tick", 0.85, 0.6);
s.sfx("tick", 1.45, 0.6);
const feats = [
  ["01", "Desain 2 Lantai", "3 Kamar Tidur · 2 Kamar Mandi"],
  ["02", "Taman Privat", "Sirkulasi udara & cahaya alami"],
  ["03", "One-Gate 24 Jam", "CCTV kawasan & keamanan penuh"],
];
feats.forEach(([num, t, d], i) => {
  const k = s.pop(0.2 + i * 0.5, 0.4);
  const y = 345 + i * 145;
  s.group({ x: 360, y, scale: k }, () => {
    s.bentoCard(-290, -56, 580, 112, { r: 24, fill: "#ffffff", stroke: "#cbd5e1", shadow: true });
    s.rect(-268, -32, 72, 64, { r: 16, fill: "#0369a1" });
    s.text3d(num, -232, 2, { size: 30, color: "#ffffff" });
    s.text3d(t, 45, -16, { size: 34, color: "#0f172a", maxWidth: 380 });
    s.text3d(d, 45, 24, { size: 22, color: "#64748b", maxWidth: 380 });
  });
});`,
      },
      {
        duration: 4.3,
        narration: 'Cicilan ringan mulai tiga jutaan per bulan dengan promo bebas biaya akad!',
        visualNote: 'Kartu finansial bersih menampilkan simulasi cicilan & badge DP ringan.',
        highlightWord: 'tiga jutaan',
        camera: 'zoom-in',
        visualType: 'product-promo',
        metricBadge: 'MULAI 3 JUTAAN',
        satsetTheme: 'dusk',
        code: `
s.sfx("ding", 0.5, 0.8);
s.badge("PROMO AKAD BULAN INI", 360, 275, { fill: "#facc15", color: "#0f172a", size: 24, icon: "gift", alpha: s.at(0.1, 0.35) });
s.bentoCard(75, 345, 570, 390, { r: 34, fill: "#0f172a", stroke: "#38bdf8", shadow: true, accentTop: "#0d9488" });
s.text3d("CICILAN MULAI", 360, 425, { size: 30, color: "#93c5fd" });
s.text3d("Rp 3,2 Jt/bln", 360, 515, { size: 68, color: "#38bdf8" });
s.badge("✓ BEBAS BIAYA AKAD & BPHTB", 360, 625, { fill: "#0d9488", color: "#ffffff", size: 24, icon: "check", alpha: s.at(0.65, 0.35) });`,
      },
      {
        duration: 4.1,
        narration: 'Unit terbatas! Jadwalkan survei lokasi privat bersama tim kami akhir pekan ini.',
        visualNote: 'Kartu kontak survei lokasi dengan tombol Booking Jadwal.',
        highlightWord: 'survei lokasi',
        camera: 'zoom-out',
        visualType: 'ui-card',
        metricBadge: 'BOOKING',
        satsetTheme: 'paper',
        code: `
s.sfx("click", 0.9, 0.75);
s.bentoCard(80, 330, 560, 405, { r: 32, fill: "#ffffff", stroke: "#0369a1", shadow: true });
s.icon("lock", 360, 435, { size: 80, color: "#0d9488", bg: "#ccfbf1" });
s.text3d("JADWALKAN SURVEI", 360, 535, { size: 42, color: "#0f172a" });
s.text3d("Tersedia Sesi Privat Sabtu & Minggu", 360, 588, { size: 24, color: "#64748b" });
s.badge("KLIK LINK DI BIO SEKARANG", 360, 665, { fill: "#0369a1", color: "#ffffff", size: 24, icon: "phone", alpha: s.at(0.4, 0.35) });`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Rumah modern 2 lantai, hanya 5 menit ke akses tol, cicilan mulai Rp 3,2 jt/bln & bebas biaya akad! Jadwalkan survei sekarang.',
        hashtags: '#propertimodern #rumahminimalis #investasiproperti #birumotion',
      },
      instagram: {
        caption: 'Hunian nyaman untuk keluarga muda dengan keamanan one-gate 24 jam. Hubungi kami untuk brosur & jadwal survei privat.',
        hashtags: '#jualrumah #propertiindonesia #huniannyaman #birumotion',
      },
      shorts: {
        caption: 'Hunian 2 lantai 5 menit ke tol, bebas biaya akad bulan ini!',
        hashtags: '#shorts #properti #rumah #birumotion',
      },
      youtube: {
        caption: 'Review Singkat Listing Properti Modern — Lokasi strategis dekat tol, taman privat, dan promo bebas biaya akad.',
        hashtags: '#properti #rumahmodern #birumotion',
      },
      facebook: {
        caption: 'Sedang mencari rumah siap huni? Lihat spesifikasi lengkap & promo cicilan ringan bulan ini. Inbox kami untuk survei!',
        hashtags: '#properti #rumahsiaphuni #birumotion',
      },
    },
  },
  {
    id: 'tpl-kelas-webinar',
    name: 'Kelas Online, Kursus & Webinar',
    category: 'Edukasi & Kursus',
    tagline: 'Roadmap 3 modul belajar, kuota kursi tersisa & tombol daftar bootcamp/webinar.',
    badge: 'Edukator',
    styleId: 'blueprint',
    genre: 'tips',
    aspectRatio: '9:16',
    bgmId: 'cinematic-inspire',
    subtitleStyle: 'sorot-kata',
    subtitleFont: 'Plus Jakarta Sans',
    thumbnailTemplate: 'stempel',
    thumbnailHeadline: 'KELAS INTENSIF · SISA 12 KURSI',
    accentColor: '#38bdf8',
    secondaryColor: '#facc15',
    lightColor: '#ffffff',
    darkColor: '#0b2c5e',
    bgSpec: {
      paper: { top: '#0b2c5e', bottom: '#0f3c80', pattern: 'bigGrid' },
      dusk: { top: '#1e3a8a', bottom: '#172554', pattern: 'grid' },
      night: { top: '#020617', bottom: '#0f172a', pattern: 'bigGrid' },
    },
    ctaNotes: 'Amankan kursi belajarmu sekarang lewat link pendaftaran di bio sebelum ditutup!',
    scenes: [
      {
        duration: 4.1,
        narration: 'Mau naik level skill dan penghasilan digital tanpa bingung harus mulai dari mana?',
        visualNote: 'Blueprint cetak biru dengan ikon roket & headline pendaftaran batch baru.',
        highlightWord: 'naik level',
        camera: 'zoom-in',
        visualType: 'kinetic-hero',
        metricBadge: 'BATCH BARU',
        satsetTheme: 'paper',
        code: `
s.sfx("whoosh", 0.08, 0.6);
s.particles(16, { color: "#7dd3fc", alpha: 0.35, speed: 0.7 });
s.badge("PENDAFTARAN RESMI DIBUKA", 360, 275, { fill: "#facc15", color: "#0f172a", size: 24, icon: "rocket", alpha: s.at(0.1, 0.35) });
s.icon("rocket", 360, 425 + s.wave(2.5, 8), { size: 112, color: "#0b2c5e", bg: "#38bdf8" });
s.text3d("NAIK LEVEL", 360, 560, { size: 76, color: "#ffffff", depth: 5, alpha: s.at(0.2, 0.35) });
s.text3d("DALAM 4 MINGGU", 360, 645, { size: 46, color: "#7dd3fc", alpha: s.at(0.5, 0.35) });`,
      },
      {
        duration: 4.5,
        narration: 'Kurikulum disusun tiga tahap praktis: fondasi cepat, studi kasus nyata, hingga portofolio siap jual.',
        visualNote: 'Diagram alur belajar 01 → 02 → 03 dengan garis sambung animasi.',
        highlightWord: 'tiga tahap',
        camera: 'pan-right',
        visualType: 'timeline-steps',
        metricBadge: 'KURIKULUM',
        satsetTheme: 'paper',
        code: `
s.sfx("tick", 0.25, 0.65);
s.sfx("tick", 0.85, 0.65);
s.sfx("tick", 1.45, 0.65);
s.line(130, 350, 130, 350 + 300 * s.at(0.15, 1.4), { stroke: "#38bdf8", width: 6 });
const mods = [
  ["01", "Fondasi Cepat", "Langsung praktik dari nol"],
  ["02", "Studi Kasus Nyata", "Bedah proyek standar industri"],
  ["03", "Portofolio Siap Jual", "Siap terima klien pertama"],
];
mods.forEach(([n, title, sub], i) => {
  const k = s.pop(0.2 + i * 0.5, 0.4);
  const y = 350 + i * 145;
  s.group({ x: 360, y, scale: k }, () => {
    s.circle(-230, 0, 34, { fill: "#facc15", stroke: "#ffffff", width: 4 });
    s.text3d(n, -230, 3, { size: 28, color: "#0f172a" });
    s.bentoCard(-175, -52, 465, 104, { r: 22, fill: "rgba(255,255,255,0.12)", stroke: "#7dd3fc" });
    s.text3d(title, 58, -14, { size: 32, color: "#ffffff", maxWidth: 400 });
    s.text3d(sub, 58, 24, { size: 22, color: "#bae6fd", maxWidth: 400 });
  });
});`,
      },
      {
        duration: 4.1,
        narration: 'Kuota mentoring langsung sangat terbatas, tersisa dua belas kursi lagi minggu ini.',
        visualNote: 'Progress ring kuota + angka hitung mundur sisa kursi.',
        highlightWord: 'dua belas kursi',
        camera: 'zoom-in',
        visualType: 'stat-chart',
        metricBadge: '12 KURSI',
        satsetTheme: 'night',
        code: `
s.sfx("tick", 0.3, 0.7);
s.sfx("ding", 1.1, 0.75);
const cnt = Math.max(12, 40 - Math.round(28 * s.at(0.15, 1.3)));
s.progressRing(78 * s.at(0.15, 1.2), 360, 460, 150, { stroke: "#facc15", track: "rgba(56,189,248,0.22)", width: 26, label: String(cnt), color: "#ffffff" });
s.text3d("KURSI TERSISA", 360, 665, { size: 44, color: "#38bdf8", alpha: s.at(0.35, 0.35) });
s.text3d("Mentoring Privat + Sertifikat", 360, 725, { size: 26, color: "#cbd5e1", alpha: s.at(0.7, 0.35) });`,
      },
      {
        duration: 4.0,
        narration: 'Daftar sekarang di link bio dan mulai bangun karya pertamamu!',
        visualNote: 'Stempel approved biru-kuning & tombol DAFTAR SEKARANG.',
        highlightWord: 'Daftar sekarang',
        camera: 'zoom-out',
        visualType: 'ui-card',
        metricBadge: 'JOIN NOW',
        satsetTheme: 'dusk',
        code: `
s.sfx("click", 0.9, 0.8);
s.sfx("tada", 1.25, 0.85);
s.icon("book", 360, 355, { size: 100, color: "#0b2c5e", bg: "#facc15" });
s.text3d("SIAP MULAI BELAJAR?", 360, 480, { size: 44, color: "#ffffff" });
s.group({ x: 360, y: 600, scale: s.pop(0.3, 0.45) }, () => {
  s.rect(-235, -62, 470, 124, { r: 62, fill: "#38bdf8", stroke: "#ffffff", width: 6 });
  s.text3d("DAFTAR SEKARANG", 0, 4, { size: 40, color: "#0b2c5e" });
});`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Batch baru kelas intensif resmi dibuka! Sisa 12 kursi saja untuk mentoring langsung & portofolio siap jual.',
        hashtags: '#kelasonline #bootcamp #belajarskill #edukasi #birumotion',
      },
      instagram: {
        caption: 'Roadmap 4 minggu terarah dari nol sampai siap terima klien pertama. Daftar lewat link bio sebelum kuota penuh!',
        hashtags: '#kursusonline #webinar #upgradediri #birumotion',
      },
      shorts: {
        caption: 'Pendaftaran kelas intensif tinggal 12 kursi lagi!',
        hashtags: '#shorts #edukasi #kelas #birumotion',
      },
      youtube: {
        caption: 'Info Kelas Online & Mentoring Praktis: 3 tahap kurikulum dari fondasi hingga portofolio siap jual.',
        hashtags: '#kelasonline #edukasi #karier #birumotion',
      },
      facebook: {
        caption: 'Ingin menguasai skill digital secara terstruktur? Amankan kursi Batch terbaru kami minggu ini!',
        hashtags: '#pelatihan #kelasonline #birumotion',
      },
    },
  },
  {
    id: 'tpl-saas-produk',
    name: 'Peluncuran Aplikasi & Produk Digital',
    category: 'Teknologi & SaaS',
    tagline: 'Mockup UI/App interaktif, progress ring performa 99.8%, kursor klik & CTA trial.',
    badge: 'SaaS Launch',
    styleId: 'ui-website',
    genre: 'facts',
    aspectRatio: '16:9',
    bgmId: 'tech-pulse',
    subtitleStyle: 'kotak-gelap',
    subtitleFont: 'Space Grotesk',
    thumbnailTemplate: 'kaca-buram',
    thumbnailHeadline: 'OTOMATISASI KERJA 10X LEBIH CEPAT',
    accentColor: '#2563eb',
    secondaryColor: '#38bdf8',
    lightColor: '#ffffff',
    darkColor: '#0f172a',
    bgSpec: {
      paper: { top: '#eff6ff', bottom: '#dbeafe', pattern: 'dots' },
      dusk: { top: '#0f172a', bottom: '#1e3a8a', pattern: 'grid' },
      night: { top: '#020617', bottom: '#0f172a', pattern: 'bigGrid' },
    },
    ctaNotes: 'Coba gratis 14 hari tanpa kartu kredit langsung dari dashboard kami.',
    scenes: [
      {
        duration: 4.1,
        narration: 'Masih menghabiskan berjam-jam tiap minggu untuk pekerjaan laporan manual?',
        visualNote: 'Window aplikasi modern muncul dengan ikon jam & bar progres otomatis.',
        highlightWord: 'manual',
        camera: 'zoom-in',
        visualType: 'ui-card',
        metricBadge: 'WORKFLOW 2.0',
        satsetTheme: 'paper',
        code: `
s.sfx("pop", 0.15, 0.6);
s.bentoCard(95, 290, 530, 440, { r: 30, fill: "#ffffff", stroke: "#bfdbfe", shadow: true, accentTop: "#2563eb" });
s.circle(145, 338, 10, { fill: "#ef4444" });
s.circle(175, 338, 10, { fill: "#facc15" });
s.circle(205, 338, 10, { fill: "#22c55e" });
s.line(95, 372, 625, 372, { stroke: "#e2e8f0", width: 3 });
s.icon("bolt", 360, 470, { size: 92, color: "#2563eb", bg: "#dbeafe" });
s.text3d("OTOMATISASI CERDAS", 360, 580, { size: 38, color: "#0f172a", maxWidth: 460 });
s.rect(175, 640, 370, 22, { r: 11, fill: "#e2e8f0" });
s.rect(175, 640, 370 * s.at(0.4, 1.3), 22, { r: 11, fill: "#2563eb" });`,
      },
      {
        duration: 4.3,
        narration: 'Satu platform otomatis merangkum data, mengirim notifikasi, dan mencapai efisiensi sembilan puluh delapan persen.',
        visualNote: 'Progress ring 98% besar di tengah kartu kaca gelap bercahaya.',
        highlightWord: '98%',
        camera: 'orbit',
        visualType: 'stat-chart',
        metricBadge: '98% EFISIEN',
        satsetTheme: 'night',
        code: `
s.sfx("ding", 0.6, 0.8);
s.particles(18, { color: "#38bdf8", alpha: 0.35, speed: 0.9 });
s.progressRing(98 * s.at(0.15, 1.4), 360, 470, 155, { stroke: "#38bdf8", track: "rgba(148,163,184,0.22)", width: 26, label: "98%", color: "#ffffff" });
s.badge("EFISIENSI WAKTU TIM", 360, 700, { fill: "#2563eb", color: "#ffffff", size: 26, icon: "sparkles", alpha: s.at(0.5, 0.35) });`,
      },
      {
        duration: 4.0,
        narration: 'Aktifkan uji coba gratis hari ini tanpa perlu kartu kredit.',
        visualNote: 'Tombol COBA GRATIS biru cerah dengan kursor mengeklik otomatis.',
        highlightWord: 'uji coba gratis',
        camera: 'zoom-in',
        visualType: 'ui-card',
        metricBadge: 'FREE TRIAL',
        satsetTheme: 'dusk',
        code: `
s.sfx("click", 0.95, 0.8);
s.sfx("tada", 1.35, 0.8);
s.icon("play", 360, 345, { size: 96, color: "#0f172a", bg: "#38bdf8" });
s.text3d("MULAI TANPA RISIKO", 360, 465, { size: 46, color: "#ffffff" });
const pr = s.t > 0.9 && s.t < 1.15 ? 0.92 : 1;
s.group({ x: 360, y: 595, scale: s.pop(0.25, 0.4) * pr }, () => {
  s.rect(-230, -64, 460, 128, { r: 64, fill: "#38bdf8" });
  s.text3d("COBA GRATIS 14 HARI", 0, 4, { size: 36, color: "#0f172a" });
});`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Hemat waktu tim hingga 98% dengan workflow otomatis dalam satu dashboard modern. Coba gratis hari ini!',
        hashtags: '#saas #produktivitas #teknologi #startup #birumotion',
      },
      instagram: {
        caption: 'Tinggalkan laporan manual. Satu platform cerdas untuk merangkum data & notifikasi otomatis.',
        hashtags: '#aplikasibisnis #saasindonesia #kerjacerdas #birumotion',
      },
      shorts: {
        caption: 'Demo singkat otomatisasi kerja 10x lebih cepat!',
        hashtags: '#shorts #tech #saas #birumotion',
      },
      youtube: {
        caption: 'Product Launch Showcase — Otomatisasi workflow bisnis dalam satu aplikasi modern dengan efisiensi hingga 98%.',
        hashtags: '#saas #launchvideo #teknologi #birumotion',
      },
      facebook: {
        caption: 'Upgrade cara kerja tim Anda hari ini dengan uji coba gratis 14 hari tanpa kartu kredit.',
        hashtags: '#aplikasi #bisnisdigital #birumotion',
      },
    },
  },
  {
    id: 'tpl-fakta-dokumenter',
    name: 'Fakta Sains & Micro-Dokumenter',
    category: 'Konten Kreator',
    tagline: 'Gaya jurnalistik Vox dengan peta grid, stabilo kuning, timeline & data riil.',
    badge: 'Viral Edukasi',
    styleId: 'vox-doc',
    genre: 'facts',
    aspectRatio: '9:16',
    bgmId: 'lofi-focus',
    subtitleStyle: 'kartu-selotip',
    subtitleFont: 'Barlow Condensed',
    thumbnailTemplate: 'koran',
    thumbnailHeadline: 'FAKTA YANG JARANG DIKETAHUI',
    accentColor: '#eab308',
    secondaryColor: '#1d4ed8',
    lightColor: '#f7f4ec',
    darkColor: '#111827',
    bgSpec: {
      paper: { top: '#f7f4ec', bottom: '#ebe5d5', pattern: 'grid' },
      dusk: { top: '#1e293b', bottom: '#0f172a', pattern: 'dots' },
      night: { top: '#111827', bottom: '#1f2937', pattern: 'bigGrid' },
    },
    ctaNotes: 'Simpan fakta ini dan ikuti akun untuk edisi micro-dokumenter setiap hari!',
    scenes: [
      {
        duration: 4.1,
        narration: 'Tahukah kamu otak manusia memproses informasi visual enam puluh ribu kali lebih cepat dari teks?',
        visualNote: 'Header kuning editorial Vox + ikon otak & angka 60.000x besar.',
        highlightWord: '60.000 kali',
        camera: 'zoom-in',
        visualType: 'stat-chart',
        metricBadge: '60.000×',
        satsetTheme: 'paper',
        code: `
s.sfx("pop", 0.2, 0.65);
s.sfx("ding", 1.0, 0.75);
s.rect(0, 0, 720, 26, { fill: "#eab308" });
s.badge("FAKTA SAINS VISUAL", 360, 260, { fill: "#111827", color: "#facc15", size: 24, icon: "brain", alpha: s.at(0.1, 0.35) });
s.icon("brain", 360, 415, { size: 108, color: "#1d4ed8", bg: "#fef08a" });
const num = Math.round(60 * s.at(0.2, 1.1));
s.text3d(num + ".000×", 360, 560, { size: 96, color: "#111827" });
s.rect(130, 625, 460 * s.at(0.5, 0.5), 18, { r: 6, fill: "#eab308" });
s.text3d("LEBIH CEPAT DARI TEKS BIASA", 360, 680, { size: 28, color: "#1d4ed8" });`,
      },
      {
        duration: 4.3,
        narration: 'Riset retensi menunjukkan penonton mengingat delapan puluh persen pesan saat disertai grafis bergerak.',
        visualNote: 'Grafik perbandingan teks polos vs video motion graphics.',
        highlightWord: 'delapan puluh persen',
        camera: 'pan-right',
        visualType: 'stat-chart',
        metricBadge: '80% RETENSI',
        satsetTheme: 'paper',
        code: `
s.sfx("tick", 0.3, 0.65);
s.sfx("ding", 1.2, 0.75);
s.rect(0, 0, 720, 26, { fill: "#eab308" });
s.bentoCard(70, 305, 580, 430, { r: 22, fill: "#ffffff", stroke: "#111827", shadow: true });
s.text3d("TINGKAT INGATAN AUDIENS", 360, 370, { size: 32, color: "#111827" });
s.barChart([0.2, 0.45, 0.8], ["Teks", "Audio", "Motion"], 120, 425, 480, 250, { accent: "#1d4ed8", secondary: "#cbd5e1", textColor: "#111827", progress: s.at(0.25, 1.2) });`,
      },
      {
        duration: 4.0,
        narration: 'Itulah sebabnya kreator edukasi modern beralih ke cerita visual yang padat dan hidup.',
        visualNote: 'Kartu kesimpulan editorial dengan ikon globe & ajakan follow.',
        highlightWord: 'cerita visual',
        camera: 'zoom-out',
        visualType: 'quote-card',
        metricBadge: 'SIMPAN',
        satsetTheme: 'night',
        code: `
s.sfx("tada", 0.4, 0.8);
s.rect(0, 0, 720, 26, { fill: "#eab308" });
s.icon("globe", 360, 385, { size: 100, color: "#111827", bg: "#eab308" });
s.text3d("VISUAL = RETENSI", 360, 520, { size: 58, color: "#ffffff" });
s.badge("SIMPAN & FOLLOW UNTUK FAKTA BARU", 360, 645, { fill: "#eab308", color: "#111827", size: 22, icon: "bookmark", alpha: s.at(0.45, 0.35) });`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Kenapa video motion graphics jauh lebih mudah diingat daripada tulisan biasa? Simak fakta sainsnya!',
        hashtags: '#faktaunik #sains #edukasi #dokumenter #birumotion',
      },
      instagram: {
        caption: '60.000x lebih cepat diproses otak! Simpan postingan ini buat referensi konten edukasimu.',
        hashtags: '#faktaedukasi #visualstorytelling #reels #birumotion',
      },
      shorts: {
        caption: 'Fakta mengejutkan cara otak mengingat informasi visual!',
        hashtags: '#shorts #fakta #sains #birumotion',
      },
      youtube: {
        caption: 'Micro-Dokumenter: Mengapa Otak Manusia Memproses Visual 60.000× Lebih Cepat dari Teks.',
        hashtags: '#edukasi #faktaunik #dokumenter #birumotion',
      },
      facebook: {
        caption: 'Fakta singkat hari ini: rahasia retensi pesan dengan visual bergerak.',
        hashtags: '#fakta #edukasi #birumotion',
      },
    },
  },
  {
    id: 'tpl-motivasi-kinetik',
    name: 'Motivasi & Muhasabah Tipografi Kinetik',
    category: 'Storytelling & Dakwah',
    tagline: 'Tipografi raksasa full-screen tanpa kotak kaku, ritme emosional & kutipan hangat.',
    badge: 'Favorit Kreator',
    styleId: 'lentera-kajian',
    genre: 'motivation',
    aspectRatio: '9:16',
    bgmId: 'acoustic-warm',
    subtitleStyle: 'karaoke-redup',
    subtitleFont: 'Playfair Display',
    thumbnailTemplate: 'dokumenter',
    thumbnailHeadline: 'TENANG, SEMUA ADA WAKTUNYA',
    accentColor: '#fbbf24',
    secondaryColor: '#38bdf8',
    lightColor: '#fefce8',
    darkColor: '#0c162d',
    bgSpec: {
      paper: { top: '#0c162d', bottom: '#172554', pattern: 'dots' },
      dusk: { top: '#111827', bottom: '#1e3a8a', pattern: 'dots' },
      night: { top: '#020617', bottom: '#0f172a', pattern: 'dots' },
    },
    ctaNotes: 'Simpan pengingat ini saat hati terasa berat, dan bagikan ke sahabat yang membutuhkannya.',
    scenes: [
      {
        duration: 4.3,
        narration: 'Terkadang bukan langkahmu yang lambat, hanya waktunya saja yang sedang disiapkan.',
        visualNote: 'Tipografi kinetik full-screen emas-putih dengan partikel cahaya hangat.',
        highlightWord: 'waktunya',
        camera: 'zoom-in',
        visualType: 'kinetic-hero',
        metricBadge: 'PENGINGAT',
        satsetTheme: 'night',
        code: `
s.sfx("whoosh", 0.05, 0.4);
s.particles(24, { color: "#fde68a", alpha: 0.42, speed: 0.45 });
s.glow(360, 440, 260, "rgba(251,191,36,0.22)");
s.text3d("BUKAN LAMBAT,", 360, 395, { size: 68, color: "#e2e8f0", alpha: s.at(0.1, 0.45) });
s.text3d("TAPI SEDANG", 360, 485, { size: 60, color: "#93c5fd", alpha: s.at(0.55, 0.45) });
s.text3d("DISIAPKAN.", 360, 585, { size: 80, color: "#fbbf24", depth: 4, alpha: s.at(1.05, 0.5) });
s.rect(210, 650, 300 * s.at(1.3, 0.5), 6, { r: 3, fill: "#fbbf24" });`,
      },
      {
        duration: 4.4,
        narration: 'Tetap jaga niat baik dan lakukan satu kebaikan kecil setiap hari.',
        visualNote: 'Ikon lentera/bintang lembut & tipografi penuh ketenangan.',
        highlightWord: 'kebaikan kecil',
        camera: 'handheld',
        visualType: 'icon-spotlight',
        metricBadge: 'KONSISTEN',
        satsetTheme: 'dusk',
        code: `
s.sfx("ding", 0.4, 0.55);
s.particles(20, { color: "#fef08a", alpha: 0.35, speed: 0.4 });
s.glow(360, 420, 240, "rgba(56,189,248,0.2)");
s.icon("sparkles", 360, 395 + s.wave(1.8, 6), { size: 108, color: "#0f172a", bg: "#fbbf24" });
s.text3d("SATU LANGKAH", 360, 540, { size: 60, color: "#ffffff", alpha: s.at(0.3, 0.45) });
s.text3d("SETIAP HARI", 360, 620, { size: 54, color: "#7dd3fc", alpha: s.at(0.7, 0.45) });`,
      },
      {
        duration: 4.2,
        narration: 'Bagikan pengingat hangat ini kepada seseorang yang sedang berjuang hari ini.',
        visualNote: 'Kartu kutipan hangat dengan tombol Simpan & Bagikan.',
        highlightWord: 'Bagikan',
        camera: 'zoom-out',
        visualType: 'quote-card',
        metricBadge: 'BAGIKAN',
        satsetTheme: 'night',
        code: `
s.sfx("tada", 0.35, 0.6);
s.particles(22, { color: "#fbbf24", alpha: 0.4, speed: 0.5 });
s.icon("heart", 360, 395, { size: 96, color: "#ffffff", bg: "#f43f5e" });
s.text3d("TENANG & PERCAYA", 360, 520, { size: 52, color: "#fef3c7", maxWidth: 600 });
s.badge("SIMPAN & BAGIKAN", 360, 635, { fill: "#fbbf24", color: "#0f172a", size: 26, icon: "sparkles", alpha: s.at(0.5, 0.4) });`,
      },
    ],
    socialCopy: {
      tiktok: {
        caption: 'Pengingat singkat buat kamu yang hari ini merasa lelah: bukan langkahmu yang lambat, tapi waktunya sedang disiapkan.',
        hashtags: '#motivasi #pengingatdiri #muhasabah #quotes #birumotion',
      },
      instagram: {
        caption: 'Simpan pengingat ini dan kirimkan ke sahabatmu yang sedang butuh kekuatan hari ini.',
        hashtags: '#quotesindonesia #selfreminder #inspirasi #birumotion',
      },
      shorts: {
        caption: 'Tenang, semua ada waktunya. Pengingat singkat hari ini.',
        hashtags: '#shorts #motivasi #inspirasi #birumotion',
      },
      youtube: {
        caption: 'Pengingat Tenang — Mengapa konsistensi kecil setiap hari jauh lebih berarti daripada tergesa-gesa.',
        hashtags: '#motivasi #muhasabah #birumotion',
      },
      facebook: {
        caption: 'Semoga pesan singkat ini membawa ketenangan untuk langkahmu hari ini.',
        hashtags: '#motivasi #renungan #birumotion',
      },
    },
  },
  {
    id: 'tpl-reel-viral-3d',
    name: 'Hook Viral 3D Storytelling',
    category: 'Konten Kreator',
    tagline: 'Gaya 3D & viral ceria untuk fakta unik, edukasi Gen-Z, dan konten gaming.',
    badge: 'Tren 3D',
    styleId: 'roblox-3d',
    genre: 'story',
    aspectRatio: '9:16',
    bgmId: 'epic-drive',
    subtitleStyle: 'pop-tebal',
    subtitleFont: 'Fredoka',
    thumbnailTemplate: 'stiker',
    thumbnailHeadline: '3 TRIK VIRAL BIKIN BETAH NONTON',
    accentColor: '#facc15',
    secondaryColor: '#38bdf8',
    lightColor: '#ffffff',
    darkColor: '#0f172a',
    bgSpec: {
      paper: { top: '#0284c7', bottom: '#0369a1', pattern: 'dots' },
      dusk: { top: '#1d4ed8', bottom: '#0f172a', pattern: 'bigGrid' },
      night: { top: '#0f172a', bottom: '#1e1b4b', pattern: 'dots' },
    },
    ctaNotes: 'Komen angka favoritmu dan follow buat tips konten viral berikutnya!',
    scenes: [
      {
        duration: 4.0,
        narration: 'Tiga detik pertama menentukan apakah videomu ditonton habis atau langsung di-scroll!',
        visualNote: 'Badge hook 3 detik besar di area atas agar avatar 3D & panggung tetap jelas.',
        highlightWord: '3 detik',
        camera: 'crash',
        visualType: 'chapter-title',
        metricBadge: '3 DETIK',
        code: '',
      },
      {
        duration: 4.2,
        narration: 'Gunakan pertanyaan tajam, gerakan visual cepat, dan subtitle besar yang mudah dibaca.',
        visualNote: 'Checklist 3 aturan hook viral dengan karakter 3D aktif di latar.',
        highlightWord: 'subtitle besar',
        camera: 'zoom-in',
        visualType: 'checklist',
        metricBadge: '3 ATURAN',
        code: '',
      },
      {
        duration: 4.0,
        narration: 'Coba terapkan di video besok dan lihat lonjakan penontonmu!',
        visualNote: 'Kartu statistik peningkatan retensi di atas karakter 3D.',
        highlightWord: 'lonjakan',
        camera: 'zoom-out',
        visualType: 'stat-chart',
        metricBadge: '+300%',
        code: '',
      },
    ],
    socialCopy: {
      tiktok: {
        caption: '3 detik pertama adalah segalanya! Gunakan 3 trik ini supaya penonton betah sampai akhir video.',
        hashtags: '#kontenkreator #tipsviral #fyp #birumotion #3d',
      },
      instagram: {
        caption: 'Mau reels makin banyak yang nonton habis? Mulai dari hook 3 detik pertama yang kuat!',
        hashtags: '#tipsreels #kreator #videopendek #birumotion',
      },
      shorts: {
        caption: 'Rahasia 3 detik pertama bikin video susah di-skip!',
        hashtags: '#shorts #kreator #birumotion',
      },
      youtube: {
        caption: '3 Trik Storytelling Video Pendek: Cara membuat hook 3 detik yang memikat penonton.',
        hashtags: '#contentcreator #editingtips #birumotion',
      },
      facebook: {
        caption: 'Tips singkat untuk kreator pemula agar video pendek lebih menarik sejak detik pertama.',
        hashtags: '#kreator #tipsvideo #birumotion',
      },
    },
  },
];

export function instantiateCommercialTemplate(
  tpl: CommercialTemplateDefinition,
  globalLogo: string | null = null
): Project {
  const base = createStarterProject(tpl.name);
  const now = getDatabaseTimestamp();
  const scenes: SceneItem[] = tpl.scenes.map((s) => ({
    id: uid('sc'),
    duration: s.duration,
    narration: s.narration,
    visualNote: s.visualNote,
    highlightWord: s.highlightWord,
    camera: s.camera,
    photoId: null,
    themeOverride: 'auto',
    visualType: s.visualType,
    metricBadge: s.metricBadge,
    animated: true,
    satsetTheme: s.satsetTheme,
    code: s.code.trim() ? s.code.trim() : undefined,
  }));
  const totalDur = scenes.reduce((sum, s) => sum + s.duration, 0);

  return {
    ...base,
    id: uid('proj'),
    title: tpl.name,
    createdAt: now,
    updatedAt: now,
    updatedTs: Date.now(),
    activeStep: 4,
    startMode: tpl.category === 'UMKM & Produk' || tpl.category === 'Affiliate & E-Commerce' ? 'promo' : 'topic',
    genre: tpl.genre,
    topicInput: tpl.name,
    rawNarrative: scenes.map((s) => s.narration).join('\n\n'),
    ctaNotes: tpl.ctaNotes,
    styleId: tpl.styleId,
    aspectRatio: tpl.aspectRatio,
    targetDurationSec: Math.round(totalDur),
    customSceneCount: scenes.length,
    bgSpec: tpl.scenes.some((s) => s.code.trim()) ? tpl.bgSpec : undefined,
    brandColor: {
      enabled: true,
      presetId: 'custom',
      primary: tpl.accentColor,
      secondary: tpl.secondaryColor,
      accent: tpl.accentColor,
    },
    scenes,
    audio: {
      ...base.audio,
      audioDataUrl: null,
      audioFileName: '',
      audioDuration: totalDur,
      bgmDataUrl: null,
      bgmFileName: '',
      bgmVolume: 30,
      builtInBgmId: tpl.bgmId,
      bgmAutoDuck: true,
      synced: true,
      sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)),
    },
    subtitle: {
      ...base.subtitle,
      styleId: tpl.subtitleStyle,
      font: tpl.subtitleFont,
      posY: 74,
    },
    watermark: {
      ...base.watermark,
      logoDataUrl: globalLogo,
    },
    thumbnail: {
      ...base.thumbnail,
      enabled: true,
      templateId: tpl.thumbnailTemplate,
      headlineOverride: tpl.thumbnailHeadline,
      paletteMode: 'custom',
      accentColor: tpl.accentColor,
      lightColor: tpl.lightColor,
      darkColor: tpl.darkColor,
    },
    socialCopy: { ...tpl.socialCopy },
  };
}
