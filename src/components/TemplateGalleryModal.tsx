import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Layers,
  LayoutTemplate,
  Music,
  Pause,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COMMERCIAL_TEMPLATES,
  instantiateCommercialTemplate,
  TEMPLATE_CATEGORIES,
  type CommercialTemplateCategory,
  type CommercialTemplateDefinition,
} from '../data/commercialTemplates';
import { BUILT_IN_STYLES } from '../data/stylesCatalog';
import { BUILT_IN_BGM_TRACKS } from '../engine/audioEngine';
import { renderProjectFrame } from '../engine/canvasRenderer';

interface TemplateGalleryModalProps {
  open: boolean;
  onApplyTemplate: (tpl: CommercialTemplateDefinition) => void;
  onClose: () => void;
}

export function TemplateGalleryModal({
  open,
  onApplyTemplate,
  onClose,
}: TemplateGalleryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clockRef = useRef(0.2);

  const [category, setCategory] = useState<CommercialTemplateCategory>('Semua');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(COMMERCIAL_TEMPLATES[0]?.id || '');
  const [playing, setPlaying] = useState(true);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMERCIAL_TEMPLATES.filter((tpl) => {
      if (category !== 'Semua' && tpl.category !== category) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.tagline.toLowerCase().includes(q) ||
        tpl.badge.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const selectedTpl = useMemo(
    () =>
      COMMERCIAL_TEMPLATES.find((t) => t.id === selectedId) ||
      filtered[0] ||
      COMMERCIAL_TEMPLATES[0],
    [selectedId, filtered]
  );

  const previewProject = useMemo(
    () => instantiateCommercialTemplate(selectedTpl),
    [selectedTpl]
  );

  const previewStyle = useMemo(
    () => BUILT_IN_STYLES.find((s) => s.id === selectedTpl.styleId) || BUILT_IN_STYLES[0],
    [selectedTpl.styleId]
  );

  const totalDuration = useMemo(
    () => previewProject.scenes.reduce((sum, sc) => sum + (sc.duration || 4), 0),
    [previewProject.scenes]
  );

  const bgmLabel = useMemo(
    () =>
      BUILT_IN_BGM_TRACKS.find((b) => b.id === selectedTpl.bgmId)?.name || 'Tanpa BGM',
    [selectedTpl.bgmId]
  );

  // Live 60fps HTML5 canvas preview of the selected commercial template
  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      if (playing) {
        clockRef.current = (clockRef.current + dt) % Math.max(1, totalDuration);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        renderProjectFrame(ctx, canvas.width, canvas.height, previewProject, previewStyle, clockRef.current, {
          suppressThumbnail: true,
        });

        let acc = 0;
        let idx = 0;
        for (let i = 0; i < previewProject.scenes.length; i += 1) {
          acc += previewProject.scenes[i].duration || 4;
          if (clockRef.current < acc) {
            idx = i;
            break;
          }
          idx = i;
        }
        setActiveSceneIdx((prev) => (prev === idx ? prev : idx));
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [open, playing, previewProject, previewStyle, totalDuration]);

  const jumpToScene = (idx: number) => {
    let start = 0;
    for (let i = 0; i < idx; i += 1) {
      start += previewProject.scenes[i]?.duration || 4;
    }
    clockRef.current = start + 0.35;
    setActiveSceneIdx(idx);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="template-gallery-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="studio-dialog w-[95vw] max-w-[1060px] overflow-hidden"
    >
      {open && (
        <div className="bg-white flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-blue-100 bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <LayoutTemplate className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 id="template-gallery-title" className="text-base font-extrabold truncate">
                    Galeri Template Komersial
                  </h1>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/20 text-white">
                    {COMMERCIAL_TEMPLATES.length} Template Komersial Siap Jual
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 truncate">
                  Setiap template dilengkapi koreografi <code className="font-mono-code">s.*</code> v2, palet niche, BGM bebas royalti &amp; copy sosmed.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup galeri template"
              className="p-2 rounded-xl text-white/80 hover:bg-white/15 hover:text-white shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main 2-Column Responsive Layout */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[310px_1fr] overflow-y-auto lg:overflow-hidden">
            {/* Left Live Preview Stage */}
            <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-blue-950 p-4 flex flex-col items-center justify-between gap-3 border-b lg:border-b-0 lg:border-r border-slate-800">
              <div className="w-full flex items-center justify-between text-[11px] text-blue-100 font-bold">
                <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15">
                  {selectedTpl.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {Math.round(totalDuration)} dtk
                </span>
              </div>

              <div className="relative w-full max-w-[215px] aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border border-white/15 bg-slate-950">
                <canvas
                  ref={canvasRef}
                  width={360}
                  height={640}
                  onClick={() => setPlaying((p) => !p)}
                  className="w-full h-full block cursor-pointer"
                />
                {!playing && (
                  <button
                    type="button"
                    aria-label="Putar pratinjau template"
                    onClick={() => setPlaying(true)}
                    className="absolute inset-0 bg-slate-950/35 flex items-center justify-center"
                  >
                    <span className="w-12 h-12 rounded-full bg-white/95 text-blue-700 flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 ml-0.5" />
                    </span>
                  </button>
                )}

                {/* Scene indicator dots */}
                <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1.5 px-2">
                  {previewProject.scenes.map((sc, i) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => jumpToScene(i)}
                      aria-label={`Lihat scene ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        activeSceneIdx === i
                          ? 'w-6 bg-white'
                          : 'w-1.5 bg-white/45 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="w-full space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1 truncate pr-2">
                    <Music className="w-3 h-3 text-sky-400 shrink-0" />
                    <span className="truncate">{bgmLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold shrink-0"
                  >
                    {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {playing ? 'Jeda' : 'Putar'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(selectedTpl);
                    onClose();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-lg shadow-blue-600/30 transition-colors"
                >
                  <Sparkles className="w-4 h-4" /> Pakai Template Ini
                </button>
              </div>
            </div>

            {/* Right Column: Filters + Card Grid */}
            <div className="flex flex-col min-h-0 lg:overflow-hidden">
              {/* Filter Bar */}
              <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-slate-900 truncate">
                      {selectedTpl.name}
                    </h2>
                    <p className="text-xs text-slate-500 truncate">{selectedTpl.tagline}</p>
                  </div>
                  <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari template UMKM, SaaS..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1 studio-scroll">
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap transition-colors ${
                        category === cat
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cards Grid */}
              <div className="flex-1 lg:overflow-y-auto studio-scroll p-4">
                {filtered.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
                    Tidak ada template yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filtered.map((tpl) => {
                      const active = tpl.id === selectedTpl.id;
                      const dur = Math.round(tpl.scenes.reduce((a, s) => a + s.duration, 0));
                      return (
                        <div
                          key={tpl.id}
                          onClick={() => {
                            setSelectedId(tpl.id);
                            clockRef.current = 0.25;
                            setActiveSceneIdx(0);
                            setPlaying(true);
                          }}
                          className={`group rounded-2xl border p-3.5 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                            active
                              ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-500/20 shadow-sm'
                              : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 truncate">
                                {tpl.badge}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/10"
                                  style={{ background: tpl.accentColor }}
                                />
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/10"
                                  style={{ background: tpl.secondaryColor }}
                                />
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-black/10"
                                  style={{ background: tpl.darkColor }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="text-sm font-extrabold text-slate-900 leading-snug">
                                {tpl.name}
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                                {tpl.tagline}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Layers className="w-3 h-3 text-blue-600" /> {tpl.scenes.length} scene
                              </span>
                              <span>•</span>
                              <span>{dur} dtk</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {active && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-blue-700">
                                  <Check className="w-3 h-3" /> Dipilih
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onApplyTemplate(tpl);
                                  onClose();
                                }}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold transition-colors"
                              >
                                Pakai
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
