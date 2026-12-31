import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  HardDrive,
  KeyRound,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { VIDEO_FONTS } from '../data/presets';
import type { AppSettings, BrandKitItem } from '../data/types';
import { testApiConnection } from '../engine/aiService';
import { blobToDataUrl } from '../engine/audioEngine';
import { pingDriveBackend } from '../engine/driveBackendService';
import { uid } from '../utils/formatters';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  isAdmin: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onApplyBrandKit?: (kit: BrandKitItem) => void;
  onClose: () => void;
}

type SettingsTab = 'gemini' | 'brand-kits' | 'google-drive' | 'studio';

export function SettingsModal({
  open,
  settings,
  isAdmin,
  onUpdateSettings,
  onApplyBrandKit,
  onClose,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const kitLogoInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<SettingsTab>('gemini');
  const [kitName, setKitName] = useState('');
  const [kitPrimary, setKitPrimary] = useState('#1d4ed8');
  const [kitSecondary, setKitSecondary] = useState('#0284c7');
  const [kitAccent, setKitAccent] = useState('#38bdf8');
  const [kitFont, setKitFont] = useState('Plus Jakarta Sans');
  const [kitWatermark, setKitWatermark] = useState('@namabrand');
  const [kitCta, setKitCta] = useState('Simpan video & order lewat link bio!');
  const [kitLogo, setKitLogo] = useState<string | null>(null);
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const [testingDrive, setTestingDrive] = useState(false);
  const [driveStatus, setDriveStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setGeminiStatus(null);
      setDriveStatus(null);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const handleTestGemini = async () => {
    const key = (settings.geminiApiKey || settings.apiKey || '').trim();
    if (!key) {
      setGeminiStatus({ ok: false, msg: 'Masukkan Google Gemini API Key terlebih dahulu.' });
      return;
    }
    setTestingGemini(true);
    setGeminiStatus(null);
    const res = await testApiConnection({
      ...settings,
      apiMode: 'gemini-native',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: key,
      apiModel: 'gemini-2.5-flash',
    });
    setGeminiStatus({ ok: res.ok, msg: res.message });
    setTestingGemini(false);
  };

  const handleTestDrive = async () => {
    if (!settings.driveBackendUrl.trim()) {
      setDriveStatus({ ok: false, msg: 'Masukkan URL Web App Google Apps Script terlebih dahulu.' });
      return;
    }
    setTestingDrive(true);
    setDriveStatus(null);
    const res = await pingDriveBackend(settings.driveBackendUrl);
    setDriveStatus({ ok: res.ok, msg: res.message });
    setTestingDrive(false);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="studio-dialog w-[94vw] max-w-[650px] overflow-hidden"
    >
      {open && (
        <div className="bg-white flex flex-col max-h-[86vh]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between gap-3 bg-gradient-to-r from-blue-50/70 to-white">
            <div>
              <h1 id="settings-modal-title" className="text-base font-extrabold text-slate-900">
                Pengaturan Studio BiruMotion
              </h1>
              <p className="text-xs text-slate-500">
                Atur Gemini API Key (Suara AI TTS), Login Google, dan penyimpanan Google Drive.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pengaturan"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="px-5 pt-3 border-b border-slate-100 flex gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'gemini' as const, label: 'AI & Suara (TTS)', icon: Volume2, show: true },
                { id: 'brand-kits' as const, label: 'Brand Kit Klien', icon: Palette, show: true },
                { id: 'google-drive' as const, label: 'Login, Drive & Billing (Admin)', icon: Cloud, show: isAdmin },
                { id: 'studio' as const, label: 'Default Studio', icon: Sparkles, show: true },
              ].filter((t) => t.show)
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-2 text-xs font-extrabold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-5">
            {tab === 'gemini' && (
              <section className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-xs text-blue-950 space-y-1.5">
                  <div className="font-extrabold flex items-center gap-1.5 text-blue-800">
                    <Volume2 className="w-4 h-4" /> Suara AI Gemini TTS &amp; Koreografi Otomatis
                  </div>
                  <p className="text-[11px] leading-relaxed text-blue-900/85">
                    Untuk membuat <strong>Ide, Naskah &amp; Animasi</strong> Anda tetap bisa 100% gratis lewat tombol{' '}
                    <strong>Salin Prompt → Claude / ChatGPT / Gemini</strong> atau proxy server <code className="font-mono-code">/api/ai</code>. API Key Gemini di sini digunakan untuk
                    membuat <strong>Suara Narator AI (<code className="font-mono-code">gemini-2.5-flash-preview-tts</code>, 12 suara Indonesia)</strong> serta generate koreografi <code className="font-mono-code">s.*</code> langsung di dalam studio.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-blue-600" /> Google Gemini API Key
                    </label>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
                    >
                      Ambil Gratis di AI Studio <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <input
                    type="password"
                    value={settings.geminiApiKey}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateSettings({
                        geminiApiKey: val,
                        apiKey: val,
                        apiMode: 'gemini-native',
                        apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
                        apiModel: 'gemini-2.5-flash',
                      });
                    }}
                    placeholder="AIzaSy... (disimpan lokal di browser Anda)"
                    className="w-full px-3 py-2.5 text-xs font-mono-code bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Jika dibiarkan kosong, aplikasi tetap berjalan normal memakai proxy server (bila aktif), koreografi prosedural lokal, atau unggah/rekam suara sendiri.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={testingGemini}
                    onClick={handleTestGemini}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs transition-colors"
                  >
                    {testingGemini ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    Uji Koneksi Gemini Key
                  </button>
                </div>

                {geminiStatus && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                      geminiStatus.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {geminiStatus.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{geminiStatus.msg}</span>
                  </div>
                )}
              </section>
            )}

            {tab === 'brand-kits' && (
              <section className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-950 space-y-1">
                  <div className="font-extrabold flex items-center gap-1.5 text-indigo-900">
                    <Palette className="w-4 h-4 text-indigo-600" /> Brand Kit Multi-Klien (Siap Agensi)
                  </div>
                  <p className="text-[11px] leading-relaxed text-indigo-900/85">
                    Simpan identitas brand tiap klien (warna, font, watermark, logo PNG &amp; CTA) lalu terapkan dalam 1 klik ke proyek mana pun.
                  </p>
                </div>

                {/* Add Brand Kit Form */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={kitName}
                      onChange={(e) => setKitName(e.target.value)}
                      placeholder="Nama Klien / Brand (mis. Kopi Senja)"
                      className="px-3 py-2 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                    <input
                      type="text"
                      value={kitWatermark}
                      onChange={(e) => setKitWatermark(e.target.value)}
                      placeholder="@watermark"
                      className="px-3 py-2 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 items-end">
                    <label className="text-[10px] font-bold text-slate-500 flex flex-col gap-1">
                      Utama
                      <input type="color" value={kitPrimary} onChange={(e) => setKitPrimary(e.target.value)} className="w-full h-8 rounded-lg border border-slate-200 cursor-pointer" />
                    </label>
                    <label className="text-[10px] font-bold text-slate-500 flex flex-col gap-1">
                      Sekunder
                      <input type="color" value={kitSecondary} onChange={(e) => setKitSecondary(e.target.value)} className="w-full h-8 rounded-lg border border-slate-200 cursor-pointer" />
                    </label>
                    <label className="text-[10px] font-bold text-slate-500 flex flex-col gap-1">
                      Aksen
                      <input type="color" value={kitAccent} onChange={(e) => setKitAccent(e.target.value)} className="w-full h-8 rounded-lg border border-slate-200 cursor-pointer" />
                    </label>
                    <label className="col-span-3 sm:col-span-1 text-[10px] font-bold text-slate-500 flex flex-col gap-1">
                      Font
                      <select
                        value={kitFont}
                        onChange={(e) => setKitFont(e.target.value)}
                        className="h-8 px-2 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg outline-none"
                      >
                        {VIDEO_FONTS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <input
                    type="text"
                    value={kitCta}
                    onChange={(e) => setKitCta(e.target.value)}
                    placeholder="CTA default (mis. Order via WhatsApp 0812...)"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => kitLogoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold"
                      >
                        <Upload className="w-3.5 h-3.5" /> {kitLogo ? 'Ganti Logo' : 'Unggah Logo PNG'}
                      </button>
                      {kitLogo && (
                        <img src={kitLogo} alt="Logo brand kit" className="w-7 h-7 rounded object-contain border border-slate-200 bg-white" />
                      )}
                      <input
                        ref={kitLogoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await blobToDataUrl(f);
                          setKitLogo(url);
                          e.target.value = '';
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const cleanName = kitName.trim();
                        if (!cleanName) return;
                        const next: BrandKitItem = {
                          id: uid('bk'),
                          name: cleanName,
                          primary: kitPrimary,
                          secondary: kitSecondary,
                          accent: kitAccent,
                          font: kitFont,
                          watermarkText: kitWatermark.trim(),
                          logoDataUrl: kitLogo,
                          ctaNotes: kitCta.trim(),
                        };
                        onUpdateSettings({
                          brandKits: [next, ...(settings.brandKits || [])],
                        });
                        setKitName('');
                        setKitLogo(null);
                      }}
                      disabled={!kitName.trim()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Simpan Brand Kit
                    </button>
                  </div>
                </div>

                {/* Saved Brand Kits List */}
                <div className="space-y-2">
                  {(settings.brandKits || []).length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                      Belum ada Brand Kit tersimpan. Tambahkan brand klien Anda di atas.
                    </div>
                  ) : (
                    (settings.brandKits || []).map((kit) => (
                      <div
                        key={kit.id}
                        className="p-3 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {kit.logoDataUrl ? (
                            <img src={kit.logoDataUrl} alt={kit.name} className="w-9 h-9 rounded-lg object-contain border border-slate-200 p-0.5 shrink-0" />
                          ) : (
                            <div
                              className="w-9 h-9 rounded-lg shrink-0 border border-black/10"
                              style={{ background: `linear-gradient(135deg, ${kit.primary}, ${kit.accent})` }}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-slate-900 truncate">{kit.name}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                              <span>{kit.font}</span>
                              {kit.watermarkText && <span>· {kit.watermarkText}</span>}
                              <span className="inline-flex items-center gap-0.5">
                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: kit.primary }} />
                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: kit.secondary }} />
                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: kit.accent }} />
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onApplyBrandKit && (
                            <button
                              type="button"
                              onClick={() => onApplyBrandKit(kit)}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-extrabold"
                            >
                              Terapkan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                brandKits: (settings.brandKits || []).filter((b) => b.id !== kit.id),
                              })
                            }
                            aria-label={`Hapus Brand Kit ${kit.name}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {tab === 'google-drive' && isAdmin && (
              <section className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 text-xs text-sky-950 space-y-1.5">
                  <div className="font-extrabold flex items-center gap-1.5 text-sky-900">
                    <HardDrive className="w-4 h-4 text-blue-600" /> Penyimpanan Login &amp; Proyek di Google Drive ($0)
                  </div>
                  <p className="text-[11px] leading-relaxed text-sky-900/85">
                    Daftar akun Google yang terdaftar (<code className="font-mono-code">birumotion_users.json</code>) dan seluruh proyek video (<code className="font-mono-code">.birumotion.json</code>)
                    disimpan terpusat di 1 folder Google Drive milik Anda lewat <code className="font-mono-code">backend/Code.gs</code>. Lihat langkah lengkap di{' '}
                    <strong>Panduan_Instalasi.md</strong>.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Google OAuth 2.0 Client ID (GIS)
                  </label>
                  <input
                    type="text"
                    value={settings.googleClientId}
                    onChange={(e) => onUpdateSettings({ googleClientId: e.target.value.trim() })}
                    placeholder="1234567890-abcdefg.apps.googleusercontent.com"
                    className="w-full px-3 py-2 text-xs font-mono-code bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Bisa diisi di sini atau via Environment Variable Vercel (<code className="font-mono-code">VITE_GOOGLE_CLIENT_ID</code>).
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-blue-600" /> URL Web App Google Drive Backend (<code className="font-mono-code">Code.gs</code>)
                  </label>
                  <input
                    type="url"
                    value={settings.driveBackendUrl}
                    onChange={(e) => onUpdateSettings({ driveBackendUrl: e.target.value.trim() })}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="w-full px-3 py-2 text-xs font-mono-code bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                  />
                  <p className="text-[11px] text-slate-500">
                    Bisa diisi di sini atau via Environment Variable Vercel (<code className="font-mono-code">VITE_DRIVE_BACKEND_URL</code>).
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-3">
                  <div className="text-xs font-extrabold text-slate-900">
                    Tautan Checkout &amp; WhatsApp Penjualan (Landing Page)
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">URL Checkout Paket Creator (Rp 79.000/bln)</label>
                    <input
                      type="url"
                      value={settings.checkoutCreatorUrl || ''}
                      onChange={(e) => onUpdateSettings({ checkoutCreatorUrl: e.target.value.trim() })}
                      placeholder="https://mayar.id/... atau https://lynk.id/..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">URL Checkout Paket Agency (Rp 199.000/bln)</label>
                    <input
                      type="url"
                      value={settings.checkoutAgencyUrl || ''}
                      onChange={(e) => onUpdateSettings({ checkoutAgencyUrl: e.target.value.trim() })}
                      placeholder="https://mayar.id/... atau https://xendit.co/..."
                      className="w-full px-3 py-2 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Nomor WhatsApp Admin (format internasional tanpa +)</label>
                    <input
                      type="tel"
                      value={settings.supportWhatsapp || ''}
                      onChange={(e) => onUpdateSettings({ supportWhatsapp: e.target.value.trim() })}
                      placeholder="6281234567890"
                      className="w-full px-3 py-2 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={testingDrive}
                  onClick={handleTestDrive}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs transition-colors"
                >
                  {testingDrive ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5" />
                  )}
                  Tes Koneksi Google Drive
                </button>

                {driveStatus && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                      driveStatus.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {driveStatus.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{driveStatus.msg}</span>
                  </div>
                )}
              </section>
            )}

            {tab === 'studio' && (
              <section className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-800">
                    Logo Watermark Bawaan (Proyek Baru)
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {settings.globalLogoDataUrl ? (
                        <img
                          src={settings.globalLogoDataUrl}
                          alt="Logo studio"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400">Kosong</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold"
                      >
                        <Upload className="w-3.5 h-3.5" /> Unggah Logo PNG
                      </button>
                      {settings.globalLogoDataUrl && (
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ globalLogoDataUrl: null })}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await blobToDataUrl(f);
                        onUpdateSettings({ globalLogoDataUrl: dataUrl });
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-800">
                    Catatan CTA Penutup Bawaan
                  </label>
                  <textarea
                    rows={3}
                    value={settings.globalCtaNotes}
                    onChange={(e) => onUpdateSettings({ globalCtaNotes: e.target.value })}
                    className="w-full p-2.5 text-xs bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                  />
                </div>

                <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">Mode Panduan Pemula</div>
                    <div className="text-[11px] text-slate-500">
                      Tampilkan banner petunjuk singkat di bagian atas tiap langkah studio.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.guidedMode}
                    onChange={(e) => onUpdateSettings({ guidedMode: e.target.checked })}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
              </section>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs transition-colors"
            >
              Simpan &amp; Tutup
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
