import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Image as ImageIcon, Loader2, Sparkles, Type, Video, X } from 'lucide-react';
import type { AppSettings, StyleDefinition } from '../data/types';
import {
  buildPromptForStep,
  callUniversalAiJson,
  createCustomStyleFromIdea,
  extractPaletteFromImageDataUrl,
} from '../engine/aiService';

interface CustomStyleModalProps {
  open: boolean;
  settings: AppSettings;
  onSaveStyle: (style: StyleDefinition) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const EXAMPLE_CHIPS = [
  { label: 'Tanah liat', prompt: 'Gaya 3D clay lembut berwarna biru pastel dan kuning hangat dengan bayangan empuk' },
  { label: 'Sketsa pensil', prompt: 'Gaya sketsa pensil dan spidol biru di atas kertas buku catatan bersih' },
  { label: 'Cyberpunk', prompt: 'Gaya cyberpunk gelap dengan grid neon biru elektrik dan garis HUD futuristik' },
  { label: 'Kartun anak', prompt: 'Gaya ilustrasi datar ceria warna biru langit cerah, font bulat ramah dan garis tegas' },
];

export function CustomStyleModal({
  open,
  settings,
  onSaveStyle,
  onClose,
  onNotify,
}: CustomStyleModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [inputMode, setInputMode] = useState<'text' | 'photo' | 'video'>('text');
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'2D' | '3D'>('2D');
  const [expanding, setExpanding] = useState(false);
  const [caveatOpen, setCaveatOpen] = useState(false);
  const [refFileName, setRefFileName] = useState('');
  const [extractedPalette, setExtractedPalette] = useState<Partial<StyleDefinition['render']> | null>(null);
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  const handleReferenceFile = async (file: File) => {
    setRefFileName(file.name);
    setExtracting(true);
    try {
      let frameDataUrl = '';
      if (file.type.startsWith('image/')) {
        frameDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
      } else if (file.type.startsWith('video/')) {
        const objUrl = URL.createObjectURL(file);
        frameDataUrl = await new Promise<string>((resolve) => {
          const vid = document.createElement('video');
          vid.muted = true;
          vid.playsInline = true;
          vid.src = objUrl;
          vid.onloadeddata = () => {
            vid.currentTime = Math.min(1, (vid.duration || 2) * 0.25);
          };
          vid.onseeked = () => {
            const c = document.createElement('canvas');
            c.width = 160;
            c.height = 160;
            const ctx = c.getContext('2d');
            if (ctx) ctx.drawImage(vid, 0, 0, 160, 160);
            URL.revokeObjectURL(objUrl);
            resolve(c.toDataURL('image/jpeg', 0.8));
          };
          vid.onerror = () => {
            URL.revokeObjectURL(objUrl);
            resolve('');
          };
        });
      }
      if (frameDataUrl) {
        const pal = await extractPaletteFromImageDataUrl(frameDataUrl);
        setExtractedPalette(pal);
        if (!name.trim()) setName(file.name.replace(/\.[^.]+$/, '').slice(0, 26));
        if (!prompt.trim()) {
          setPrompt(`Gaya visual dengan palet warna otomatis dari "${file.name}" (${pal.dark ? 'nuansa gelap elegan' : 'nuansa terang bersih'}).`);
        }
        onNotify(`Palet warna brand berhasil diekstrak dari "${file.name}"!`);
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleExpandWithAi = async () => {
    if (!prompt.trim() && !name.trim()) {
      onNotify('Tulis dulu nama atau deskripsi singkat gaya yang kamu bayangkan.');
      return;
    }
    if (!settings.apiKey.trim()) {
      setPrompt(
        `${prompt.trim() || name} — palet biru kobalt bersih, tipografi tebal kontras tinggi, animasi masuk elastis dengan transisi geser cepat.`
      );
      onNotify('Deskripsi gaya dikembangkan (Mode Demo). Atur API Key di Pengaturan untuk hasil AI penuh.');
      return;
    }
    setExpanding(true);
    try {
      const pkg = buildPromptForStep(
        {} as never,
        'custom-style',
        { customStyleIdea: `${name}: ${prompt}` }
      );
      const raw = await callUniversalAiJson(settings, pkg.promptText);
      const parsed = JSON.parse(raw.replace(/```(?:json)?|```/g, '').trim());
      if (parsed.name) setName(String(parsed.name));
      if (parsed.description) setPrompt(String(parsed.description));
      if (parsed.mode === '3D' || parsed.mode === '2D') setMode(parsed.mode);
      onNotify('Gaya kustom berhasil dikembangkan oleh AI!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengembangkan gaya via AI.');
    } finally {
      setExpanding(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createCustomStyleFromIdea(
      name || 'Gaya Kustomku',
      prompt,
      mode,
      extractedPalette || undefined
    );
    onSaveStyle(created);
    setName('');
    setPrompt('');
    setRefFileName('');
    setExtractedPalette(null);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="custom-style-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="studio-dialog w-[92vw] max-w-lg overflow-hidden"
    >
      {open && (
        <form onSubmit={handleSubmit} className="bg-white flex flex-col">
          <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between">
            <div>
              <h1 id="custom-style-title" className="text-base font-extrabold text-slate-900">
                Buat Gaya Video Sendiri
              </h1>
              <p className="text-xs text-slate-500">
                Rancang tampilan animasi sesuai karakter atau warna brand kamu.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto studio-scroll">
            {/* 3 Input Modes */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'text', label: 'Tulis sendiri', icon: Type },
                  { id: 'photo', label: 'Dari foto', icon: ImageIcon },
                  { id: 'video', label: 'Dari video', icon: Video },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInputMode(m.id)}
                    className={`py-2 px-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                      inputMode === m.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {m.label}
                  </button>
                );
              })}
            </div>

            {inputMode !== 'text' && (
              <div className="space-y-2">
                <label className="block p-4 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/40 text-center cursor-pointer hover:border-blue-400">
                  <input
                    type="file"
                    accept={inputMode === 'photo' ? 'image/*' : 'video/*'}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleReferenceFile(f);
                    }}
                  />
                  <span className="text-xs font-bold text-blue-800 inline-flex items-center gap-1.5">
                    {extracting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {extracting
                      ? 'Mengekstrak palet warna...'
                      : refFileName
                      ? `Referensi: ${refFileName} (klik untuk ganti)`
                      : `Klik untuk unggah referensi ${inputMode === 'photo' ? 'foto' : 'cuplikan video'}`}
                  </span>
                </label>
                {extractedPalette && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-600">Palet terekstrak:</span>
                    {[
                      extractedPalette.bgPrimary,
                      extractedPalette.accent,
                      extractedPalette.accent2,
                      extractedPalette.surface,
                    ]
                      .filter(Boolean)
                      .map((hex, i) => (
                        <span
                          key={`${hex}-${i}`}
                          title={hex}
                          style={{ backgroundColor: hex }}
                          className="w-6 h-6 rounded-full border-2 border-white shadow ring-1 ring-slate-300"
                        />
                      ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-[1fr_110px] gap-2.5">
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-700">Nama gaya</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Misal: Blueprint Biru Kampus"
                  className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-700">Dimensi</span>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as '2D' | '3D')}
                  className="w-full px-2.5 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl outline-none"
                >
                  <option value="2D">2D</option>
                  <option value="3D">3D</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Deskripsi / prompt gaya</span>
                <button
                  type="button"
                  disabled={expanding}
                  onClick={handleExpandWithAi}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline disabled:opacity-50"
                >
                  {expanding ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Kembangkan dengan AI
                </button>
              </div>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Jelaskan warna dominan, tekstur latar, suasana, dan gaya tipografi..."
                className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 resize-none"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {EXAMPLE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setName(chip.label);
                      setPrompt(chip.prompt);
                    }}
                    className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-bold border border-blue-200"
                  >
                    + {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Caveat Accordion */}
            <div className="border border-amber-200 bg-amber-50/70 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setCaveatOpen((v) => !v)}
                className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-bold text-amber-900"
              >
                <span>Penting: gaya sendiri ada batasnya, baca dulu ya</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${caveatOpen ? 'rotate-180' : ''}`} />
              </button>
              {caveatOpen && (
                <p className="px-3 pb-2.5 text-[11px] text-amber-800 leading-relaxed">
                  Gaya buatan sendiri memanfaatkan mesin prosedural kanvas 2D/3D (warna, pola latar, tipografi, dan efek gerak). Untuk hasil paling konsisten, tuliskan nuansa warna (terang/gelap) dan gaya garis yang jelas.
                </p>
              )}
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm"
            >
              Simpan &amp; Pakai Gaya
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
