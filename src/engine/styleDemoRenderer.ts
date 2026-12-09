import type { StyleDefinition } from '../data/types';
import { renderStyleDemoFrame } from './canvasRenderer';
import { drawSatsetBgSpec, runSatsetSceneCode, type SatsetSfxCallback } from './satsetCodeRunner';

export const DEMO_SLIDE_DURATION = 3.5; // seconds per slide (4 slides = 14 seconds total loop)
export const DEMO_SLIDE_COUNT = 4;
export const DEMO_TOTAL_DURATION = DEMO_SLIDE_DURATION * DEMO_SLIDE_COUNT;

interface DemoSlideSpec {
  caption: string;
  highlight?: string;
  bg?: { top: string; bottom: string; pattern?: string };
  code?: string;
}

/**
 * Bespoke 4-slide SatsetMotion-faithful live procedural demos (`s.*` DSL)
 * for signature iconic styles so users see authentic multi-second motion previews!
 */
const BESPOKE_STYLE_DEMOS: Record<string, DemoSlideSpec[]> = {
  'promo-heboh': [
    {
      caption: 'Diskon lima puluh persen!',
      highlight: 'persen!',
      bg: { top: '#c2590a', bottom: '#9a3412', pattern: 'bigGrid' },
      code: `
s.sfx("boom", 0.15, 0.8);
s.sfx("ding", 1.2, 0.7);
const bk = s.pop(0.1, 0.5);
const bd = s.at(0.35, 0.45);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  if (bd > 0) s.line(360 + Math.cos(a) * 235, 560 + Math.sin(a) * 235, 360 + Math.cos(a) * (235 + 65 * bd), 560 + Math.sin(a) * (235 + 65 * bd), { stroke: "#0d0d0d", width: 10 });
}
s.group({ x: 360, y: 560, scale: bk * (1 + 0.03 * s.wave(3.5, 1)), rotate: s.t * 0.35 }, () => {
  s.shape(s.shapes.star(16, 225, 182), { fill: "#a3e635", stroke: "none" });
});
if (bk > 0) {
  s.text3d("50%", 360, 535, { size: 146, depth: 0, color: "#0d0d0d", alpha: Math.min(1, bk) });
  s.text3d("DISKON", 360, 648, { size: 58, depth: 0, color: "#0d0d0d", alpha: Math.min(1, bk) });
}
s.glow(360, 560, 260, "rgba(255,255,255,0.14)");`,
    },
    {
      caption: 'Kelas desain buka lagi hari ini!',
      highlight: 'buka',
      bg: { top: '#2341ff', bottom: '#1830d8', pattern: 'bigGrid' },
      code: `
s.sfx("impact", 0.15, 0.8);
s.sfx("impact", 0.55, 0.8);
s.sfx("whip", 1.2, 0.7);
const k1 = s.ease.out(s.clamp((s.t - 0.1) / 0.22, 0, 1));
s.group({ x: 360, y: 420, rotate: -0.07, scale: 1.45 - 0.45 * k1, alpha: Math.min(1, k1 * 2) }, () => {
  s.rect(-285, -62, 570, 124, { fill: "#0d0d0d", stroke: "none" });
  s.text3d("KELAS DESAIN", 0, 8, { size: 70, color: "#ffffff" });
});
const k2 = s.ease.out(s.clamp((s.t - 0.48) / 0.22, 0, 1));
s.group({ x: 360, y: 565, rotate: 0.05, scale: 1.45 - 0.45 * k2, alpha: Math.min(1, k2 * 2) }, () => {
  s.rect(-275, -62, 550, 124, { fill: "#ff7a00", stroke: "none" });
  s.text3d("BUKA LAGI!", 0, 8, { size: 72, color: "#0d0d0d" });
});
const d = s.at(1.05, 0.5);
s.polyline([[170, 830], [235, 755], [275, 795], [370, 680]], { stroke: "#ffffff", width: 12, draw: d });
if (d >= 0.95) s.shape([[390, 656], [344, 670], [376, 704]], { fill: "#ffffff", stroke: "none" });`,
    },
    {
      caption: 'Kuota tersisa tinggal tujuh kursi!',
      highlight: 'tujuh',
      bg: { top: '#141414', bottom: '#0a0a0a', pattern: 'halftone' },
      code: `
s.sfx("tick", 0.3, 0.7);
s.sfx("tick", 0.8, 0.7);
s.sfx("ding", 1.5, 0.8);
const fl = s.pop(0.15, 0.45);
const cnt = Math.max(7, 15 - Math.floor(s.clamp((s.t - 0.2) / 1.2, 0, 1) * 8));
s.group({ x: 360, y: 500, rotate: -0.04, scale: fl }, () => {
  s.rect(-200, -145, 400, 290, { r: 24, fill: "#1f3cff", stroke: "#b8ff3c", width: 8 });
  s.line(-200, 0, 200, 0, { stroke: "#b8ff3c", width: 4 });
  s.text3d(String(cnt), 0, 16, { size: 170, color: cnt === 7 ? "#b8ff3c" : "#ffffff" });
});
const pill = s.pop(0.85, 0.4);
s.group({ x: 360, y: 745 + s.wave(3, 6), scale: pill, rotate: 0.04 }, () => {
  s.rect(-225, -46, 450, 92, { r: 46, fill: "#ff7a00", stroke: "#ffffff", width: 7 });
  s.text3d("TINGGAL 7 SLOT", 0, 8, { size: 46, color: "#0d0d0d" });
});`,
    },
    {
      caption: 'Daftar sekarang sebelum ditutup!',
      highlight: 'sekarang',
      bg: { top: '#2341ff', bottom: '#1830d8', pattern: 'stripes' },
      code: `
s.sfx("click", 1.1, 0.8);
s.sfx("tada", 1.6, 0.8);
const btn = s.pop(0.2, 0.45);
const press = s.t > 1.1 && s.t < 1.32 ? 0.9 : 1;
s.group({ x: 360, y: 540, scale: btn * press }, () => {
  s.rect(-250, -76, 500, 152, { r: 76, fill: "#b8ff3c", stroke: "#0d0d0d", width: 10 });
  s.text3d("DAFTAR SEKARANG", 0, 8, { size: 46, color: "#0d0d0d" });
});
const cm = s.ease.inOut(s.clamp((s.t - 0.5) / 0.6, 0, 1));
s.group({ x: 610 - 210 * cm, y: 770 - 180 * cm, rotate: -0.35, scale: press }, () => {
  s.shape([[0, 0], [0, 74], [20, 56], [34, 88], [48, 80], [34, 52], [60, 52]], { fill: "#ffffff", stroke: "#0d0d0d", width: 6 });
});
const rp = s.at(1.12, 0.45);
if (rp > 0 && rp < 1) s.circle(400, 590, 30 + 95 * rp, { stroke: "#ffffff", width: 8, alpha: 1 - rp });`,
    },
  ],

  'ui-website': [
    {
      caption: 'Jangan cuma disimpan, klik mulai!',
      highlight: 'mulai!',
      bg: { top: '#eef6ff', bottom: '#dbeafe', pattern: 'dots' },
      code: `
s.sfx("pop", 0.2, 0.7);
s.sfx("click", 1.4, 0.8);
const card = s.pop(0.1, 0.45);
const pressed = s.t > 1.4 && s.t < 1.65 ? 0.93 : 1;
s.group({ x: 360, y: 530, scale: card }, () => {
  s.rect(-270, -210, 540, 420, { r: 28, fill: "#ffffff", stroke: "#cbd5e1", width: 4 });
  s.circle(-225, -172, 10, { fill: "#ef4444" });
  s.circle(-195, -172, 10, { fill: "#facc15" });
  s.circle(-165, -172, 10, { fill: "#22c55e" });
  s.line(-270, -140, 270, -140, { stroke: "#e2e8f0", width: 3 });
  s.text3d("Rencana 30 hari", 0, -68, { size: 48, color: "#0f172a" });
  s.group({ x: 0, y: 42, scale: pressed }, () => {
    s.rect(-140, -40, 280, 80, { r: 40, fill: s.t > 1.45 ? "#2563eb" : "#10b981" });
    s.text3d(s.t > 1.45 ? "Aktif ✓" : "Dimulai!", 0, 5, { size: 36, color: "#ffffff" });
  });
  s.rect(-190, 130, 380, 18, { r: 9, fill: "#e2e8f0" });
  s.rect(-190, 130, 380 * s.at(1.45, 0.9), 18, { r: 9, fill: "#2563eb" });
});
const cm = s.ease.inOut(s.clamp((s.t - 0.7) / 0.7, 0, 1));
s.group({ x: 560 - 190 * cm, y: 760 - 180 * cm, scale: pressed }, () => {
  s.shape([[0, 0], [0, 56], [15, 42], [26, 66], [36, 60], [26, 40], [46, 40]], { fill: "#0f172a", stroke: "#ffffff", width: 4 });
});`,
    },
    {
      caption: 'Semua tugas tersusun otomatis rapi.',
      highlight: 'otomatis',
      bg: { top: '#eff6ff', bottom: '#e0f2fe', pattern: 'grid' },
      code: `
s.sfx("tick", 0.35, 0.7);
s.sfx("tick", 0.85, 0.7);
s.sfx("ding", 1.4, 0.7);
const items = ["Riset ide konten", "Tulis 10 scene", "Generate suara AI"];
items.forEach((lbl, i) => {
  const k = s.pop(0.2 + i * 0.45, 0.4);
  const y = 370 + i * 145;
  s.group({ x: 360, y, scale: k }, () => {
    s.rect(-265, -52, 530, 104, { r: 22, fill: "#ffffff", stroke: "#bfdbfe", width: 4 });
    s.circle(-205, 0, 26, { fill: "#2563eb" });
    s.text3d("✓", -205, 4, { size: 30, color: "#ffffff" });
    s.text3d(lbl, 25, 4, { size: 36, color: "#0f172a" });
  });
});`,
    },
    {
      caption: 'Pantau progres naik tiap minggu.',
      highlight: 'naik',
      bg: { top: '#f0f9ff', bottom: '#dbeafe', pattern: 'dots' },
      code: `
s.sfx("pop", 0.25, 0.7);
s.sfx("ding", 1.5, 0.7);
s.rect(80, 320, 560, 440, { r: 28, fill: "#ffffff", stroke: "#bfdbfe", width: 4 });
s.text3d("PROGRES MINGGUAN", 360, 390, { size: 34, color: "#1d4ed8" });
const bars = [0.35, 0.52, 0.74, 0.95];
bars.forEach((v, i) => {
  const k = s.at(0.3 + i * 0.25, 0.6);
  const bh = 240 * v * k;
  const bx = 155 + i * 115;
  s.rect(bx, 690 - bh, 72, bh, { r: 14, fill: i === 3 ? "#2563eb" : "#60a5fa" });
});`,
    },
    {
      caption: 'Satu klik siap ekspor video HD!',
      highlight: 'ekspor',
      bg: { top: '#dbeafe', bottom: '#bfdbfe', pattern: 'grid' },
      code: `
s.sfx("tada", 0.6, 0.8);
const k = s.pop(0.2, 0.5);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.circle(0, 0, 145, { fill: "#2563eb" });
  s.text3d("1080p", 0, -10, { size: 70, color: "#ffffff" });
  s.text3d("SIAP UPLOAD", 0, 56, { size: 28, color: "#bae6fd" });
});`,
    },
  ],

  'isometrik-cerah': [
    {
      caption: 'Bangun kebiasaan sedikit demi sedikit.',
      highlight: 'Bangun',
      bg: { top: '#f3e8ff', bottom: '#e0f2fe', pattern: 'dots' },
      code: `
s.sfx("thud", 0.2, 0.7);
s.sfx("thud", 0.6, 0.7);
s.sfx("thud", 1.0, 0.7);
s.sfx("ding", 1.5, 0.8);
const layers = [
  { w: 185, y: 690, c1: "#3b82f6", c2: "#1d4ed8", t0: 0.1 },
  { w: 145, y: 610, c1: "#10b981", c2: "#047857", t0: 0.45 },
  { w: 105, y: 535, c1: "#f59e0b", c2: "#b45309", t0: 0.8 },
  { w: 68, y: 465, c1: "#f43f5e", c2: "#be123c", t0: 1.15 },
];
layers.forEach((ly) => {
  const k = s.pop(ly.t0, 0.4);
  if (k <= 0) return;
  const dy = (1 - Math.min(1, k)) * -180;
  const dx = ly.w * 0.86, hh = ly.w * 0.44, th = 52;
  s.group({ x: 360, y: ly.y + dy, scale: Math.min(1.08, k) }, () => {
    s.shape([[0, -hh], [dx, 0], [0, hh], [-dx, 0]], { fill: ly.c1, stroke: "#ffffff", width: 3 });
    s.shape([[-dx, 0], [0, hh], [0, hh + th], [-dx, th]], { fill: ly.c2, stroke: "#ffffff", width: 2 });
    s.shape([[dx, 0], [0, hh], [0, hh + th], [dx, th]], { fill: ly.c1, stroke: "#ffffff", width: 2, alpha: 0.85 });
  });
});`,
    },
    {
      caption: 'Setiap langkah kecil menambah fondasi.',
      highlight: 'fondasi.',
      bg: { top: '#ede9fe', bottom: '#dbeafe', pattern: 'dots' },
      code: `
s.sfx("pop", 0.25, 0.7);
const k = s.at(0.15, 0.8);
for (let i = 0; i < 4; i++) {
  const bx = 165 + i * 125;
  const h = (80 + i * 75) * k;
  s.rect(bx - 36, 720 - h, 72, h, { r: 12, fill: i === 3 ? "#2563eb" : "#60a5fa", stroke: "#ffffff", width: 4 });
  s.text3d((i + 1) + "x", bx, 700 - h - 22, { size: 36, color: "#1e3a8a" });
}`,
    },
    {
      caption: 'Konsistensi mengalahkan bakat sesaat.',
      highlight: 'Konsistensi',
      bg: { top: '#e0f2fe', bottom: '#f3e8ff', pattern: 'grid' },
      code: `
s.sfx("ding", 0.5, 0.8);
const k = s.pop(0.2, 0.5);
s.group({ x: 360, y: 520, scale: k, rotate: s.wave(1.5, 0.04) }, () => {
  s.circle(0, 0, 165, { fill: "#ffffff", stroke: "#2563eb", width: 10 });
  s.text3d("30 HARI", 0, -18, { size: 68, color: "#1d4ed8" });
  s.text3d("NON-STOP", 0, 54, { size: 42, color: "#f43f5e" });
});`,
    },
    {
      caption: 'Mulai hari ini, lihat hasilnya bulan depan!',
      highlight: 'hari ini,',
      bg: { top: '#dbeafe', bottom: '#ede9fe', pattern: 'dots' },
      code: `
s.sfx("tada", 0.4, 0.8);
const k = s.pop(0.15, 0.5);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.shape(s.shapes.star(12, 185, 145), { fill: "#2563eb" });
  s.text3d("+37x", 0, 12, { size: 104, color: "#ffffff" });
});`,
    },
  ],

  'layar-pixel': [
    {
      caption: 'Quest baru: bangun jam lima pagi!',
      highlight: 'QUEST',
      bg: { top: '#84cc16', bottom: '#65a30d', pattern: 'grid' },
      code: `
s.sfx("tick", 0.3, 0.7);
s.sfx("ding", 1.1, 0.8);
const shake = s.t > 0.7 ? s.wave(24, 6) : 0;
s.group({ x: 360 + shake, y: 400 }, () => {
  s.rect(-84, -84, 168, 168, { fill: "#1a2e05" });
  s.rect(-68, -68, 136, 136, { fill: "#bef264" });
  s.rect(-10, -52, 20, 56, { fill: "#1a2e05" });
  s.rect(-10, -8, 48, 20, { fill: "#1a2e05" });
  s.rect(-96, -112, 54, 28, { fill: "#1a2e05" });
  s.rect(42, -112, 54, 28, { fill: "#1a2e05" });
});
const box = s.pop(0.3, 0.4);
s.group({ x: 360, y: 690, scale: box }, () => {
  s.rect(-275, -95, 550, 190, { fill: "#ecfccb", stroke: "#1a2e05", width: 12 });
  s.text3d("QUEST BARU!", 0, -28, { size: 42, color: "#1a2e05", font: "Silkscreen" });
  s.text3d("BANGUN JAM 5", 0, 42, { size: 38, color: "#365314", font: "Silkscreen" });
});`,
    },
    {
      caption: 'Kumpulkan XP disiplin setiap hari!',
      highlight: 'XP',
      bg: { top: '#84cc16', bottom: '#65a30d', pattern: 'grid' },
      code: `
s.sfx("pop", 0.3, 0.7);
s.rect(100, 430, 520, 82, { fill: "#ecfccb", stroke: "#1a2e05", width: 10 });
s.rect(114, 444, 492 * s.at(0.25, 1.5), 54, { fill: "#1a2e05" });
s.text3d("XP +100%", 360, 360, { size: 52, color: "#1a2e05", font: "Silkscreen" });
s.text3d("LEVEL UP!", 360, 620, { size: 58, color: "#1a2e05", font: "Silkscreen", alpha: s.at(1.2, 0.3) });`,
    },
    {
      caption: 'Hindari jebakan scroll tanpa henti!',
      highlight: 'scroll',
      bg: { top: '#84cc16', bottom: '#65a30d', pattern: 'grid' },
      code: `
s.sfx("buzzer", 0.5, 0.7);
const k = s.pop(0.2, 0.4);
s.group({ x: 360, y: 500, scale: k }, () => {
  s.rect(-190, -140, 380, 280, { fill: "#1a2e05" });
  s.text3d("BOSS", 0, -35, { size: 70, color: "#bef264", font: "Silkscreen" });
  s.text3d("SCROLL HP", 0, 50, { size: 46, color: "#ecfccb", font: "Silkscreen" });
});`,
    },
    {
      caption: 'Menangkan harimu sekarang juga!',
      highlight: 'Menangkan',
      bg: { top: '#84cc16', bottom: '#65a30d', pattern: 'grid' },
      code: `
s.sfx("tada", 0.35, 0.8);
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 510, scale: k }, () => {
  s.rect(-245, -105, 490, 210, { fill: "#ecfccb", stroke: "#1a2e05", width: 12 });
  s.text3d("YOU WIN!", 0, 12, { size: 68, color: "#1a2e05", font: "Silkscreen" });
});`,
    },
  ],

  'reel-tegas': [
    {
      caption: 'Hari ini, cukup tiga hal saja.',
      highlight: 'tiga',
      bg: { top: '#fafaf9', bottom: '#f5f5f4', pattern: 'none' },
      code: `
s.sfx("impact", 0.15, 0.8);
const slide = s.ease.out(s.clamp(s.t / 0.35, 0, 1));
s.rect(0, 0, 340 * slide, 1280, { fill: "#ef4444" });
const k = s.pop(0.25, 0.4);
s.group({ x: 210, y: 520, scale: k }, () => {
  s.text3d("3", 0, 40, { size: 390, color: "#ffffff", depth: 12 });
});
s.group({ x: 525, y: 475, alpha: s.at(0.55, 0.3) }, () => {
  s.text3d("HAL", 0, 0, { size: 112, color: "#0f172a" });
  s.text3d("SAJA.", 0, 118, { size: 112, color: "#ef4444" });
});`,
    },
    {
      caption: 'Pertama: kerjakan tugas tersulit dulu.',
      highlight: 'tersulit',
      bg: { top: '#fafaf9', bottom: '#f5f5f4', pattern: 'none' },
      code: `
s.sfx("impact", 0.18, 0.8);
s.rect(0, 0, 720, 360 * s.at(0.05, 0.3), { fill: "#0f172a" });
s.text3d("#01", 360, 220, { size: 145, color: "#ef4444" });
s.text3d("FOKUS UTAMA", 360, 560, { size: 78, color: "#0f172a", alpha: s.at(0.35, 0.35) });`,
    },
    {
      caption: 'Kedua: matikan notifikasi selama 45 menit.',
      highlight: '45 menit.',
      bg: { top: '#ef4444', bottom: '#dc2626', pattern: 'none' },
      code: `
s.sfx("click", 0.4, 0.8);
const k = s.pop(0.2, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-260, -110, 520, 220, { r: 28, fill: "#ffffff" });
  s.text3d("45 MENIT", 0, -10, { size: 88, color: "#0f172a" });
  s.text3d("TANPA DISTRAKSI", 0, 62, { size: 36, color: "#ef4444" });
});`,
    },
    {
      caption: 'Simpan video ini biar besok langsung jalan!',
      highlight: 'Simpan',
      bg: { top: '#0f172a', bottom: '#020617', pattern: 'none' },
      code: `
s.sfx("tada", 0.3, 0.8);
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 530, scale: k }, () => {
  s.rect(-260, -85, 520, 170, { fill: "#ef4444" });
  s.text3d("GAS SEKARANG", 0, 14, { size: 64, color: "#ffffff" });
});`,
    },
  ],

  'kaca-aurora': [
    {
      caption: 'Dulu kerjaanmu berantakan di mana-mana.',
      highlight: 'berantakan',
      bg: { top: '#130b2e', bottom: '#1e1b4b', pattern: 'dots' },
      code: `
s.sfx("pop", 0.2, 0.7);
s.sfx("pop", 0.55, 0.7);
s.sfx("pop", 0.9, 0.7);
s.glow(220, 320, 280, "rgba(168,85,247,0.32)");
s.glow(540, 660, 280, "rgba(56,189,248,0.28)");
s.text3d("Dulu berantakan.", 360, 240, { size: 66, color: "#f8fafc", alpha: s.at(0.1, 0.35) });
const cards = [
  ["Catatan HP", 215, 420, -0.07, 0.25],
  ["Pengingat", 505, 470, 0.06, 0.5],
  ["To-do list", 235, 595, -0.05, 0.75],
  ["Chat grup", 495, 650, 0.08, 1.0],
];
cards.forEach(([txt, x, y, rot, t0]) => {
  const k = s.pop(t0, 0.45);
  s.group({ x, y: y + s.wave(2, 6, x), rotate: rot, scale: k }, () => {
    s.rect(-155, -52, 310, 104, { r: 24, fill: "rgba(255,255,255,0.12)", stroke: "rgba(255,255,255,0.32)", width: 3 });
    s.text3d(txt, 0, 6, { size: 34, color: "#ffffff" });
  });
});`,
    },
    {
      caption: 'Sekarang cukup satu ruang kerja cerdas.',
      highlight: 'satu ruang',
      bg: { top: '#0c1636', bottom: '#1e3a8a', pattern: 'dots' },
      code: `
s.sfx("ding", 0.4, 0.8);
s.glow(360, 520, 320, "rgba(56,189,248,0.32)");
const k = s.pop(0.15, 0.5);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-270, -195, 540, 390, { r: 34, fill: "rgba(255,255,255,0.12)", stroke: "rgba(125,211,252,0.5)", width: 4 });
  s.text3d("WORKSPACE", 0, -75, { size: 44, color: "#7dd3fc" });
  s.text3d("100% RAPI", 0, 25, { size: 78, color: "#ffffff" });
  s.rect(-180, 105, 360 * s.at(0.5, 1.1), 16, { r: 8, fill: "#38bdf8" });
});`,
    },
    {
      caption: 'Semua jadwal sinkron otomatis real-time.',
      highlight: 'sinkron',
      bg: { top: '#130b2e', bottom: '#0f285c', pattern: 'dots' },
      code: `
s.sfx("pop", 0.3, 0.7);
const k = s.at(0.2, 0.9);
for (let i = 0; i < 3; i++) {
  s.circle(360, 520, (95 + i * 70) * k, { stroke: "rgba(56,189,248,0.4)", width: 3 });
}
s.circle(360, 520, 64, { fill: "#38bdf8" });
s.text3d("SYNC", 360, 528, { size: 36, color: "#0f172a" });`,
    },
    {
      caption: 'Coba gratis dan rasakan tenangnya!',
      highlight: 'tenangnya!',
      bg: { top: '#0c1636', bottom: '#1e1b4b', pattern: 'dots' },
      code: `
s.sfx("tada", 0.35, 0.8);
s.glow(360, 520, 300, "rgba(167,139,250,0.35)");
const k = s.pop(0.15, 0.5);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-235, -74, 470, 148, { r: 74, fill: "#38bdf8" });
  s.text3d("MULAI GRATIS", 0, 10, { size: 52, color: "#0f172a" });
});`,
    },
  ],

  blueprint: [
    {
      caption: 'Rencanakan matang sebelum membangun.',
      highlight: 'Rencanakan',
      bg: { top: '#0b2c5e', bottom: '#0f3c80', pattern: 'bigGrid' },
      code: `
s.sfx("tick", 0.25, 0.6);
s.sfx("ding", 1.5, 0.7);
const d = s.at(0.1, 1.4);
s.polyline([[160, 690], [160, 460], [360, 310], [560, 460], [560, 690], [160, 690]], { stroke: "#ffffff", width: 6, draw: d });
const d2 = s.at(0.75, 0.9);
s.polyline([[300, 690], [300, 540], [420, 540], [420, 690]], { stroke: "#38bdf8", width: 5, draw: d2 });
s.rect(200, 505, 65, 65, { stroke: "#7dd3fc", width: 4, alpha: d2 });
s.rect(455, 505, 65, 65, { stroke: "#7dd3fc", width: 4, alpha: d2 });
s.text3d("SKALA 1:100", 360, 770, { size: 32, color: "#7dd3fc", alpha: s.at(1.0, 0.4) });`,
    },
    {
      caption: 'Setiap detail terukur dengan presisi tinggi.',
      highlight: 'presisi',
      bg: { top: '#0b2c5e', bottom: '#0f3c80', pattern: 'bigGrid' },
      code: `
s.sfx("pop", 0.3, 0.7);
const k = s.at(0.15, 0.9);
s.circle(360, 520, 175 * k, { stroke: "#38bdf8", width: 5 });
s.circle(360, 520, 115 * k, { stroke: "#ffffff", width: 3 });
s.line(130, 520, 590, 520, { stroke: "rgba(255,255,255,0.45)", width: 2 });
s.line(360, 290, 360, 750, { stroke: "rgba(255,255,255,0.45)", width: 2 });
s.text3d("99.4%", 360, 534, { size: 78, color: "#ffffff" });`,
    },
    {
      caption: 'Ubah konsep rumit jadi alur yang jelas.',
      highlight: 'jelas.',
      bg: { top: '#0b2c5e', bottom: '#0f3c80', pattern: 'bigGrid' },
      code: `
s.sfx("tick", 0.3, 0.7);
s.sfx("tick", 0.9, 0.7);
const nodes = ["IDE", "SISTEM", "HASIL"];
nodes.forEach((n, i) => {
  const k = s.pop(0.15 + i * 0.4, 0.4);
  const y = 350 + i * 175;
  s.group({ x: 360, y, scale: k }, () => {
    s.rect(-190, -48, 380, 96, { r: 12, fill: "rgba(56,189,248,0.16)", stroke: "#ffffff", width: 4 });
    s.text3d((i + 1) + ". " + n, 0, 8, { size: 42, color: "#ffffff" });
  });
});`,
    },
    {
      caption: 'Cetak biru siap dieksekusi tim kamu!',
      highlight: 'dieksekusi',
      bg: { top: '#0b2c5e', bottom: '#0f3c80', pattern: 'bigGrid' },
      code: `
s.sfx("tada", 0.35, 0.8);
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-235, -75, 470, 150, { r: 16, fill: "#38bdf8", stroke: "#ffffff", width: 5 });
  s.text3d("APPROVED ✓", 0, 12, { size: 62, color: "#0b2c5e" });
});`,
    },
  ],

  'papan-kapur': [
    {
      caption: 'Satu persen tiap hari jadi 37 kali lipat!',
      highlight: '37 kali',
      bg: { top: '#16252c', bottom: '#1e333c', pattern: 'halftone' },
      code: `
s.sfx("tick", 0.3, 0.6);
s.sfx("ding", 1.3, 0.8);
s.text3d("1,00³⁶⁵ = 1,0", 360, 415, { size: 62, color: "#cbd5e1", alpha: s.at(0.1, 0.4), font: "Caveat" });
s.text3d("1,01³⁶⁵ = 37,8!", 360, 560, { size: 76, color: "#fde047", alpha: s.at(0.7, 0.45), font: "Caveat" });
const d = s.at(1.1, 0.5);
s.polyline([[150, 635], [360, 615], [570, 632]], { stroke: "#7dd3fc", width: 8, draw: d });`,
    },
    {
      caption: 'Kecil di awal, luar biasa di akhir tahun.',
      highlight: 'luar biasa',
      bg: { top: '#16252c', bottom: '#1e333c', pattern: 'halftone' },
      code: `
s.sfx("pop", 0.3, 0.7);
const d = s.at(0.15, 1.3);
s.polyline([[130, 700], [230, 680], [340, 620], [450, 490], [560, 310]], { stroke: "#fde047", width: 10, draw: d });
s.line(120, 710, 600, 710, { stroke: "#ffffff", width: 5 });
s.line(120, 290, 120, 710, { stroke: "#ffffff", width: 5 });`,
    },
    {
      caption: 'Catat satu target kecil setiap pagi.',
      highlight: 'target kecil',
      bg: { top: '#16252c', bottom: '#1e333c', pattern: 'halftone' },
      code: `
s.sfx("tick", 0.3, 0.7);
const k = s.pop(0.2, 0.45);
s.group({ x: 360, y: 510, scale: k }, () => {
  s.rect(-235, -140, 470, 280, { r: 16, stroke: "#ffffff", width: 6 });
  s.text3d("TARGET HARI INI", 0, -65, { size: 42, color: "#7dd3fc", font: "Caveat" });
  s.text3d("✓ Baca 10 hlm", 0, 18, { size: 54, color: "#ffffff", font: "Caveat" });
  s.text3d("✓ Latihan 15 mnt", 0, 88, { size: 50, color: "#fde047", font: "Caveat" });
});`,
    },
    {
      caption: 'Pelajaran paling mahal: konsisten!',
      highlight: 'konsisten!',
      bg: { top: '#16252c', bottom: '#1e333c', pattern: 'halftone' },
      code: `
s.sfx("tada", 0.3, 0.8);
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.text3d("KONSISTEN", 0, -10, { size: 92, color: "#fde047", font: "Caveat" });
  s.text3d("= MENANG", 0, 78, { size: 74, color: "#ffffff", font: "Caveat" });
});`,
    },
  ],

  'kinetik-hud': [
    {
      caption: 'Semalam kamu tidur jam berapa?',
      highlight: 'jam berapa?',
      bg: { top: '#0b1320', bottom: '#162236', pattern: 'grid' },
      code: `
s.sfx("impact", 0.15, 0.8);
s.sfx("impact", 0.5, 0.8);
s.sfx("impact", 0.9, 0.8);
s.text3d("SEMALAM", 360, 390, { size: 108, color: "#ffffff", alpha: s.at(0.08, 0.25) });
s.text3d("TIDUR", 360, 515, { size: 118, color: "#38bdf8", alpha: s.at(0.42, 0.25) });
s.text3d("JAM BERAPA?", 360, 645, { size: 92, color: "#facc15", alpha: s.at(0.82, 0.25) });`,
    },
    {
      caption: 'Kurang tidur bikin fokus turun 40%.',
      highlight: '40%.',
      bg: { top: '#0b1320', bottom: '#162236', pattern: 'grid' },
      code: `
s.sfx("buzzer", 0.3, 0.7);
const val = Math.round(40 * s.at(0.2, 1.0));
s.text3d("-" + val + "%", 360, 520, { size: 175, color: "#facc15" });
s.text3d("FOKUS HARIAN", 360, 665, { size: 46, color: "#94a3b8" });`,
    },
    {
      caption: 'Atur jam tidur ideal minimal 7 jam.',
      highlight: '7 jam.',
      bg: { top: '#0b1320', bottom: '#162236', pattern: 'grid' },
      code: `
s.sfx("ding", 0.4, 0.8);
s.rect(110, 480, 500, 60, { r: 30, fill: "#1e293b", stroke: "#38bdf8", width: 4 });
s.rect(118, 488, 484 * s.at(0.2, 1.1), 44, { r: 22, fill: "#38bdf8" });
s.text3d("TARGET: 7–8 JAM", 360, 420, { size: 52, color: "#ffffff" });`,
    },
    {
      caption: 'Bangun segar, kerja jadi dua kali cepat!',
      highlight: 'segar,',
      bg: { top: '#0b1320', bottom: '#162236', pattern: 'grid' },
      code: `
s.sfx("tada", 0.35, 0.8);
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.text3d("2X FOKUS", 0, 12, { size: 112, color: "#38bdf8" });
});`,
    },
  ],

  'neon-game': [
    {
      caption: 'Stage satu: mulai belajar coding!',
      highlight: 'STAGE 1',
      bg: { top: '#050b18', bottom: '#0d1b38', pattern: 'grid' },
      code: `
s.sfx("pop", 0.25, 0.7);
s.sfx("ding", 1.1, 0.8);
s.glow(360, 340, 260, "rgba(34,211,238,0.28)");
s.text3d("STAGE 1", 360, 345, { size: 96, color: "#22d3ee", font: "Silkscreen", alpha: s.at(0.1, 0.35) });
s.rect(110, 640, 220, 22, { r: 6, fill: "#22d3ee" });
s.rect(390, 565, 220, 22, { r: 6, fill: "#818cf8" });
const jump = Math.abs(Math.sin(s.t * 4.5)) * 75;
s.rect(185 + s.at(0.4, 1.8) * 260, 590 - jump, 48, 48, { r: 8, fill: "#4ade80", stroke: "#ffffff", width: 4 });`,
    },
    {
      caption: 'Kumpulkan koin skill satu per satu.',
      highlight: 'skill',
      bg: { top: '#050b18', bottom: '#0d1b38', pattern: 'grid' },
      code: `
s.sfx("ding", 0.3, 0.7);
s.sfx("ding", 0.8, 0.7);
for (let i = 0; i < 3; i++) {
  const k = s.pop(0.2 + i * 0.35, 0.4);
  s.group({ x: 180 + i * 180, y: 510 + s.wave(3, 12, i), scale: k }, () => {
    s.circle(0, 0, 56, { fill: "#facc15", stroke: "#ffffff", width: 6 });
    s.text3d("★", 0, 8, { size: 54, color: "#0f172a" });
  });
}`,
    },
    {
      caption: 'Taklukkan bug, naik level lebih cepat!',
      highlight: 'level',
      bg: { top: '#050b18', bottom: '#0d1b38', pattern: 'grid' },
      code: `
s.sfx("impact", 0.3, 0.8);
s.text3d("SCORE", 360, 430, { size: 52, color: "#94a3b8", font: "Silkscreen" });
s.text3d(String(Math.round(9990 * s.at(0.2, 1.3))), 360, 545, { size: 96, color: "#4ade80", font: "Silkscreen" });`,
    },
    {
      caption: 'Siap masuk ke level selanjutnya?',
      highlight: 'selanjutnya?',
      bg: { top: '#050b18', bottom: '#0d1b38', pattern: 'grid' },
      code: `
s.sfx("tada", 0.3, 0.8);
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-250, -78, 500, 156, { r: 20, fill: "#22d3ee" });
  s.text3d("NEXT STAGE ▶", 0, 12, { size: 46, color: "#050b18", font: "Silkscreen" });
});`,
    },
  ],

  'produk-gelap': [
    {
      caption: 'Belajar bahasa, lima menit sehari.',
      highlight: 'lima menit',
      bg: { top: '#140c0b', bottom: '#2d1612', pattern: 'none' },
      code: `
s.sfx("pop", 0.25, 0.7);
s.glow(360, 520, 310, "rgba(251,113,133,0.34)");
const k = s.pop(0.15, 0.5);
s.group({ x: 360, y: 520 + s.wave(1.5, 6), scale: k }, () => {
  s.rect(-155, -270, 310, 540, { r: 44, fill: "#0c0a09", stroke: "#44403c", width: 8 });
  s.rect(-132, -238, 264, 476, { r: 28, fill: "#1c1917" });
  s.rect(-82, -78, 164, 156, { r: 32, fill: "#fb7185" });
  s.text3d("Halo", 0, 12, { size: 54, color: "#ffffff" });
  s.rect(-95, 130, 190, 48, { r: 24, fill: "#f97316" });
  s.text3d("Mulai", 0, 158, { size: 28, color: "#ffffff" });
});`,
    },
    {
      caption: 'Antarmuka gelap bersih, fokus tanpa iklan.',
      highlight: 'fokus',
      bg: { top: '#140c0b', bottom: '#2d1612', pattern: 'none' },
      code: `
s.sfx("ding", 0.35, 0.7);
s.glow(360, 520, 280, "rgba(249,115,22,0.28)");
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-245, -110, 490, 220, { r: 30, fill: "#1c1917", stroke: "#fb7185", width: 4 });
  s.text3d("ZERO DISTRAKSI", 0, -14, { size: 46, color: "#ffffff" });
  s.text3d("Desain Premium 2026", 0, 52, { size: 30, color: "#fb7185" });
});`,
    },
    {
      caption: 'Latihan suara otomatis langsung dinilai AI.',
      highlight: 'AI.',
      bg: { top: '#140c0b', bottom: '#2d1612', pattern: 'none' },
      code: `
s.sfx("pop", 0.3, 0.7);
for (let i = 0; i < 9; i++) {
  const h = 40 + Math.abs(Math.sin(s.t * 6 + i * 0.7)) * 160;
  s.rect(175 + i * 44, 520 - h / 2, 24, h, { r: 12, fill: i % 2 ? "#fb7185" : "#f97316" });
}`,
    },
    {
      caption: 'Unduh sekarang di App Store & Play Store.',
      highlight: 'Unduh',
      bg: { top: '#140c0b', bottom: '#2d1612', pattern: 'none' },
      code: `
s.sfx("tada", 0.3, 0.8);
s.glow(360, 520, 300, "rgba(251,113,133,0.38)");
const k = s.pop(0.15, 0.45);
s.group({ x: 360, y: 520, scale: k }, () => {
  s.rect(-225, -70, 450, 140, { r: 70, fill: "#fb7185" });
  s.text3d("COBA SEKARANG", 0, 10, { size: 48, color: "#ffffff" });
});`,
    },
  ],
};

