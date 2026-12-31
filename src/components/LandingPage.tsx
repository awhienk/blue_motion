import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Crown,
  Film,
  Layers,
  LogIn,
  Palette,
  PlaySquare,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Subtitles,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  COMMERCIAL_TEMPLATES,
  instantiateCommercialTemplate,
  type CommercialTemplateDefinition,
} from '../data/commercialTemplates';
import { BUILT_IN_STYLES } from '../data/stylesCatalog';
import type { AppSettings } from '../data/types';
import { renderProjectFrame } from '../engine/canvasRenderer';
import { APP_VERSION } from '../version';

interface LandingPageProps {
  settings: AppSettings;
  onStartTrial: (initialTemplate?: CommercialTemplateDefinition) => void;
  onOpenLogin: () => void;
}

const HERO_TEMPLATE_IDS = [
  'tpl-kuliner-umkm',
  'tpl-skincare-affiliate',
  'tpl-saas-produk',
  'tpl-reel-viral-3d',
];

const AUDIENCES = [
  {
    icon: Store,
    title: 'UMKM & Kuliner',
    desc: 'Promosi menu baru, diskon flash sale, dan katalog produk yang memicu order WhatsApp.',
  },
  {
    icon: ShoppingBag,
    title: 'Affiliate TikTok & Shopee',
    desc: 'Video hook 3 detik, tag harga coret, dan perbandingan manfaat agar konversi keranjang kuning naik.',
  },
  {
    icon: Film,
    title: 'Konten Kreator & Edukator',
    desc: 'Ubah naskah tips atau cerita menjadi animasi kinetik + subtitle karaoke otomatis.',
  },
  {
    icon: Briefcase,
    title: 'Agensi & Freelancer Video',
    desc: 'Kelola Brand Kit banyak klien, export hingga 4K tanpa watermark, siap dijual ulang ke klien.',
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: '9 Template Komersial Niche',
    desc: 'Siap pakai untuk F&B, Skincare, Properti, Agensi, Webinar, SaaS, Dokumenter, Motivasi & 3D Viral.',
  },
  {
    icon: Wand2,
    title: 'Koreografi Vektor & Kartu Bento',
    desc: '32 ikon vektor tajam, kartu Bento, grafik bar, ring progres, chat bubble, tag harga & partikel dinamis.',
  },
  {
    icon: Palette,
    title: '106+ Gaya & Ekstrak Warna',
    desc: 'Unggah foto produk atau cuplikan video untuk mengekstrak palet brand otomatis dalam 1 klik.',
  },
  {
    icon: Volume2,
    title: 'Voiceover AI + BGM + SFX MP4',
    desc: '6 musik latar bebas royalti dengan auto-ducking otomatis + efek suara transisi ter-mux langsung di MP4.',
  },
  {
    icon: Subtitles,
    title: '28 Thumbnail & Safe-Zone',
    desc: 'Panduan area aman TikTok/Reels/Shorts, 17 gaya subtitle animasi, dan 28 desain cover hook siap unduh.',
  },
  {
    icon: ShieldCheck,
    title: 'Brand Kit Klien & IndexedDB',
    desc: 'Simpan audio penuh & logo berbagai klien tanpa terpotong batas localStorage, plus sinkron Google Drive.',
  },
];

