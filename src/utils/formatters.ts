import type { AnchorPosition, AspectRatio } from '../data/types';

/**
 * Format timestamp database: dd/MM/yyyy HH:mm:ss (WITA / local)
 */
export function getDatabaseTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * Format tanggal tampilan aplikasi (UI): dd/MM/yyyy
 */
export function formatDateApp(dateVal?: string | number | Date): string {
  if (!dateVal) return '-';
  if (typeof dateVal === 'string') {
    const trimmed = dateVal.trim();
    if (trimmed.includes('/')) return trimmed.split(' ')[0];
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return String(dateVal);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatRelativeTimeId(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return formatDateApp(new Date(ts));
}

export function formatTimeClock(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationLabel(seconds: number): string {
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded} dtk`;
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem === 0 ? `${mins} mnt` : `${mins} mnt ${rem} dtk`;
}

export function countWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function getResolutionDimensions(
  aspectRatio: AspectRatio,
  quality: 'auto' | '720p' | '1080p' | '4k'
): { width: number; height: number } {
  const shortSide = quality === '4k' ? 2160 : quality === '1080p' ? 1080 : 720;
  switch (aspectRatio) {
    case '9:16':
      return { width: shortSide, height: Math.round((shortSide * 16) / 9 / 2) * 2 };
    case '16:9':
      return { width: Math.round((shortSide * 16) / 9 / 2) * 2, height: shortSide };
    case '1:1':
      return { width: shortSide, height: shortSide };
    case '3:4':
      return { width: shortSide, height: Math.round((shortSide * 4) / 3 / 2) * 2 };
  }
}

export function anchorToCoords(anchor: AnchorPosition): { x: number; y: number } {
  const map: Record<AnchorPosition, { x: number; y: number }> = {
    'top-left': { x: 18, y: 14 },
    'top-center': { x: 50, y: 14 },
    'top-right': { x: 82, y: 14 },
    'middle-left': { x: 18, y: 50 },
    'middle-center': { x: 50, y: 50 },
    'middle-right': { x: 82, y: 50 },
    'bottom-left': { x: 18, y: 80 },
    'bottom-center': { x: 50, y: 80 },
    'bottom-right': { x: 82, y: 80 },
  };
  return map[anchor];
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
