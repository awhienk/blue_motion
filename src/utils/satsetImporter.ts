import { computeCumulativeCuts, createStarterProject } from '../data/presets';
import type {
  BgSpecEntry,
  CameraMotion,
  Project,
  SceneItem,
  SceneVisualType,
  SocialCopyItem,
  SocialPlatform,
  SubtitleStyleId,
  WorkflowStep,
} from '../data/types';
import { getDatabaseTimestamp, uid } from './formatters';

interface SatsetRawScene {
  id?: string;
  code?: string;
  text?: string;
  narration?: string;
  theme?: string;
  camera?: string;
  status?: string;
  visual?: string;
  visualNote?: string;
  duration?: number;
  codeDuration?: number;
  emphasis?: string;
  highlightWord?: string;
  wordAt?: number[];
  photoId?: string | null;
  visualType?: SceneVisualType;
  metricBadge?: string;
}

interface SatsetRawProject {
  step?: number;
  topic?: string;
  audience?: string;
  title?: string;
  sceneCount?: number;
  notes?: string;
  scenes?: SatsetRawScene[];
  voiceSplits?: number[];
  voiceVolume?: number;
  look?: string;
  pace?: string;
  caption?: string;
  sfxOn?: boolean;
  sfxVolume?: number;
  art?: string;
  seo?: {
    title?: string;
    description?: string;
    hashtags?: string[];
    tags?: string[];
  };
  draft?: string;
  bgSpec?: Record<string, BgSpecEntry>;
  ideaMode?: string;
  voiceGender?: string;
  thumb?: {
    duration?: number;
    hookText?: string;
    preset?: string;
  };
  hookCover?: boolean;
}

interface SatsetEnvelope {
  format?: string;
  version?: number;
  project?: SatsetRawProject;
  voice?: {
    type?: string;
    data?: string;
  };
  sig?: string;
}

const VALID_CAMERAS: CameraMotion[] = [
  'auto',
  'zoom-in',
  'zoom-out',
  'pan-left',
  'pan-right',
  'tilt-up',
  'tilt-down',
  'tilt',
  'handheld',
  'crash',
  'push',
  'pull',
  'orbit',
  'shake',
];

function mapSatsetArtToStyleId(art?: string, look?: string): string {
  const key = (art || look || '').toLowerCase().trim();
  const map: Record<string, string> = {
    heboh: 'promo-heboh',
    promo: 'promo-heboh',
    crayon: 'scribble-3d',
    scribble: 'scribble-3d',
    scribble3d: 'scribble-3d',
    scribble2d: 'scribble-2d',
    modern: 'modern-flat',
    flat: 'modern-flat',
    sinematik: 'cerita-sinematik',
    cinematic: 'cerita-sinematik',
    futuristik: 'futuristik',
    pop: 'pop-ceria',
    paper: 'paper-cutout',
    cutout: 'paper-cutout',
    lanskap: 'lanskap-kertas',
    dither: 'promo-dither',
    ui: 'ui-kilat',
    kursor: 'kursor-kolab',
    mono: 'monochrome-film',
    siluet: 'siluet-senja',
    sketsa: 'sketsa-papan',
    arsip: 'arsip-kuno',
    tinta: 'kuas-tinta',
    retro: 'retro-80',
    blueprint: 'blueprint',
    kapur: 'papan-kapur',
    isometrik: 'isometrik-cerah',
    web: 'ui-website',
    infografis: 'infografis-pop',
    tenang: 'tenang-minimalis',
    hud: 'kinetik-hud',
    neon: 'neon-game',
    pitch: 'pitch-minimal',
    carakerja: 'cara-kerja',
    diorama: 'diorama-data',
    aurora: 'kaca-aurora',
    pixel: 'layar-pixel',
    reel: 'reel-tegas',
    ruang: 'ruang-cerita',
    produk: 'produk-gelap',
    edukasi: 'edukasi-kertas',
    garistinta: 'garis-tinta',
    jejak: 'jejak-cahaya',
    rasi: 'rasi-cerita',
    belah: 'belah-warna',
    tiket: 'tiket-info',
    navy: 'panduan-navy',
    lentera: 'lentera-kajian',
    malam: 'malam-bercahaya',
    emas: 'garis-emas',
    kota: 'kota-malam',
    kapurmalam: 'kapur-malam',
    hitung: 'hitung-hari',
    meteran: 'meteran-cahaya',
    sinar: 'sinar-kutipan',
    kamar: 'kamar-petang',
    diari: 'diari-krem',
    relief: 'relief-kertas',
    simulasi: 'papan-simulasi',
    sobek: 'kertas-sobek',
    maket: 'maket',
    andai: 'andai-saja',
    coretan: 'coretan-malam',
    siluetkertas: 'siluet-kertas',
    pelita: 'rumah-pelita',
    kios: 'kios-malam',
    situs: 'maket-situs',
    garissatu: 'garis-satu',
    roblox: 'roblox-3d',
  };
  return map[key] || 'promo-heboh';
}

