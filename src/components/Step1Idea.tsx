import { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Mic,
  Palette,
  Sparkles,
  Trash2,
  UserCircle2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  BRAND_COLOR_PRESETS,
  CHARACTER_PRESETS,
  CONTENT_GENRES,
  DURATION_PRESETS,
  LANGUAGES,
  TRANSITION_OPTIONS,
} from '../data/presets';
import type {
  AiProvider,
  AppSettings,
  BrandKitItem,
  IdeaCandidate,
  Project,
  SendMethod,
  StartMode,
  StyleDefinition,
} from '../data/types';
import { countWords, uid } from '../utils/formatters';
import { AiDispatchBar } from './AiDispatchBar';

interface Step1Props {
  project: Project;
  settings: AppSettings;
  activeStyle: StyleDefinition;
  isGenerating: boolean;
  onUpdateProject: (patch: Partial<Project>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenStyleGallery: () => void;
  onOpenTemplateGallery?: () => void;
  onApplyBrandKit?: (kit: BrandKitItem) => void;
  onGenerateAuto: () => void;
  onSelectIdea: (idea: IdeaCandidate) => void;
  onSendToExternalAi: (provider: AiProvider, method: SendMethod) => void;
  onCopyPrompt: () => void;
  onOpenPasteModal: () => void;
  onGoNextStep: () => void;
}

export function Step1LeftPanel({
  project,
  settings,
  activeStyle,
  isGenerating,
  onUpdateProject,
  onUpdateSettings,
  onOpenStyleGallery,
  onOpenTemplateGallery,
  onApplyBrandKit,
  onGenerateAuto,
  onSendToExternalAi,
  onCopyPrompt,
  onOpenPasteModal,
}: Step1Props) {
  const [photosOpen, setPhotosOpen] = useState(project.photos.length > 0);
  const [charOpen, setCharOpen] = useState(false);
  const [brandOpen, setBrandOpen] = useState(false);
  const [customDurOpen, setCustomDurOpen] = useState(false);
  const [customSceneOverride, setCustomSceneOverride] = useState(project.customSceneCount !== null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const estimatedScenes =
    project.customSceneCount ?? Math.max(4, Math.round(project.targetDurationSec / 4));
  const avgSec = (project.targetDurationSec / Math.max(1, estimatedScenes)).toFixed(1);

  const handlePhotoFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, 8 - project.photos.length);
    const slice = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remaining);
    if (!slice.length) return;

