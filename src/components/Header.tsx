import {
  Cloud,
  Crown,
  Download,
  HelpCircle,
  KeyRound,
  LayoutTemplate,
  Loader2,
  LogOut,
  PanelRightClose,
  PanelRightOpen,
  PlaySquare,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import Swal from 'sweetalert2';
import type { AppSettings, AuthSession, Project, UserPlan } from '../data/types';
import { APP_BUILD_TIME, APP_CHANGELOG, APP_VERSION } from '../version';

interface HeaderProps {
  project: Project | null;
  settings: AppSettings;
  session: AuthSession;
  drawerOpen: boolean;
  syncingDrive: boolean;
  onChangeTitle: (title: string) => void;
  onToggleGuided: () => void;
  onOpenTemplateGallery: () => void;
  onOpenUpgradeModal: () => void;
  onOpenSettings: () => void;
  onOpenAdminPanel: () => void;
  onSaveToDrive: () => void;
  onLogout: () => void;
  onToggleDrawer: () => void;
  onQuickExport: () => void;
}

export function Header({
  project,
  settings,
  session,
  drawerOpen,
  syncingDrive,
  onChangeTitle,
  onToggleGuided,
  onOpenTemplateGallery,
  onOpenUpgradeModal,
  onOpenSettings,
  onOpenAdminPanel,
  onSaveToDrive,
  onLogout,
  onToggleDrawer,
  onQuickExport,
}: HeaderProps) {
  const hasGeminiKey = Boolean((settings.geminiApiKey || settings.apiKey).trim());
  const isAdmin = session.user.role === 'Admin';
  const effectivePlan: UserPlan = isAdmin ? 'Agency' : session.user.plan || 'Trial';
  const hasDriveBackend = Boolean(settings.driveBackendUrl.trim()) && !session.isDemoMode;

  const showVersionDialog = () => {
    const html = `
      <div style="text-align:left;font-size:12px;line-height:1.55;color:#334155;">
        <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;">
          <strong>Versi Aktif:</strong> ${APP_VERSION}<br/>
          <strong>Waktu Build:</strong> ${APP_BUILD_TIME} WITA
        </div>
        ${APP_CHANGELOG.map(
          (item) => `
          <div style="margin-bottom:10px;">
            <div style="font-weight:800;color:#0f172a;">${item.version} <span style="font-weight:600;color:#64748b;">(${item.date})</span></div>
            <ul style="margin:4px 0 0 16px;padding:0;list-style:disc;">
              ${item.notes.map((n) => `<li>${n}</li>`).join('')}
            </ul>
          </div>`
        ).join('')}
      </div>`;
    Swal.fire({
      title: `BiruMotion Studio ${APP_VERSION}`,
      html,
      confirmButtonText: 'Tutup',
      confirmButtonColor: '#2563eb',
      width: 500,
    });
  };

  return (
    <header className="h-14 shrink-0 bg-white border-b border-blue-100 px-3 sm:px-4 flex items-center justify-between gap-2.5 z-20 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Left: Brand Identity + Auto Version Pill + Inline Editable Project Title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-blue-600/30">
            <PlaySquare className="w-5 h-5" />
          </div>
          <div className="hidden lg:block leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[15px] tracking-tight text-slate-900">
                Biru<span className="text-blue-600">Motion</span>
              </span>
              <button
                type="button"
                onClick={showVersionDialog}
                title={`Versi ${APP_VERSION} · Build ${APP_BUILD_TIME} WITA (klik untuk lihat catatan pembaruan)`}
                className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors cursor-pointer"
              >
                {APP_VERSION}
              </button>
            </div>
            <p className="text-[10px] text-slate-500 font-medium">
              Update {APP_BUILD_TIME} WITA
            </p>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-200 hidden lg:block" />

        <div className="min-w-0 flex-1 max-w-sm">
          <label htmlFor="project-title-input" className="sr-only">
            Nama proyek (juga nama file video)
          </label>
          <input
            id="project-title-input"
            type="text"
            disabled={!project}
            value={project?.title || ''}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder={project ? 'Nama proyek (juga nama file video)...' : 'Belum ada proyek — klik Tambah Proyek Baru'}
            title="Nama proyek (juga digunakan sebagai nama file video saat export)"
            className="w-full px-3 py-1.5 text-sm font-semibold text-slate-800 bg-slate-50 hover:bg-blue-50/50 focus:bg-white disabled:opacity-60 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg outline-none transition-colors truncate"
          />
        </div>
      </div>

      {/* Right: Studio Utilities + Cloud Drive + Admin + User */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleGuided}
          title="Nyalakan atau matikan tips panduan langkah demi langkah"
          className={`hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            settings.guidedMode
              ? 'bg-blue-50 text-blue-700 border-blue-300'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Panduan</span>
        </button>

        {/* Commercial Template Gallery (also available on mobile bottom nav) */}
        <button
          type="button"
          onClick={onOpenTemplateGallery}
          title="Buka 9 Template Komersial Siap Jual"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors"
        >
          <LayoutTemplate className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Template</span>
        </button>

        {/* Clickable Plan Badge */}
        <button
          type="button"
          onClick={onOpenUpgradeModal}
          title={`Paket aktif: ${effectivePlan} (klik untuk lihat / upgrade paket)`}
          className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-colors ${
            effectivePlan === 'Agency'
              ? 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
              : effectivePlan === 'Creator'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
          }`}
        >
          <Crown className="w-3 h-3" />
          <span>{effectivePlan === 'Trial' ? 'Trial · Upgrade' : effectivePlan}</span>
        </button>

        {/* Save to Google Drive */}
        <button
          type="button"
          disabled={syncingDrive}
          onClick={onSaveToDrive}
          title={
            hasDriveBackend
              ? 'Simpan proyek aktif ke Google Drive'
              : 'Simpan ke Google Drive (atur URL Apps Script di Pengaturan)'
          }
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
            hasDriveBackend
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
          }`}
        >
          {syncingDrive ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
          ) : (
            <Cloud className="w-3.5 h-3.5" />
          )}
          <span className="hidden xl:inline">
            {syncingDrive ? 'Menyimpan...' : hasDriveBackend ? 'Simpan Drive' : 'Drive'}
          </span>
        </button>

        {/* Gemini TTS Key Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Pengaturan Gemini TTS Key, Brand Kit & Google Drive"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            hasGeminiKey
              ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
              : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
          }`}
        >
          {hasGeminiKey ? (
            <Volume2 className="w-3.5 h-3.5 text-sky-600" />
          ) : (
            <KeyRound className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span className="hidden xl:inline">
            {hasGeminiKey ? 'AI / TTS ✓' : 'Pengaturan'}
          </span>
        </button>

        {/* Admin Allowlist Panel Button (Admin Only) */}
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdminPanel}
            title="Panel Admin: Kelola persetujuan & paket akun Google"
            className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Admin</span>
            {session.pendingCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black leading-tight">
                {session.pendingCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onQuickExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export MP4</span>
        </button>

        {/* User Profile Chip + Logout */}
        <div className="flex items-center gap-1 pl-1.5 ml-0.5 border-l border-slate-200">
          {session.user.picture ? (
            <img
              src={session.user.picture}
              alt={session.user.name}
              title={`${session.user.name} (${session.user.email})`}
              className="w-7 h-7 rounded-full object-cover border border-blue-200"
            />
          ) : (
            <div
              title={`${session.user.name} (${session.user.email})`}
              className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-extrabold flex items-center justify-center"
            >
              {(session.user.name || session.user.email).slice(0, 1).toUpperCase()}
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            title="Keluar dari akun"
            aria-label="Keluar dari akun"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleDrawer}
          title={drawerOpen ? 'Tutup panel proyek' : 'Buka panel proyek'}
          className="hidden lg:inline-flex p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
        >
          {drawerOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
