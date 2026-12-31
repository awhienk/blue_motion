import type { BgSpecEntry } from '../data/types';

export interface SatsetSfxCallback {
  (name: string, atSec: number, volume?: number, pitch?: number): void;
}

export interface HarvestedSfxEvent {
  name: string;
  atSec: number;
  volume: number;
}

interface DrawOpts {
  r?: number;
  fill?: string;
  stroke?: string;
  width?: number;
  alpha?: number;
  wobble?: number;
  hatch?: boolean;
  draw?: number;
  close?: boolean;
  size?: number;
  depth?: number;
  color?: string;
  align?: CanvasTextAlign;
  font?: string;
  maxWidth?: number;
  shadow?: boolean;
  accentTop?: string;
  bg?: string;
  icon?: string;
  accent?: string;
  secondary?: string;
  textColor?: string;
  progress?: number;
  track?: string;
  label?: string;
  sender?: string;
  maxW?: number;
  speed?: number;
  scale?: number;
}

interface GroupOpts {
  x?: number;
  y?: number;
  rotate?: number;
  scale?: number;
  sx?: number;
  sy?: number;
  alpha?: number;
}

// Compile cache so 60fps canvas rendering never recompiles JS strings every frame
const compiledCache = new Map<string, (s: unknown) => void>();

function getCompiledRunner(code: string): (s: unknown) => void {
  const existing = compiledCache.get(code);
  if (existing) return existing;
  // eslint-disable-next-line no-new-func
  const fn = new Function('s', `"use strict";\n${code}`) as (s: unknown) => void;
  if (compiledCache.size > 160) {
    const firstKey = compiledCache.keys().next().value;
    if (firstKey) compiledCache.delete(firstKey);
  }
  compiledCache.set(code, fn);
  return fn;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const EASE = {
  linear: (t: number) => clamp(t, 0, 1),
  in: (t: number) => {
    const x = clamp(t, 0, 1);
    return x * x * x;
  },
  out: (t: number) => {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  },
  inOut: (t: number) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
  quad: (t: number) => {
    const x = clamp(t, 0, 1);
    return 1 - (1 - x) * (1 - x);
  },
  cubic: (t: number) => {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  },
  back: (t: number) => {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
  elastic: (t: number) => {
    const x = clamp(t, 0, 1);
    if (x === 0 || x === 1) return x;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
  },
};

function drawRoundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  const rx = w < 0 ? x + w : x;
  const ry = h < 0 ? y + h : y;
  const rw = Math.abs(w);
  const rh = Math.abs(h);
  ctx.beginPath();
  ctx.moveTo(rx + rad, ry);
  ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rad);
  ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rad);
  ctx.arcTo(rx, ry + rh, rx, ry, rad);
  ctx.arcTo(rx, ry, rx + rw, ry, rad);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

export type SemanticIconKey =
  | 'rocket'
  | 'money'
  | 'cart'
  | 'clock'
  | 'chart'
  | 'check'
  | 'shield'
  | 'idea'
  | 'phone'
  | 'star'
  | 'fire'
  | 'heart'
  | 'trophy'
  | 'target'
  | 'bolt'
  | 'sparkles'
  | 'store'
  | 'tag'
  | 'users'
  | 'book'
  | 'camera'
  | 'play'
  | 'lock'
  | 'globe'
  | 'gift'
  | 'megaphone'
  | 'brain'
  | 'wallet'
  | 'coffee'
  | 'warning'
  | 'thumbsup'
  | 'crown';