function mapSatsetCaptionToSubtitleStyle(caption?: string): SubtitleStyleId {
  const key = (caption || '').toLowerCase().trim();
  const map: Record<string, SubtitleStyleId> = {
    stiker: 'stiker-kertas',
    'stiker-kertas': 'stiker-kertas',
    pop: 'pop-tebal',
    'pop-tebal': 'pop-tebal',
    karaoke: 'karaoke',
    sorot: 'sorot-kata',
    tangan: 'tulisan-tangan',
    ketik: 'mesin-ketik',
    putih: 'kotak-putih',
    gelap: 'kotak-gelap',
    glitch: 'glitch',
    neon: 'neon',
    selotip: 'kartu-selotip',
    garis: 'garis-bawah',
    redup: 'karaoke-redup',
    satu: 'satu-kata',
    none: 'tanpa-subtitle',
    off: 'tanpa-subtitle',
  };
  return map[key] || 'stiker-kertas';
}

function mapSatsetCamera(cam?: string): CameraMotion {
  if (!cam) return 'auto';
  const normalized = cam.toLowerCase().trim() as CameraMotion;
  if (VALID_CAMERAS.includes(normalized)) return normalized;
  return 'auto';
}

function guessVisualType(index: number, total: number, visual?: string): SceneVisualType {
  const v = (visual || '').toLowerCase();
  if (index === 0) return 'kinetic-hero';
  if (index === total - 1) return 'chapter-title';
  if (v.includes('terbagi dua') || v.includes('kiri') && v.includes('kanan')) return 'comparison';
  if (v.includes('grafik') || v.includes('angka') || v.includes('flip')) return 'stat-chart';
  if (v.includes('rak') || v.includes('daftar') || v.includes('lima')) return 'checklist';
  if (v.includes('kutipan') || v.includes('lencana')) return 'quote-card';
  if (v.includes('hp') || v.includes('layar') || v.includes('kursor')) return 'ui-card';
  return 'icon-spotlight';
}

