import type {
  CameraMotion,
  Project,
  SceneItem,
  StyleDefinition,
  SubtitleStyleId,
  TransitionType,
} from '../data/types';
import { anchorToCoords } from '../utils/formatters';
import {
  drawSatsetBgSpec,
  runSatsetSceneCode,
  type SatsetSfxCallback,
} from './satsetCodeRunner';

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(src: string | null | undefined): HTMLImageElement | null {
  if (!src) return null;
  const cached = imageCache.get(src);
  if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  imageCache.set(src, img);
  return null;
}

export function preloadProjectImages(project: Project): Promise<void> {
  const urls: string[] = [];
  for (const p of project.photos) if (p.dataUrl) urls.push(p.dataUrl);
  if (project.watermark.logoDataUrl) urls.push(project.watermark.logoDataUrl);
  if (project.thumbnail.customCoverDataUrl) urls.push(project.thumbnail.customCoverDataUrl);

  return Promise.all(
    urls.map(
      (src) =>
        new Promise<void>((resolve) => {
          const existing = imageCache.get(src);
          if (existing && existing.complete) return resolve();
          const img = existing || new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
          imageCache.set(src, img);
        })
    )
  ).then(() => undefined);
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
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

export function getSceneAtTime(
  scenes: SceneItem[],
  timeSec: number
): { scene: SceneItem; index: number; localTime: number; progress: number; startTime: number } {
  if (!scenes.length) {
    return {
      scene: {
        id: 'empty',
        duration: 4,
        narration: 'Belum ada scene. Tambahkan narasi pada langkah 1 atau 2.',
        visualNote: 'Pratinjau kosong',
        highlightWord: '',
        camera: 'auto',
        photoId: null,
        themeOverride: 'auto',
        visualType: 'kinetic-hero',
        animated: true,
      },
      index: 0,
      localTime: 0,
      progress: 0,
      startTime: 0,
    };
  }
  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(0.5, scenes[i].duration || 4);
    if (timeSec < acc + dur || i === scenes.length - 1) {
      const local = Math.max(0, Math.min(dur, timeSec - acc));
      return {
        scene: scenes[i],
        index: i,
        localTime: local,
        progress: local / dur,
        startTime: acc,
      };
    }
    acc += dur;
  }
  const last = scenes[scenes.length - 1];
  return {
    scene: last,
    index: scenes.length - 1,
    localTime: last.duration,
    progress: 1,
    startTime: Math.max(0, acc - last.duration),
  };
}

function isLightHexSurface(color: string): boolean {
  const c = color.trim().toLowerCase();
  if (!c.startsWith('#')) return false;
  let hex = c.slice(1);
  if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('');
  if (hex.length !== 6) return false;
  const rr = parseInt(hex.slice(0, 2), 16);
  const gg = parseInt(hex.slice(2, 4), 16);
  const bb = parseInt(hex.slice(4, 6), 16);
  const lum = (0.299 * rr + 0.587 * gg + 0.114 * bb) / 255;
  return lum > 0.68;
}

function resolvePalette(project: Project, style: StyleDefinition, scene: SceneItem) {
  const r = { ...style.render };
  if (project.brandColor.enabled && project.brandColor.presetId !== 'auto') {
    // Keep bright high-contrast accent on dark backgrounds so text remains vivid and legible
    r.accent = r.dark ? project.brandColor.accent || '#38bdf8' : project.brandColor.primary;
    r.accent2 = r.dark ? '#93c5fd' : project.brandColor.secondary;
  }
  if (project.backgroundOverrideMode === 'custom') {
    r.bgPrimary = project.backgroundCustomColor;
    r.bgSecondary = project.backgroundCustomColor;
  }
  if (scene.themeOverride === 'light') {
    r.bgPrimary = '#f8fbff';
    r.bgSecondary = '#e0f2fe';
    r.surface = '#ffffff';
    r.textColor = '#0f172a';
    r.mutedColor = '#475569';
    r.dark = false;
  } else if (scene.themeOverride === 'dark') {
    r.bgPrimary = '#09152b';
    r.bgSecondary = '#172554';
    r.surface = '#132447';
    r.textColor = '#f8fafc';
    r.mutedColor = '#93c5fd';
    r.dark = true;
  }

  // Automatic WCAG contrast safeguard: never draw light text on bright white/pastel cards (fixes Roblox 3D, Pop Ceria, etc.)
  if (isLightHexSurface(r.surface)) {
    if (isLightHexSurface(r.textColor)) r.textColor = '#0f172a';
    if (isLightHexSurface(r.mutedColor)) r.mutedColor = '#475569';
  }
  return r;
}

function drawStyleBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  r: StyleDefinition['render'],
  speed: number
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, r.bgPrimary);
  grad.addColorStop(1, r.bgSecondary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const time = t * speed;
  const u = Math.min(w, h) / 720;

  ctx.save();
  switch (r.pattern) {
    case 'blueprint': {
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
      ctx.lineWidth = 1 * u;
      const step = 42 * u;
      const offset = (time * 12 * u) % step;
      for (let x = -step + offset; x < w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = -step + offset; y < h + step; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Technical corner crosshairs & blueprint border
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2 * u;
      ctx.strokeRect(24 * u, 24 * u, w - 48 * u, h - 48 * u);
      ctx.beginPath();
      ctx.arc(w * 0.85, h * 0.18, 52 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.85, h * 0.18, (32 + Math.sin(time * 2) * 5) * u, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'retro-grid': {
      // Synthwave sun + perspective floor grid
      const horizonY = h * 0.56;
      const sunR = 110 * u;
      const sunGrad = ctx.createLinearGradient(0, horizonY - sunR * 2, 0, horizonY);
      sunGrad.addColorStop(0, '#38bdf8');
      sunGrad.addColorStop(0.55, '#818cf8');
      sunGrad.addColorStop(1, '#f43f5e');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w / 2, horizonY - sunR * 0.55, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Sun scanline cutouts
      ctx.fillStyle = r.bgPrimary;
      for (let i = 0; i < 6; i++) {
        const sy = horizonY - sunR * 0.55 + i * 16 * u;
        ctx.fillRect(w / 2 - sunR, sy, sunR * 2, (2 + i * 1.1) * u);
      }

      // Perspective grid lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.5 * u;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 28 * u, horizonY);
        ctx.lineTo(w / 2 + i * 165 * u, h);
        ctx.stroke();
      }
      const gridPhase = (time * 0.65) % 1;
      for (let i = 0; i < 10; i++) {
        const p = Math.pow((i + gridPhase) / 10, 1.9);
        const y = horizonY + p * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      break;
    }

    case 'futuristic-hud': {
      // Rotating HUD rings + radar sweep
      ctx.translate(w / 2, h * 0.44);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2 * u;
      ctx.setLineDash([14 * u, 10 * u]);
      ctx.save();
      ctx.rotate(time * 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, 210 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-time * 0.5);
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
      ctx.setLineDash([8 * u, 16 * u]);
      ctx.beginPath();
      ctx.arc(0, 0, 155 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.setLineDash([]);
      // Horizontal scanning beam
      const scanY = -h * 0.44 + ((time * 120 * u) % h);
      const beam = ctx.createLinearGradient(0, scanY - 30 * u, 0, scanY + 30 * u);
      beam.addColorStop(0, 'rgba(56, 189, 248, 0)');
      beam.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
      beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(-w / 2, scanY - 30 * u, w, 60 * u);
      break;
    }

    case 'scribble3d': {
      // Floating isometric wireframe cubes + hand-drawn scribble arcs
      const cubes = [
        { x: w * 0.16, y: h * 0.16, s: 38 * u, ph: 0 },
        { x: w * 0.85, y: h * 0.22, s: 44 * u, ph: 1.5 },
        { x: w * 0.14, y: h * 0.72, s: 34 * u, ph: 3.1 },
        { x: w * 0.84, y: h * 0.68, s: 36 * u, ph: 4.5 },
      ];
      for (const c of cubes) {
        const bob = Math.sin(time * 1.8 + c.ph) * 10 * u;
        drawIsoCube(ctx, c.x, c.y + bob, c.s, r.accent, r.accent2, u);
      }
      // Hand-drawn scribble accent waves
      ctx.strokeStyle = `${r.accent}35`;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      for (let x = 20 * u; x < w - 20 * u; x += 24 * u) {
        const y = h * 0.1 + Math.sin(x * 0.03 + time * 2) * 8 * u;
        if (x === 20 * u) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }

    case 'scribble2d': {
      // Notebook grid + hand-drawn corner doodles
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.08)';
      ctx.lineWidth = 1 * u;
      for (let y = 40 * u; y < h; y += 36 * u) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = `${r.accent}55`;
      ctx.lineWidth = 3 * u;
      const wobble = Math.sin(time * 5) * 3 * u;
      ctx.beginPath();
      ctx.arc(w * 0.12, h * 0.14, 24 * u + wobble, 0, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.8, h * 0.12);
      ctx.lineTo(w * 0.9, h * 0.15 + wobble);
      ctx.lineTo(w * 0.84, h * 0.21);
      ctx.stroke();
      break;
    }

    case 'paper-cutout': {
      // Layered diagonal craft paper sheets with crisp shadows
      ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
      ctx.shadowBlur = 18 * u;
      ctx.shadowOffsetY = 8 * u;
      ctx.fillStyle = `${r.accent}18`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.18 + Math.sin(time) * 8 * u);
      ctx.lineTo(0, h * 0.25);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `${r.accent2}16`;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.84);
      ctx.lineTo(w, h * 0.78 + Math.cos(time) * 8 * u);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'pop-dots': {
      ctx.fillStyle = `${r.accent}18`;
      const gap = 32 * u;
      for (let x = gap / 2; x < w; x += gap) {
        for (let y = gap / 2; y < h; y += gap) {
          const rad = (2.8 + Math.sin(time * 2 + (x + y) * 0.01) * 1.2) * u;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'aurora-glass': {
      const blobs = [
        { x: w * 0.25 + Math.sin(time * 0.8) * 60 * u, y: h * 0.25, rad: 220 * u, col: 'rgba(56, 189, 248, 0.35)' },
        { x: w * 0.78 + Math.cos(time * 0.7) * 50 * u, y: h * 0.65, rad: 250 * u, col: 'rgba(99, 102, 241, 0.32)' },
        { x: w * 0.5, y: h * 0.15, rad: 180 * u, col: 'rgba(37, 99, 235, 0.28)' },
      ];
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.rad);
        g.addColorStop(0, b.col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      break;
    }

    case 'isometric': {
      ctx.strokeStyle = `${r.accent}1a`;
      ctx.lineWidth = 1.2 * u;
      const spacing = 54 * u;
      for (let x = -h; x < w + h; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h * 0.6, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + h * 0.6, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      drawIsoCube(ctx, w * 0.16, h * 0.18 + Math.sin(time * 1.6) * 8 * u, 36 * u, r.accent, r.accent2, u);
      drawIsoCube(ctx, w * 0.84, h * 0.7 + Math.cos(time * 1.4) * 8 * u, 42 * u, r.accent2, r.accent, u);
      break;
    }

    case 'pixel-grid': {
      const px = 28 * u;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += px) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += px) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Twinkling pixel blocks
      for (let i = 0; i < 8; i++) {
        const bx = Math.floor(((i * 97 + Math.floor(time * 2) * 19) % Math.max(1, w / px))) * px;
        const by = Math.floor(((i * 53) % Math.max(1, h / px))) * px;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(74, 222, 128, 0.2)';
        ctx.fillRect(bx, by, px, px);
      }
      break;
    }

    case 'one-line': {
      ctx.strokeStyle = `${r.accent}35`;
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.22);
      ctx.bezierCurveTo(
        w * 0.3,
        h * 0.08 + Math.sin(time) * 35 * u,
        w * 0.7,
        h * 0.36 + Math.cos(time) * 35 * u,
        w,
        h * 0.2
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, h * 0.82);
      ctx.bezierCurveTo(
        w * 0.35,
        h * 0.92 + Math.cos(time * 1.1) * 28 * u,
        w * 0.65,
        h * 0.72 + Math.sin(time * 1.1) * 28 * u,
        w,
        h * 0.85
      );
      ctx.stroke();
      break;
    }

    case 'chalkboard': {
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2.5 * u;
      ctx.setLineDash([10 * u, 6 * u]);
      ctx.strokeRect(22 * u, 22 * u, w - 44 * u, h - 44 * u);
      ctx.setLineDash([]);
      break;
    }

    case 'cinematic-bars': {
      const barH = h * 0.065;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
      // Soft atmospheric spotlight
      const sp = ctx.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, w * 0.7);
      sp.addColorStop(0, 'rgba(96, 165, 250, 0.18)');
      sp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sp;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'night-lantern': {
      // Twinkling stars + warm glow orb
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 137.5) % 100) * 0.01 * w;
        const sy = ((i * 73.1) % 60) * 0.01 * h;
        const alpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 1.5 + i));
        ctx.fillStyle = `rgba(251, 191, 36, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (1.5 + (i % 3)) * u, 0, Math.PI * 2);
        ctx.fill();
      }
      const glow = ctx.createRadialGradient(w * 0.82, h * 0.16, 8, w * 0.82, h * 0.16, 150 * u);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.32)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      break;
    }

    case 'sunset-silhouette': {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.55, '#1d4ed8');
      g.addColorStop(1, '#fb923c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Mountain silhouettes
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.lineTo(w * 0.28, h * 0.66);
      ctx.lineTo(w * 0.58, h * 0.76);
      ctx.lineTo(w * 0.84, h * 0.64);
      ctx.lineTo(w, h * 0.74);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'split-color': {
      ctx.fillStyle = r.bgPrimary;
      ctx.fillRect(0, 0, w, h * 0.52);
      ctx.fillStyle = r.bgSecondary;
      ctx.fillRect(0, h * 0.52, w, h * 0.48);
      break;
    }

    case 'vintage-archive': {
      ctx.strokeStyle = `${r.accent}33`;
      ctx.lineWidth = 2 * u;
      ctx.strokeRect(20 * u, 20 * u, w - 40 * u, h - 40 * u);
      ctx.lineWidth = 1 * u;
      ctx.strokeRect(28 * u, 28 * u, w - 56 * u, h - 56 * u);
      break;
    }

    case 'ui-browser': {
      // Faint architectural grid
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.07)';
      ctx.lineWidth = 1 * u;
      const gSize = 36 * u;
      for (let x = 0; x < w; x += gSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += gSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      break;
    }

    case 'ink-wash': {
      // Soft organic sumi-e ink wash blooms & sweeping brush enso circle on rice paper
      const g1 = ctx.createRadialGradient(w * 0.22, h * 0.2, 8 * u, w * 0.22, h * 0.2, 210 * u);
      g1.addColorStop(0, `${r.accent}24`);
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.8, h * 0.78, 8 * u, w * 0.8, h * 0.78, 220 * u);
      g2.addColorStop(0, `${r.accent2}1a`);
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Animated enso ink brush stroke
      ctx.strokeStyle = `${r.accent}38`;
      ctx.lineWidth = 14 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.44, 155 * u, -Math.PI * 0.65, Math.PI * 1.15 + Math.sin(time * 0.9) * 0.15);
      ctx.stroke();
      break;
    }

    case 'roblox3d': {
      // Iconic Roblox 3D sky, clouds, studded 3D baseplate, floating obby blocks & animated R6 blocky avatar
      const horizonY = h * 0.66;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#0284c7');
      skyGrad.addColorStop(0.65, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Blocky clouds drifting across sky
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let i = 0; i < 4; i++) {
        const cx = ((w * (0.2 + i * 0.28) + time * (16 + i * 4) * u) % (w + 180 * u)) - 90 * u;
        const cy = h * (0.1 + (i % 2) * 0.08);
        ctx.fillRect(cx - 42 * u, cy, 84 * u, 22 * u);
        ctx.fillRect(cx - 24 * u, cy - 14 * u, 48 * u, 16 * u);
      }

      // Studded 3D Roblox Baseplate (bright green/blue grass + perspective stud grid)
      const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      floorGrad.addColorStop(0, '#16a34a');
      floorGrad.addColorStop(1, '#14532d');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5 * u;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 38 * u, horizonY);
        ctx.lineTo(w / 2 + i * 150 * u, h);
        ctx.stroke();
      }
      for (let row = 0; row < 7; row++) {
        const p = Math.pow((row + ((time * 0.45) % 1)) / 7, 1.6);
        const ry = horizonY + p * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, ry);
        ctx.lineTo(w, ry);
        ctx.stroke();
        // Roblox circular studs along baseplate
        const studCols = 6;
        const studR = (4 + p * 6) * u;
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let c = -studCols; c <= studCols; c++) {
          const sx = w / 2 + c * (42 + p * 78) * u;
          ctx.beginPath();
          ctx.ellipse(sx, ry - 4 * u, studR, studR * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating colorful Obby 3D platforms in background
      const obbyBlocks = [
        { x: w * 0.16, y: h * 0.28, s: 36 * u, col: '#facc15', col2: '#ca8a04', ph: 0 },
        { x: w * 0.84, y: h * 0.24, s: 40 * u, col: '#ef4444', col2: '#b91c1c', ph: 1.6 },
        { x: w * 0.82, y: h * 0.56, s: 32 * u, col: '#3b82f6', col2: '#1d4ed8', ph: 3.0 },
      ];
      for (const b of obbyBlocks) {
        const by = b.y + Math.sin(time * 2.2 + b.ph) * 10 * u;
        drawSolidIsoCube(ctx, b.x, by, b.s, b.col, b.col2, '#ffffff', u);
      }

      // Animated Roblox R6 Blocky 3D Character jumping happily on obby pedestal
      const bounce = Math.abs(Math.sin(time * 3.2)) * 22 * u;
      const rx = w * 0.5;
      const ry = h * 0.62 - bounce;
      const waveArm = Math.sin(time * 5.2) * 0.35;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(rx, h * 0.71, (54 - bounce * 0.4) * u, 14 * u, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(rx, ry);
      // Legs (bright lime/green R6 legs)
      const legSwing = Math.sin(time * 6.4) * 6 * u;
      drawBevelBlock(ctx, -30 * u, 16 * u + legSwing * 0.4, 27 * u, 54 * u, '#22c55e', '#15803d', u);
      drawBevelBlock(ctx, 3 * u, 16 * u - legSwing * 0.4, 27 * u, 54 * u, '#22c55e', '#15803d', u);

      // Left arm (yellow, waving)
      ctx.save();
      ctx.translate(-34 * u, -34 * u);
      ctx.rotate(0.25 + waveArm);
      drawBevelBlock(ctx, -22 * u, 0, 22 * u, 52 * u, '#facc15', '#eab308', u);
      ctx.restore();

      // Right arm (yellow, raised)
      ctx.save();
      ctx.translate(34 * u, -34 * u);
      ctx.rotate(-0.35 - waveArm);
      drawBevelBlock(ctx, 0, 0, 22 * u, 52 * u, '#facc15', '#eab308', u);
      ctx.restore();

      // Torso (iconic cobalt blue with white R-emblem)
      drawBevelBlock(ctx, -32 * u, -42 * u, 64 * u, 60 * u, '#2563eb', '#1e40af', u);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${26 * u}px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('R', 0, -11 * u);

      // Head (rounded-square classic yellow Roblox head + smile)
      drawBevelBlock(ctx, -25 * u, -94 * u, 50 * u, 48 * u, '#fde047', '#eab308', u, 12 * u);
      // Stud on top of head
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10 * u, -101 * u, 20 * u, 8 * u);
      // Eyes & cheerful smile
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-9 * u, -73 * u, 4 * u, 0, Math.PI * 2);
      ctx.arc(9 * u, -73 * u, 4 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(0, -68 * u, 11 * u, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.restore();

      // Roblox Game HUD badge (top-left so it never crowds the top-right watermark pill)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      roundRectPath(ctx, 24 * u, 24 * u, 144 * u, 38 * u, 10 * u);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = `800 ${15 * u}px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ OBBY 3D', 96 * u, 43 * u);
      break;
    }

    case 'voxel3d': {
      // Minecraft-inspired isometric voxel landscape + floating diamond cube + pixel clouds
      const blocks = [
        { x: w * 0.22, y: h * 0.72, s: 44 * u, top: '#22c55e', side: '#78350f' },
        { x: w * 0.38, y: h * 0.76, s: 44 * u, top: '#22c55e', side: '#78350f' },
        { x: w * 0.54, y: h * 0.72, s: 44 * u, top: '#38bdf8', side: '#0369a1' },
        { x: w * 0.70, y: h * 0.76, s: 44 * u, top: '#22c55e', side: '#78350f' },
        { x: w * 0.46, y: h * 0.64, s: 44 * u, top: '#22c55e', side: '#78350f' },
        { x: w * 0.54, y: h * 0.52 + Math.sin(time * 2.5) * 10 * u, s: 38 * u, top: '#67e8f9', side: '#0284c7' },
      ];
      for (const b of blocks) {
        drawSolidIsoCube(ctx, b.x, b.y, b.s, b.top, b.side, '#0f172a', u);
      }
      // Pixel clouds
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 3; i++) {
        const cx = ((w * (0.2 + i * 0.35) + time * 18 * u) % (w + 160 * u)) - 80 * u;
        ctx.fillRect(cx, h * (0.1 + i * 0.06), 96 * u, 18 * u);
      }
      break;
    }

    case 'lego3d': {
      // Falling & stacking glossy 3D Lego bricks with cylindrical studs
      const bricks = [
        { x: w * 0.22, y: h * 0.78, bw: 120 * u, bh: 44 * u, col: '#2563eb', dark: '#1d4ed8', ph: 0 },
        { x: w * 0.52, y: h * 0.78, bw: 120 * u, bh: 44 * u, col: '#ef4444', dark: '#b91c1c', ph: 0.7 },
        { x: w * 0.36, y: h * 0.78 - 44 * u, bw: 120 * u, bh: 44 * u, col: '#facc15', dark: '#ca8a04', ph: 1.4 },
        { x: w * 0.36, y: h * 0.78 - 88 * u - Math.abs(Math.sin(time * 2.2)) * 18 * u, bw: 90 * u, bh: 44 * u, col: '#22c55e', dark: '#15803d', ph: 2.1 },
      ];
      for (const br of bricks) {
        drawBevelBlock(ctx, br.x, br.y, br.bw, br.bh, br.col, br.dark, u, 6 * u);
        const studs = Math.max(2, Math.floor(br.bw / (30 * u)));
        for (let sIdx = 0; sIdx < studs; sIdx++) {
          const sx = br.x + (br.bw / (studs + 1)) * (sIdx + 1);
          ctx.fillStyle = br.col;
          ctx.fillRect(sx - 9 * u, br.y - 9 * u, 18 * u, 10 * u);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(sx - 9 * u, br.y - 9 * u, 18 * u, 3 * u);
        }
      }
      break;
    }

    case 'clay3d': {
      // Stop-motion quantized 8fps soft polymer clay spheres & arches
      const qt = Math.floor(time * 8) / 8;
      const blobs = [
        { x: w * 0.2, y: h * 0.24 + Math.sin(qt * 2.4) * 14 * u, rad: 62 * u, c1: '#60a5fa', c2: '#1d4ed8' },
        { x: w * 0.82, y: h * 0.68 + Math.cos(qt * 2.1) * 14 * u, rad: 74 * u, c1: '#fdba74', c2: '#ea580c' },
        { x: w * 0.18, y: h * 0.74 + Math.sin(qt * 1.9 + 1) * 10 * u, rad: 48 * u, c1: '#fde047', c2: '#ca8a04' },
      ];
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x - b.rad * 0.3, b.y - b.rad * 0.3, b.rad * 0.1, b.x, b.y, b.rad);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.25, b.c1);
        g.addColorStop(1, b.c2);
        ctx.fillStyle = g;
        ctx.shadowColor = 'rgba(15,23,42,0.18)';
        ctx.shadowBlur = 22 * u;
        ctx.shadowOffsetY = 12 * u;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      break;
    }

    case 'lowpoly3d': {
      // Faceted low-poly floating island & mountains
      const bob = Math.sin(time * 1.6) * 10 * u;
      const cx = w * 0.5;
      const cy = h * 0.68 + bob;
      const facets: { pts: [number, number][]; col: string }[] = [
        { pts: [[cx - 190 * u, cy], [cx - 60 * u, cy - 110 * u], [cx + 10 * u, cy]], col: '#38bdf8' },
        { pts: [[cx - 60 * u, cy - 110 * u], [cx + 80 * u, cy - 140 * u], [cx + 10 * u, cy]], col: '#2563eb' },
        { pts: [[cx + 80 * u, cy - 140 * u], [cx + 190 * u, cy], [cx + 10 * u, cy]], col: '#1d4ed8' },
        { pts: [[cx - 190 * u, cy], [cx + 10 * u, cy], [cx - 40 * u, cy + 120 * u]], col: '#1e3a8a' },
        { pts: [[cx + 10 * u, cy], [cx + 190 * u, cy], [cx - 40 * u, cy + 120 * u]], col: '#0f172a' },
      ];
      for (const f of facets) {
        ctx.fillStyle = f.col;
        ctx.beginPath();
        ctx.moveTo(f.pts[0][0], f.pts[0][1]);
        ctx.lineTo(f.pts[1][0], f.pts[1][1]);
        ctx.lineTo(f.pts[2][0], f.pts[2][1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1.5 * u;
        ctx.stroke();
      }
      break;
    }

    case 'hologram3d': {
      // Rotating projected 3D wireframe cube hologram + light cone
      const cx = w * 0.5;
      const cy = h * 0.45;
      const coneGrad = ctx.createLinearGradient(cx, h * 0.85, cx, cy - 120 * u);
      coneGrad.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
      coneGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 55 * u, h * 0.85);
      ctx.lineTo(cx + 55 * u, h * 0.85);
      ctx.lineTo(cx + 210 * u, cy - 120 * u);
      ctx.lineTo(cx - 210 * u, cy - 120 * u);
      ctx.closePath();
      ctx.fill();

      // 3D rotating cube vertices
      const sz = 92 * u;
      const ay = time * 0.9;
      const ax = 0.55 + Math.sin(time * 0.6) * 0.2;
      const verts: [number, number, number][] = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      ];
      const proj = verts.map(([x, y, z]) => {
        const x1 = x * Math.cos(ay) - z * Math.sin(ay);
        const z1 = x * Math.sin(ay) + z * Math.cos(ay);
        const y2 = y * Math.cos(ax) - z1 * Math.sin(ax);
        const z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
        const persp = 3.6 / (3.6 + z2 * 0.5);
        return [cx + x1 * sz * persp, cy + y2 * sz * persp] as [number, number];
      });
      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5 * u;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14 * u;
      for (const [a, b] of edges) {
        ctx.beginPath();
        ctx.moveTo(proj[a][0], proj[a][1]);
        ctx.lineTo(proj[b][0], proj[b][1]);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      // Holographic base emitter ring
      ctx.strokeStyle = 'rgba(34,211,238,0.65)';
      ctx.beginPath();
      ctx.ellipse(cx, h * 0.85, 72 * u, 16 * u, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'anime-speed': {
      // Dynamic anime radial speed lines + slanted action flash
      const cx = w / 2;
      const cy = h * 0.45;
      const lines = 48;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < lines; i++) {
        const a = (i / lines) * Math.PI * 2 + Math.floor(time * 12) * 0.07;
        const inner = (150 + ((i * 37) % 90)) * u;
        const outer = Math.hypot(w, h);
        ctx.lineWidth = (2 + (i % 3) * 2.5) * u;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
      }
      // Accent kinetic diagonal bolt
      ctx.fillStyle = `${r.accent}28`;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.25);
      ctx.lineTo(w, h * 0.14);
      ctx.lineTo(w, h * 0.26);
      ctx.lineTo(0, h * 0.37);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'manga-panel': {
      // Black-and-white halftone manga panels with cobalt accent
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      const step = 18 * u;
      for (let x = 0; x < w; x += step) {
        for (let y = 0; y < h; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 2.2 * u, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6 * u;
      ctx.strokeRect(22 * u, 22 * u, w - 44 * u, h - 44 * u);
      ctx.beginPath();
      ctx.moveTo(22 * u, h * 0.32);
      ctx.lineTo(w - 22 * u, h * 0.26);
      ctx.moveTo(22 * u, h * 0.72);
      ctx.lineTo(w - 22 * u, h * 0.78);
      ctx.stroke();
      break;
    }

    case 'glass-bento': {
      // Sleek modular Bento Grid background cards
      const pad = 28 * u;
      const gap = 16 * u;
      const colW = (w - pad * 2 - gap) / 2;
      const cards = [
        { x: pad, y: h * 0.12, w: colW, h: 120 * u },
        { x: pad + colW + gap, y: h * 0.12, w: colW, h: 120 * u },
        { x: pad, y: h * 0.74, w: w - pad * 2, h: 110 * u },
      ];
      cards.forEach((c, idx) => {
        const lift = Math.sin(time * 1.5 + idx) * 4 * u;
        ctx.fillStyle = r.dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)';
        ctx.strokeStyle = r.dark ? 'rgba(148,163,184,0.22)' : 'rgba(37,99,235,0.18)';
        ctx.lineWidth = 1.5 * u;
        roundRectPath(ctx, c.x, c.y + lift, c.w, c.h, 20 * u);
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'vox-map': {
      // Editorial documentary topographic map + yellow highlight rule
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.14)';
      ctx.lineWidth = 1.5 * u;
      const step = 48 * u;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Yellow Vox top editorial bar
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, w, 14 * u);
      // Map pulse pin
      const pr = (22 + ((time * 30) % 40)) * u;
      ctx.strokeStyle = `rgba(29, 78, 216, ${Math.max(0, 0.5 - ((time * 0.75) % 1) * 0.5)})`;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.2, pr, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'kurzgesagt': {
      // Cosmic concentric vector rings & glowing planets
      const cx = w * 0.5;
      const cy = h * 0.44;
      for (let i = 1; i <= 4; i++) {
        ctx.strokeStyle = `rgba(125, 211, 252, ${0.18 - i * 0.03})`;
        ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.arc(cx, cy, i * 105 * u, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Orbiting bright coral planet
      const pa = time * 0.6;
      const px = cx + Math.cos(pa) * 210 * u;
      const py = cy + Math.sin(pa) * 210 * u;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(px, py, 24 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx - Math.cos(pa * 0.7) * 145 * u, cy - Math.sin(pa * 0.7) * 145 * u, 16 * u, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'swiss-grid': {
      // International Typographic Style architectural grid
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
      ctx.lineWidth = 1.5 * u;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo((w / 4) * i, 0);
        ctx.lineTo((w / 4) * i, h);
        ctx.stroke();
      }
      ctx.fillStyle = r.accent;
      ctx.fillRect(0, 0, 18 * u, h);
      ctx.fillStyle = 'rgba(29, 78, 216, 0.08)';
      ctx.font = `900 ${260 * u}px "Archivo Black", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText('01', w - 24 * u, h * 0.28);
      break;
    }

    case 'brutalist': {
      // Bold thick-bordered neo-brutalist floating shapes with hard black shadows
      const shapes = [
        { x: w * 0.1, y: h * 0.14, rw: 120 * u, rh: 54 * u, col: '#a3e635' },
        { x: w * 0.72, y: h * 0.76, rw: 130 * u, rh: 54 * u, col: '#f97316' },
      ];
      for (const sh of shapes) {
        const y = sh.y + Math.sin(time * 2) * 8 * u;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sh.x + 8 * u, y + 8 * u, sh.rw, sh.rh);
        ctx.fillStyle = sh.col;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4 * u;
        ctx.fillRect(sh.x, y, sh.rw, sh.rh);
        ctx.strokeRect(sh.x, y, sh.rw, sh.rh);
      }
      break;
    }

    case 'risograph': {
      // Overprint cobalt + coral risograph circles & grain
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(30, 64, 175, 0.18)';
      ctx.beginPath();
      ctx.arc(w * 0.25, h * 0.22, 110 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
      ctx.beginPath();
      ctx.arc(w * 0.25 + 18 * u, h * 0.22 + 12 * u, 110 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      break;
    }

    case 'y2k-chrome': {
      // Metallic liquid chrome orbital rings + 4-point Y2K star sparkles
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 6 * u;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.44);
      ctx.rotate(time * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, 240 * u, 72 * u, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 210 * u, 60 * u, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'glitch-vhs': {
      // CRT scanlines + animated RGB glitch slices + REC indicator
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let y = 0; y < h; y += 6 * u) {
        ctx.fillRect(0, y, w, 2 * u);
      }
      const glitchY = ((Math.floor(time * 6) * 173) % Math.max(1, Math.floor(h)));
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.fillRect(0, glitchY, w, 12 * u);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(10 * u, glitchY + 6 * u, w, 8 * u);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(38 * u, 38 * u, 7 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${16 * u}px "Chakra Petch", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('REC ● VHS', 54 * u, 44 * u);
      break;
    }

    case 'code-ide': {
      // Motion Canvas / Remotion style IDE frame in background
      const fx = 28 * u;
      const fy = 28 * u;
      const fw = w - 56 * u;
      const fh = h - 56 * u;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1.5 * u;
      roundRectPath(ctx, fx, fy, fw, fh, 18 * u);
      ctx.fill();
      ctx.stroke();
      // Window traffic dots
      ['#f43f5e', '#facc15', '#22c55e'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx + (24 + i * 20) * u, fy + 22 * u, 5 * u, 0, Math.PI * 2);
        ctx.fill();
      });
      // Faint animated code lines
      for (let row = 0; row < 10; row++) {
        const lineW = (80 + ((row * 53) % 180)) * u;
        ctx.fillStyle = row % 3 === 0 ? 'rgba(56,189,248,0.18)' : 'rgba(148,163,184,0.12)';
        roundRectPath(ctx, fx + 24 * u, fy + (58 + row * 24) * u, lineW, 8 * u, 4 * u);
        ctx.fill();
      }
      break;
    }

    case 'flat-clean':
    default: {
      // Soft blue studio accent circles
      const g1 = ctx.createRadialGradient(w * 0.15, h * 0.15, 10, w * 0.15, h * 0.15, 220 * u);
      g1.addColorStop(0, `${r.accent}22`);
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.85, h * 0.82, 10, w * 0.85, h * 0.82, 240 * u);
      g2.addColorStop(0, `${r.accent2}20`);
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
      break;
    }
  }
  ctx.restore();
}

function drawIsoCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  col1: string,
  col2: string,
  u: number
) {
  const dx = size * 0.866;
  const dy = size * 0.5;
  ctx.save();
  // Top face
  ctx.fillStyle = `${col1}30`;
  ctx.strokeStyle = col1;
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - dx, cy - dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Left face
  ctx.fillStyle = `${col2}26`;
  ctx.beginPath();
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx - dx, cy + dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right face
  ctx.fillStyle = `${col1}18`;
  ctx.beginPath();
  ctx.moveTo(cx + dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSolidIsoCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  topCol: string,
  sideCol: string,
  strokeCol: string,
  u: number
) {
  const dx = size * 0.866;
  const dy = size * 0.5;
  ctx.save();
  ctx.lineWidth = 2 * u;
  ctx.strokeStyle = strokeCol;
  // Top face
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - dx, cy - dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Left face
  ctx.fillStyle = sideCol;
  ctx.beginPath();
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx - dx, cy + dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right face (slightly shaded)
  ctx.fillStyle = sideCol;
  ctx.beginPath();
  ctx.moveTo(cx + dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBevelBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bw: number,
  bh: number,
  mainCol: string,
  shadeCol: string,
  u: number,
  radius = 6 * u
) {
  ctx.save();
  ctx.fillStyle = shadeCol;
  roundRectPath(ctx, x + 5 * u, y + 5 * u, bw, bh, radius);
  ctx.fill();
  ctx.fillStyle = mainCol;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 2 * u;
  roundRectPath(ctx, x, y, bw, bh, radius);
  ctx.fill();
  ctx.stroke();
  // Specular highlight strip
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRectPath(ctx, x + 4 * u, y + 4 * u, bw - 8 * u, Math.max(5 * u, bh * 0.16), radius * 0.5);
  ctx.fill();
  ctx.restore();
}

function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camera: CameraMotion,
  progress: number,
  localTime: number,
  sceneIndex: number
) {
  const effective: CameraMotion =
    camera === 'auto'
      ? (['zoom-in', 'pan-right', 'zoom-out', 'tilt-up', 'pan-left', 'handheld'][
          sceneIndex % 6
        ] as CameraMotion)
      : camera;

  ctx.translate(w / 2, h / 2);
  switch (effective) {
    case 'zoom-in': {
      const s = 1 + progress * 0.08;
      ctx.scale(s, s);
      break;
    }
    case 'zoom-out': {
      const s = 1.08 - progress * 0.08;
      ctx.scale(s, s);
      break;
    }
    case 'pan-left':
      ctx.translate((0.5 - progress) * w * 0.04, 0);
      break;
    case 'pan-right':
      ctx.translate((progress - 0.5) * w * 0.04, 0);
      break;
    case 'tilt-up':
      ctx.translate(0, (0.5 - progress) * h * 0.035);
      break;
    case 'tilt-down':
      ctx.translate(0, (progress - 0.5) * h * 0.035);
      break;
    case 'tilt':
      ctx.rotate(Math.sin(progress * Math.PI) * 0.03);
      break;
    case 'handheld':
      ctx.translate(Math.sin(localTime * 2.4) * 5, Math.cos(localTime * 1.9) * 4);
      break;
    case 'crash': {
      const k = easeOutCubic(Math.min(1, localTime / 0.28));
      const s = 1.24 - 0.24 * k;
      ctx.scale(s, s);
      break;
    }
    case 'push': {
      const s = 1 + progress * 0.11;
      ctx.scale(s, s);
      break;
    }
    case 'pull': {
      const s = 1.11 - progress * 0.11;
      ctx.scale(s, s);
      break;
    }
    case 'orbit': {
      const a = (progress - 0.5) * 0.05;
      ctx.rotate(a);
      ctx.translate(Math.sin(progress * Math.PI) * w * 0.025, Math.cos(progress * Math.PI) * h * 0.012);
      ctx.scale(1.04, 1.04);
      break;
    }
    case 'shake': {
      const decay = Math.max(0.25, 1 - localTime * 0.45);
      ctx.translate(Math.sin(localTime * 32) * 7 * decay, Math.cos(localTime * 27) * 5 * decay);
      break;
    }
    default:
      break;
  }
  ctx.translate(-w / 2, -h / 2);
}

function applyTransitionTransform(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  transition: TransitionType,
  localTime: number,
  sceneIndex: number
) {
  const transDur = 0.35;
  if (localTime >= transDur || sceneIndex === 0) return;
  const p = easeOutCubic(localTime / transDur);
  const inv = 1 - p;
  const effective: TransitionType =
    transition === 'auto'
      ? (['whip-left', 'zoom', 'slide-up', 'whip-right', 'fade'][sceneIndex % 5] as TransitionType)
      : transition;

  switch (effective) {
    case 'whip-left':
      ctx.translate(w * inv * 0.35, 0);
      ctx.globalAlpha = 0.25 + p * 0.75;
      break;
    case 'whip-right':
      ctx.translate(-w * inv * 0.35, 0);
      ctx.globalAlpha = 0.25 + p * 0.75;
      break;
    case 'slide-up':
      ctx.translate(0, h * inv * 0.25);
      ctx.globalAlpha = 0.25 + p * 0.75;
      break;
    case 'slide-down':
      ctx.translate(0, -h * inv * 0.25);
      ctx.globalAlpha = 0.25 + p * 0.75;
      break;
    case 'zoom': {
      const s = 0.88 + p * 0.12;
      ctx.translate(w / 2, h / 2);
      ctx.scale(s, s);
      ctx.translate(-w / 2, -h / 2);
      ctx.globalAlpha = p;
      break;
    }
    case 'fade':
    default:
      ctx.globalAlpha = p;
      break;
  }
}

function drawSceneVisualGraphic(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: Project,
  scene: SceneItem,
  sceneIndex: number,
  localTime: number,
  progress: number,
  r: StyleDefinition['render']
) {
  const u = Math.min(w, h) / 720;
  const enter = easeOutBack(Math.min(1, localTime / 0.55));
  const cx = w / 2;
  const isCharacterFloorStyle =
    r.pattern === 'roblox3d' || r.pattern === 'voxel3d' || r.pattern === 'lego3d';
  const stageY = isCharacterFloorStyle ? h * 0.28 : h * 0.42;
  const cardW = Math.min(w * 0.84, 580 * u);
  const cardH = isCharacterFloorStyle
    ? Math.min(h * 0.26, 270 * u)
    : Math.min(h * 0.38, 360 * u);

  // If scene has an attached project photo, render Photo Showcase card!
  const photo = scene.photoId ? project.photos.find((p) => p.id === scene.photoId) : null;
  const photoImg = photo ? getCachedImage(photo.dataUrl) : null;

  ctx.save();
  ctx.translate(cx, stageY);
  ctx.scale(0.86 + enter * 0.14, 0.86 + enter * 0.14);

  if (photo && photoImg) {
    const fw = cardW * 0.92;
    const fh = cardH * 1.05;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 28 * u;
    ctx.shadowOffsetY = 12 * u;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, 22 * u);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.save();
    roundRectPath(ctx, -fw / 2 + 12 * u, -fh / 2 + 12 * u, fw - 24 * u, fh - 56 * u, 16 * u);
    ctx.clip();
    const imgAspect = photoImg.naturalWidth / photoImg.naturalHeight;
    const boxW = fw - 24 * u;
    const boxH = fh - 56 * u;
    const boxAspect = boxW / boxH;
    let dw = boxW;
    let dh = boxH;
    if (imgAspect > boxAspect) {
      dh = boxH;
      dw = boxH * imgAspect;
    } else {
      dw = boxW;
      dh = boxW / imgAspect;
    }
    const ken = 1 + progress * 0.08;
    ctx.drawImage(photoImg, (-dw * ken) / 2, (-dh * ken) / 2 - 16 * u, dw * ken, dh * ken);
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${18 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(photo.description || photo.name, 0, fh / 2 - 18 * u);
    ctx.restore();
    return;
  }

  // Scene Badge Pill at Top of Visual Stage
  const badgeText = (scene.metricBadge || `SCENE ${String(sceneIndex + 1).padStart(2, '0')}`).toUpperCase();
  ctx.font = `800 ${16 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
  const badgeW = ctx.measureText(badgeText).width + 36 * u;
  ctx.fillStyle = r.accent;
  roundRectPath(ctx, -badgeW / 2, -cardH / 2 - 44 * u, badgeW, 32 * u, 999);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 0, -cardH / 2 - 28 * u);

  // Main Procedural Visual Card by visualType
  switch (scene.visualType) {
    case 'stat-chart': {
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r, u);
      const bars = [0.32, 0.54, 0.44, 0.78, 0.96];
      const barGap = 18 * u;
      const innerW = cardW - 84 * u;
      const bw = (innerW - barGap * (bars.length - 1)) / bars.length;
      const baseLine = cardH / 2 - 52 * u;
      const maxBarH = cardH * 0.56;

      bars.forEach((val, i) => {
        const delay = i * 0.08;
        const grow = easeOutCubic(Math.max(0, (localTime - delay) / 0.65));
        const bh = val * maxBarH * grow;
        const bx = -innerW / 2 + i * (bw + barGap);
        ctx.fillStyle = i === bars.length - 1 ? r.accent : `${r.accent2}66`;
        roundRectPath(ctx, bx, baseLine - bh, bw, bh, 10 * u);
        ctx.fill();
      });

      const bigStat = scene.metricBadge || '87%';
      ctx.fillStyle = r.textColor;
      ctx.font = `800 ${42 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(bigStat, -cardW / 2 + 32 * u, -cardH / 2 + 44 * u);

      ctx.fillStyle = r.mutedColor;
      ctx.font = `600 ${16 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(scene.highlightWord ? `Fokus: ${scene.highlightWord}` : 'Peningkatan signifikan', -cardW / 2 + 32 * u, -cardH / 2 + 78 * u);
      break;
    }

    case 'ui-card': {
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r, u);
      // Browser window top dots
      const topY = -cardH / 2 + 24 * u;
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(-cardW / 2 + 26 * u + i * 18 * u, topY, 5.5 * u, 0, Math.PI * 2);
        ctx.fill();
      });
      // Address pill
      ctx.fillStyle = r.dark ? 'rgba(255,255,255,0.08)' : '#f1f5f9';
      roundRectPath(ctx, -cardW / 2 + 86 * u, topY - 10 * u, cardW - 114 * u, 20 * u, 999);
      ctx.fill();

      // Animated progress metric inside UI
      const progVal = easeOutCubic(Math.min(1, localTime / 1.1));
      ctx.fillStyle = r.textColor;
      ctx.font = `800 ${28 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(scene.highlightWord ? scene.highlightWord.toUpperCase() : 'SISTEM AKTIF', -cardW / 2 + 32 * u, -10 * u);

      // Progress track
      const trackW = cardW - 64 * u;
      ctx.fillStyle = r.dark ? 'rgba(255,255,255,0.12)' : '#e2e8f0';
      roundRectPath(ctx, -cardW / 2 + 32 * u, 26 * u, trackW, 20 * u, 999);
      ctx.fill();
      ctx.fillStyle = r.accent;
      roundRectPath(ctx, -cardW / 2 + 32 * u, 26 * u, Math.max(20 * u, trackW * progVal), 20 * u, 999);
      ctx.fill();

      // Animated floating pointer cursor
      const curX = -cardW * 0.25 + Math.sin(localTime * 1.6) * cardW * 0.35;
      const curY = 72 * u + Math.cos(localTime * 2) * 14 * u;
      ctx.fillStyle = r.accent2;
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX + 20 * u, curY + 12 * u);
      ctx.lineTo(curX + 10 * u, curY + 16 * u);
      ctx.lineTo(curX + 6 * u, curY + 26 * u);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'checklist': {
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r, u);
      const items = [
        'Matikan notifikasi & distraksi',
        'Fokus pada satu target utama',
        'Selesaikan dalam satu blok waktu',
      ];
      // Extract meaningful short phrases from narration if available
      const parts = scene.narration
        .split(/[,:;.]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 6);
      const list = parts.length >= 2 ? parts.slice(0, 3) : items;

      list.forEach((item, idx) => {
        const appear = easeOutBack(Math.max(0, Math.min(1, (localTime - idx * 0.32) / 0.45)));
        const rowY = -cardH / 2 + 62 * u + idx * 84 * u;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, appear));
        ctx.translate((1 - appear) * 28 * u, 0);

        // Check circle
        ctx.fillStyle = r.accent;
        ctx.beginPath();
        ctx.arc(-cardW / 2 + 46 * u, rowY, 17 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3 * u;
        ctx.beginPath();
        ctx.moveTo(-cardW / 2 + 38 * u, rowY);
        ctx.lineTo(-cardW / 2 + 44 * u, rowY + 6 * u);
        ctx.lineTo(-cardW / 2 + 54 * u, rowY - 6 * u);
        ctx.stroke();

        // Label
        ctx.fillStyle = r.textColor;
        ctx.font = `700 ${20 * u}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const trimmed = item.length > 34 ? `${item.slice(0, 33)}…` : item;
        ctx.fillText(trimmed, -cardW / 2 + 78 * u, rowY);
        ctx.restore();
      });
      break;
    }

    case 'comparison': {
      const halfW = (cardW - 20 * u) / 2;
      // Left card (Before)
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, halfW, cardH, r, u);
      ctx.fillStyle = '#ef4444';
      ctx.font = `800 ${20 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✕ CARA LAMA', -cardW / 2 + halfW / 2, -cardH / 2 + 46 * u);
      // Tangled lines graphic
      ctx.strokeStyle = '#ef444488';
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const y = -30 * u + i * 24 * u;
        ctx.moveTo(-cardW / 2 + 28 * u, y);
        ctx.quadraticCurveTo(-cardW / 2 + halfW / 2, y + Math.sin(localTime * 3 + i) * 26 * u, -cardW / 2 + halfW - 28 * u, y + (i % 2 === 0 ? 18 : -18) * u);
      }
      ctx.stroke();

      // Right card (After)
      drawPanelSurface(ctx, 10 * u, -cardH / 2, halfW, cardH, r, u, r.accent);
      ctx.fillStyle = r.accent;
      ctx.font = `800 ${20 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✓ CARA SAT-SET', 10 * u + halfW / 2, -cardH / 2 + 46 * u);
      // Straight aligned arrow beam
      const arrowProg = easeOutCubic(Math.min(1, localTime / 0.8));
      ctx.strokeStyle = r.accent;
      ctx.lineWidth = 6 * u;
      ctx.beginPath();
      ctx.moveTo(36 * u, 20 * u);
      ctx.lineTo(36 * u + (halfW - 72 * u) * arrowProg, 20 * u);
      ctx.stroke();

      // Center VS badge
      ctx.fillStyle = r.accent2;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${18 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', 0, 0);
      break;
    }

    case 'character-story': {
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r, u);
      // Stylized expressive geometric narrator character
      const bob = Math.sin(localTime * 3.5) * 6 * u;
      ctx.save();
      ctx.translate(0, 18 * u + bob);
      // Shoulders
      ctx.fillStyle = r.accent;
      roundRectPath(ctx, -64 * u, 22 * u, 128 * u, 82 * u, 38 * u);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -34 * u, 42 * u, 0, Math.PI * 2);
      ctx.fill();
      // Character accessory based on preset
      if (project.character.presetId === 'muslim-male') {
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, -34 * u, -82 * u, 68 * u, 28 * u, 8 * u);
        ctx.fill();
      } else if (project.character.presetId === 'hijab-female') {
        ctx.strokeStyle = r.accent2;
        ctx.lineWidth = 14 * u;
        ctx.beginPath();
        ctx.arc(0, -34 * u, 46 * u, Math.PI * 0.8, Math.PI * 2.2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, -44 * u, 40 * u, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      // Eyes & smile
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-14 * u, -36 * u, 4.5 * u, 0, Math.PI * 2);
      ctx.arc(14 * u, -36 * u, 4.5 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(0, -24 * u, 12 * u, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Speech bubble
      ctx.fillStyle = r.accent2;
      roundRectPath(ctx, 56 * u, -96 * u, 128 * u, 44 * u, 16 * u);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${15 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(scene.highlightWord || 'Simak ini!', 120 * u, -74 * u);
      ctx.restore();
      break;
    }

    case 'quote-card': {
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r, u, r.accent);
      ctx.fillStyle = `${r.accent}35`;
      ctx.font = `800 ${110 * u}px Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText('“', -cardW / 2 + 24 * u, -cardH / 2 + 78 * u);

      ctx.fillStyle = r.textColor;
      ctx.font = `700 ${26 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      const lines = wrapTextLines(ctx, scene.narration, cardW - 84 * u).slice(0, 4);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 0, -((lines.length - 1) * 18 * u) + idx * 36 * u);
      });
      break;
    }

    case 'icon-spotlight': {
      // Glowing concentric rings + animated icon glyph
      for (let i = 3; i >= 1; i--) {
        ctx.fillStyle = `${r.accent}${i === 1 ? '30' : i === 2 ? '1c' : '0e'}`;
        ctx.beginPath();
        ctx.arc(0, 0, (66 * i + Math.sin(localTime * 3 + i) * 8) * u, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = r.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 62 * u, 0, Math.PI * 2);
      ctx.fill();
      // Lightning / Spark icon
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(8 * u, -34 * u);
      ctx.lineTo(-22 * u, 4 * u);
      ctx.lineTo(-2 * u, 4 * u);
      ctx.lineTo(-10 * u, 34 * u);
      ctx.lineTo(24 * u, -6 * u);
      ctx.lineTo(4 * u, -6 * u);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = r.textColor;
      ctx.font = `800 ${28 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(scene.highlightWord || scene.metricBadge || 'POIN KUNCI', 0, 118 * u);
      break;
    }

    case 'chapter-title':
    case 'kinetic-hero':
    default: {
      drawPanelSurface(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r, u);
      // Big animated kinetic headline derived from narration + highlight word
      const focusTitle = scene.highlightWord
        ? scene.highlightWord.toUpperCase()
        : (scene.narration.split(/\s+/).slice(0, 3).join(' ') || 'MOTION AI').toUpperCase();

      ctx.fillStyle = r.accent;
      ctx.font = `900 ${48 * u}px "${r.font}", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(focusTitle.slice(0, 20), 0, -24 * u);

      // Decorative animated underline sweep
      const lineW = Math.min(cardW * 0.6, 260 * u) * easeOutCubic(Math.min(1, localTime / 0.55));
      ctx.fillStyle = r.accent2;
      roundRectPath(ctx, -lineW / 2, 16 * u, lineW, 8 * u, 999);
      ctx.fill();

      // Viewer-facing concise excerpt from narration (NEVER leak internal director visualNote!)
      ctx.fillStyle = r.mutedColor;
      ctx.font = `600 ${17 * u}px "Plus Jakarta Sans", sans-serif`;
      const excerpt = scene.narration.length > 88 ? `${scene.narration.slice(0, 86)}…` : scene.narration;
      const subLines = wrapTextLines(ctx, excerpt, cardW - 72 * u).slice(0, 2);
      subLines.forEach((ln, idx) => {
        ctx.fillText(ln, 0, 56 * u + idx * 26 * u);
      });
      break;
    }
  }
  ctx.restore();
}

function drawPanelSurface(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: StyleDefinition['render'],
  u: number,
  borderAccent?: string
) {
  ctx.save();
  ctx.shadowColor = r.dark ? 'rgba(0,0,0,0.45)' : 'rgba(15, 23, 42, 0.12)';
  ctx.shadowBlur = 24 * u;
  ctx.shadowOffsetY = 10 * u;
  ctx.fillStyle = r.surface;
  roundRectPath(ctx, x, y, w, h, 24 * u);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = borderAccent || (r.dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(37, 99, 235, 0.22)');
  ctx.lineWidth = r.strokeWidth * u;
  ctx.stroke();
  ctx.restore();
}

function getSubtitleChunks(text: string, mode: Project['subtitle']['wordsPerChunk']): string[][] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  if (mode === 'sentence') return [words];
  const size = mode === '2-3' ? 3 : Number(mode) || 3;
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += size) {
    chunks.push(words.slice(i, i + size));
  }
  return chunks;
}

function drawSubtitles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: Project,
  scene: SceneItem,
  progress: number,
  localTime: number,
  r: StyleDefinition['render']
) {
  const sub = project.subtitle;
  if (sub.styleId === 'tanpa-subtitle' || !scene.narration.trim()) return;

  const u = Math.min(w, h) / 720;
  const override = sub.scope === 'scene' ? sub.sceneOverrides[scene.id] : undefined;
  const posX = ((override?.posX ?? sub.posX) / 100) * w;
  const posY = ((override?.posY ?? sub.posY) / 100) * h;
  const rotRad = (((override?.rotation ?? sub.rotation) || 0) * Math.PI) / 180;

  const allWords = scene.narration.trim().split(/\s+/).filter(Boolean);
  const chunks = getSubtitleChunks(scene.narration, sub.styleId === 'satu-kata' ? '2-3' : sub.wordsPerChunk);
  if (!chunks.length) return;

  // Use exact Satset word-level timestamps (`scene.wordAt`) when present!
  let globalWordIdx = Math.min(allWords.length - 1, Math.floor(progress * allWords.length));
  if (Array.isArray(scene.wordAt) && scene.wordAt.length > 0) {
    let found = 0;
    for (let i = 0; i < Math.min(allWords.length, scene.wordAt.length); i++) {
      if (localTime >= scene.wordAt[i]) found = i;
    }
    globalWordIdx = Math.min(allWords.length - 1, found);
  }

  let activeWords: string[] = [];
  let activeWordIdxInChunk = 0;

  if (sub.styleId === 'satu-kata') {
    activeWords = [allWords[globalWordIdx]];
    activeWordIdxInChunk = 0;
  } else {
    let seen = 0;
    let targetChunk = 0;
    let idxInChunk = 0;
    for (let ci = 0; ci < chunks.length; ci++) {
      if (globalWordIdx < seen + chunks[ci].length || ci === chunks.length - 1) {
        targetChunk = ci;
        idxInChunk = Math.max(0, Math.min(chunks[ci].length - 1, globalWordIdx - seen));
        break;
      }
      seen += chunks[ci].length;
    }
    activeWords = chunks[targetChunk];
    activeWordIdxInChunk = idxInChunk;
  }

  const fontSize = Math.round(34 * u * (sub.sizePct / 100));
  const maxWidth = w * (sub.maxWidthPct / 100);
  const styleId: SubtitleStyleId = sub.styleId;

  ctx.save();
  ctx.translate(posX, posY);
  ctx.rotate(rotRad);
  ctx.font = `800 ${fontSize}px "${sub.font}", "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fullText = activeWords.join(' ');
  const displayText =
    styleId === 'mesin-ketik'
      ? fullText.slice(0, Math.max(1, Math.ceil(((progress * chunks.length) % 1 || 0.99) * fullText.length)))
      : fullText;

  const measuredW = Math.min(maxWidth, ctx.measureText(displayText).width);
  const padX = 22 * u;
  const padY = 14 * u;
  const boxW = measuredW + padX * 2;
  const boxH = fontSize + padY * 2;

  // Draw subtitle container backdrop per style
  switch (styleId) {
    case 'kotak-putih':
      ctx.fillStyle = '#ffffff';
      roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 14 * u);
      ctx.fill();
      break;
    case 'kotak-gelap':
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 14 * u);
      ctx.fill();
      break;
    case 'stiker-kertas':
      ctx.save();
      ctx.rotate(-0.025);
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = 12 * u;
      ctx.fillStyle = '#ffffff';
      roundRectPath(ctx, -boxW / 2 - 4 * u, -boxH / 2 - 4 * u, boxW + 8 * u, boxH + 8 * u, 16 * u);
      ctx.fill();
      ctx.restore();
      break;
    case 'kartu-selotip':
      ctx.fillStyle = '#fef9c3';
      roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 8 * u);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.fillRect(-34 * u, -boxH / 2 - 10 * u, 68 * u, 16 * u);
      break;
    case 'panduan-atas':
    case 'elegan-atas':
      ctx.fillStyle = 'rgba(29, 78, 216, 0.92)';
      roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 999);
      ctx.fill();
      break;
    default:
      break;
  }

  // Render words (with karaoke/highlight support)
  if (
    styleId === 'karaoke' ||
    styleId === 'karaoke-redup' ||
    styleId === 'sorot-kata' ||
    styleId === 'pop-tebal' ||
    styleId === 'garis-bawah'
  ) {
    const spaceW = Math.max(ctx.measureText(' ').width * 1.9, fontSize * 0.42) + 6 * u;
    const widths = activeWords.map((word) => ctx.measureText(word).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, activeWords.length - 1);
    let cursorX = -Math.min(maxWidth, totalW) / 2;
    const scaleFit = totalW > maxWidth ? maxWidth / totalW : 1;
    ctx.scale(scaleFit, scaleFit);
    if (scaleFit < 1) cursorX = -totalW / 2;

    activeWords.forEach((word, i) => {
      const ww = widths[i];
      const cxWord = cursorX + ww / 2;
      const isHighlighted =
        scene.highlightWord &&
        word.toLowerCase().includes(scene.highlightWord.toLowerCase().split(' ')[0]);
      const isCurrent = i === activeWordIdxInChunk;

      if (styleId === 'sorot-kata' && (isCurrent || isHighlighted)) {
        ctx.fillStyle = '#2563eb';
        roundRectPath(ctx, cursorX - 8 * u, -fontSize * 0.62, ww + 16 * u, fontSize * 1.24, 10 * u);
        ctx.fill();
      }

      if (styleId === 'garis-bawah' && (isCurrent || isHighlighted)) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cursorX, fontSize * 0.45, ww, 5 * u);
      }

      ctx.save();
      if (styleId === 'pop-tebal' && isCurrent) {
        ctx.translate(cxWord, -4 * u);
        ctx.scale(1.1, 1.1);
        ctx.translate(-cxWord, 0);
      }

      if (styleId === 'pop-tebal' || styleId === 'karaoke' || styleId === 'karaoke-redup') {
        ctx.lineWidth = 5.5 * u;
        ctx.strokeStyle = '#0f172a';
        ctx.lineJoin = 'round';
        ctx.strokeText(word, cxWord, 0);
      }

      if (styleId === 'karaoke-redup' && !isCurrent) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
      } else if (isHighlighted || (styleId === 'karaoke' && isCurrent)) {
        ctx.fillStyle = '#38bdf8';
      } else if (styleId === 'sorot-kata' && isCurrent) {
        ctx.fillStyle = '#ffffff';
      } else if (styleId === 'sorot-kata' || styleId === 'garis-bawah') {
        ctx.fillStyle = r.dark ? '#f8fafc' : '#0f172a';
      } else {
        ctx.fillStyle = '#ffffff';
      }

      ctx.fillText(word, cxWord, 0);
      ctx.restore();
      cursorX += ww + spaceW;
    });
  } else {
    // Single-line styles (Glitch, Neon, Boxed, Typewriter, Handwriting, etc.)
    if (styleId === 'glitch') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(displayText, -3 * u, 0, maxWidth);
      ctx.fillStyle = '#f43f5e';
      ctx.fillText(displayText, 3 * u, 0, maxWidth);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(displayText, 0, 0, maxWidth);
    } else if (styleId === 'neon') {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18 * u;
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(displayText, 0, 0, maxWidth);
    } else if (styleId === 'kotak-putih' || styleId === 'stiker-kertas' || styleId === 'kartu-selotip') {
      ctx.fillStyle = '#0f172a';
      ctx.fillText(displayText, 0, 0, maxWidth);
    } else if (styleId === 'tulisan-tangan' || styleId === 'mesin-ketik') {
      ctx.fillStyle = r.dark ? '#f8fafc' : '#0f172a';
      ctx.fillText(displayText, 0, 0, maxWidth);
    } else {
      ctx.lineWidth = 6 * u;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(displayText, 0, 0, maxWidth);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(displayText, 0, 0, maxWidth);
    }
  }

  ctx.restore();
}

function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, project: Project) {
  const wm = project.watermark;
  const u = Math.min(w, h) / 720;

  if (wm.textEnabled && wm.text.trim()) {
    const coords = anchorToCoords(wm.textAnchor);
    const x = (coords.x / 100) * w;
    const y = (coords.y / 100) * h;
    const fontSize = Math.round(18 * u * (wm.textSizePct / 100));

    ctx.save();
    ctx.globalAlpha = wm.textOpacityPct / 100;
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(wm.text).width;

    if (wm.textStyle === 'pill') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      roundRectPath(ctx, x - tw / 2 - 14 * u, y - fontSize * 0.8, tw + 28 * u, fontSize * 1.6, 999);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(wm.text, x, y);
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 6 * u;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(wm.text, x, y);
    }
    ctx.restore();
  }

  if (wm.logoDataUrl) {
    const img = getCachedImage(wm.logoDataUrl);
    if (img) {
      const lx = (wm.logoPosX / 100) * w;
      const ly = (wm.logoPosY / 100) * h;
      const maxDim = w * (wm.logoSizePct / 100);
      const ratio = img.naturalWidth / img.naturalHeight;
      const dw = ratio >= 1 ? maxDim : maxDim * ratio;
      const dh = ratio >= 1 ? maxDim / ratio : maxDim;
      ctx.save();
      ctx.globalAlpha = wm.logoOpacityPct / 100;
      ctx.drawImage(img, lx - dw / 2, ly - dh / 2, dw, dh);
      ctx.restore();
    }
  }
}

export function drawThumbnailOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: Project
) {
  const th = project.thumbnail;
  const u = Math.min(w, h) / 720;

  if (th.customCoverDataUrl) {
    const img = getCachedImage(th.customCoverDataUrl);
    if (img) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = w / h;
      let dw = w;
      let dh = h;
      if (imgAspect > boxAspect) {
        dh = h;
        dw = h * imgAspect;
      } else {
        dw = w;
        dh = w / imgAspect;
      }
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      return;
    }
  }

  const headline = (th.headlineOverride || project.title || 'VIDEO ANIMASI AI').toUpperCase();
  const accent = th.accentColor || '#2563eb';
  const light = th.lightColor || '#ffffff';
  const dark = th.darkColor || '#0f172a';

  ctx.save();
  // Slight dim veil for thumbnail pop
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  switch (th.templateId) {
    case 'breaking-news': {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, h * 0.64, w, 46 * u);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${22 * u}px "Archivo Black", sans-serif`;
      ctx.fillText('● BREAKING INFO', w / 2, h * 0.64 + 23 * u);

      ctx.fillStyle = dark;
      ctx.fillRect(0, h * 0.64 + 46 * u, w, 130 * u);
      ctx.fillStyle = light;
      ctx.font = `800 ${32 * u}px "Montserrat", sans-serif`;
      const lines = wrapTextLines(ctx, headline, w * 0.86).slice(0, 2);
      lines.forEach((ln, i) => ctx.fillText(ln, w / 2, h * 0.64 + 86 * u + i * 42 * u));
      break;
    }

    case 'garis-polisi': {
      ctx.save();
      ctx.translate(w / 2, h * 0.5);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-w, -58 * u, w * 2, 116 * u);
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${38 * u}px "Archivo Black", sans-serif`;
      ctx.fillText(headline.slice(0, 24), 0, 0);
      ctx.restore();
      break;
    }

    case 'kamera-rec': {
      // Viewfinder corner brackets + REC dot
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * u;
      const m = 36 * u;
      const len = 44 * u;
      [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1],
      ].forEach(([cx, cy, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + sy * len);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + sx * len, cy);
        ctx.stroke();
      });
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(m + 24 * u, m + 28 * u, 10 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${20 * u}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('REC 00:00:01', m + 44 * u, m + 28 * u);
      ctx.textAlign = 'center';
      ctx.font = `900 ${46 * u}px "Montserrat", sans-serif`;
      const lines = wrapTextLines(ctx, headline, w * 0.8).slice(0, 3);
      lines.forEach((ln, i) => ctx.fillText(ln, w / 2, h * 0.48 + (i - 0.5) * 54 * u));
      break;
    }

    case 'notifikasi': {
      const nw = w * 0.86;
      const nh = 165 * u;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      roundRectPath(ctx, (w - nw) / 2, h * 0.38, nw, nh, 24 * u);
      ctx.fill();
      ctx.fillStyle = accent;
      roundRectPath(ctx, (w - nw) / 2 + 20 * u, h * 0.38 + 20 * u, 44 * u, 44 * u, 12 * u);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.font = `700 ${16 * u}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText('PENGINGAT PENTING · BARU SAJA', (w - nw) / 2 + 78 * u, h * 0.38 + 42 * u);
      ctx.fillStyle = dark;
      ctx.font = `800 ${26 * u}px "Plus Jakarta Sans", sans-serif`;
      const lines = wrapTextLines(ctx, headline, nw - 44 * u).slice(0, 2);
      lines.forEach((ln, i) => ctx.fillText(ln, (w - nw) / 2 + 22 * u, h * 0.38 + 98 * u + i * 34 * u));
      break;
    }

    case 'stempel':
    default: {
      ctx.save();
      ctx.translate(w / 2, h * 0.48);
      if (th.templateId === 'stempel') ctx.rotate(-0.08);
      ctx.font = `900 ${44 * u}px "Archivo Black", "Montserrat", sans-serif`;
      const lines = wrapTextLines(ctx, headline, w * 0.78).slice(0, 3);
      const boxH = lines.length * 56 * u + 48 * u;
      const boxW = w * 0.86;

      ctx.fillStyle = th.templateId === 'kaca-buram' ? 'rgba(15, 23, 42, 0.72)' : dark;
      roundRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 20 * u);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6 * u;
      ctx.stroke();

      lines.forEach((ln, idx) => {
        ctx.fillStyle = idx === 0 ? accent : light;
        ctx.fillText(ln, 0, -((lines.length - 1) * 28 * u) + idx * 56 * u);
      });
      ctx.restore();
      break;
    }
  }
  ctx.restore();
}

