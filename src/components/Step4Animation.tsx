import { memo, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Move,
  Music,
  Palette,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Subtitles,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  CHATGPT_IMAGE_STYLES,
  computeCumulativeCuts,
  SOCIAL_PLATFORMS,
  SUBTITLE_STYLES,
  THUMBNAIL_PALETTES,
  THUMBNAIL_TEMPLATES,
  VIDEO_FONTS,
  VISUAL_TYPES,
} from '../data/presets';
import type {
  AnchorPosition,
  AppSettings,
  BuiltInBgmId,
  Project,
  SceneItem,
  SceneVisualType,
  SocialPlatform,
  StyleDefinition,
  UserPlan,
} from '../data/types';
import {
  blobToDataUrl,
  BUILT_IN_BGM_TRACKS,
  getBuiltInBgmPreviewUrl,
  playTransitionSfx,
} from '../engine/audioEngine';
import {
  getSceneAtTime,
  preloadProjectImages,
  renderProjectFrame,
} from '../engine/canvasRenderer';
import {
  exportProjectToMp4,
  type ExportProgress,
  type ExportQuality,
} from '../engine/videoExporter';
import { anchorToCoords, formatTimeClock } from '../utils/formatters';

const ANCHOR_GRID: { id: AnchorPosition; label: string }[] = [
  { id: 'top-left', label: 'Kiri atas' },
  { id: 'top-center', label: 'Tengah atas' },
  { id: 'top-right', label: 'Kanan atas' },
  { id: 'middle-left', label: 'Kiri tengah' },
  { id: 'middle-center', label: 'Tengah' },
  { id: 'middle-right', label: 'Kanan tengah' },
  { id: 'bottom-left', label: 'Kiri bawah' },
  { id: 'bottom-center', label: 'Tengah bawah' },
  { id: 'bottom-right', label: 'Kanan bawah' },
];

type CustomTab = 'subtitle' | 'background' | 'watermark' | 'thumbnail' | 'social';

