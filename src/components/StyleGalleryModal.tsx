import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Cpu,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { STYLE_CATEGORIES, styleMatchesCategory } from '../data/stylesCatalog';
import type { StyleCategory, StyleDefinition } from '../data/types';
import { playTransitionSfx } from '../engine/audioEngine';
import {
  DEMO_SLIDE_COUNT,
  DEMO_SLIDE_DURATION,
  DEMO_TOTAL_DURATION,
  renderMultiSlideStyleDemo,
} from '../engine/styleDemoRenderer';

interface StyleGalleryModalProps {
  open: boolean;
  styles: StyleDefinition[];
  selectedStyleId: string;
  onSelectStyle: (styleId: string) => void;
  onOpenCustomBuilder: () => void;
  onClose: () => void;
}

/**
 * Miniature style card thumbnail:
 * - Renders frame at t=1.35s immediately on mount
 * - When hovered, smoothly animates live for several seconds so users can preview motion on hover!
 */
const StyleCardThumb = memo(function StyleCardThumb({
  style,
  hovered,
}: {
  style: StyleDefinition;
  hovered: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!hovered) {
      renderMultiSlideStyleDemo(ctx, canvas.width, canvas.height, style, 1.35, {
        compactCard: true,
      });
      return;
    }

    let rafId = 0;
    let clock = 0.25;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      clock += dt;
      renderMultiSlideStyleDemo(ctx, canvas.width, canvas.height, style, clock, {
        compactCard: true,
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [style, hovered]);

  return <canvas ref={ref} width={150} height={225} className="w-full h-full object-cover block" />;
});

export function StyleGalleryModal({
  open,
  styles,
  selectedStyleId,
  onSelectStyle,
  onOpenCustomBuilder,
  onClose,
}: StyleGalleryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const [category, setCategory] = useState<StyleCategory>('Semua');
  const [query, setQuery] = useState('');
  const [previewId, setPreviewId] = useState(selectedStyleId);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [demoClock, setDemoClock] = useState(0.1);
  const [activeSlide, setActiveSlide] = useState(0);

  const clockRef = useRef(0.1);
  const lastSlideRef = useRef(0);
  const playedCuesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setPreviewId(selectedStyleId);
      clockRef.current = 0.05;
      setDemoClock(0.05);
      setActiveSlide(0);
      lastSlideRef.current = 0;
      playedCuesRef.current.clear();
      setPlaying(true);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open, selectedStyleId]);

  const previewStyle = styles.find((s) => s.id === previewId) || styles[0];
  const isViewingApplied = previewStyle.id === selectedStyleId;

  const filteredStyles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return styles.filter((s) => {
      if (!styleMatchesCategory(s, category)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.mode.toLowerCase().includes(q)
      );
    });
  }, [styles, category, query]);

  const handleSelectPreviewCard = (id: string) => {
    setPreviewId(id);
    clockRef.current = 0.05;
    setDemoClock(0.05);
    setActiveSlide(0);
    lastSlideRef.current = 0;
    playedCuesRef.current.clear();
    setPlaying(true);
  };

  const jumpToSlide = (slideIdx: number) => {
    const target = slideIdx * DEMO_SLIDE_DURATION + 0.04;
    clockRef.current = target;
    setDemoClock(target);
    setActiveSlide(slideIdx);
    lastSlideRef.current = slideIdx;
    playedCuesRef.current.clear();
  };

  // Live 60fps 4-slide multi-second canvas preview loop with synchronized Web Audio SFX
  useEffect(() => {
    if (!open || !previewStyle) return;
    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAcc = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (playing) {
        clockRef.current = (clockRef.current + dt) % DEMO_TOTAL_DURATION;
      }

      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const curWrapped =
            ((clockRef.current % DEMO_TOTAL_DURATION) + DEMO_TOTAL_DURATION) % DEMO_TOTAL_DURATION;
          const curSlideIndex = Math.min(
            DEMO_SLIDE_COUNT - 1,
            Math.floor(curWrapped / DEMO_SLIDE_DURATION)
          );
          const curLocalTime = curWrapped - curSlideIndex * DEMO_SLIDE_DURATION;

          const { slideIndex } = renderMultiSlideStyleDemo(
            ctx,
            canvas.width,
            canvas.height,
            previewStyle,
            clockRef.current,
            {
              onSfx:
                playing && soundOn
                  ? (name, atSec, vol = 0.65) => {
                      const key = `${previewStyle.id}:${curSlideIndex}:${name}:${atSec.toFixed(2)}`;
                      if (
                        curLocalTime >= atSec &&
                        curLocalTime - atSec < 0.14 &&
                        !playedCuesRef.current.has(key)
                      ) {
                        playedCuesRef.current.add(key);
                        playTransitionSfx('cinematic', Math.min(0.5, vol * 0.45));
                      }
                    }
                  : undefined,
            }
          );

          if (slideIndex !== lastSlideRef.current) {
            lastSlideRef.current = slideIndex;
            playedCuesRef.current.clear();
            setActiveSlide(slideIndex);
            if (playing && soundOn) {
              playTransitionSfx('cinematic', 0.28);
            }
          }
        }
      }

      uiSyncAcc += dt;
      if (uiSyncAcc >= 0.12) {
        uiSyncAcc = 0;
        setDemoClock(clockRef.current);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [open, previewStyle, playing, soundOn]);

  const formatSec = (sec: number) => {
    const s = Math.floor(sec);
    return `0:${String(s).padStart(2, '0')}`;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="style-gallery-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="studio-dialog w-[95vw] max-w-[1180px] overflow-hidden"
    >
      {open && (
        <div className="flex flex-col h-[88vh] max-h-[820px] bg-white">
          {/* Header */}
          <div className="px-5 py-3 border-b border-blue-100 flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h1 id="style-gallery-title" className="text-base font-extrabold text-slate-900">
                Pilih gaya video
              </h1>
              <span className="text-xs font-medium text-slate-500">
                {styles.length} gaya · klik atau arahkan kursor untuk melihat demo animasinya
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup galeri gaya"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main 2-Column Stage */}
          <div className="flex-1 min-h-0 grid md:grid-cols-[335px_1fr] overflow-hidden">
            {/* Left Column: 9:16 Live Multi-Second Demo Player */}
            <div className="bg-slate-50/90 border-r border-blue-100 p-4 flex flex-col items-center justify-center">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setPlaying((p) => !p)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setPlaying((p) => !p);
                  }
                }}
                aria-label={playing ? 'Jeda pratinjau demo gaya' : 'Putar pratinjau demo gaya'}
                className="relative w-full max-w-[292px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-white shadow-xl bg-slate-900 cursor-pointer group select-none"
              >
                <canvas
                  ref={previewCanvasRef}
                  width={360}
                  height={640}
                  className="w-full h-full object-cover block"
                />

                {/* Top live duration pill */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                  <span className="px-2 py-0.5 rounded-full bg-slate-900/65 text-white text-[10px] font-bold backdrop-blur-sm">
                    Demo {activeSlide + 1}/{DEMO_SLIDE_COUNT}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-900/65 text-sky-200 text-[10px] font-mono-code font-bold backdrop-blur-sm">
                    {formatSec(demoClock)} / {formatSec(DEMO_TOTAL_DURATION)}
                  </span>
                </div>

                {/* Centered Play Overlay when paused */}
                {!playing && (
                  <div className="absolute inset-0 bg-slate-950/25 flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-white/90 text-blue-700 shadow-lg flex items-center justify-center">
                      <Play className="w-6 h-6 ml-0.5" />
                    </div>
                  </div>
                )}

                {/* Bottom 4-Slide Clickable Indicator Dots (SatsetMotion style) */}
                <div
                  className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-1.5 z-10"
                  onClick={(e) => e.stopPropagation()}
                >
                  {Array.from({ length: DEMO_SLIDE_COUNT }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => jumpToSlide(i)}
                      aria-label={`Lihat adegan demo ${i + 1}`}
                      className={`h-2 rounded-full transition-all shadow-sm ${
                        activeSlide === i
                          ? 'w-7 bg-white'
                          : 'w-2 bg-white/50 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Style Metadata Header + Filters + Hover-Animated Card Grid */}
            <div className="flex flex-col min-h-0 overflow-hidden">
              {/* Style Metadata Header (matches SatsetMotion inspector strip in blue theme) */}
              <div className="px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-blue-50/40 to-white space-y-2.5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {previewStyle.category}
                      </span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Mode {previewStyle.mode}
                      </span>
                      {/* 3 Signature Color Swatch Dots */}
                      <div className="inline-flex items-center gap-1 ml-1" title="Palet warna utama gaya">
                        {[
                          previewStyle.render.bgPrimary,
                          previewStyle.render.accent,
                          previewStyle.render.accent2,
                        ].map((col, idx) => (
                          <span
                            key={idx}
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-xs"
                            style={{ backgroundColor: col }}
                          />
                        ))}
                      </div>
                    </div>
                    <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                      {previewStyle.name}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {previewStyle.description}
                    </p>
                  </div>

                  {/* Two compact callout pills (Rekomendasi & Render Load) */}
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <div className="px-2.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200/80 max-w-[240px]">
                      <div className="text-[10px] font-extrabold text-blue-800 flex items-center gap-1">
                        <Cpu className="w-3 h-3" /> Rekomendasi
                      </div>
                      <div className="text-[10px] text-blue-900/80 leading-snug mt-0.5">
                        {previewStyle.modelHint}
                      </div>
                    </div>
                    <div
                      className={`px-2.5 py-1.5 rounded-xl border ${
                        previewStyle.renderLoad === 'Ringan'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="text-[10px] font-extrabold flex items-center gap-1">
                        <Zap className="w-3 h-3" /> Render {previewStyle.renderLoad.toLowerCase()}
                      </div>
                      <div className="text-[10px] opacity-85 mt-0.5">
                        {previewStyle.renderLoad === 'Ringan'
                          ? 'Lancar di HP & laptop'
                          : 'Optimal di laptop'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Search + Category Filter Pills */}
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari 106+ gaya motion (misal: Roblox 3D, Promo Heboh, Layar Pixel, Kaca Aurora, Blueprint...)"
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCustomBuilder();
                    }}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 text-xs font-extrabold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Buat gaya sendiri
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STYLE_CATEGORIES.map((cat) => {
                    const count = styles.filter((s) => styleMatchesCategory(s, cat)).length;
                    const isNewCat = cat === '3D & Viral';
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors inline-flex items-center gap-1 ${
                          category === cat
                            ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                            : isNewCat
                            ? 'bg-blue-50 text-blue-800 border-blue-300 hover:bg-blue-100'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {cat}
                        <span className="opacity-75">{count}</span>
                        {isNewCat && (
                          <span
                            className={`text-[9px] font-black px-1 rounded ${
                              category === cat ? 'bg-white/25 text-white' : 'bg-blue-600 text-white'
                            }`}
                          >
                            BARU
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5-Column Visual Card Grid */}
              <div className="flex-1 overflow-y-auto studio-scroll p-4">
                {filteredStyles.length === 0 ? (
                  <div className="text-center py-12 space-y-2">
                    <Sparkles className="w-8 h-8 mx-auto text-blue-400" />
                    <p className="text-xs text-slate-500">
                      Tidak ada gaya yang cocok. Coba kata kunci lain atau klik{' '}
                      <strong>Buat gaya sendiri</strong>.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filteredStyles.map((st) => {
                      const isPreviewed = st.id === previewStyle.id;
                      const isApplied = st.id === selectedStyleId;
                      const isHovered = hoveredCardId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleSelectPreviewCard(st.id)}
                          onMouseEnter={() => setHoveredCardId(st.id)}
                          onMouseLeave={() => setHoveredCardId((cur) => (cur === st.id ? null : cur))}
                          onDoubleClick={() => {
                            onSelectStyle(st.id);
                            onClose();
                          }}
                          className={`group rounded-2xl overflow-hidden border-2 text-left transition-all bg-white ${
                            isPreviewed
                              ? 'border-blue-600 ring-2 ring-blue-500/25 shadow-md'
                              : 'border-slate-200 hover:border-blue-400 hover:shadow-sm'
                          }`}
                        >
                          <div className="aspect-[2/3] relative overflow-hidden bg-slate-900">
                            <StyleCardThumb style={st} hovered={isHovered} />
                            <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none">
                              <span
                                className={`text-[9px] font-black px-1.5 py-0.5 rounded shadow-sm ${
                                  st.mode === '3D'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-900/75 text-white'
                                }`}
                              >
                                {st.mode}
                              </span>
                              {isApplied && (
                                <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                            {isHovered && (
                              <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-blue-600/90 text-white text-[9px] font-bold backdrop-blur-xs">
                                ▶ Demo
                              </span>
                            )}
                          </div>
                          <div className="px-2 py-2 bg-white">
                            <div
                              className={`text-[11px] font-extrabold truncate ${
                                isPreviewed ? 'text-blue-700' : 'text-slate-900'
                              }`}
                            >
                              {st.name}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Bar (SatsetMotion-style playback controls + Pakai gaya ini / Selesai) */}
          <div className="px-5 py-3 border-t border-blue-100 bg-slate-50/80 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                title={playing ? 'Jeda demo' : 'Putar demo'}
                aria-label={playing ? 'Jeda demo' : 'Putar demo'}
                className="w-9 h-9 rounded-xl bg-white border border-blue-200 hover:border-blue-500 text-blue-700 flex items-center justify-center shadow-xs transition-colors"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => setSoundOn((v) => !v)}
                title={soundOn ? 'Matikan suara SFX demo' : 'Nyalakan suara SFX demo'}
                aria-label={soundOn ? 'Matikan suara SFX demo' : 'Nyalakan suara SFX demo'}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shadow-xs transition-colors ${
                  soundOn
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                }`}
              >
                {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <div className="pl-1">
                <div className="text-[10px] font-semibold text-slate-500">
                  {isViewingApplied ? 'Sedang dipakai' : 'Dilihat (pratinjau 14 detik)'}
                </div>
                <div className="text-xs font-extrabold text-slate-900">{previewStyle.name}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isViewingApplied ? (
                <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
                  <Check className="w-3.5 h-3.5" /> Dipakai
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSelectStyle(previewStyle.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm shadow-blue-600/25 transition-colors"
                >
                  <Check className="w-3.5 h-3.5" /> Pakai gaya ini
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-extrabold transition-colors"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