export function renderProjectFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: Project,
  style: StyleDefinition,
  timeSec: number,
  options?: {
    forceThumbnailOnly?: boolean;
    suppressThumbnail?: boolean;
    overrideSceneIndex?: number;
    onSfx?: SatsetSfxCallback;
  }
) {
  ctx.clearRect(0, 0, w, h);

  const showHookThumb =
    !options?.suppressThumbnail &&
    (options?.forceThumbnailOnly ||
      (project.thumbnail.enabled &&
        typeof options?.overrideSceneIndex !== 'number' &&
        timeSec < 0.5 &&
        timeSec >= 0));

  let sceneInfo = getSceneAtTime(project.scenes, timeSec);
  if (typeof options?.overrideSceneIndex === 'number' && project.scenes[options.overrideSceneIndex]) {
    const s = project.scenes[options.overrideSceneIndex];
    sceneInfo = { scene: s, index: options.overrideSceneIndex, localTime: 1.5, progress: 0.4, startTime: 0 };
  }

  const { scene, index, localTime, progress } = sceneInfo;
  const r = resolvePalette(project, style, scene);
  const speed = project.tempo === 'energetic' ? 1.35 : 0.75;

  const hasCustomSatsetCode = Boolean(scene.code && scene.code.trim().length > 0);
  const bgSpecEntry =
    hasCustomSatsetCode && project.bgSpec
      ? project.bgSpec[scene.satsetTheme || 'paper'] || Object.values(project.bgSpec)[0]
      : undefined;

  if (bgSpecEntry) {
    drawSatsetBgSpec(ctx, w, h, bgSpecEntry, timeSec);
  } else {
    drawStyleBackground(ctx, w, h, timeSec, r, speed);
  }

  if (!showHookThumb) {
    ctx.save();
    applyTransitionTransform(ctx, w, h, project.transition, localTime, index);
    applyCameraTransform(ctx, w, h, scene.camera, progress, localTime, index);

    let renderedByCode = false;
    if (hasCustomSatsetCode && scene.code) {
      renderedByCode = runSatsetSceneCode(
        ctx,
        w,
        h,
        scene.code,
        localTime,
        scene.duration,
        project.subtitle.font || r.font,
        options?.onSfx
      );
    }
    if (!renderedByCode) {
      drawSceneVisualGraphic(ctx, w, h, project, scene, index, localTime, progress, r);
    }
    ctx.restore();
  }

  if (showHookThumb) {
    drawThumbnailOverlay(ctx, w, h, project);
  } else {
    drawSubtitles(ctx, w, h, project, scene, progress, localTime, r);
  }

  drawWatermark(ctx, w, h, project);
}