interface Step4Props {
  project: Project;
  settings: AppSettings;
  activeStyle: StyleDefinition;
  isGenerating?: boolean;
  userPlan?: UserPlan;
  isAdmin?: boolean;
  onUpdateProject: (patch: Partial<Project>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenStyleGallery: () => void;
  onOpenTemplateGallery?: () => void;
  onRegenerateBatch: (startIdx: number, endIdx: number) => void;
  onRegenerateSocial: () => void;
  onOpenPasteModal: () => void;
  onCopyPrompt: () => void;
  onExportComplete?: () => void;
  onRequestUpgrade?: (reason?: string) => void;
  onNotify: (msg: string) => void;
  exportTriggerNonce?: number;
}

export function Step4LeftPanel({
  project,
  activeStyle,
  isGenerating,
  onUpdateProject,
  onOpenStyleGallery,
  onOpenTemplateGallery,
  onRegenerateBatch,
  onOpenPasteModal,
  onCopyPrompt,
}: Step4Props) {
  const readyCount = project.scenes.filter((s) => s.animated).length;
  const totalCount = project.scenes.length;
  const pct = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;

  const batches: { start: number; end: number; ready: number }[] = [];
  const step = Math.max(1, project.batchSize || 3);
  for (let i = 0; i < totalCount; i += step) {
    const slice = project.scenes.slice(i, i + step);
    batches.push({
      start: i,
      end: Math.min(totalCount - 1, i + step - 1),
      ready: slice.filter((s) => s.animated).length,
    });
  }

  return (
    <div className="flex-1 overflow-y-auto studio-scroll p-3.5 space-y-4">
      {/* Animasi Otomatis Card */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-700 to-sky-600 text-white space-y-2.5 shadow-sm shadow-blue-700/25">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-extrabold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Koreografi Animasi AI
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 truncate max-w-[120px]">
            {activeStyle.name}
          </span>
        </div>
        <p className="text-[11px] text-blue-100 leading-relaxed">
          Hasilkan kode animasi prosedural <code className="font-mono-code">s.*</code> unik (ikon vektor, Bento, chart, harga &amp; partikel) untuk tiap scene!
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => onRegenerateBatch(0, Math.max(0, totalCount - 1))}
            className="flex-1 py-2 px-2.5 rounded-xl bg-white hover:bg-blue-50 disabled:opacity-60 text-blue-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {isGenerating ? 'Meracik...' : 'Buat ulang semua'}
          </button>
          <button
            type="button"
            onClick={onOpenStyleGallery}
            className="px-2.5 py-2 rounded-xl bg-blue-900/40 hover:bg-blue-900/60 text-white text-xs font-bold transition-colors"
          >
            Ganti gaya
          </button>
        </div>
        {onOpenTemplateGallery && (
          <button
            type="button"
            onClick={onOpenTemplateGallery}
            className="w-full py-1.5 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-bold transition-colors"
          >
            Ganti dari 9 Template Komersial
          </button>
        )}
      </div>

      {/* Progress & Batch Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold text-slate-900">
            Animasi ({readyCount}/{totalCount} scene siap)
          </span>
          <span className="font-bold text-blue-700">{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-sky-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="text-[11px] font-bold text-slate-600">Scene per kirim (batch)</label>
          <select
            value={project.batchSize}
            onChange={(e) => onUpdateProject({ batchSize: Number(e.target.value) || 3 })}
            className="px-2 py-1 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg outline-none"
          >
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} scene
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Batch Queue Cards */}
      <div className="space-y-2">
        {batches.map((b) => {
          const count = b.end - b.start + 1;
          const done = b.ready === count;
          return (
            <div
              key={`${b.start}-${b.end}`}
              className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    Scene {b.start + 1}–{b.end + 1}
                  </div>
                  <div className={`text-[11px] font-semibold ${done ? 'text-emerald-700' : 'text-amber-600'}`}>
                    {done ? `✓ Selesai ${b.ready}/${count}` : `Menunggu ${b.ready}/${count}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRegenerateBatch(b.start, b.end)}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold transition-colors"
                >
                  Buat ulang
                </button>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={onCopyPrompt}
                  className="text-slate-500 hover:text-blue-700"
                >
                  Salin prompt AI
                </button>
                <button
                  type="button"
                  onClick={onOpenPasteModal}
                  className="text-blue-700 hover:underline"
                >
                  Tempel jawaban
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion Card */}
      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
        <div className="font-extrabold">Semua scene sudah beranimasi!</div>
        <p className="text-[11px] mt-0.5 text-emerald-800">
          Tonton hasilnya di kanvas pratinjau sebelah kanan, atur subtitle/thumbnail, lalu klik <strong>Export video</strong>.
        </p>
      </div>
    </div>
  );
}

/** Memoized aspect-aware mini live thumbnail canvas for the filmstrip timeline */
const SceneMiniThumb = memo(function SceneMiniThumb({
  project,
  style,
  sceneIndex,
}: {
  project: Project;
  style: StyleDefinition;
  sceneIndex: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = project.scenes[sceneIndex];
  const dims =
    project.aspectRatio === '16:9'
      ? { w: 224, h: 126 }
      : project.aspectRatio === '1:1'
      ? { w: 160, h: 160 }
      : project.aspectRatio === '3:4'
      ? { w: 144, h: 192 }
      : { w: 144, h: 256 };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderProjectFrame(ctx, canvas.width, canvas.height, project, style, 1.5, {
      overrideSceneIndex: sceneIndex,
      suppressThumbnail: true,
    });
  }, [
    project.styleId,
    project.aspectRatio,
    project.backgroundOverrideMode,
    project.backgroundCustomColor,
    scene?.id,
    scene?.narration,
    scene?.visualType,
    scene?.photoId,
    scene?.themeOverride,
    scene?.code,
    style,
    sceneIndex,
    dims.w,
    dims.h,
  ]);

  return <canvas ref={ref} width={dims.w} height={dims.h} className="w-full h-full object-cover" />;
});

export function Step4CenterStage({
  project,
  activeStyle,
  isGenerating,
  userPlan = 'Creator',
  isAdmin = false,
  onUpdateProject,
  onUpdateSettings,
  onRegenerateBatch,
  onRegenerateSocial,
  onExportComplete,
  onRequestUpgrade,
  onNotify,
  exportTriggerNonce,
}: Step4Props) {
  const effectivePlan: UserPlan = isAdmin ? 'Agency' : userPlan;
  const isTrialPlan = effectivePlan === 'Trial';
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0.55);
  const [muted, setMuted] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [builtInBgmUrl, setBuiltInBgmUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CustomTab>('subtitle');
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>('tiktok');
  const [quality, setQuality] = useState<ExportQuality>(isTrialPlan ? '720p' : '1080p');
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [draggingOverlay, setDraggingOverlay] = useState<'subtitle' | 'logo' | null>(null);
  const [codeDrawerOpen, setCodeDrawerOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastSceneIdxRef = useRef<number>(-1);
  const playedSfxCuesRef = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgmInputRef = useRef<HTMLInputElement>(null);
  const customCoverRef = useRef<HTMLInputElement>(null);
  const exportSectionRef = useRef<HTMLDivElement>(null);

  const activeBgmSrc = project.audio.bgmDataUrl || builtInBgmUrl;

  useEffect(() => {
    const id = project.audio.builtInBgmId || 'none';
    if (project.audio.bgmDataUrl || id === 'none') {
      setBuiltInBgmUrl(null);
      return;
    }
    let cancelled = false;
    getBuiltInBgmPreviewUrl(id).then((url) => {
      if (!cancelled) setBuiltInBgmUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [project.audio.builtInBgmId, project.audio.bgmDataUrl]);

  const totalDuration = Math.max(
    1,
    project.scenes.reduce((acc, s) => acc + Math.max(0.5, s.duration || 4), 0)
  );
  const cuts = computeCumulativeCuts(project.scenes.map((s) => s.duration));
  const sceneInfo = getSceneAtTime(project.scenes, currentTime);
  const activeScene = sceneInfo.scene;

  // Aspect-ratio-aware preview canvas internal resolution
  const canvasDims =
    project.aspectRatio === '16:9'
      ? { w: 960, h: 540 }
      : project.aspectRatio === '1:1'
      ? { w: 680, h: 680 }
      : project.aspectRatio === '3:4'
      ? { w: 600, h: 800 }
      : { w: 540, h: 960 };

  // Preload project images
  useEffect(() => {
    preloadProjectImages(project).catch(() => {});
  }, [project.photos, project.watermark.logoDataUrl, project.thumbnail.customCoverDataUrl]);

  // Render frame whenever state/time changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sInfo = getSceneAtTime(project.scenes, currentTime);
    renderProjectFrame(ctx, canvas.width, canvas.height, project, activeStyle, currentTime, {
      forceThumbnailOnly: activeTab === 'thumbnail' && currentTime < 0.5,
      showSafeZone,
      forceTrialBadge: isTrialPlan,
      onSfx:
        playing && !muted && project.audio.sfxEnabled
          ? (name, atSec, vol = 0.7) => {
              const cueKey = `${sInfo.scene.id}:${name}:${atSec.toFixed(2)}`;
              if (
                sInfo.localTime >= atSec &&
                sInfo.localTime - atSec < 0.14 &&
                !playedSfxCuesRef.current.has(cueKey)
              ) {
                playedSfxCuesRef.current.add(cueKey);
                const effVolPct = Math.max(8, Math.min(100, Math.round(project.audio.sfxVolume * vol)));
                playTransitionSfx(project.audio.sfxMode, effVolPct, sInfo.index, name);
              }
            }
          : undefined,
    });
  }, [project, activeStyle, currentTime, activeTab, canvasDims.w, canvasDims.h, playing, muted, showSafeZone, isTrialPlan]);

  // Clear played SFX cues whenever playback stops or scene changes
  useEffect(() => {
    if (!playing) {
      playedSfxCuesRef.current.clear();
    }
  }, [playing, activeScene.id]);

  // Playback loop (60fps RAF + Audio Sync + Procedural Transition SFX)
  useEffect(() => {
    if (!playing) {
      voiceAudioRef.current?.pause();
      bgmAudioRef.current?.pause();
      return;
    }

    if (voiceAudioRef.current && project.audio.audioDataUrl) {
      voiceAudioRef.current.currentTime = Math.min(currentTime, voiceAudioRef.current.duration || currentTime);
      voiceAudioRef.current.volume = muted ? 0 : project.audio.voiceVolume / 100;
      voiceAudioRef.current.play().catch(() => {});
    }
    if (bgmAudioRef.current && activeBgmSrc) {
      bgmAudioRef.current.currentTime = currentTime % (bgmAudioRef.current.duration || 16);
      const duckFactor = project.audio.audioDataUrl && project.audio.bgmAutoDuck !== false ? 0.36 : 1;
      bgmAudioRef.current.volume = muted ? 0 : (project.audio.bgmVolume / 100) * duckFactor;
      bgmAudioRef.current.play().catch(() => {});
    }

    let rafId = 0;
    let lastTs = performance.now();
    let localClock = currentTime;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      localClock += dt;
      if (localClock >= totalDuration) {
        localClock = 0;
        setPlaying(false);
        setCurrentTime(0);
        return;
      }

      const info = getSceneAtTime(project.scenes, localClock);
      if (info.index !== lastSceneIdxRef.current) {
        if (lastSceneIdxRef.current !== -1 && project.audio.sfxEnabled && !muted) {
          playTransitionSfx(project.audio.sfxMode, project.audio.sfxVolume, info.index);
        }
        lastSceneIdxRef.current = info.index;
      }

      setCurrentTime(localClock);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, muted, project.audio.sfxEnabled, project.audio.sfxMode, project.audio.sfxVolume, project.audio.voiceVolume, project.audio.bgmVolume, project.audio.audioDataUrl, project.audio.bgmDataUrl, project.scenes, totalDuration]);

  // Quick export jump from Header
  useEffect(() => {
    if (exportTriggerNonce && exportTriggerNonce > 0) {
      exportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [exportTriggerNonce]);

  const jumpToScene = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(project.scenes.length - 1, idx));
    const targetTime = (cuts[safeIdx] || 0) + (safeIdx === 0 && project.thumbnail.enabled ? 0.55 : 0.15);
    setCurrentTime(targetTime);
    lastSceneIdxRef.current = safeIdx;
    if (voiceAudioRef.current) voiceAudioRef.current.currentTime = targetTime;
  };

  const updateActiveScene = (patch: Partial<SceneItem>) => {
    onUpdateProject({
      scenes: project.scenes.map((s) => (s.id === activeScene.id ? { ...s, ...patch } : s)),
    });
  };

  // Interactive Canvas Drag for Subtitle or Logo
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (project.subtitle.dragEnabled) {
      setDraggingOverlay('subtitle');
      moveOverlayFromPointer(e, 'subtitle');
    } else if (project.watermark.logoDragEnabled && project.watermark.logoDataUrl) {
      setDraggingOverlay('logo');
      moveOverlayFromPointer(e, 'logo');
    }
  };

  const moveOverlayFromPointer = (
    e: React.PointerEvent<HTMLCanvasElement>,
    kind: 'subtitle' | 'logo'
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.round(Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100)));

    if (kind === 'subtitle') {
      if (project.subtitle.scope === 'scene') {
        onUpdateProject({
          subtitle: {
            ...project.subtitle,
            sceneOverrides: {
              ...project.subtitle.sceneOverrides,
              [activeScene.id]: {
                posX: xPct,
                posY: yPct,
                rotation: project.subtitle.sceneOverrides[activeScene.id]?.rotation ?? project.subtitle.rotation,
              },
            },
          },
        });
      } else {
        onUpdateProject({
          subtitle: { ...project.subtitle, posX: xPct, posY: yPct },
        });
      }
    } else {
      onUpdateProject({
        watermark: { ...project.watermark, logoPosX: xPct, logoPosY: yPct },
      });
    }
  };

  const handleDownloadThumbnailPng = () => {
    const out = document.createElement('canvas');
    out.width = canvasDims.w * 2;
    out.height = canvasDims.h * 2;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    renderProjectFrame(ctx, out.width, out.height, project, activeStyle, 0, {
      forceThumbnailOnly: true,
      overrideSceneIndex: project.thumbnail.sceneIndex,
    });
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `${project.title.replace(/[^\w-]+/g, '_') || 'thumbnail'}_cover.png`;
    a.click();
    onNotify('Gambar thumbnail PNG berhasil diunduh!');
  };

  const handleExportVideo = async () => {
    const effectiveQuality: ExportQuality = isTrialPlan ? '720p' : quality;
    if (isTrialPlan && quality !== '720p') {
      onRequestUpgrade?.('Export 1080p/4K tanpa watermark tersedia di paket Creator & Agency.');
      return;
    }
    if (effectivePlan === 'Creator' && quality === '4k') {
      onRequestUpgrade?.('Export 4K ultra tajam tersedia di paket Agency & Reseller License.');
      return;
    }

    setPlaying(false);
    setExporting(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await exportProjectToMp4({
        project,
        style: activeStyle,
        quality: effectiveQuality,
        isTrialPlan,
        onProgress: setExportProgress,
        signal: controller.signal,
      });

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (project.title || 'birumotion-video').replace(/[^\w-]+/g, '_');
      a.download = `${safeName}_${effectiveQuality}.${result.extension}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      onExportComplete?.();
      onNotify(`Video berhasil diekspor (${result.extension.toUpperCase()} + Audio + SFX) dan mulai diunduh!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor video.');
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  const handleSyncSubtitleNow = () => {
    const targetDur = project.audio.audioDuration || totalDuration;
    const totalWords = Math.max(
      1,
      project.scenes.reduce((acc, s) => acc + Math.max(1, s.narration.trim().split(/\s+/).length), 0)
    );
    const synced = project.scenes.map((s) => {
      const wCount = Math.max(1, s.narration.trim().split(/\s+/).length);
      return { ...s, duration: Math.max(1.2, Number(((wCount / totalWords) * targetDur).toFixed(2))) };
    });
    onUpdateProject({
      scenes: synced,
      audio: { ...project.audio, synced: true, sceneCuts: computeCumulativeCuts(synced.map((s) => s.duration)) },
    });
    onNotify('Durasi scene & subtitle berhasil disamakan proporsional dengan suara!');
  };

  const currentSocial = project.socialCopy[socialPlatform];

  return (
    <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5">
      {project.audio.audioDataUrl && (
        <audio ref={voiceAudioRef} src={project.audio.audioDataUrl} className="hidden" />
      )}
      {activeBgmSrc && (
        <audio ref={bgmAudioRef} src={activeBgmSrc} loop className="hidden" />
      )}

      <div className="max-w-4xl mx-auto space-y-5 pb-8">
        {/* 1. Sync Helper + Safe-Zone Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-blue-200 text-xs shadow-xs">
            <span className="text-slate-600">Subtitle kurang pas?</span>
            <button
              type="button"
              onClick={handleSyncSubtitleNow}
              className="font-extrabold text-blue-700 hover:text-blue-900 underline underline-offset-2"
            >
              Samakan otomatis
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowSafeZone((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border shadow-xs transition-colors ${
              showSafeZone
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {showSafeZone ? 'Safe-Zone: ON' : 'Cek Safe-Zone TikTok/Reels'}
          </button>
        </div>

        {/* 2. Live Interactive HTML5 Canvas Player */}
        <div className="flex flex-col items-center space-y-3">
          <div
            className={`relative rounded-2xl overflow-hidden bg-slate-950 shadow-xl shadow-blue-950/20 border-4 border-white ${
              project.aspectRatio === '16:9'
                ? 'w-full max-w-[680px]'
                : project.aspectRatio === '1:1'
                ? 'w-full max-w-[420px]'
                : project.aspectRatio === '3:4'
                ? 'w-full max-w-[360px]'
                : 'w-full max-w-[300px]'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={canvasDims.w}
              height={canvasDims.h}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={(e) => {
                if (draggingOverlay) moveOverlayFromPointer(e, draggingOverlay);
              }}
              onPointerUp={() => setDraggingOverlay(null)}
              onPointerLeave={() => setDraggingOverlay(null)}
              className={`w-full h-auto block ${
                project.subtitle.dragEnabled || project.watermark.logoDragEnabled
                  ? 'cursor-move'
                  : 'cursor-pointer'
              }`}
              onClick={() => {
                if (!project.subtitle.dragEnabled && !project.watermark.logoDragEnabled) {
                  setPlaying((p) => !p);
                }
              }}
            />

            {(project.subtitle.dragEnabled || project.watermark.logoDragEnabled) && (
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-blue-600/95 text-white text-[10px] font-bold shadow pointer-events-none flex items-center gap-1">
                <Move className="w-3 h-3" />
                Geser langsung {project.subtitle.dragEnabled ? 'subtitle' : 'logo'} di kanvas
              </div>
            )}
          </div>

          {/* Transport Bar + Per-Scene Segmented Progress */}
          <div className="w-full max-w-2xl bg-white border border-blue-100 rounded-2xl p-3 space-y-2.5 shadow-sm">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                title={playing ? 'Jeda' : 'Putar preview'}
                className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(0);
                  lastSceneIdxRef.current = -1;
                }}
                title="Ulang dari awal"
                className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <input
                type="range"
                min={0}
                max={totalDuration}
                step={0.05}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTime(val);
                  if (voiceAudioRef.current) voiceAudioRef.current.currentTime = val;
                }}
                className="flex-1"
              />

              <span className="text-xs font-mono-code font-bold text-slate-700 shrink-0">
                {formatTimeClock(currentTime)} / {formatTimeClock(totalDuration)}
              </span>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                title={muted ? 'Nyalakan suara' : 'Bisukan preview'}
                className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Clickable Per-Scene Segments */}
            <div className="flex gap-1">
              {project.scenes.map((sc, idx) => {
                const isCur = idx === sceneInfo.index;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => jumpToScene(idx)}
                    title={`Scene ${idx + 1} (${sc.duration} dtk)`}
                    style={{ flexGrow: sc.duration }}
                    className={`h-2 rounded-full transition-colors ${
                      isCur
                        ? 'bg-blue-600'
                        : idx < sceneInfo.index
                        ? 'bg-sky-300 hover:bg-sky-400'
                        : 'bg-slate-200 hover:bg-blue-200'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Active Scene Quick Inspector Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={sceneInfo.index === 0}
                onClick={() => jumpToScene(sceneInfo.index - 1)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-extrabold text-slate-900">
                Scene {sceneInfo.index + 1} dari {project.scenes.length}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                siap
              </span>
              <button
                type="button"
                disabled={sceneInfo.index === project.scenes.length - 1}
                onClick={() => jumpToScene(sceneInfo.index + 1)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onRegenerateBatch(sceneInfo.index, sceneInfo.index)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-60 text-blue-700 text-xs font-bold"
            >
              {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              {isGenerating ? 'Meracik...' : 'Revisi animasi'}
            </button>
          </div>

          <textarea
            rows={2}
            value={activeScene.narration}
            onChange={(e) => updateActiveScene({ narration: e.target.value })}
            className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none resize-none"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Kata ditebalkan</span>
              <input
                type="text"
                value={activeScene.highlightWord}
                onChange={(e) => updateActiveScene({ highlightWord: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Latar scene</span>
              <select
                value={activeScene.themeOverride}
                onChange={(e) =>
                  updateActiveScene({ themeOverride: e.target.value as SceneItem['themeOverride'] })
                }
                className="w-full px-2 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none"
              >
                <option value="auto">Ikut gaya</option>
                <option value="light">Terang</option>
                <option value="dark">Gelap</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Visual layout</span>
              <select
                value={activeScene.visualType}
                onChange={(e) =>
                  updateActiveScene({ visualType: e.target.value as SceneVisualType })
                }
                className="w-full px-2 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none"
              >
                {VISUAL_TYPES.map((vt) => (
                  <option key={vt.id} value={vt.id}>
                    {vt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Durasi (dtk)</span>
              <input
                type="number"
                min={1}
                max={10}
                step={0.1}
                value={activeScene.duration}
                onChange={(e) =>
                  updateActiveScene({
                    duration: Math.max(1, Math.min(10, Number(e.target.value) || 4)),
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs font-bold font-mono-code bg-slate-50 border border-slate-200 rounded-lg outline-none"
              />
            </label>
          </div>

          {/* Optional BiruMotion s.* Procedural Code Inspector */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setCodeDrawerOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 hover:text-blue-900"
              >
                <Code2 className="w-3.5 h-3.5" />
                {activeScene.code
                  ? `Kode Animasi Prosedural (s.*) aktif — ${codeDrawerOpen ? 'Sembunyikan' : 'Inspeksi / Edit'}`
                  : `${codeDrawerOpen ? 'Tutup' : 'Buka'} Editor Kode Animasi (s.*)`}
              </button>
              {activeScene.code && (
                <button
                  type="button"
                  onClick={() => {
                    updateActiveScene({ code: undefined });
                    onNotify('Kode s.* dihapus — scene kini memakai layout visual BiruMotion aktif.');
                  }}
                  className="text-[10px] font-bold text-rose-600 hover:underline"
                >
                  Pakai layout standar (mis. Roblox 3D)
                </button>
              )}
            </div>

            {codeDrawerOpen && (
              <div className="space-y-1.5">
                <textarea
                  rows={7}
                  spellCheck={false}
                  value={activeScene.code || ''}
                  onChange={(e) =>
                    updateActiveScene({ code: e.target.value.trim() ? e.target.value : undefined })
                  }
                  placeholder="// Opsional: tulis kode animasi DSL s.* (stage 720x1280), contoh:&#10;// s.bentoCard(80, 320, 560, 320, { r: 30, fill: '#ffffff', accentTop: '#2563eb' });&#10;// s.icon('rocket', 360, 440, { size: 92, color: '#fff', bg: '#2563eb' });"
                  className="w-full px-3 py-2 text-[11px] font-mono-code bg-slate-900 text-sky-200 border border-slate-700 rounded-xl outline-none focus:border-sky-400 resize-y"
                />
                <p className="text-[10px] text-slate-500">
                  Mendukung API prosedural BiruMotion v2 (`s.icon`, `s.bentoCard`, `s.badge`, `s.priceTag`, `s.progressRing`, `s.barChart`, `s.chatBubble`, `s.particles`, `s.text3d`, `s.pop`, `s.at`, `s.wave`, `s.sfx`).
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 4. 5 Accessible Customization Tabs (Modern Web Guidance Tab Pattern) */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div
            role="tablist"
            aria-label="Kustomisasi video"
            className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-2"
          >
            {(
              [
                { id: 'subtitle', label: 'Subtitle', icon: Subtitles },
                { id: 'background', label: 'Latar', icon: Palette },
                { id: 'watermark', label: 'Watermark & Logo', icon: Layers },
                { id: 'thumbnail', label: 'Thumbnail', icon: ImageIcon, badge: 'baru' },
                { id: 'social', label: 'Judul & Deskripsi', icon: Share2, badge: 'baru' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-3.5 py-3 text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    selected ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {'badge' in tab && tab.badge && (
                    <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-700">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="p-4">
            {/* TAB 1: SUBTITLE (17 Styles + 17 Fonts + Anchor & Free XY Drag) */}
            {activeTab === 'subtitle' && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-bold text-slate-700 mb-2">
                    Pilih gaya subtitle (17 gaya)
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {SUBTITLE_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          onUpdateProject({ subtitle: { ...project.subtitle, styleId: st.id } })
                        }
                        className={`px-2.5 py-2 rounded-xl border text-left transition-all ${
                          project.subtitle.styleId === st.id
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold truncate">{st.name}</div>
                        <div
                          className={`text-[9px] ${
                            project.subtitle.styleId === st.id ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          {st.tag}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-600">Font subtitle</span>
                    <select
                      value={project.subtitle.font}
                      onChange={(e) =>
                        onUpdateProject({ subtitle: { ...project.subtitle, font: e.target.value } })
                      }
                      className="w-full px-2.5 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl outline-none"
                    >
                      {VIDEO_FONTS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-600">
                      Ukuran ({project.subtitle.sizePct}%)
                    </span>
                    <input
                      type="range"
                      min={35}
                      max={140}
                      value={project.subtitle.sizePct}
                      onChange={(e) =>
                        onUpdateProject({
                          subtitle: { ...project.subtitle, sizePct: Number(e.target.value) },
                        })
                      }
                      className="w-full mt-2"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-600">
                      Lebar teks ({project.subtitle.maxWidthPct}%)
                    </span>
                    <input
                      type="range"
                      min={45}
                      max={115}
                      value={project.subtitle.maxWidthPct}
                      onChange={(e) =>
                        onUpdateProject({
                          subtitle: { ...project.subtitle, maxWidthPct: Number(e.target.value) },
                        })
                      }
                      className="w-full mt-2"
                    />
                  </label>
                </div>

                {/* Words per chunk & Positioning */}
                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-600">Kata per tampil</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(['2-3', '3', '4', '5', 'sentence'] as const).map((wpc) => (
                          <button
                            key={wpc}
                            type="button"
                            onClick={() =>
                              onUpdateProject({ subtitle: { ...project.subtitle, wordsPerChunk: wpc } })
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                              project.subtitle.wordsPerChunk === wpc
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {wpc === 'sentence' ? 'Kalimat' : wpc}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProject({
                            subtitle: {
                              ...project.subtitle,
                              dragEnabled: !project.subtitle.dragEnabled,
                            },
                            watermark: { ...project.watermark, logoDragEnabled: false },
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 ${
                          project.subtitle.dragEnabled
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        <Move className="w-3.5 h-3.5" />
                        {project.subtitle.dragEnabled ? 'Mode geser AKTIF' : 'Geser langsung di preview'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProject({
                            subtitle: {
                              ...project.subtitle,
                              anchor: 'bottom-center',
                              posX: 50,
                              posY: 79,
                              rotation: 0,
                              sceneOverrides: {},
                            },
                          })
                        }
                        className="text-xs font-semibold text-slate-500 hover:text-blue-700"
                      >
                        Bawaan gaya
                      </button>
                    </div>

                    {(() => {
                      const isSceneScope = project.subtitle.scope === 'scene';
                      const scOv = project.subtitle.sceneOverrides[activeScene.id];
                      const curPosX = isSceneScope ? scOv?.posX ?? project.subtitle.posX : project.subtitle.posX;
                      const curPosY = isSceneScope ? scOv?.posY ?? project.subtitle.posY : project.subtitle.posY;
                      const curRot = isSceneScope ? scOv?.rotation ?? project.subtitle.rotation : project.subtitle.rotation;

                      const setSubPos = (patch: { posX?: number; posY?: number; rotation?: number; anchor?: AnchorPosition }) => {
                        if (isSceneScope) {
                          onUpdateProject({
                            subtitle: {
                              ...project.subtitle,
                              ...(patch.anchor ? { anchor: patch.anchor } : {}),
                              sceneOverrides: {
                                ...project.subtitle.sceneOverrides,
                                [activeScene.id]: {
                                  posX: patch.posX ?? curPosX,
                                  posY: patch.posY ?? curPosY,
                                  rotation: patch.rotation ?? curRot,
                                },
                              },
                            },
                          });
                        } else {
                          onUpdateProject({
                            subtitle: {
                              ...project.subtitle,
                              ...patch,
                            },
                          });
                        }
                      };

                      return (
                        <div className="grid grid-cols-3 gap-2">
                          <label className="text-[10px] font-bold text-slate-500">
                            Kiri↔Kanan ({curPosX}%)
                            <input
                              type="range"
                              min={4}
                              max={96}
                              value={curPosX}
                              onChange={(e) => setSubPos({ posX: Number(e.target.value) })}
                              className="w-full"
                            />
                          </label>
                          <label className="text-[10px] font-bold text-slate-500">
                            Atas↔Bawah ({curPosY}%)
                            <input
                              type="range"
                              min={4}
                              max={96}
                              value={curPosY}
                              onChange={(e) => setSubPos({ posY: Number(e.target.value) })}
                              className="w-full"
                            />
                          </label>
                          <label className="text-[10px] font-bold text-slate-500">
                            Miring ({curRot}°)
                            <input
                              type="range"
                              min={-45}
                              max={45}
                              value={curRot}
                              onChange={(e) => setSubPos({ rotation: Number(e.target.value) })}
                              className="w-full"
                            />
                          </label>
                        </div>
                      );
                    })()}
                  </div>

                  {/* 3x3 Anchor Grid + Scope */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600">Posisi cepat (3×3)</span>
                      <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject({ subtitle: { ...project.subtitle, scope: 'all' } })
                          }
                          className={`px-2 py-1 ${
                            project.subtitle.scope === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                          }`}
                        >
                          Semua scene
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject({ subtitle: { ...project.subtitle, scope: 'scene' } })
                          }
                          className={`px-2 py-1 ${
                            project.subtitle.scope === 'scene' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                          }`}
                        >
                          Scene {sceneInfo.index + 1} saja
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 max-w-[210px]">
                      {ANCHOR_GRID.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          title={a.label}
                          onClick={() => {
                            const c = anchorToCoords(a.id);
                            if (project.subtitle.scope === 'scene') {
                              const prevOv = project.subtitle.sceneOverrides[activeScene.id];
                              onUpdateProject({
                                subtitle: {
                                  ...project.subtitle,
                                  anchor: a.id,
                                  sceneOverrides: {
                                    ...project.subtitle.sceneOverrides,
                                    [activeScene.id]: {
                                      posX: c.x,
                                      posY: c.y,
                                      rotation: prevOv?.rotation ?? project.subtitle.rotation,
                                    },
                                  },
                                },
                              });
                            } else {
                              onUpdateProject({
                                subtitle: { ...project.subtitle, anchor: a.id, posX: c.x, posY: c.y },
                              });
                            }
                          }}
                          className={`h-8 rounded-lg border text-[10px] font-bold transition-colors ${
                            project.subtitle.anchor === a.id
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          ●
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: LATAR */}
            {activeTab === 'background' && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateProject({ backgroundOverrideMode: 'auto' })}
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold ${
                      project.backgroundOverrideMode === 'auto'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Otomatis (mengikuti gaya {activeStyle.name})
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProject({ backgroundOverrideMode: 'custom' })}
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold ${
                      project.backgroundOverrideMode === 'custom'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Warna latar sendiri
                  </button>
                </div>

                {project.backgroundOverrideMode === 'custom' && (
                  <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <input
                      type="color"
                      value={project.backgroundCustomColor}
                      onChange={(e) => onUpdateProject({ backgroundCustomColor: e.target.value })}
                      className="w-12 h-10 rounded-lg cursor-pointer border border-slate-300"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {['#eff6ff', '#0c2d57', '#09152b', '#1d4ed8', '#ffffff', '#0f172a', '#e0f2fe', '#fef9c3'].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdateProject({ backgroundCustomColor: hex })}
                            style={{ backgroundColor: hex }}
                            className="w-8 h-8 rounded-lg border-2 border-white shadow ring-1 ring-slate-300"
                            title={hex}
                          />
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: WATERMARK & LOGO */}
            {activeTab === 'watermark' && (
              <div className="grid sm:grid-cols-2 gap-5">
                {/* Text Watermark */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">Watermark Teks</span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.watermark.textEnabled}
                        onChange={(e) =>
                          onUpdateProject({
                            watermark: { ...project.watermark, textEnabled: e.target.checked },
                          })
                        }
                      />
                      Aktifkan
                    </label>
                  </div>

                  <input
                    type="text"
                    value={project.watermark.text}
                    onChange={(e) =>
                      onUpdateProject({ watermark: { ...project.watermark, text: e.target.value } })
                    }
                    placeholder="@namakamu atau domain.id"
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject({ watermark: { ...project.watermark, textStyle: 'pill' } })
                      }
                      className={`py-1.5 rounded-lg text-xs font-bold border ${
                        project.watermark.textStyle === 'pill'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Gaya Pil
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject({ watermark: { ...project.watermark, textStyle: 'plain' } })
                      }
                      className={`py-1.5 rounded-lg text-xs font-bold border ${
                        project.watermark.textStyle === 'plain'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Polos
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] font-bold text-slate-500">
                      Ukuran ({project.watermark.textSizePct}%)
                      <input
                        type="range"
                        min={50}
                        max={200}
                        value={project.watermark.textSizePct}
                        onChange={(e) =>
                          onUpdateProject({
                            watermark: { ...project.watermark, textSizePct: Number(e.target.value) },
                          })
                        }
                        className="w-full"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-slate-500">
                      Opasitas ({project.watermark.textOpacityPct}%)
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={project.watermark.textOpacityPct}
                        onChange={(e) =>
                          onUpdateProject({
                            watermark: { ...project.watermark, textOpacityPct: Number(e.target.value) },
                          })
                        }
                        className="w-full"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-1 max-w-[160px]">
                    {ANCHOR_GRID.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          onUpdateProject({ watermark: { ...project.watermark, textAnchor: a.id } })
                        }
                        className={`h-7 rounded-md border text-[10px] ${
                          project.watermark.textAnchor === a.id
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        ●
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Logo */}
                <div className="space-y-3 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-5">
                  <div className="text-xs font-extrabold text-slate-900">Logo Brand (Global)</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {project.watermark.logoDataUrl ? 'Ganti logo' : 'Unggah logo PNG'}
                    </button>
                    {project.watermark.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateProject({ watermark: { ...project.watermark, logoDataUrl: null } });
                          onUpdateSettings({ globalLogoDataUrl: null });
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                      >
                        Hapus logo
                      </button>
                    )}
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await blobToDataUrl(f);
                        onUpdateProject({ watermark: { ...project.watermark, logoDataUrl: dataUrl } });
                        onUpdateSettings({ globalLogoDataUrl: dataUrl });
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {project.watermark.logoDataUrl && (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProject({
                            watermark: {
                              ...project.watermark,
                              logoDragEnabled: !project.watermark.logoDragEnabled,
                            },
                            subtitle: { ...project.subtitle, dragEnabled: false },
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 ${
                          project.watermark.logoDragEnabled
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Move className="w-3.5 h-3.5" /> Geser logo di preview
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[11px] font-bold text-slate-500">
                          Ukuran ({project.watermark.logoSizePct}%)
                          <input
                            type="range"
                            min={6}
                            max={60}
                            value={project.watermark.logoSizePct}
                            onChange={(e) =>
                              onUpdateProject({
                                watermark: { ...project.watermark, logoSizePct: Number(e.target.value) },
                              })
                            }
                            className="w-full"
                          />
                        </label>
                        <label className="text-[11px] font-bold text-slate-500">
                          Opasitas ({project.watermark.logoOpacityPct}%)
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={project.watermark.logoOpacityPct}
                            onChange={(e) =>
                              onUpdateProject({
                                watermark: { ...project.watermark, logoOpacityPct: Number(e.target.value) },
                              })
                            }
                            className="w-full"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: THUMBNAIL (28 Hook Overlay Templates + PNG Download + ChatGPT Cover) */}
            {activeTab === 'thumbnail' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={project.thumbnail.enabled}
                      onChange={(e) => {
                        onUpdateProject({
                          thumbnail: { ...project.thumbnail, enabled: e.target.checked },
                        });
                        if (e.target.checked) setCurrentTime(0.1);
                      }}
                    />
                    Thumbnail hook otomatis (tampil 0,5 detik pertama)
                  </label>

                  <button
                    type="button"
                    onClick={handleDownloadThumbnailPng}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download gambar thumbnail (PNG)
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-600">Teks judul cover</span>
                    <input
                      type="text"
                      value={project.thumbnail.headlineOverride}
                      onChange={(e) => {
                        onUpdateProject({
                          thumbnail: { ...project.thumbnail, headlineOverride: e.target.value },
                        });
                        setCurrentTime(0.1);
                      }}
                      placeholder="Judul singkat mencolok..."
                      className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-600">Latar dari frame scene</span>
                    <select
                      value={project.thumbnail.sceneIndex}
                      onChange={(e) => {
                        onUpdateProject({
                          thumbnail: { ...project.thumbnail, sceneIndex: Number(e.target.value) },
                        });
                        setCurrentTime(0.1);
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none"
                    >
                      {project.scenes.map((s, idx) => (
                        <option key={s.id} value={idx}>
                          Scene {idx + 1}: {s.narration.slice(0, 42)}...
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* 28 Hook Overlay Templates */}
                <div>
                  <div className="text-[11px] font-bold text-slate-600 mb-1.5">
                    Template Hook Overlay ({THUMBNAIL_TEMPLATES.length} template)
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto studio-scroll pr-1">
                    {THUMBNAIL_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        title={tpl.desc}
                        onClick={() => {
                          onUpdateProject({
                            thumbnail: { ...project.thumbnail, templateId: tpl.id, enabled: true },
                          });
                          setCurrentTime(0.1);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                          project.thumbnail.templateId === tpl.id
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {tpl.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Palettes + 3 Color Wells */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {THUMBNAIL_PALETTES.map((pal) => (
                      <button
                        key={pal.id}
                        type="button"
                        title={pal.name}
                        onClick={() => {
                          onUpdateProject({
                            thumbnail: {
                              ...project.thumbnail,
                              paletteMode: 'custom',
                              accentColor: pal.accent,
                              lightColor: pal.light,
                              darkColor: pal.dark,
                            },
                          });
                          setCurrentTime(0.1);
                        }}
                        className="w-7 h-7 rounded-full border-2 border-white shadow ring-1 ring-slate-300 overflow-hidden flex"
                      >
                        <span className="flex-1" style={{ backgroundColor: pal.accent }} />
                        <span className="flex-1" style={{ backgroundColor: pal.dark }} />
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                    <label className="flex items-center gap-1">
                      Aksen
                      <input
                        type="color"
                        value={project.thumbnail.accentColor}
                        onChange={(e) =>
                          onUpdateProject({
                            thumbnail: { ...project.thumbnail, accentColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      Terang
                      <input
                        type="color"
                        value={project.thumbnail.lightColor}
                        onChange={(e) =>
                          onUpdateProject({
                            thumbnail: { ...project.thumbnail, lightColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      Gelap
                      <input
                        type="color"
                        value={project.thumbnail.darkColor}
                        onChange={(e) =>
                          onUpdateProject({
                            thumbnail: { ...project.thumbnail, darkColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Bonus: Custom Cover Upload / ChatGPT Prompt */}
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-blue-900">Cover dari ChatGPT / Gambar Sendiri:</span>
                    <select
                      value={project.thumbnail.chatgptStyleId}
                      onChange={(e) =>
                        onUpdateProject({
                          thumbnail: { ...project.thumbnail, chatgptStyleId: e.target.value },
                        })
                      }
                      className="px-2 py-1 text-[11px] font-semibold bg-white border border-blue-200 rounded-lg"
                    >
                      {CHATGPT_IMAGE_STYLES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={async () => {
                        const hook = project.thumbnail.headlineOverride || project.title || 'Judul Video Menarik';
                        const prompt = `Buatkan gambar cover thumbnail vertikal ${project.aspectRatio} gaya "${project.thumbnail.chatgptStyleId}" dengan teks headline super mencolok "${hook}". Warna dominan biru kobalt & kontras tinggi, kualitas profesional untuk Reels/TikTok/Shorts.`;
                        try {
                          await navigator.clipboard.writeText(prompt);
                          onNotify('Prompt cover ChatGPT berhasil disalin!');
                        } catch {
                          onNotify('Salin prompt gagal — coba klik Buka ChatGPT.');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-blue-800 text-[11px] font-bold hover:bg-blue-100"
                    >
                      Salin prompt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const hook = project.thumbnail.headlineOverride || project.title || 'Judul Video Menarik';
                        const prompt = `Buatkan gambar cover thumbnail vertikal ${project.aspectRatio} gaya "${project.thumbnail.chatgptStyleId}" dengan teks headline super mencolok "${hook}". Warna dominan biru kobalt & kontras tinggi.`;
                        window.open(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`, '_blank', 'noopener,noreferrer');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700"
                    >
                      Kirim ke ChatGPT
                    </button>
                    <button
                      type="button"
                      onClick={() => customCoverRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-blue-800 text-[11px] font-bold hover:bg-blue-100"
                    >
                      Pasang gambar cover
                    </button>
                    {project.thumbnail.customCoverDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProject({
                            thumbnail: { ...project.thumbnail, customCoverDataUrl: null },
                          })
                        }
                        className="px-2 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold"
                      >
                        Reset
                      </button>
                    )}
                    <input
                      ref={customCoverRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await blobToDataUrl(f);
                        onUpdateProject({
                          thumbnail: { ...project.thumbnail, customCoverDataUrl: dataUrl, enabled: true },
                        });
                        setCurrentTime(0.1);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: JUDUL & DESKRIPSI (5 Social Platforms) */}
            {activeTab === 'social' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {SOCIAL_PLATFORMS.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => setSocialPlatform(pl.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          socialPlatform === pl.id
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {pl.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onRegenerateSocial}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Buat ulang dengan AI
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">Caption</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(currentSocial.caption);
                        onNotify('Caption berhasil disalin!');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700"
                    >
                      <Copy className="w-3 h-3" /> Salin
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={currentSocial.caption}
                    onChange={(e) =>
                      onUpdateProject({
                        socialCopy: {
                          ...project.socialCopy,
                          [socialPlatform]: { ...currentSocial, caption: e.target.value },
                        },
                      })
                    }
                    className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">Hashtag</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(currentSocial.hashtags);
                        onNotify('Hashtag berhasil disalin!');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700"
                    >
                      <Copy className="w-3 h-3" /> Salin
                    </button>
                  </div>
                  <input
                    type="text"
                    value={currentSocial.hashtags}
                    onChange={(e) =>
                      onUpdateProject({
                        socialCopy: {
                          ...project.socialCopy,
                          [socialPlatform]: { ...currentSocial, hashtags: e.target.value },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold text-blue-800 bg-blue-50/50 border border-blue-200 rounded-xl outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`${currentSocial.caption}\n\n${currentSocial.hashtags}`);
                    onNotify(`Caption & hashtag untuk ${socialPlatform.toUpperCase()} disalin!`);
                  }}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                >
                  Salin semua untuk {SOCIAL_PLATFORMS.find((p) => p.id === socialPlatform)?.label}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 5. Audio Mixer & Export MP4 Card */}
        <section
          ref={exportSectionRef}
          className="bg-white border border-blue-200 rounded-2xl p-4 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Film className="w-4 h-4 text-blue-600" />
              Audio Mixer &amp; Export Video MP4
            </h3>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              Render lokal di browser
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {/* SFX Controls */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Efek suara (SFX)</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject({
                      audio: { ...project.audio, sfxEnabled: !project.audio.sfxEnabled },
                    })
                  }
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                    project.audio.sfxEnabled
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {project.audio.sfxEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={project.audio.sfxVolume}
                onChange={(e) =>
                  onUpdateProject({
                    audio: { ...project.audio, sfxVolume: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'cinematic', label: 'Sinematik' },
                    { id: 'classic', label: 'Klasik' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onUpdateProject({ audio: { ...project.audio, sfxMode: m.id } });
                      playTransitionSfx(m.id, project.audio.sfxVolume, 1);
                    }}
                    className={`py-1 rounded-lg text-[10px] font-bold border ${
                      project.audio.sfxMode === m.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Ambience / Suara Asli */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span>Suara asli / Ambience</span>
                <span className="text-blue-700">{project.audio.ambienceVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={150}
                value={project.audio.ambienceVolume}
                onChange={(e) =>
                  onUpdateProject({
                    audio: { ...project.audio, ambienceVolume: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
              <p className="text-[10px] text-slate-500">
                Atmosfer ruang &amp; efek transisi sinematik antar adegan.
              </p>
            </div>

            {/* Musik Latar (BGM) */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span className="inline-flex items-center gap-1">
                  <Music className="w-3.5 h-3.5 text-blue-600" /> Musik latar (BGM)
                </span>
                <span className="text-blue-700">{project.audio.bgmVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={project.audio.bgmVolume}
                onChange={(e) =>
                  onUpdateProject({
                    audio: { ...project.audio, bgmVolume: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
              <select
                value={project.audio.builtInBgmId || 'none'}
                onChange={(e) =>
                  onUpdateProject({
                    audio: {
                      ...project.audio,
                      builtInBgmId: e.target.value as BuiltInBgmId,
                      bgmDataUrl: null,
                      bgmFileName: '',
                    },
                  })
                }
                className="w-full px-2 py-1 text-[11px] font-bold bg-white border border-slate-200 rounded-lg outline-none"
              >
                {BUILT_IN_BGM_TRACKS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.id === 'none' ? tr.name : `♪ ${tr.name} (${tr.mood})`}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.audio.bgmAutoDuck !== false}
                  onChange={(e) =>
                    onUpdateProject({
                      audio: { ...project.audio, bgmAutoDuck: e.target.checked },
                    })
                  }
                  className="accent-blue-600"
                />
                Auto-ducking (BGM mengecil saat narator bicara)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => bgmInputRef.current?.click()}
                  className="flex-1 py-1 px-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[10px] font-bold text-slate-700 truncate"
                >
                  {project.audio.bgmFileName || 'Atau unggah MP3 sendiri...'}
                </button>
                {project.audio.bgmDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject({
                        audio: { ...project.audio, bgmDataUrl: null, bgmFileName: '' },
                      })
                    }
                    className="p-1 text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <input
                  ref={bgmInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const dataUrl = await blobToDataUrl(f);
                    onUpdateProject({
                      audio: { ...project.audio, bgmDataUrl: dataUrl, bgmFileName: f.name },
                    });
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>

          {/* Export Resolution & Main CTA */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <select
              value={quality}
              disabled={exporting}
              onChange={(e) => setQuality(e.target.value as ExportQuality)}
              className="px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-800 outline-none"
            >
              <option value="720p">720p {isTrialPlan ? '(Trial · +Watermark)' : '(cepat)'}</option>
              <option value="1080p">
                1080p {isTrialPlan ? '(Creator · Tanpa Watermark 🔒)' : '(tajam · disarankan)'}
              </option>
              <option value="4k">
                4K {effectivePlan === 'Agency' ? '(ultra tajam · Komersial)' : '(Agency 🔒)'}
              </option>
            </select>

            <button
              type="button"
              disabled={exporting}
              onClick={handleExportVideo}
              className="flex-1 py-2.5 px-5 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 hover:from-blue-800 hover:to-sky-700 disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md shadow-blue-700/25 transition-all"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>
                {exporting
                  ? `Merender ${exportProgress?.percent ?? 0}%...`
                  : `Export video · ${quality.toUpperCase()}`}
              </span>
            </button>

            {exporting && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
              >
                Batalkan
              </button>
            )}
          </div>

          {exporting && exportProgress && (
            <div className="space-y-1.5 bg-blue-50 border border-blue-200 rounded-xl p-3">
              <div className="flex items-center justify-between text-xs font-bold text-blue-900">
                <span>{exportProgress.message}</span>
                <span>{exportProgress.percent}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-blue-200 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all"
                  style={{ width: `${exportProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-500">
            Video durasi <strong>{formatTimeClock(totalDuration)}</strong> dirender menjadi MP4 langsung di perangkatmu sendiri (gratis, tanpa antre server). Selama proses berlangsung, tetap di tab ini.
          </p>
        </section>

        {/* 6. Horizontal Filmstrip Timeline */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900">
              Timeline · {project.scenes.length} scene · {totalDuration.toFixed(1)} dtk ·{' '}
              {project.scenes.filter((s) => s.animated).length} siap
            </h3>
            <span className="text-[11px] text-slate-500">Klik kartu scene untuk melompat cepat</span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto studio-scroll pb-2">
            {project.scenes.map((sc, idx) => {
              const active = idx === sceneInfo.index;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => jumpToScene(idx)}
                  title={sc.narration}
                  className={`shrink-0 w-24 rounded-xl overflow-hidden border-2 text-left transition-all ${
                    active
                      ? 'border-blue-600 ring-2 ring-blue-500/25 scale-[1.02]'
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="h-28 bg-slate-900 relative overflow-hidden">
                    <SceneMiniThumb project={project} style={activeStyle} sceneIndex={idx} />
                    <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-md bg-slate-900/80 text-white text-[10px] font-extrabold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    {sc.animated && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-mono-code font-bold">
                      {sc.duration.toFixed(1)}s
                    </span>
                  </div>
                  <div className="p-1.5 bg-white text-[10px] font-semibold text-slate-700 truncate">
                    {sc.narration}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
