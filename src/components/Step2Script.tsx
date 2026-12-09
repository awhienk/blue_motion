import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clapperboard,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import { CAMERA_OPTIONS, VISUAL_TYPES } from '../data/presets';
import type {
  AiProvider,
  AppSettings,
  CameraMotion,
  Project,
  SceneItem,
  SceneVisualType,
  SendMethod,
} from '../data/types';
import { formatDurationLabel, uid } from '../utils/formatters';
import { AiDispatchBar } from './AiDispatchBar';

interface Step2Props {
  project: Project;
  settings: AppSettings;
  isGenerating: boolean;
  onUpdateProject: (patch: Partial<Project>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onGenerateAuto: () => void;
  onSendToExternalAi: (provider: AiProvider, method: SendMethod) => void;
  onCopyPrompt: () => void;
  onOpenPasteModal: () => void;
  onGoPrevStep: () => void;
  onGoNextStep: () => void;
  onNotify: (msg: string) => void;
}

export function Step2LeftPanel({
  project,
  settings,
  isGenerating,
  onUpdateProject,
  onUpdateSettings,
  onGenerateAuto,
  onSendToExternalAi,
  onCopyPrompt,
  onOpenPasteModal,
  onGoPrevStep,
}: Step2Props) {
  const [bulkText, setBulkText] = useState('');

  const unassignedPhotos = project.photos.filter(
    (p) => !project.scenes.some((s) => s.photoId === p.id)
  );
  const totalSec = project.scenes.reduce((acc, s) => acc + (s.duration || 4), 0);

  const handleBulkAdd = () => {
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    const added: SceneItem[] = lines.map((line, i) => ({
      id: uid('sc'),
      duration: 4.2,
      narration: line,
      visualNote: 'Animasi grafis bersih menyoroti poin narasi ini.',
      highlightWord: line.split(/\s+/).find((w) => w.length > 4)?.replace(/[.,!?]/g, '') || '',
      camera: 'auto',
      photoId: null,
      themeOverride: 'auto',
      visualType: i % 2 === 0 ? 'kinetic-hero' : 'checklist',
      metricBadge: `SCENE ${String(project.scenes.length + i + 1).padStart(2, '0')}`,
      animated: true,
    }));
    onUpdateProject({ scenes: [...project.scenes, ...added] });
    setBulkText('');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto studio-scroll p-3.5 space-y-4">
        {/* Source Narrative Card */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-600">Sumber ide / narasi</span>
            <button
              type="button"
              onClick={onGoPrevStep}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
            >
              <ArrowLeft className="w-3 h-3" /> Ubah ide
            </button>
          </div>
          <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
            {project.startMode === 'script'
              ? project.rawNarrative || project.title
              : project.topicInput || project.title}
          </p>
        </div>

        {/* Unassigned photos warning */}
        {unassignedPhotos.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>{unassignedPhotos.length} foto belum dipasang</strong> di scene mana pun. Pilih foto lewat dropdown <em>Foto</em> pada kartu scene di kanan.
            </div>
          </div>
        )}

        {/* Duration Summary */}
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 space-y-1">
          <div className="text-xs font-extrabold text-blue-900">
            Durasi total: {formatDurationLabel(totalSec)}
          </div>
          <div className="text-[11px] text-blue-700">
            {project.scenes.length} scene · rata-rata {(totalSec / Math.max(1, project.scenes.length)).toFixed(1)} dtk/scene
          </div>
        </div>

        {/* Quick Bulk Add Scenes */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-slate-600">
            Tambah scene cepat <span className="font-normal text-slate-400">(1 baris = 1 scene)</span>
          </label>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Ketik satu kalimat per baris untuk menambah beberapa scene sekaligus..."
            className="w-full p-2.5 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none resize-none"
          />
          <button
            type="button"
            onClick={handleBulkAdd}
            disabled={!bulkText.trim()}
            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-blue-50 disabled:opacity-40 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah ke naskah
          </button>
        </div>
      </div>

      <AiDispatchBar
        settings={settings}
        primaryLabel="Buat Ulang Naskah Scene Otomatis"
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

export function Step2CenterStage({
  project,
  onUpdateProject,
  onGoNextStep,
  onNotify,
}: Step2Props) {
  const totalSec = project.scenes.reduce((acc, s) => acc + (s.duration || 4), 0);

  const updateScene = (id: string, patch: Partial<SceneItem>) => {
    onUpdateProject({
      scenes: project.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const moveScene = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.scenes.length) return;
    const next = [...project.scenes];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onUpdateProject({ scenes: next });
  };

  const deleteScene = (id: string) => {
    if (project.scenes.length <= 1) {
      onNotify('Minimal harus ada 1 scene di dalam proyek.');
      return;
    }
    onUpdateProject({ scenes: project.scenes.filter((s) => s.id !== id) });
  };

  const addEmptyScene = () => {
    const n = project.scenes.length + 1;
    onUpdateProject({
      scenes: [
        ...project.scenes,
        {
          id: uid('sc'),
          duration: 4.2,
          narration: `Tulis narasi untuk adegan ke-${n} di sini.`,
          visualNote: 'Animasi tipografi & ikon penjelas yang selaras dengan narasi.',
          highlightWord: '',
          camera: 'auto',
          photoId: null,
          themeOverride: 'auto',
          visualType: 'kinetic-hero',
          metricBadge: `SCENE ${String(n).padStart(2, '0')}`,
          animated: true,
        },
      ],
    });
  };

  const copyAllScript = async () => {
    const text = project.scenes
      .map((s, i) => `Scene ${i + 1} (${s.duration}s):\n${s.narration}\n[Visual: ${s.visualNote}]`)
      .join('\n\n');
    await navigator.clipboard.writeText(text);
    onNotify('Seluruh naskah berhasil disalin ke clipboard!');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto studio-scroll p-5">
        <div className="max-w-3xl mx-auto space-y-4 pb-16">
          {/* Header & Next CTA */}
          <div className="bg-white border border-blue-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Editor Naskah · {project.scenes.length} scene · ±{Math.round(totalSec)} dtk
              </h2>
              <p className="text-xs text-slate-500">
                Ubah teks narasi, arahan visual, kata sorotan subtitle, dan gerakan kamera di tiap scene.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoNextStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
            >
              Lanjut ke Suara
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Scene Cards */}
          {project.scenes.map((scene, idx) => (
            <article
              key={scene.id}
              className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-4 space-y-3 shadow-sm transition-colors"
            >
              {/* Top Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      step={0.1}
                      value={scene.duration}
                      onChange={(e) =>
                        updateScene(scene.id, {
                          duration: Math.max(1, Math.min(10, Number(e.target.value) || 4)),
                        })
                      }
                      className="w-12 text-xs font-bold text-slate-800 bg-transparent outline-none text-center font-mono-code"
                    />
                    <span className="text-[11px] font-semibold text-slate-500">dtk</span>
                  </div>
                  <select
                    value={scene.visualType}
                    onChange={(e) =>
                      updateScene(scene.id, { visualType: e.target.value as SceneVisualType })
                    }
                    className="px-2 py-1 text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 rounded-lg outline-none"
                  >
                    {VISUAL_TYPES.map((vt) => (
                      <option key={vt.id} value={vt.id}>
                        {vt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveScene(idx, -1)}
                    title="Pindah ke atas"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === project.scenes.length - 1}
                    onClick={() => moveScene(idx, 1)}
                    title="Pindah ke bawah"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteScene(scene.id)}
                    title="Hapus scene"
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Narration Text */}
              <textarea
                rows={2}
                value={scene.narration}
                onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
                placeholder="Teks narasi yang diucapkan narator..."
                className="w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 rounded-xl outline-none resize-none"
              />

              {/* Visual & Motion Direction Note */}
              <div className="flex items-start gap-2 bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                <Clapperboard className="w-4 h-4 text-blue-600 shrink-0 mt-1" />
                <textarea
                  rows={2}
                  value={scene.visualNote}
                  onChange={(e) => updateScene(scene.id, { visualNote: e.target.value })}
                  placeholder="Arahan visual, properti, grafik, dan gerakan animasi..."
                  className="w-full text-xs text-slate-600 bg-transparent outline-none resize-none leading-relaxed"
                />
              </div>

              {/* Scene Bottom Toolbar: Kata Ditebalkan + Kamera + Foto */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1">
                  <span className="text-[11px] font-bold text-sky-800">Kata ditebalkan:</span>
                  <input
                    type="text"
                    value={scene.highlightWord}
                    onChange={(e) => updateScene(scene.id, { highlightWord: e.target.value })}
                    placeholder="mis. fokus"
                    className="w-24 text-xs font-bold text-blue-900 bg-transparent outline-none"
                  />
                </div>

                <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                  <Video className="w-3.5 h-3.5 text-slate-500" />
                  <select
                    value={scene.camera}
                    onChange={(e) =>
                      updateScene(scene.id, { camera: e.target.value as CameraMotion })
                    }
                    className="text-xs font-semibold text-slate-700 bg-transparent outline-none"
                  >
                    {CAMERA_OPTIONS.map((cam) => (
                      <option key={cam.id} value={cam.id}>
                        {cam.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                  <select
                    value={scene.photoId || ''}
                    onChange={(e) =>
                      updateScene(scene.id, {
                        photoId: e.target.value || null,
                        visualType: e.target.value ? 'photo-showcase' : scene.visualType,
                      })
                    }
                    className="text-xs font-semibold text-slate-700 bg-transparent outline-none"
                  >
                    <option value="">Foto: tanpa</option>
                    {project.photos.map((p) => (
                      <option key={p.id} value={p.id}>
                        Foto: {p.tag} ({p.description || p.name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Sticky Bottom Toolbar */}
      <div className="shrink-0 bg-white/95 backdrop-blur border-t border-blue-100 px-5 py-2.5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={copyAllScript}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
        >
          <Copy className="w-3.5 h-3.5" /> Salin naskah
        </button>
        <button
          type="button"
          onClick={addEmptyScene}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah scene
        </button>
      </div>
    </div>
  );
}