export function renderStyleDemoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: StyleDefinition,
  timeSec: number,
  compactCard = false
) {
  ctx.clearRect(0, 0, w, h);
  drawStyleBackground(ctx, w, h, timeSec, style.render, 1.1);

  const showcasePatterns = new Set([
    'roblox3d',
    'voxel3d',
    'lego3d',
    'clay3d',
    'lowpoly3d',
    'hologram3d',
    'anime-speed',
    'kurzgesagt',
    'y2k-chrome',
    'glitch-vhs',
  ]);

  if (showcasePatterns.has(style.render.pattern)) {
    const u = Math.min(w, h) / 720;
    ctx.save();
    // Crisp floating label pill near top so the 3D artwork (Roblox avatar, Voxel, Hologram, etc.) stays fully visible!
    const pillW = Math.min(w * 0.84, 520 * u);
    const pillH = (compactCard ? 92 : 108) * u;
    const px = (w - pillW) / 2;
    const py = h * 0.13;
    ctx.fillStyle = style.render.dark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = style.render.accent;
    ctx.lineWidth = 3.5 * u;
    roundRectPath(ctx, px, py, pillW, pillH, 24 * u);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.render.dark ? '#ffffff' : '#0f172a';
    ctx.font = `900 ${(compactCard ? 46 : 52) * u}px "${style.render.font}", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.name.toUpperCase(), w / 2, py + pillH * 0.5);
    ctx.restore();
    return;
  }

  const demoScene: SceneItem = {
    id: 'demo',
    duration: 4,
    narration: `${style.name} siap membuat videomu tampil beda.`,
    visualNote: style.description,
    highlightWord: style.name.split(' ')[0],
    camera: 'zoom-in',
    photoId: null,
    themeOverride: 'auto',
    visualType:
      style.mode === '3D'
        ? 'stat-chart'
        : style.category === 'Teknologi & Data'
          ? 'ui-card'
          : 'kinetic-hero',
    metricBadge: style.mode,
    animated: true,
  };
  const dummyProject = {
    brandColor: {
      enabled: false,
      presetId: 'auto',
      primary: style.render.accent,
      secondary: style.render.accent2,
      accent: style.render.accent,
    },
    backgroundOverrideMode: 'auto' as const,
    backgroundCustomColor: style.render.bgPrimary,
    photos: [],
    character: {
      presetId: 'creator-casual',
      narratorGender: 'male' as const,
      displayMode: 'props' as const,
    },
  } as unknown as Project;
  drawSceneVisualGraphic(
    ctx,
    w,
    h,
    dummyProject,
    demoScene,
    0,
    timeSec % 4,
    (timeSec % 4) / 4,
    style.render
  );
}