export function LandingPage({
  settings,
  onStartTrial,
  onOpenLogin,
}: LandingPageProps) {
  const heroTemplates = useMemo(
    () =>
      HERO_TEMPLATE_IDS.map((id) => COMMERCIAL_TEMPLATES.find((t) => t.id === id)).filter(
        Boolean
      ) as CommercialTemplateDefinition[],
    []
  );

  const [heroIdx, setHeroIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clockRef = useRef(0.3);

  const activeHeroTpl = heroTemplates[heroIdx] || COMMERCIAL_TEMPLATES[0];
  const activeHeroProject = useMemo(
    () => instantiateCommercialTemplate(activeHeroTpl),
    [activeHeroTpl]
  );
  const activeHeroStyle = useMemo(
    () => BUILT_IN_STYLES.find((s) => s.id === activeHeroTpl.styleId) || BUILT_IN_STYLES[0],
    [activeHeroTpl.styleId]
  );
  const heroTotalDur = useMemo(
    () => activeHeroProject.scenes.reduce((s, sc) => s + (sc.duration || 4), 0),
    [activeHeroProject.scenes]
  );

  // Live 60fps HTML5 canvas showcase on the hero section
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clockRef.current = (clockRef.current + dt) % Math.max(1, heroTotalDur);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        renderProjectFrame(ctx, canvas.width, canvas.height, activeHeroProject, activeHeroStyle, clockRef.current, {
          suppressThumbnail: true,
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeHeroProject, activeHeroStyle, heroTotalDur]);

  const openUpgradeLink = (plan: 'creator' | 'agency') => {
    const rawUrl =
      plan === 'agency' ? settings.checkoutAgencyUrl : settings.checkoutCreatorUrl;
    const cleanUrl = (rawUrl || '').trim();
    if (cleanUrl && /^https?:\/\//i.test(cleanUrl)) {
      window.open(cleanUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const cleanWa = (settings.supportWhatsapp || '').replace(/[^\d]/g, '');
    if (cleanWa.length >= 9) {
      const msg = encodeURIComponent(
        `Halo Admin BiruMotion, saya ingin berlangganan paket ${
          plan === 'agency' ? 'Agency & Reseller License (Rp 199.000/bln)' : 'Creator / UMKM (Rp 79.000/bln)'
        }.`
      );
      window.open(`https://wa.me/${cleanWa}?text=${msg}`, '_blank', 'noopener,noreferrer');
      return;
    }

    onStartTrial();
  };

  return (
    <div className="min-h-screen bg-[#f4f8ff] text-slate-900 flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-blue-600/30">
              <PlaySquare className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-[15px] tracking-tight text-slate-900">
                  Biru<span className="text-blue-600">Motion</span>
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  {APP_VERSION}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-medium hidden sm:block">
                Commercial Motion Studio
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <a href="#fitur" className="hover:text-blue-700 transition-colors">Fitur</a>
            <a href="#template" className="hover:text-blue-700 transition-colors">Template</a>
            <a href="#harga" className="hover:text-blue-700 transition-colors">Harga</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Masuk Akun</span>
            </button>
            <button
              type="button"
              onClick={() => onStartTrial()}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm shadow-blue-600/25 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Coba Studio Gratis
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden studio-dot-grid border-b border-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid lg:grid-cols-[1.18fr_0.82fr] gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Studio Motion Graphics AI · Siap Pakai &amp; Siap Jual Kembali
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.12]">
              Ubah Ide &amp; Produk UMKM Jadi Video{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500">
                Motion Graphics Siap Jual
              </span>{' '}
              dalam 2 Menit
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              Tanpa After Effects, tanpa antre server render. Pilih dari <strong>9 template komersial</strong>,{' '}
              <strong>106+ gaya visual</strong>, suara narator AI, musik latar otomatis dengan auto-ducking, dan efek suara langsung di file <strong>MP4 hingga 4K</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartTrial()}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold shadow-lg shadow-blue-600/30 transition-all"
              >
                Coba Studio Gratis (Tanpa Kartu Kredit)
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-blue-50 text-slate-800 border border-slate-200 text-sm font-bold shadow-xs transition-colors"
              >
                <LogIn className="w-4 h-4 text-blue-600" />
                Masuk dengan Google
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Render MP4 100% di Browser
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> SFX + BGM Auto-Ducking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Lisensi Jual ke Klien
              </span>
            </div>
          </div>

          {/* Right Live Animated Canvas Hero Showcase */}
          <div className="flex flex-col items-center gap-3.5">
            <div className="relative p-3 rounded-[30px] bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900 shadow-2xl shadow-blue-950/30 border border-blue-400/20">
              <div className="w-[238px] sm:w-[258px] aspect-[9/16] rounded-[22px] overflow-hidden bg-slate-950 relative">
                <canvas
                  ref={canvasRef}
                  width={360}
                  height={640}
                  className="w-full h-full block"
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur border border-white/15 text-[10px] font-extrabold text-white">
                  Live 60fps · {activeHeroTpl.badge}
                </div>
              </div>
            </div>

            {/* Template Switcher Pills */}
            <div className="flex flex-wrap justify-center gap-1.5 max-w-sm">
              {heroTemplates.map((tpl, i) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setHeroIdx(i);
                    clockRef.current = 0.25;
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                    heroIdx === i
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {tpl.category.split('&')[0].trim()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onStartTrial(activeHeroTpl)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 hover:text-blue-900 hover:underline"
            >
              Edit Template “{activeHeroTpl.name}” Sekarang <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Audience / Reseller Use-Cases */}
      <section id="template" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8 w-full">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950">
            Dibuat untuk Menjual Produk &amp; Jasa Lebih Cepat
          </h2>
          <p className="text-sm text-slate-600">
            Dirancang khusus untuk kebutuhan konten komersial Indonesia — bukan sekadar animasi teks polos.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AUDIENCES.map((aud) => {
            const Icon = aud.icon;
            return (
              <div
                key={aud.title}
                className="bg-white border border-blue-100 rounded-2xl p-5 space-y-3 shadow-xs hover:shadow-md hover:border-blue-300 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{aud.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{aud.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Features Grid */}
      <section id="fitur" className="bg-white border-y border-blue-100 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-blue-600">
              Mesin Motion Generasi 2
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950">
              Semua Alat Produksi Video Komersial dalam 1 Studio
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-5 rounded-2xl bg-[#f7faff] border border-blue-100 space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center shadow-xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">{feat.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-Tier Commercial Pricing */}
      <section id="harga" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10 w-full">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[11px] font-black uppercase tracking-widest text-blue-600">
            Paket Harga Transparan
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950">
            Mulai Gratis, Upgrade Saat Video Anda Menghasilkan
          </h2>
          <p className="text-sm text-slate-600">
            Semua paket langsung aktif di browser — tanpa biaya server tersembunyi.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 items-stretch">
          {/* Tier 1: Free Trial */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-extrabold text-slate-500 uppercase">Free Trial</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-950">Rp 0</span>
                  <span className="text-xs font-semibold text-slate-500">/ selamanya</span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  Cocok untuk mencoba langsung seluruh mesin motion tanpa daftar kartu kredit.
                </p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                {[
                  'Akses instan langsung di browser',
                  'Maksimal 3 proyek aktif (IndexedDB)',
                  'Semua 9 template komersial & 106+ gaya',
                  'Export MP4 720p (badge kecil BiruMotion)',
                  '6 musik latar bawaan + SFX otomatis',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onStartTrial()}
              className="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-900 hover:text-blue-700 text-xs font-extrabold border border-slate-200 transition-colors"
            >
              Mulai Coba Gratis
            </button>
          </div>

          {/* Tier 2: Creator / UMKM */}
          <div className="relative bg-gradient-to-b from-blue-700 via-blue-600 to-sky-600 text-white rounded-3xl p-6 flex flex-col justify-between gap-6 shadow-xl shadow-blue-700/25 border border-blue-400/50">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black uppercase tracking-wider shadow-sm">
              Paling Laris
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-xs font-extrabold text-blue-100 uppercase">Creator / UMKM</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">Rp 79.000</span>
                  <span className="text-xs font-semibold text-blue-100">/ bulan</span>
                </div>
                <p className="text-xs text-blue-100 mt-1.5">
                  Ideal untuk pemilik bisnis, affiliate, dan kreator rutin posting harian.
                </p>
              </div>
              <ul className="space-y-2.5 text-xs text-blue-50">
                {[
                  'Hingga 50 proyek + sinkron Google Drive',
                  'Export MP4 1080p Full HD TANPA watermark',
                  '6 BGM bebas royalti + SFX penuh + auto-ducking',
                  '1 Brand Kit brand & logo tersimpan',
                  '28 template thumbnail hook & Safe-Zone',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => openUpgradeLink('creator')}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-blue-50 text-blue-700 text-xs font-extrabold shadow-md transition-colors"
            >
              Pilih Creator / UMKM
            </button>
          </div>

          {/* Tier 3: Agency & Reseller License */}
          <div className="bg-white border-2 border-indigo-200 rounded-3xl p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-extrabold text-indigo-700 uppercase inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" /> Agency &amp; Reseller License
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-950">Rp 199.000</span>
                  <span className="text-xs font-semibold text-slate-500">/ bulan</span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  Untuk freelancer, studio konten &amp; agensi yang menjual jasa video ke klien.
                </p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                {[
                  'Proyek tak terbatas & backup .birumotion.json',
                  'Export MP4 4K Ultra HD tanpa watermark',
                  'Lisensi Komersial jual ulang video ke klien',
                  'Multi Brand Kit klien tak terbatas',
                  'Prioritas AI proxy & dukungan WhatsApp',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => openUpgradeLink('agency')}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition-colors"
            >
              Pilih Agency &amp; Reseller
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-blue-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-slate-700">
            <PlaySquare className="w-4 h-4 text-blue-600" />
            <span>BiruMotion Studio {APP_VERSION}</span>
          </div>
          <div className="flex items-center gap-4 font-semibold">
            <button
              type="button"
              onClick={() => onStartTrial()}
              className="hover:text-blue-700 transition-colors"
            >
              Coba Gratis
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="hover:text-blue-700 transition-colors"
            >
              Masuk Akun Google
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