    const readOne = (file: File, idx: number) =>
      new Promise<Project['photos'][number]>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const nextNum = project.photos.length + idx + 1;
          resolve({
            id: uid('foto'),
            tag: `foto${nextNum}`,
            name: file.name,
            dataUrl: String(reader.result || ''),
            description: file.name.replace(/\.[^.]+$/, ''),
          });
        };
        reader.readAsDataURL(file);
      });

    const newPhotos = await Promise.all(slice.map((f, idx) => readOne(f, idx)));
    onUpdateProject({
      photos: [...project.photos, ...newPhotos],
    });
  };

  const handlePasteScript = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onUpdateProject({ rawNarrative: text });
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto studio-scroll p-3.5 space-y-4">
        {onOpenTemplateGallery && (
          <button
            type="button"
            onClick={onOpenTemplateGallery}
            className="w-full p-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 text-white text-left flex items-center gap-2.5 shadow-sm shadow-blue-600/20 transition-all"
          >
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold truncate">Pakai Template Komersial</div>
              <div className="text-[10px] text-blue-100 truncate">9 niche siap jual + koreografi s.*</div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}

        {/* 1. Mulai dari */}
        <section className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
            Mulai dari
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {(
              [
                { id: 'topic', label: 'Minta ide dari topik', desc: 'AI susun pilihan ide + naskah otomatis' },
                { id: 'script', label: 'Pakai narasi sendiri', desc: 'Tulis atau tempel naskah langsung' },
                { id: 'promo', label: 'Promosi produk / jasa', desc: 'Jualan UMKM & affiliate + foto produk' },
              ] as { id: StartMode; label: string; desc: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateProject({ startMode: opt.id })}
                className={`text-left px-3 py-2 rounded-xl border transition-all ${
                  project.startMode === opt.id
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500/30'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                <div className="text-[11px] text-slate-500">{opt.desc}</div>
              </button>
            ))}
          </div>
        </section>

        {/* 2. Bahasa & Jenis Konten */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Bahasa</label>
            <select
              value={project.language}
              onChange={(e) => onUpdateProject({ language: e.target.value as Project['language'] })}
              className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.badge} · {l.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Jenis konten</label>
            <select
              value={project.genre}
              onChange={(e) => onUpdateProject({ genre: e.target.value as Project['genre'] })}
              className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none"
            >
              {CONTENT_GENRES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.icon} {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3. Dynamic Input per Mode */}
        {project.startMode === 'topic' && (
          <section className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600">Topik atau ide dasar</label>
            <textarea
              rows={3}
              value={project.topicInput}
              onChange={(e) => onUpdateProject({ topicInput: e.target.value })}
              placeholder="Contoh: Cara mengatasi overthinking di malam hari, atau tips mengatur gaji bulanan..."
              className="w-full p-2.5 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none resize-none"
            />
          </section>
        )}

        {project.startMode === 'script' && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-600">Narasi / cerita kamu</label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-blue-700">
                  {countWords(project.rawNarrative)} kata
                </span>
                <button
                  type="button"
                  onClick={handlePasteScript}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900"
                >
                  <ClipboardPaste className="w-3 h-3" /> Tempel
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              value={project.rawNarrative}
              onChange={(e) => onUpdateProject({ rawNarrative: e.target.value })}
              placeholder="Tulis atau tempel naskahmu di sini..."
              className="w-full p-2.5 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateProject({ fidelity: 'polish' })}
                className={`p-2 rounded-xl border text-left transition-colors ${
                  project.fidelity === 'polish'
                    ? 'bg-blue-50 border-blue-500 text-blue-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className="text-[11px] font-bold">Dirapikan AI</div>
                <div className="text-[10px] opacity-80">Lebih luwes & ritmis</div>
              </button>
              <button
                type="button"
                onClick={() => onUpdateProject({ fidelity: 'exact' })}
                className={`p-2 rounded-xl border text-left transition-colors ${
                  project.fidelity === 'exact'
                    ? 'bg-blue-50 border-blue-500 text-blue-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className="text-[11px] font-bold">Persis narasiku</div>
                <div className="text-[10px] opacity-80">Kata per kata utuh</div>
              </button>
            </div>
          </section>
        )}

        {project.startMode === 'promo' && (
          <section className="space-y-2 bg-blue-50/50 border border-blue-100 rounded-xl p-2.5">
            <div className="text-[11px] font-bold text-blue-800">Detail Produk / Jasa</div>
            <input
              type="text"
              value={project.productName}
              onChange={(e) => onUpdateProject({ productName: e.target.value })}
              placeholder="Nama produk / layanan (mis. Kopi Susu Gula Aren)"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            />
            <textarea
              rows={2}
              value={project.productBenefit}
              onChange={(e) => onUpdateProject({ productBenefit: e.target.value })}
              placeholder="Keunggulan utama & masalah yang diselesaikan..."
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500 resize-none"
            />
            <input
              type="text"
              value={project.productPrice}
              onChange={(e) => onUpdateProject({ productPrice: e.target.value })}
              placeholder="Harga / promo spesial (mis. Diskon 30% hari ini)"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            />
          </section>
        )}

        {/* 4. Tambah Foto (Opsional, max 8) */}
        <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => setPhotosOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <span className="inline-flex items-center gap-1.5">
              <ImagePlus className="w-3.5 h-3.5 text-blue-600" />
              Foto ({project.photos.length}/8, opsional)
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${photosOpen ? 'rotate-180' : ''}`} />
          </button>

          {photosOpen && (
            <div className="p-2.5 pt-0 space-y-2 border-t border-slate-100">
              {project.photos.map((photo) => {
                const usedInScene = project.scenes.findIndex((s) => s.photoId === photo.id);
                return (
                  <div key={photo.id} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      className="w-10 h-10 rounded-md object-cover shrink-0 border border-slate-200"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                          {photo.tag}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            usedInScene >= 0 ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          {usedInScene >= 0 ? `Tampil di Scene ${usedInScene + 1}` : 'belum tampil di video'}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={photo.description}
                        onChange={(e) =>
                          onUpdateProject({
                            photos: project.photos.map((p) =>
                              p.id === photo.id ? { ...p, description: e.target.value } : p
                            ),
                          })
                        }
                        placeholder="Deskripsi foto untuk AI..."
                        className="w-full px-2 py-1 text-[11px] bg-white border border-slate-200 rounded outline-none focus:border-blue-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject({
                          photos: project.photos.filter((p) => p.id !== photo.id),
                          scenes: project.scenes.map((s) =>
                            s.photoId === photo.id ? { ...s, photoId: null } : s
                          ),
                        })
                      }
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

              {project.photos.length < 8 && (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full py-2.5 px-3 border-2 border-dashed border-blue-200 hover:border-blue-400 hover:bg-blue-50/50 rounded-xl text-[11px] font-semibold text-blue-700 transition-colors"
                >
                  + Tambah foto (klik atau pilih dari perangkat)
                </button>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handlePhotoFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
          )}
        </section>

        {/* 5. Durasi Video & Scene Calculator */}
        <section className="space-y-2">
          <label className="text-[11px] font-bold text-slate-600">Durasi video</label>
          <div className="flex flex-wrap gap-1.5">
            {DURATION_PRESETS.map((d) => (
              <button
                key={d.seconds}
                type="button"
                onClick={() => {
                  setCustomDurOpen(false);
                  onUpdateProject({ targetDurationSec: d.seconds });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                  !customDurOpen && project.targetDurationSec === d.seconds
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {d.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCustomDurOpen((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                customDurOpen
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
              }`}
            >
              Custom
            </button>
          </div>

          {customDurOpen && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={10}
                max={900}
                value={project.targetDurationSec}
                onChange={(e) =>
                  onUpdateProject({ targetDurationSec: Math.max(10, Number(e.target.value) || 30) })
                }
                className="w-24 px-2.5 py-1.5 text-xs font-bold border border-blue-300 rounded-lg outline-none"
              />
              <span className="text-xs text-slate-600">detik total</span>
            </div>
          )}

          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px]">
            <span className="font-semibold text-blue-900">
              ±{estimatedScenes} scene · ±{avgSec} dtk / scene
            </span>
            <button
              type="button"
              onClick={() => {
                const next = !customSceneOverride;
                setCustomSceneOverride(next);
                onUpdateProject({ customSceneCount: next ? estimatedScenes : null });
              }}
              className="font-bold text-blue-700 hover:underline"
            >
              {customSceneOverride ? 'Otomatis' : 'Atur sendiri'}
            </button>
          </div>

          {customSceneOverride && (
            <div className="flex items-center justify-between gap-2 px-2">
              <span className="text-xs text-slate-600">Jumlah scene:</span>
              <input
                type="number"
                min={3}
                max={40}
                value={project.customSceneCount ?? estimatedScenes}
                onChange={(e) =>
                  onUpdateProject({ customSceneCount: Math.max(3, Math.min(40, Number(e.target.value) || 6)) })
                }
                className="w-20 px-2 py-1 text-xs font-bold border border-slate-300 rounded-lg text-center"
              />
            </div>
          )}
        </section>

        {/* 6. Gaya Video Selector Card */}
        <section className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-600">Gaya video (Motion Graphics)</label>
          <button
            type="button"
            onClick={onOpenStyleGallery}
            className="w-full p-2.5 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50/90 to-sky-50/70 hover:border-blue-400 flex items-center gap-3 text-left transition-all group"
          >
            <div
              className="w-11 h-11 rounded-lg shrink-0 border border-slate-900/10 flex items-center justify-center text-[10px] font-black shadow-inner"
              style={{
                background: `linear-gradient(135deg, ${activeStyle.render.bgPrimary}, ${activeStyle.render.bgSecondary})`,
                color: activeStyle.render.accent,
              }}
            >
              {activeStyle.mode}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-slate-900 group-hover:text-blue-700 truncate">
                {activeStyle.name}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{activeStyle.category} · Klik untuk ganti gaya</div>
            </div>
            <Layers className="w-4 h-4 text-blue-600 shrink-0" />
          </button>
        </section>

        {/* 7. Karakter Accordion */}
        <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => setCharOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <span className="inline-flex items-center gap-1.5">
              <UserCircle2 className="w-3.5 h-3.5 text-blue-600" />
              Karakter & Tampilan
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${charOpen ? 'rotate-180' : ''}`} />
          </button>
          {charOpen && (
            <div className="p-2.5 pt-2 space-y-2.5 border-t border-slate-100">
              <select
                value={project.character.presetId}
                onChange={(e) =>
                  onUpdateProject({ character: { ...project.character, presetId: e.target.value } })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none"
              >
                {CHARACTER_PRESETS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-1.5">
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      onUpdateProject({ character: { ...project.character, narratorGender: g } })
                    }
                    className={`py-1.5 rounded-lg text-xs font-bold border ${
                      project.character.narratorGender === g
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Narator {g === 'male' ? 'Pria' : 'Wanita'}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'props', label: 'Tokoh + benda' },
                    { id: 'full-scene', label: 'Cerita (latar penuh)' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onUpdateProject({ character: { ...project.character, displayMode: m.id } })
                    }
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border ${
                      project.character.displayMode === m.id
                        ? 'bg-sky-50 text-sky-900 border-sky-400'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 8. Warna Brand Accordion */}
        <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => setBrandOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <span className="inline-flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-blue-600" />
              Warna brand
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${brandOpen ? 'rotate-180' : ''}`} />
          </button>
          {brandOpen && (
            <div className="p-2.5 pt-2 space-y-2.5 border-t border-slate-100">
              {onApplyBrandKit && (settings.brandKits?.length || 0) > 0 && (
                <div className="space-y-1 pb-2 border-b border-slate-100">
                  <label className="text-[10px] font-bold text-indigo-700 uppercase">
                    Brand Kit Klien Tersimpan
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const kit = (settings.brandKits || []).find((k) => k.id === e.target.value);
                      if (kit) onApplyBrandKit(kit);
                      e.target.value = '';
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold bg-indigo-50/70 border border-indigo-200 text-indigo-900 rounded-lg outline-none"
                  >
                    <option value="">Pilih Brand Kit klien…</option>
                    {(settings.brandKits || []).map((kit) => (
                      <option key={kit.id} value={kit.id}>
                        {kit.name} ({kit.watermarkText || kit.font})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer">
                <span>Pakai warna brand khusus</span>
                <input
                  type="checkbox"
                  checked={project.brandColor.enabled}
                  onChange={(e) =>
                    onUpdateProject({ brandColor: { ...project.brandColor, enabled: e.target.checked } })
                  }
                  className="rounded border-slate-300 text-blue-600"
                />
              </label>
              <select
                value={project.brandColor.presetId}
                onChange={(e) => {
                  const found = BRAND_COLOR_PRESETS.find((b) => b.id === e.target.value) || BRAND_COLOR_PRESETS[0];
                  onUpdateProject({
                    brandColor: {
                      ...project.brandColor,
                      presetId: found.id,
                      primary: found.primary,
                      secondary: found.secondary,
                      accent: found.accent,
                    },
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none"
              >
                {BRAND_COLOR_PRESETS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'primary', label: 'Utama' },
                    { key: 'secondary', label: 'Sekunder' },
                    { key: 'accent', label: 'Aksen' },
                  ] as const
                ).map((c) => (
                  <label key={c.key} className="flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <input
                      type="color"
                      value={project.brandColor[c.key]}
                      onChange={(e) =>
                        onUpdateProject({
                          brandColor: {
                            ...project.brandColor,
                            enabled: true,
                            presetId: 'custom',
                            [c.key]: e.target.value,
                          },
                        })
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 9. Tempo, Transisi, Ukuran Video */}
        <section className="space-y-2.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Tempo animasi</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateProject({ tempo: 'energetic' })}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
                  project.tempo === 'energetic'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> Energik
              </button>
              <button
                type="button"
                onClick={() => onUpdateProject({ tempo: 'calm' })}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
                  project.tempo === 'calm'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                🍃 Santai
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Transisi antar scene</label>
            <select
              value={project.transition}
              onChange={(e) => onUpdateProject({ transition: e.target.value as Project['transition'] })}
              className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
            >
              {TRANSITION_OPTIONS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Ukuran video (Rasio aspek)</label>
            <div className="grid grid-cols-4 gap-1.5">
              {ASPECT_RATIOS.map((ar) => (
                <button
                  key={ar.id}
                  type="button"
                  title={ar.desc}
                  onClick={() => onUpdateProject({ aspectRatio: ar.id })}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                    project.aspectRatio === ar.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {ar.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">Catatan & ajakan penutup (opsional)</label>
            <textarea
              rows={2}
              value={project.ctaNotes}
              onChange={(e) => {
                onUpdateProject({ ctaNotes: e.target.value });
                onUpdateSettings({ globalCtaNotes: e.target.value });
              }}
              placeholder="Contoh: tutup dengan ajakan follow @akunmu..."
              className="w-full p-2 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none resize-none"
            />
          </div>
        </section>
      </div>

      <AiDispatchBar
        settings={settings}
        primaryLabel={
          project.startMode === 'topic'
            ? 'Buat Pilihan Ide & Naskah Otomatis'
            : 'Susun Naskah per Scene Otomatis'
        }
        isGenerating={isGenerating}
        onUpdateSettings={onUpdateSettings}
        onGenerateAuto={onGenerateAuto}
        onSendToExternalAi={onSendToExternalAi}
        onCopyPrompt={onCopyPrompt}
        onOpenPasteModal={onOpenPasteModal}
      />
    </div>
  );
}

export function Step1CenterStage({
  project,
  activeStyle,
  onSelectIdea,
  onOpenStyleGallery,
  onOpenTemplateGallery,
  onGenerateAuto,
  onGoNextStep,
  isGenerating,
}: Step1Props) {
  return (
    <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-7">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Contextual Top Banner */}
        {project.scenes.length > 0 && (
          <div className="bg-white border border-blue-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Naskah sudah siap ({project.scenes.length} scene)
                </div>
                <div className="text-xs text-slate-500">
                  Kamu bisa mengubah pengaturan di kiri atau langsung lanjut meninjau narasi per scene.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoNextStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
            >
              Lanjut ke Narasi
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Setup Overview Strip */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-xl border border-slate-900/10 flex items-center justify-center font-black text-xs shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${activeStyle.render.bgPrimary}, ${activeStyle.render.bgSecondary})`,
                color: activeStyle.render.accent,
              }}
            >
              {activeStyle.mode}
            </div>
            <div>
              <div className="text-xs font-semibold text-blue-700">Gaya Aktif · {project.aspectRatio}</div>
              <div className="text-base font-extrabold text-slate-900">{activeStyle.name}</div>
              <p className="text-xs text-slate-500 max-w-md">{activeStyle.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenTemplateGallery && (
              <button
                type="button"
                onClick={onOpenTemplateGallery}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                9 Template Komersial
              </button>
            )}
            <button
              type="button"
              onClick={onOpenStyleGallery}
              className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold transition-colors"
            >
              Buka Galeri Gaya (100+)
            </button>
          </div>
        </div>

        {/* Mode-specific center content */}
        {project.startMode === 'topic' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Pilihan Ide Video</h2>
                <p className="text-xs text-slate-500">
                  Pilih salah satu sudut pandang di bawah untuk langsung dijadikan naskah per scene.
                </p>
              </div>
              <button
                type="button"
                disabled={isGenerating}
                onClick={onGenerateAuto}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Buat ide baru
              </button>
            </div>

            {project.ideas.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-blue-200 rounded-2xl p-10 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Belum ada daftar ide</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Ketik topik di panel kiri, lalu klik <strong>Buat Pilihan Ide &amp; Naskah Otomatis</strong> atau kirim prompt ke Claude/ChatGPT/Gemini.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {project.ideas.map((idea) => {
                  const selected = project.selectedIdeaId === idea.id;
                  return (
                    <button
                      key={idea.id}
                      type="button"
                      onClick={() => onSelectIdea(idea)}
                      className={`text-left p-4 rounded-2xl border bg-white transition-all flex flex-col justify-between gap-3 ${
                        selected
                          ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md shadow-blue-600/10'
                          : 'border-slate-200 hover:border-blue-400 hover:shadow-sm'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            ±{idea.estimatedScenes} scene
                          </span>
                          {selected && (
                            <span className="text-[10px] font-bold text-emerald-700">✓ Dipakai</span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                          {idea.title}
                        </h3>
                        <p className="text-xs text-slate-600 italic">“{idea.hook}”</p>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-blue-700">
                        <span className="text-slate-500 font-normal truncate pr-2">{idea.angle}</span>
                        <span className="shrink-0">Pakai →</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : project.startMode === 'script' ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Dari narasi kamu · Tanpa pilih ide
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {countWords(project.rawNarrative)} kata
              </span>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 min-h-[120px]">
              {project.rawNarrative.trim() || 'Tulis atau tempel narasi utuhmu di kolom sebelah kiri, lalu klik tombol susun naskah.'}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Mic className="w-4 h-4 text-blue-600" />
              <span>
                Mode: <strong>{project.fidelity === 'polish' ? 'Dirapikan AI agar lebih mengalir' : 'Persis kata per kata'}</strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-sm">
            <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
              Mode Promosi Produk / Jasa
            </span>
            <h3 className="text-lg font-extrabold text-slate-900">
              {project.productName || 'Nama Produk / Layanan Belum Diisi'}
            </h3>
            <p className="text-sm text-slate-600">
              {project.productBenefit || 'Isi keunggulan produk, harga/promo, serta unggah foto produk di panel kiri agar otomatis masuk ke dalam scene animasi.'}
            </p>
            {project.productPrice && (
              <div className="inline-flex px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold">
                Promo: {project.productPrice}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
