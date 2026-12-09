import {
  Cloud,
  Download,
  HelpCircle,
  KeyRound,
  Loader2,
  LogOut,
  PanelRightClose,
  PanelRightOpen,
  PlaySquare,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import type { AppSettings, AuthSession, Project } from '../data/types';

interface HeaderProps {
  project: Project;
  settings: AppSettings;
  session: AuthSession;
  drawerOpen: boolean;
  syncingDrive: boolean;
  onChangeTitle: (title: string) => void;
  onToggleGuided: () => void;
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
  onOpenSettings,
  onOpenAdminPanel,
  onSaveToDrive,
  onLogout,
  onToggleDrawer,
  onQuickExport,
}: HeaderProps) {
  const hasGeminiKey = Boolean((settings.geminiApiKey || settings.apiKey).trim());
  const isAdmin = session.user.role === 'Admin';
  const hasDriveBackend = Boolean(settings.driveBackendUrl.trim()) && !session.isDemoMode;

  return (
    <header className="h-14 shrink-0 bg-white border-b border-blue-100 px-3 sm:px-4 flex items-center justify-between gap-2.5 z-20 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Left: Brand Identity + Inline Editable Project Title */}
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
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                STUDIO
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              ide → narasi → suara → animasi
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
            value={project.title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="Nama proyek (juga nama file video)..."
            title="Nama proyek (juga digunakan sebagai nama file video saat export)"
            className="w-full px-3 py-1.5 text-sm font-semibold text-slate-800 bg-slate-50 hover:bg-blue-50/50 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-lg outline-none transition-colors truncate"
          />
        </div>
      </div>

      {/* Right: Studio Utilities + Cloud Drive + Admin + User */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleGuided}
          title="Nyalakan atau matikan tips panduan langkah demi langkah"
          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            settings.guidedMode
              ? 'bg-blue-50 text-blue-700 border-blue-300'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Panduan</span>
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
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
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
          <span className="hidden md:inline">
            {syncingDrive ? 'Menyimpan...' : hasDriveBackend ? 'Simpan Drive' : 'Drive'}
          </span>
        </button>

        {/* Gemini TTS Key Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Pengaturan Gemini TTS Key & Google Drive"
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
          <span className="hidden md:inline">
            {hasGeminiKey ? 'Gemini TTS ✓' : 'Atur Gemini TTS'}
          </span>
        </button>

        {/* Admin Allowlist Panel Button (Admin Only) */}
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdminPanel}
            title="Panel Admin: Kelola persetujuan akun Google"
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
            title="Keluar dari akun Google"
            aria-label="Keluar dari akun Google"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleDrawer}
          title={drawerOpen ? 'Tutup panel proyek' : 'Buka panel proyek'}
          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
        >
          {drawerOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
