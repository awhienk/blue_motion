import type { BgSpecEntry } from '../data/types';

export interface SatsetSfxCallback {
  (name: string, atSec: number, volume?: number, pitch?: number): void;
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
  if (compiledCache.size > 120) {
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

/**
 * Renders the Satset `bgSpec` entry (gradient + pattern: bigGrid / stripes / halftone / dots)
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
 * Safely executes Satset procedural animation code (`scenes[].code`) on the virtual 720x1280 stage.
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

      // Compute total polyline length for smooth `draw` progress animation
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
      const size = opts.size ?? 56;
      const depth = opts.depth ?? 0;
      const color = opts.color || opts.fill || '#ffffff';
      const font = opts.font || fontFamily;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.font = `900 ${size}px "${font}", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = opts.align || 'center';
      ctx.textBaseline = 'middle';
      if (depth > 0) {
        ctx.fillStyle = 'rgba(13,13,13,0.45)';
        for (let d = depth; d >= 1; d--) {
          ctx.fillText(String(str), x + d, y + d);
        }
      }
      ctx.fillStyle = color;
      ctx.fillText(String(str), x, y);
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
    console.warn('[SatsetCodeRunner] Gagal mengeksekusi kode scene:', err);
    return false;
  }
}