function estimateBase64Bytes(b64: string): number {
  const clean = b64.replace(/\s+/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

export interface ImportedProjectResult {
  project: Project;
  sourceFormat: 'satset-v1' | 'birumotion-native';
  hasEmbeddedVoice: boolean;
  hasSceneCode: boolean;
}

/**
 * Parses both:
 * 1) Native BiruMotion `.satset.json` exports (direct `Project` JSON)
 * 2) Original Satset Motion v1 exports (`{ format: "satset-project", version: 1, project: {...}, voice: {...} }`)
 */
export function parseSatsetProjectFile(rawJsonText: string, fallbackFileName = 'Proyek Impor'): ImportedProjectResult {
  const cleaned = rawJsonText.replace(/^\uFEFF/, '').trim();
  const parsed = JSON.parse(cleaned) as SatsetEnvelope & Partial<Project>;

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('File JSON kosong atau bukan objek yang valid.');
  }

  // Case 1: Original Satset Motion format (`{ format: "satset-project", project: { scenes: [...] }, voice?: {...} }`)
  if (parsed.project && typeof parsed.project === 'object' && Array.isArray(parsed.project.scenes)) {
    const src = parsed.project;
    const rawScenes = src.scenes || [];
    if (rawScenes.length === 0) {
      throw new Error('File proyek Satset tidak memiliki scene.');
    }

    const base = createStarterProject(src.title || fallbackFileName.replace(/\.satset\.json$/i, ''));
    const now = getDatabaseTimestamp();

    const scenes: SceneItem[] = rawScenes.map((sc, idx) => {
      const narration = String(sc.text ?? sc.narration ?? '').trim() || `Scene ${idx + 1}`;
      const visualNote = String(sc.visual ?? sc.visualNote ?? '').trim() || 'Animasi prosedural Satset';
      const highlightWord = String(sc.emphasis ?? sc.highlightWord ?? '').trim();
      const duration = Number(sc.duration || sc.codeDuration || 4.2);
      const satsetTheme =
        sc.theme === 'paper' || sc.theme === 'dusk' || sc.theme === 'night'
          ? sc.theme
          : undefined;
      const themeOverride: SceneItem['themeOverride'] =
        satsetTheme === 'night' ? 'dark' : satsetTheme === 'paper' ? 'light' : 'auto';

      return {
        id: sc.id || uid('sc'),
        duration: Number.isFinite(duration) && duration > 0.3 ? Number(duration.toFixed(2)) : 4.2,
        narration,
        visualNote,
        highlightWord,
        camera: mapSatsetCamera(sc.camera),
        photoId: sc.photoId || null,
        themeOverride,
        visualType: sc.visualType || guessVisualType(idx, rawScenes.length, visualNote),
        animated: true,
        code: typeof sc.code === 'string' && sc.code.trim().length > 0 ? sc.code : undefined,
        satsetTheme,
        wordAt: Array.isArray(sc.wordAt) ? sc.wordAt.map((n) => Number(n) || 0) : undefined,
      };
    });

    const totalDuration = scenes.reduce((acc, s) => acc + s.duration, 0);
    const hasSceneCode = scenes.some((s) => Boolean(s.code));

    // Voice audio (base64 mp4/wav/mp3 embedded in `parsed.voice`)
    let audioDataUrl: string | null = null;
    let audioFileSize = 0;
    let audioFileName = '';
    if (parsed.voice && typeof parsed.voice.data === 'string' && parsed.voice.data.length > 32) {
      const mime = parsed.voice.type || 'audio/mp4';
      audioDataUrl = parsed.voice.data.startsWith('data:')
        ? parsed.voice.data
        : `data:${mime};base64,${parsed.voice.data}`;
      audioFileSize = estimateBase64Bytes(parsed.voice.data);
      const ext = mime.includes('wav') ? 'wav' : mime.includes('mpeg') ? 'mp3' : 'm4a';
      audioFileName = `voiceover-satset.${ext}`;
    }

    // Scene cut markers from voiceSplits or cumulative durations
    const sceneCuts =
      Array.isArray(src.voiceSplits) && src.voiceSplits.length >= scenes.length - 1
        ? [0, ...src.voiceSplits.slice(0, scenes.length - 1)]
        : computeCumulativeCuts(scenes.map((s) => s.duration));

    // Map SEO copy into all 5 social platforms
    const seoDesc = src.seo?.description || src.title || base.title;
    const seoTitle = src.seo?.title || src.title || base.title;
    const seoHashtags = Array.isArray(src.seo?.hashtags) && src.seo.hashtags.length > 0
      ? src.seo.hashtags.join(' ')
      : '#birumotion #motiongraphics #reels';
    const seoTagsText = Array.isArray(src.seo?.tags) && src.seo.tags.length > 0
      ? `\n\nKata kunci: ${src.seo.tags.slice(0, 8).join(', ')}`
      : '';

    const socialCopy: Record<SocialPlatform, SocialCopyItem> = {
      tiktok: {
        caption: `${seoTitle}\n\n${seoDesc}`,
        hashtags: seoHashtags,
      },
      instagram: {
        caption: `${seoDesc}\n\nSimpan & bagikan postingan ini ya!`,
        hashtags: seoHashtags,
      },
      shorts: {
        caption: `${seoTitle}\n${seoDesc}`,
        hashtags: `${seoHashtags} #shorts`,
      },
      youtube: {
        caption: `${seoTitle}\n\n${seoDesc}${seoTagsText}`,
        hashtags: seoHashtags,
      },
      facebook: {
        caption: `${seoTitle}\n\n${seoDesc}`,
        hashtags: seoHashtags,
      },
    };

    const stepNum = hasSceneCode ? 4 : Math.min(4, Math.max(1, Number(src.step || 2))) as WorkflowStep;

    const project: Project = {
      ...base,
      id: uid('proj'),
      title: src.title || base.title,
      createdAt: now,
      updatedAt: now,
      updatedTs: Date.now(),
      activeStep: stepNum,
      startMode: src.ideaMode === 'draft' || src.draft ? 'script' : 'topic',
      topicInput: src.topic || src.title || '',
      rawNarrative: src.draft || scenes.map((s) => s.narration).join('\n'),
      ctaNotes: src.notes || base.ctaNotes,
      targetDurationSec: Math.max(10, Math.round(totalDuration)),
      customSceneCount: scenes.length,
      styleId: mapSatsetArtToStyleId(src.art, src.look),
      tempo: src.pace === 'santai' || src.pace === 'calm' ? 'calm' : 'energetic',
      character: {
        ...base.character,
        narratorGender: src.voiceGender === 'female' ? 'female' : 'male',
      },
      bgSpec: src.bgSpec && typeof src.bgSpec === 'object' ? src.bgSpec : undefined,
      scenes,
      audio: {
        ...base.audio,
        audioDataUrl,
        audioFileName,
        audioFileSize,
        audioDuration: Number(totalDuration.toFixed(2)),
        voiceVolume: typeof src.voiceVolume === 'number' ? Math.round(src.voiceVolume * 100) : 100,
        sfxEnabled: src.sfxOn !== false,
        sfxVolume: typeof src.sfxVolume === 'number' ? Math.round(src.sfxVolume * 100) : 60,
        synced: Boolean(audioDataUrl),
        sceneCuts,
      },
      subtitle: {
        ...base.subtitle,
        styleId: mapSatsetCaptionToSubtitleStyle(src.caption),
      },
      thumbnail: {
        ...base.thumbnail,
        enabled: src.hookCover !== false,
        headlineOverride: src.thumb?.hookText || '',
      },
      socialCopy,
    };

    return {
      project,
      sourceFormat: 'satset-v1',
      hasEmbeddedVoice: Boolean(audioDataUrl),
      hasSceneCode,
    };
  }

  // Case 2: Native BiruMotion `.satset.json` export (direct `Project` shape)
  if (Array.isArray(parsed.scenes)) {
    const base = createStarterProject(parsed.title || fallbackFileName.replace(/\.satset\.json$/i, ''));
    const now = getDatabaseTimestamp();
    const project: Project = {
      ...base,
      ...parsed,
      id: uid('proj'),
      createdAt: parsed.createdAt || now,
      updatedAt: now,
      updatedTs: Date.now(),
      audio: { ...base.audio, ...(parsed.audio || {}) },
      subtitle: { ...base.subtitle, ...(parsed.subtitle || {}) },
      watermark: { ...base.watermark, ...(parsed.watermark || {}) },
      thumbnail: { ...base.thumbnail, ...(parsed.thumbnail || {}) },
      character: { ...base.character, ...(parsed.character || {}) },
      brandColor: { ...base.brandColor, ...(parsed.brandColor || {}) },
      socialCopy: { ...base.socialCopy, ...(parsed.socialCopy || {}) },
    };

    return {
      project,
      sourceFormat: 'birumotion-native',
      hasEmbeddedVoice: Boolean(project.audio.audioDataUrl),
      hasSceneCode: project.scenes.some((s) => Boolean(s.code)),
    };
  }

  throw new Error('Format file proyek (.birumotion.json / .json) tidak dikenali (tidak ditemukan daftar scene).');
}