const ICON_ALIASES: [RegExp, SemanticIconKey][] = [
  [/uang|rupiah|rp\b|harga|gaji|modal|cu[a]?n|untung|profit|biaya|cicilan|bayar/, 'money'],
  [/dompet|tabung|hemat|saldo/, 'wallet'],
  [/diskon|promo|sale|voucher|potongan/, 'tag'],
  [/keranjang|checkout|belanja|order|pesan|beli/, 'cart'],
  [/toko|umkm|warung|outlet|rumah|properti|hunian|bangunan/, 'store'],
  [/kopi|kafe|makan|kuliner|roti|minum|snack|restoran|f&b/, 'coffee'],
  [/roket|tumbuh|melonjak|cepat|launch|rilis|mulai|boost/, 'rocket'],
  [/jam|waktu|menit|detik|hari|jadwal|timer|deadline/, 'clock'],
  [/grafik|data|statistik|persen|%|omzet|leads|roi|angka|riset/, 'chart'],
  [/centang|selesai|berhasil|siap|mudah|tips|langkah|checklist/, 'check'],
  [/aman|garansi|proteksi|lindungi|ceramide|asuransi/, 'shield'],
  [/ide|rahasia|kunci|trik|kreatif|solusi|lampu/, 'idea'],
  [/hp|wa\b|whatsapp|telepon|hubungi|chat|aplikasi|notif|layar/, 'phone'],
  [/bintang|rating|ulasan|favorit|terbaik/, 'star'],
  [/api|viral|panas|trending|semangat|flash/, 'fire'],
  [/hati|cinta|sayang|peduli|kesehatan|sehat|skincare|lembap/, 'heart'],
  [/juara|menang|sukses|prestasi|award|piala/, 'trophy'],
  [/target|fokus|tujuan|strategi|panah|hasil/, 'target'],
  [/petir|energi|kilat|otomatis|power|listrik/, 'bolt'],
  [/kilau|cantik|glow|bersih|baru|ajaib|ai\b|cerah/, 'sparkles'],
  [/orang|tim|klien|pelanggan|audiens|komunitas|keluarga/, 'users'],
  [/buku|kelas|kursus|belajar|edukasi|modul|materi|ilmu/, 'book'],
  [/kamera|foto|video|konten|rekam|shoot/, 'camera'],
  [/putar|mulai|play|nonton|trial/, 'play'],
  [/kunci|privat|eksklusif|terbatas|aman|akses|password/, 'lock'],
  [/dunia|global|internet|online|digital|peta/, 'globe'],
  [/hadiah|bonus|gratis|free|bundel|paket/, 'gift'],
  [/iklan|promosi|umum|pengumuman|marketing|jualan/, 'megaphone'],
  [/otak|mental|mindset|psikologi|sains|berpikir|overthinking/, 'brain'],
  [/awas|bahaya|stop|salah|gagal|peringatan|warning|stagnan/, 'warning'],
  [/setuju|mantap|bagus|rekomendasi|like|jempol/, 'thumbsup'],
  [/raja|premium|vip|eksklusif|elite|mahkota/, 'crown'],
];

export function inferSemanticIconKey(text: string): SemanticIconKey {
  const lower = (text || '').toLowerCase().trim();
  const exact: SemanticIconKey[] = [
    'rocket', 'money', 'cart', 'clock', 'chart', 'check', 'shield', 'idea',
    'phone', 'star', 'fire', 'heart', 'trophy', 'target', 'bolt', 'sparkles',
    'store', 'tag', 'users', 'book', 'camera', 'play', 'lock', 'globe',
    'gift', 'megaphone', 'brain', 'wallet', 'coffee', 'warning', 'thumbsup', 'crown',
  ];
  if (exact.includes(lower as SemanticIconKey)) return lower as SemanticIconKey;
  if (lower === 'bookmark') return 'star';
  for (const [regex, key] of ICON_ALIASES) {
    if (regex.test(lower)) return key;
  }
  return 'sparkles';
}

/**
 * Draws any of 32 crisp Canvas 2D vector icons centered at (x, y).
 */