const DEFAULT_DEMO_SLIDES: { headline: (s: StyleDefinition) => string; caption: (s: StyleDefinition) => string }[] = [
  {
    headline: (st) => st.name.toUpperCase(),
    caption: (st) => `Pratinjau gaya ${st.name} untuk hook 3 detik pertama.`,
  },
  {
    headline: (st) => (st.mode === '3D' ? 'EFEK 3D DINAMIS' : 'VISUAL BERSIH'),
    caption: () => 'Setiap poin narasi tampil otomatis dengan ritme motion halus.',
  },
  {
    headline: () => '3X LEBIH FOKUS',
    caption: () => 'Teks kunci tersorot jelas agar penonton betah sampai akhir.',
  },
  {
    headline: () => 'SIAP EKSPOR HD',
    caption: () => 'Klik Pakai gaya ini untuk menerapkannya ke seluruh scene!',
  },
];

function drawDemoCaptionBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  highlight: string | undefined,
  localTime: number,
  style: StyleDefinition
) {
  const u = Math.min(w, h) / 720;
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  const activeIdx = Math.min(
    words.length - 1,
    Math.floor((localTime / DEMO_SLIDE_DURATION) * words.length)
  );
  const y = h * 0.82;

  ctx.save();
  const fontSize = Math.round(34 * u);
  ctx.font = `800 ${fontSize}px "${style.render.font}", "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';

  const gap = 12 * u;
  const widths = words.map((wd) => ctx.measureText(wd).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);

  // Wrap into 2 lines if wider than 86% of canvas
  const lines: { words: string[]; startIdx: number }[] = [];
  if (totalW > w * 0.86) {
    const mid = Math.ceil(words.length / 2);
    lines.push({ words: words.slice(0, mid), startIdx: 0 });
    lines.push({ words: words.slice(mid), startIdx: mid });
  } else {
    lines.push({ words, startIdx: 0 });
  }

  lines.forEach((ln, li) => {
    const ly = y + (li - (lines.length - 1) / 2) * (fontSize * 1.45);
    const lWidths = ln.words.map((wd) => ctx.measureText(wd).width);
    const lTotal = lWidths.reduce((a, b) => a + b, 0) + gap * (ln.words.length - 1);
    let cx = (w - lTotal) / 2;

    ln.words.forEach((wd, wi) => {
      const globalIdx = ln.startIdx + wi;
      const isActive = globalIdx === activeIdx;
      const isHighlight = Boolean(
        highlight && wd.toLowerCase().includes(highlight.toLowerCase())
      );
      const ww = lWidths[wi];

      if (isActive || isHighlight) {
        ctx.fillStyle = isHighlight ? style.render.accent : '#2563eb';
        const padX = 10 * u;
        const padY = 8 * u;
        const rx = cx - padX;
        const ry = ly - fontSize * 0.58 - padY * 0.3;
        const rw = ww + padX * 2;
        const rh = fontSize * 1.18 + padY * 0.6;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 12 * u);
        ctx.fill();
      }

      ctx.lineWidth = 5 * u;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineJoin = 'round';
      ctx.textAlign = 'left';
      ctx.strokeText(wd, cx, ly);

      ctx.fillStyle =
        isHighlight && !style.render.dark ? '#0f172a' : '#ffffff';
      ctx.fillText(wd, cx, ly);
      cx += ww + gap;
    });
  });

  ctx.restore();
}

/**
 * Renders a multi-scene (4-slide × 3.5s = 14s) interactive demo for any style in StyleGalleryModal.
 * Supports:
 * - Bespoke SatsetMotion `s.*` multi-scene demos for iconic styles
 * - Dynamic 4-slide animated showcase for all 106+ styles (including Roblox 3D, Voxel, Lego, Clay, etc.)
 * - Synchronized `onSfx` trigger callback for procedural Web Audio feedback!
 */
export function renderMultiSlideStyleDemo(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: StyleDefinition,
  totalTimeSec: number,
  options?: { compactCard?: boolean; onSfx?: SatsetSfxCallback }
): { slideIndex: number; localTime: number } {
  const wrapped = ((totalTimeSec % DEMO_TOTAL_DURATION) + DEMO_TOTAL_DURATION) % DEMO_TOTAL_DURATION;
  const slideIndex = Math.min(DEMO_SLIDE_COUNT - 1, Math.floor(wrapped / DEMO_SLIDE_DURATION));
  const localTime = wrapped - slideIndex * DEMO_SLIDE_DURATION;

  const bespoke = BESPOKE_STYLE_DEMOS[style.id];
  if (bespoke && bespoke[slideIndex]) {
    const slide = bespoke[slideIndex];
    ctx.clearRect(0, 0, w, h);
    if (slide.bg) {
      drawSatsetBgSpec(ctx, w, h, slide.bg, wrapped);
    }
    if (slide.code) {
      runSatsetSceneCode(
        ctx,
        w,
        h,
        slide.code,
        localTime,
        DEMO_SLIDE_DURATION,
        style.render.font,
        options?.onSfx
      );
    }
    if (!options?.compactCard) {
      drawDemoCaptionBar(ctx, w, h, slide.caption, slide.highlight, localTime, style);
    }
    return { slideIndex, localTime };
  }

  // Fallback for all other styles (including Roblox 3D, Voxel 3D, Lego 3D, Clay 3D, Hologram 3D, Vox, etc.):
  // Render their full bespoke background + animated slide card + synced caption!
  renderStyleDemoFrame(ctx, w, h, style, wrapped, options?.compactCard);

  if (!options?.compactCard) {
    const def = DEFAULT_DEMO_SLIDES[slideIndex] || DEFAULT_DEMO_SLIDES[0];
    const u = Math.min(w, h) / 720;

    // Animated stage pill per slide so user clearly feels the 4-scene progression!
    if (slideIndex > 0) {
      const pop = Math.min(1, localTime / 0.35);
      const scale = 0.85 + 0.15 * (1 - Math.pow(1 - pop, 3));
      ctx.save();
      ctx.translate(w / 2, h * 0.27);
      ctx.scale(scale, scale);
      const label = def.headline(style);
      ctx.font = `900 ${34 * u}px "${style.render.font}", "Plus Jakarta Sans", sans-serif`;
      const tw = Math.min(w * 0.8, ctx.measureText(label).width + 52 * u);
      ctx.fillStyle = style.render.dark ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = style.render.accent;
      ctx.lineWidth = 3.5 * u;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, -34 * u, tw, 68 * u, 20 * u);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.render.dark ? '#ffffff' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 2 * u);
      ctx.restore();
    }

    drawDemoCaptionBar(
      ctx,
      w,
      h,
      def.caption(style),
      style.name.split(' ')[0],
      localTime,
      style
    );
  }

  return { slideIndex, localTime };
}