export function drawSemanticVectorIcon(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  size = 64,
  color = '#2563eb',
  bgColor?: string
) {
  const key = inferSemanticIconKey(name);
  const r = size / 2;

  ctx.save();
  ctx.translate(x, y);

  if (bgColor && bgColor !== 'none') {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const s = r * 0.56;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.068);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (key) {
    case 'check':
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.05);
      ctx.lineTo(-s * 0.22, s * 0.62);
      ctx.lineTo(s * 0.82, -s * 0.58);
      ctx.stroke();
      break;
    case 'bolt':
      ctx.beginPath();
      ctx.moveTo(s * 0.16, -s * 0.95);
      ctx.lineTo(-s * 0.65, s * 0.08);
      ctx.lineTo(-s * 0.04, s * 0.08);
      ctx.lineTo(-s * 0.2, s * 0.95);
      ctx.lineTo(s * 0.65, -s * 0.14);
      ctx.lineTo(s * 0.06, -s * 0.14);
      ctx.closePath();
      ctx.fill();
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? s * 0.95 : s * 0.44;
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, s * 0.82);
      ctx.bezierCurveTo(-s * 1.15, s * 0.1, -s * 1.05, -s * 0.85, 0, -s * 0.28);
      ctx.bezierCurveTo(s * 1.05, -s * 0.85, s * 1.15, s * 0.1, 0, s * 0.82);
      ctx.closePath();
      ctx.fill();
      break;
    case 'clock':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 0.48);
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.36, s * 0.2);
      ctx.stroke();
      break;
    case 'chart':
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.72);
      ctx.lineTo(s * 0.88, s * 0.72);
      ctx.stroke();
      [
        [-0.65, 0.25],
        [-0.12, -0.18],
        [0.42, -0.68],
      ].forEach(([bx, top]) => {
        drawRoundRectPath(ctx, bx * s, top * s, s * 0.36, (0.72 - top) * s, s * 0.08);
        ctx.fill();
      });
      break;
    case 'money':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `900 ${Math.round(s * 0.92)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Rp', 0, s * 0.04);
      break;
    case 'wallet':
      drawRoundRectPath(ctx, -s * 0.86, -s * 0.56, s * 1.72, s * 1.12, s * 0.2);
      ctx.stroke();
      drawRoundRectPath(ctx, s * 0.16, -s * 0.2, s * 0.74, s * 0.4, s * 0.12);
      ctx.fill();
      break;
    case 'cart':
      ctx.beginPath();
      ctx.moveTo(-s * 0.88, -s * 0.62);
      ctx.lineTo(-s * 0.54, -s * 0.62);
      ctx.lineTo(-s * 0.32, s * 0.32);
      ctx.lineTo(s * 0.68, s * 0.32);
      ctx.lineTo(s * 0.86, -s * 0.32);
      ctx.lineTo(-s * 0.45, -s * 0.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.26, s * 0.72, s * 0.16, 0, Math.PI * 2);
      ctx.arc(s * 0.54, s * 0.72, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'store':
      drawRoundRectPath(ctx, -s * 0.74, -s * 0.12, s * 1.48, s * 0.9, s * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.92, -s * 0.12);
      ctx.lineTo(-s * 0.66, -s * 0.72);
      ctx.lineTo(s * 0.66, -s * 0.72);
      ctx.lineTo(s * 0.92, -s * 0.12);
      ctx.closePath();
      ctx.fill();
      drawRoundRectPath(ctx, -s * 0.2, s * 0.22, s * 0.4, s * 0.56, s * 0.06);
      ctx.fill();
      break;
    case 'tag':
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.72);
      ctx.lineTo(s * 0.12, -s * 0.72);
      ctx.lineTo(s * 0.82, 0);
      ctx.lineTo(0, s * 0.82);
      ctx.lineTo(-s * 0.72, s * 0.12);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.32, -s * 0.32, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rocket':
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.96);
      ctx.quadraticCurveTo(s * 0.64, -s * 0.2, s * 0.34, s * 0.52);
      ctx.lineTo(-s * 0.34, s * 0.52);
      ctx.quadraticCurveTo(-s * 0.64, -s * 0.2, 0, -s * 0.96);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, s * 0.24);
      ctx.lineTo(-s * 0.74, s * 0.62);
      ctx.lineTo(-s * 0.34, s * 0.52);
      ctx.moveTo(s * 0.32, s * 0.24);
      ctx.lineTo(s * 0.74, s * 0.62);
      ctx.lineTo(s * 0.34, s * 0.52);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.16, s * 0.62);
      ctx.lineTo(0, s * 0.98);
      ctx.lineTo(s * 0.16, s * 0.62);
      ctx.fill();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.88);
      ctx.lineTo(s * 0.74, -s * 0.56);
      ctx.lineTo(s * 0.62, s * 0.22);
      ctx.quadraticCurveTo(s * 0.38, s * 0.72, 0, s * 0.92);
      ctx.quadraticCurveTo(-s * 0.38, s * 0.72, -s * 0.62, s * 0.22);
      ctx.lineTo(-s * 0.74, -s * 0.56);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, s * 0.04);
      ctx.lineTo(-s * 0.04, s * 0.28);
      ctx.lineTo(s * 0.34, -s * 0.22);
      ctx.stroke();
      break;
    case 'idea':
      ctx.beginPath();
      ctx.arc(0, -s * 0.22, s * 0.56, Math.PI * 0.72, Math.PI * 0.28, false);
      ctx.lineTo(s * 0.28, s * 0.48);
      ctx.lineTo(-s * 0.28, s * 0.48);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.24, s * 0.72);
      ctx.lineTo(s * 0.24, s * 0.72);
      ctx.moveTo(-s * 0.16, s * 0.9);
      ctx.lineTo(s * 0.16, s * 0.9);
      ctx.stroke();
      break;
    case 'phone':
      drawRoundRectPath(ctx, -s * 0.48, -s * 0.86, s * 0.96, s * 1.72, s * 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.16, -s * 0.62);
      ctx.lineTo(s * 0.16, -s * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.58, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'fire':
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.92);
      ctx.bezierCurveTo(s * 0.72, -s * 0.34, s * 0.82, s * 0.78, 0, s * 0.88);
      ctx.bezierCurveTo(-s * 0.82, s * 0.78, -s * 0.72, -s * 0.34, -s * 0.1, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.18, -s * 0.56, 0, -s * 0.92);
      ctx.closePath();
      ctx.fill();
      break;
    case 'trophy':
      ctx.beginPath();
      ctx.moveTo(-s * 0.54, -s * 0.76);
      ctx.lineTo(s * 0.54, -s * 0.76);
      ctx.lineTo(s * 0.38, s * 0.12);
      ctx.quadraticCurveTo(0, s * 0.46, -s * 0.38, s * 0.12);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.34);
      ctx.lineTo(0, s * 0.74);
      ctx.moveTo(-s * 0.42, s * 0.74);
      ctx.lineTo(s * 0.42, s * 0.74);
      ctx.stroke();
      break;
    case 'target':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'sparkles':
      [
        [0, -0.1, 0.72],
        [0.58, -0.58, 0.28],
        [-0.58, 0.5, 0.24],
      ].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.moveTo(sx * s, (sy - sr) * s);
        ctx.quadraticCurveTo(sx * s, sy * s, (sx + sr) * s, sy * s);
        ctx.quadraticCurveTo(sx * s, sy * s, sx * s, (sy + sr) * s);
        ctx.quadraticCurveTo(sx * s, sy * s, (sx - sr) * s, sy * s);
        ctx.quadraticCurveTo(sx * s, sy * s, sx * s, (sy - sr) * s);
        ctx.closePath();
        ctx.fill();
      });
      break;
    case 'users':
      ctx.beginPath();
      ctx.arc(-s * 0.22, -s * 0.32, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-s * 0.22, s * 0.74, s * 0.62, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.42, -s * 0.22, s * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'book':
      drawRoundRectPath(ctx, -s * 0.7, -s * 0.78, s * 1.4, s * 1.56, s * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, -s * 0.78);
      ctx.lineTo(-s * 0.36, s * 0.78);
      ctx.moveTo(-s * 0.08, -s * 0.3);
      ctx.lineTo(s * 0.42, -s * 0.3);
      ctx.moveTo(-s * 0.08, s * 0.08);
      ctx.lineTo(s * 0.42, s * 0.08);
      ctx.stroke();
      break;
    case 'camera':
      drawRoundRectPath(ctx, -s * 0.84, -s * 0.44, s * 1.68, s * 1.16, s * 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.14, s * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      drawRoundRectPath(ctx, -s * 0.34, -s * 0.72, s * 0.68, s * 0.28, s * 0.08);
      ctx.fill();
      break;
    case 'play':
      ctx.beginPath();
      ctx.moveTo(-s * 0.46, -s * 0.68);
      ctx.lineTo(s * 0.68, 0);
      ctx.lineTo(-s * 0.46, s * 0.68);
      ctx.closePath();
      ctx.fill();
      break;
    case 'lock':
      drawRoundRectPath(ctx, -s * 0.66, -s * 0.06, s * 1.32, s * 0.92, s * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.06, s * 0.42, Math.PI, 0, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.38, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'globe':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.4, s * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.82, 0);
      ctx.lineTo(s * 0.82, 0);
      ctx.stroke();
      break;
    case 'gift':
      drawRoundRectPath(ctx, -s * 0.72, -s * 0.14, s * 1.44, s * 0.92, s * 0.12);
      ctx.stroke();
      drawRoundRectPath(ctx, -s * 0.84, -s * 0.48, s * 1.68, s * 0.34, s * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.48);
      ctx.lineTo(0, s * 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.24, -s * 0.64, s * 0.18, 0, Math.PI * 2);
      ctx.arc(s * 0.24, -s * 0.64, s * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'megaphone':
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.16);
      ctx.lineTo(s * 0.56, -s * 0.72);
      ctx.lineTo(s * 0.56, s * 0.54);
      ctx.lineTo(-s * 0.72, s * 0.16);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, s * 0.24);
      ctx.lineTo(-s * 0.26, s * 0.78);
      ctx.stroke();
      break;
    case 'brain':
      ctx.beginPath();
      ctx.arc(-s * 0.28, -s * 0.22, s * 0.38, 0, Math.PI * 2);
      ctx.arc(s * 0.28, -s * 0.22, s * 0.38, 0, Math.PI * 2);
      ctx.arc(-s * 0.26, s * 0.26, s * 0.34, 0, Math.PI * 2);
      ctx.arc(s * 0.26, s * 0.26, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.56);
      ctx.lineTo(0, s * 0.58);
      ctx.stroke();
      break;
    case 'coffee':
      drawRoundRectPath(ctx, -s * 0.62, -s * 0.24, s * 1.06, s * 0.96, s * 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.48, s * 0.18, s * 0.26, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, -s * 0.52);
      ctx.lineTo(-s * 0.26, -s * 0.8);
      ctx.moveTo(s * 0.04, -s * 0.52);
      ctx.lineTo(s * 0.1, -s * 0.8);
      ctx.stroke();
      break;
    case 'warning':
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.82);
      ctx.lineTo(s * 0.86, s * 0.72);
      ctx.lineTo(-s * 0.86, s * 0.72);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.24);
      ctx.lineTo(0, s * 0.24);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.48, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'thumbsup':
      drawRoundRectPath(ctx, -s * 0.74, -s * 0.06, s * 0.4, s * 0.8, s * 0.08);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, -s * 0.04);
      ctx.lineTo(s * 0.08, -s * 0.78);
      ctx.lineTo(s * 0.28, -s * 0.78);
      ctx.lineTo(s * 0.22, -s * 0.16);
      ctx.lineTo(s * 0.76, -s * 0.16);
      ctx.lineTo(s * 0.62, s * 0.72);
      ctx.lineTo(-s * 0.22, s * 0.72);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.56);
      ctx.lineTo(-s * 0.86, -s * 0.34);
      ctx.lineTo(-s * 0.3, s * 0.08);
      ctx.lineTo(0, -s * 0.62);
      ctx.lineTo(s * 0.3, s * 0.08);
      ctx.lineTo(s * 0.86, -s * 0.34);
      ctx.lineTo(s * 0.8, s * 0.56);
      ctx.closePath();
      ctx.fill();
      break;
  }
  ctx.restore();
}

/**
 * Renders the gradient + animated pattern background spec (`bgSpec`)
 */
export function drawSatsetBgSpec(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  entry: BgSpecEntry,
  timeSec: number
) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, entry.top || '#1e40af');
  grad.addColorStop(1, entry.bottom || '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const pat = (entry.pattern || '').toLowerCase();
  const u = Math.min(w, h) / 720;

  ctx.save();
  if (pat === 'biggrid' || pat === 'grid') {
    const step = (pat === 'biggrid' ? 76 : 44) * u;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = Math.max(1, 1.5 * u);
    const drift = (timeSec * 14 * u) % step;
    for (let x = -step; x < w + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + drift, 0);
      ctx.lineTo(x + drift, h);
      ctx.stroke();
    }
    for (let y = -step; y < h + step; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + drift);
      ctx.lineTo(w, y + drift);
      ctx.stroke();
    }
  } else if (pat === 'stripes') {
    const step = 48 * u;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 18 * u;
    const shift = (timeSec * 24 * u) % (step * 2);
    for (let x = -h; x < w + h; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + shift, 0);
      ctx.lineTo(x + shift - h * 0.55, h);
      ctx.stroke();
    }
  } else if (pat === 'halftone' || pat === 'dots') {
    const step = 34 * u;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    for (let x = step / 2; x < w; x += step) {
      for (let y = step / 2; y < h; y += step) {
        const pulse = 1 + 0.18 * Math.sin(timeSec * 2 + (x + y) * 0.01);
        ctx.beginPath();
        ctx.arc(x, y, 2.6 * u * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/**
 * Safely executes procedural animation code (`scenes[].code`) on the virtual 720x1280 stage.
 * Returns `true` if execution succeeded without runtime errors.
 */
export function runSatsetSceneCode(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  code: string,
  localTime: number,
  duration: number,
  fontFamily = 'Plus Jakarta Sans',
  onSfx?: SatsetSfxCallback
): boolean {
  if (!code || !code.trim()) return false;

  const STAGE_W = 720;
  const STAGE_H = 1280;

  // Center-fit the 720x1280 coordinate space cleanly inside any aspect ratio (9:16, 16:9, 1:1, 3:4)
  const scale = Math.min(w / STAGE_W, h / STAGE_H);
  const offsetX = (w - STAGE_W * scale) / 2;
  const offsetY = (h - STAGE_H * scale) / 2;

  const applyPaint = (opts: DrawOpts = {}, defaultFill?: string, defaultStroke?: string) => {
    const hasFill = opts.fill !== undefined && opts.fill !== 'none' && opts.fill !== '';
    const hasStroke = opts.stroke !== undefined && opts.stroke !== 'none' && opts.stroke !== '';

    if (hasFill) {
      ctx.fillStyle = opts.fill!;
      ctx.fill();
    } else if (!hasStroke && defaultFill) {
      ctx.fillStyle = defaultFill;
      ctx.fill();
    }

    if (hasStroke) {
      ctx.strokeStyle = opts.stroke!;
      ctx.lineWidth = opts.width ?? 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else if (!hasFill && defaultStroke) {
      ctx.strokeStyle = defaultStroke;
      ctx.lineWidth = opts.width ?? 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  };

  const s = {
    t: Math.max(0, localTime),
    d: Math.max(0.1, duration),
    dur: Math.max(0.1, duration),
    w: STAGE_W,
    h: STAGE_H,
    clamp,
    ease: EASE,
    lerp: (a: number, b: number, k: number) => a + (b - a) * k,
    wave: (freq: number, amp = 1, phase = 0) => Math.sin(localTime * freq + phase) * amp,
    at: (t0: number, dur = 0.4) => {
      if (dur <= 0) return localTime >= t0 ? 1 : 0;
      return EASE.out(clamp((localTime - t0) / dur, 0, 1));
    },
    pop: (t0: number, dur = 0.4) => {
      if (localTime < t0) return 0;
      const k = clamp((localTime - t0) / Math.max(0.01, dur), 0, 1);
      return Math.max(0, EASE.back(k));
    },
    sfx: (name: string, timeSec = 0, vol = 0.7, pitch = 1) => {
      if (onSfx) onSfx(name, timeSec, vol, pitch);
    },
    group: (opts: GroupOpts | undefined, fn: () => void) => {
      if (typeof fn !== 'function') return;
      const g = opts || {};
      const alpha = g.alpha !== undefined ? clamp(g.alpha, 0, 1) : 1;
      if (alpha <= 0.001) return;
      const sx = g.sx ?? g.scale ?? 1;
      const sy = g.sy ?? g.scale ?? 1;
      if (Math.abs(sx) <= 0.0005 || Math.abs(sy) <= 0.0005) return;

      ctx.save();
      ctx.globalAlpha *= alpha;
      if (g.x || g.y) ctx.translate(g.x || 0, g.y || 0);
      if (g.rotate) ctx.rotate(g.rotate);
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
      fn();
      ctx.restore();
    },
    rect: (x: number, y: number, rw: number, rh: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001 || rw === 0 || rh === 0) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      drawRoundRectPath(ctx, x, y, rw, rh, opts.r || 0);
      applyPaint(opts);
      ctx.restore();
    },
    circle: (x: number, y: number, r: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001 || r <= 0) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
      applyPaint(opts);
      ctx.restore();
    },
    ellipse: (x: number, y: number, rx: number, ry: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001 || rx <= 0 || ry <= 0) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
      applyPaint(opts);
      ctx.restore();
    },
    line: (x1: number, y1: number, x2: number, y2: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = opts.stroke || opts.color || '#ffffff';
      ctx.lineWidth = opts.width ?? 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    },
    polyline: (pts: number[][], opts: DrawOpts = {}) => {
      if (!Array.isArray(pts) || pts.length < 2) return;
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      const drawProgress = opts.draw !== undefined ? clamp(opts.draw, 0, 1) : 1;
      if (alpha <= 0.001 || drawProgress <= 0.001) return;

      const segLens: number[] = [];
      let totalLen = 0;
      for (let i = 1; i < pts.length; i++) {
        const dx = pts[i][0] - pts[i - 1][0];
        const dy = pts[i][1] - pts[i - 1][1];
        const len = Math.hypot(dx, dy);
        segLens.push(len);
        totalLen += len;
      }
      const targetLen = totalLen * drawProgress;

      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      let accum = 0;
      for (let i = 1; i < pts.length; i++) {
        const seg = segLens[i - 1];
        if (accum + seg <= targetLen || drawProgress >= 0.999) {
          ctx.lineTo(pts[i][0], pts[i][1]);
          accum += seg;
        } else {
          const rem = Math.max(0, targetLen - accum);
          const ratio = seg > 0 ? rem / seg : 0;
          const nx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * ratio;
          const ny = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * ratio;
          ctx.lineTo(nx, ny);
          break;
        }
      }
      if (opts.close && drawProgress >= 0.999) ctx.closePath();
      if (opts.fill && opts.fill !== 'none') {
        ctx.fillStyle = opts.fill;
        ctx.fill();
      }
      if (opts.stroke !== 'none') {
        ctx.strokeStyle = opts.stroke || '#ffffff';
        ctx.lineWidth = opts.width ?? 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.restore();
    },
    shape: (pts: number[][], opts: DrawOpts = {}) => {
      if (!Array.isArray(pts) || pts.length < 2) return;
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.closePath();
      applyPaint(opts);
      ctx.restore();
    },
    shapes: {
      star: (points: number, outerR: number, innerR: number): number[][] => {
        const out: number[][] = [];
        const total = Math.max(3, Math.round(points)) * 2;
        for (let i = 0; i < total; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = -Math.PI / 2 + (i / total) * Math.PI * 2;
          out.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        return out;
      },
      polygon: (sides: number, radius: number): number[][] => {
        const out: number[][] = [];
        const n = Math.max(3, Math.round(sides));
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
          out.push([Math.cos(a) * radius, Math.sin(a) * radius]);
        }
        return out;
      },
    },
    text3d: (str: string, x: number, y: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001 || !str) return;
      const text = String(str);
      let size = opts.size ?? 56;
      const depth = opts.depth ?? 0;
      const color = opts.color || opts.fill || '#ffffff';
      const font = opts.font || fontFamily;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.font = `900 ${size}px "${font}", "Plus Jakarta Sans", sans-serif`;
      if (opts.maxWidth && opts.maxWidth > 0) {
        const measured = ctx.measureText(text).width;
        if (measured > opts.maxWidth) {
          size = Math.max(14, size * (opts.maxWidth / measured));
          ctx.font = `900 ${size}px "${font}", "Plus Jakarta Sans", sans-serif`;
        }
      }
      ctx.textAlign = opts.align || 'center';
      ctx.textBaseline = 'middle';
      if (depth > 0) {
        ctx.fillStyle = 'rgba(13,13,13,0.45)';
        for (let d = depth; d >= 1; d--) {
          ctx.fillText(text, x + d, y + d);
        }
      }
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      ctx.restore();
    },
    text: (str: string, x: number, y: number, opts: DrawOpts = {}) => {
      s.text3d(str, x, y, { ...opts, depth: 0 });
    },
    glow: (x: number, y: number, r = 240, color = 'rgba(255,255,255,0.16)') => {
      ctx.save();
      const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    // --- v2.0 High-level Commercial Vector Primitives ---
    icon: (name: string, x: number, y: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      drawSemanticVectorIcon(ctx, name, x, y, opts.size ?? 72, opts.color || '#2563eb', opts.bg);
      ctx.restore();
    },
    bentoCard: (x: number, y: number, rw: number, rh: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001) return;
      const rad = opts.r ?? 28;
      ctx.save();
      ctx.globalAlpha *= alpha;
      if (opts.shadow !== false) {
        ctx.shadowColor = 'rgba(15,23,42,0.18)';
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 12;
      }
      drawRoundRectPath(ctx, x, y, rw, rh, rad);
      ctx.fillStyle = opts.fill || '#ffffff';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      if (opts.accentTop) {
        ctx.save();
        drawRoundRectPath(ctx, x, y, rw, rh, rad);
        ctx.clip();
        ctx.fillStyle = opts.accentTop;
        ctx.fillRect(x, y, rw, 10);
        ctx.restore();
      }
      if (opts.stroke !== 'none') {
        drawRoundRectPath(ctx, x, y, rw, rh, rad);
        ctx.strokeStyle = opts.stroke || 'rgba(148,163,184,0.32)';
        ctx.lineWidth = opts.width ?? 3;
        ctx.stroke();
      }
      ctx.restore();
    },
    badge: (label: string, x: number, y: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001 || !label) return;
      const fontSize = opts.size ?? 24;
      const hasIcon = Boolean(opts.icon);
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.font = `800 ${fontSize}px "${opts.font || fontFamily}", "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(label).width;
      const iconPad = hasIcon ? fontSize * 1.4 : 0;
      const pw = Math.min(660, tw + iconPad + 44);
      const ph = fontSize + 24;
      drawRoundRectPath(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = opts.fill || '#2563eb';
      ctx.fill();
      if (hasIcon && opts.icon) {
        drawSemanticVectorIcon(
          ctx,
          opts.icon,
          x - pw / 2 + 22 + fontSize * 0.5,
          y,
          fontSize * 1.05,
          opts.color || '#ffffff'
        );
      }
      ctx.fillStyle = opts.color || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + (hasIcon ? fontSize * 0.55 : 0), y + 1, pw - iconPad - 24);
      ctx.restore();
    },
    priceTag: (oldPrice: string, newPrice: string, x: number, y: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      const sc = opts.scale ?? 1;
      if (alpha <= 0.001 || sc <= 0.01) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      drawRoundRectPath(ctx, -235, -74, 470, 148, 28);
      ctx.fillStyle = opts.accent || '#ea580c';
      ctx.shadowColor = 'rgba(15,23,42,0.22)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.font = `700 28px "${fontFamily}", "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const oldW = ctx.measureText(oldPrice).width;
      ctx.fillText(oldPrice, 0, -34);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-oldW / 2 - 8, -34);
      ctx.lineTo(oldW / 2 + 8, -34);
      ctx.stroke();

      ctx.font = `900 58px "${fontFamily}", "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = opts.color || '#ffffff';
      ctx.fillText(newPrice, 0, 22, 430);
      ctx.restore();
    },
    progressRing: (percent: number, x: number, y: number, radius = 140, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001) return;
      const pct = clamp(percent, 0, 100);
      const lw = opts.width ?? 24;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.strokeStyle = opts.track || 'rgba(148,163,184,0.25)';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = opts.stroke || '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + (pct / 100) * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = opts.color || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lbl = opts.label ?? `${Math.round(pct)}%`;
      ctx.font = `900 ${Math.round(radius * 0.42)}px "${fontFamily}", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(lbl, x, y, radius * 1.55);
      ctx.restore();
    },
    barChart: (
      values: number[],
      labels: string[],
      x: number,
      y: number,
      rw: number,
      rh: number,
      opts: DrawOpts = {}
    ) => {
      if (!Array.isArray(values) || !values.length) return;
      const prog = opts.progress !== undefined ? clamp(opts.progress, 0, 1) : 1;
      const gap = 22;
      const count = values.length;
      const bw = Math.max(24, (rw - gap * (count - 1)) / count);
      const baseLine = y + rh - 36;
      const maxH = Math.max(30, rh - 76);

      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, baseLine);
      ctx.lineTo(x + rw, baseLine);
      ctx.stroke();

      values.forEach((rawVal, i) => {
        const val = clamp(Number(rawVal) || 0, 0, 1);
        const bh = Math.max(6, val * maxH * prog);
        const bx = x + i * (bw + gap);
        ctx.fillStyle = i === count - 1 ? opts.accent || '#2563eb' : opts.secondary || '#93c5fd';
        drawRoundRectPath(ctx, bx, baseLine - bh, bw, bh, 12);
        ctx.fill();

        const lbl = labels?.[i] || '';
        if (lbl) {
          ctx.fillStyle = opts.textColor || '#0f172a';
          ctx.font = `700 20px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, bx + bw / 2, baseLine + 24, bw + 12);
        }

        ctx.fillStyle = opts.textColor || '#0f172a';
        ctx.font = `800 20px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(val * 100 * prog)}%`, bx + bw / 2, baseLine - bh - 18);
      });
      ctx.restore();
    },
    chatBubble: (message: string, x: number, y: number, opts: DrawOpts = {}) => {
      const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
      if (alpha <= 0.001 || !message) return;
      const maxW = opts.maxW ?? 480;
      const alignLeft = (opts.align || 'left') === 'left';
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.font = `600 25px "Plus Jakarta Sans", sans-serif`;
      const lines = wrapLines(ctx, message, maxW - 48).slice(0, 4);
      const bh = lines.length * 34 + (opts.sender ? 56 : 36);
      const bw = maxW;

      ctx.shadowColor = 'rgba(15,23,42,0.16)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      drawRoundRectPath(ctx, x, y, bw, bh, 24);
      ctx.fillStyle = opts.fill || '#ffffff';
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Tail triangle
      ctx.beginPath();
      if (alignLeft) {
        ctx.moveTo(x + 28, y + bh - 2);
        ctx.lineTo(x + 12, y + bh + 18);
        ctx.lineTo(x + 56, y + bh - 2);
      } else {
        ctx.moveTo(x + bw - 28, y + bh - 2);
        ctx.lineTo(x + bw - 12, y + bh + 18);
        ctx.lineTo(x + bw - 56, y + bh - 2);
      }
      ctx.closePath();
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      let ty = y + 18;
      if (opts.sender) {
        ctx.font = `800 18px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = alignLeft ? '#2563eb' : 'rgba(15,23,42,0.72)';
        ctx.fillText(opts.sender, x + 24, ty);
        ty += 26;
      }
      ctx.font = `600 25px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = opts.color || '#0f172a';
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, x + 24, ty + idx * 34);
      });
      ctx.restore();
    },
    particles: (count = 16, opts: DrawOpts = {}) => {
      const n = clamp(Math.round(count), 4, 48);
      const speed = opts.speed ?? 0.8;
      const baseAlpha = opts.alpha ?? 0.35;
      ctx.save();
      ctx.fillStyle = opts.color || '#38bdf8';
      for (let i = 0; i < n; i++) {
        const px = ((i * 173.3 + Math.sin(localTime * speed + i) * 32) % STAGE_W + STAGE_W) % STAGE_W;
        const py =
          ((i * 219.7 - localTime * 28 * speed * (0.6 + (i % 3) * 0.25)) % STAGE_H + STAGE_H) %
          STAGE_H;
        const rad = 3 + (i % 4) * 2.5;
        ctx.globalAlpha = baseAlpha * (0.4 + 0.6 * Math.abs(Math.sin(localTime * 1.6 + i * 1.3)));
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  try {
    const fn = getCompiledRunner(code);
    fn(s);
    ctx.restore();
    return true;
  } catch (err) {
    ctx.restore();
    console.warn('[MotionCodeRunner] Gagal mengeksekusi kode scene:', err);
    return false;
  }
}

/**
 * Compiles and dry-runs AI/template scene code on a tiny offscreen canvas so broken code never reaches the live stage.
 */
export function validateSatsetSceneCode(code: string): boolean {
  if (!code || !code.trim()) return false;
  try {
    getCompiledRunner(code);
    if (typeof document === 'undefined') return true;
    const probe = document.createElement('canvas');
    probe.width = 36;
    probe.height = 64;
    const ctx = probe.getContext('2d');
    if (!ctx) return true;
    const ok1 = runSatsetSceneCode(ctx, 36, 64, code, 0.25, 4.0);
    const ok2 = runSatsetSceneCode(ctx, 36, 64, code, 1.8, 4.0);
    return ok1 && ok2;
  } catch {
    return false;
  }
}

/**
 * Dry-runs scene code to harvest deduplicated `s.sfx(...)` events so MP4 export bakes all sound effects into AAC audio!
 */
export function collectSceneSfxEvents(code: string | undefined, duration: number): HarvestedSfxEvent[] {
  if (!code || !code.trim()) return [];
  const collected = new Map<string, HarvestedSfxEvent>();
  if (typeof document === 'undefined') return [];
  const probe = document.createElement('canvas');
  probe.width = 36;
  probe.height = 64;
  const ctx = probe.getContext('2d');
  if (!ctx) return [];

  const maxT = Math.max(0.5, duration);
  const steps = [0.05, 0.35, 0.75, 1.25, 1.85, Math.min(maxT - 0.1, 2.5)];
  for (const t of steps) {
    if (t > maxT) continue;
    runSatsetSceneCode(ctx, 36, 64, code, t, maxT, 'Plus Jakarta Sans', (name, atSec, volume = 0.7) => {
      const clampedAt = clamp(Number(atSec) || 0, 0, Math.max(0.05, maxT - 0.05));
      const key = `${String(name).toLowerCase()}:${clampedAt.toFixed(2)}`;
      if (!collected.has(key)) {
        collected.set(key, {
          name: String(name || 'pop').toLowerCase(),
          atSec: clampedAt,
          volume: clamp(Number(volume) || 0.7, 0.05, 1.2),
        });
      }
    });
  }
  return Array.from(collected.values());
}
