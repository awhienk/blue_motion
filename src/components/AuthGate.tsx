import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Film,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { AppSettings, AuthSession } from '../data/types';
import {
  loginAsDemoAccount,
  refreshSessionStatus,
  verifyGoogleLoginWithBackend,
} from '../engine/driveBackendService';
import { APP_BUILD_TIME, APP_VERSION } from '../version';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              width?: number;
              locale?: string;
            }
          ) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

interface AuthGateProps {
  settings: AppSettings;
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession, message: string) => void;
  onLogout: () => void;
  onBackToLanding?: () => void;
  onStartTrial?: () => void;
}

export function AuthGate({
  settings,
  session,
  onAuthenticated,
  onLogout,
  onBackToLanding,
  onStartTrial,
}: AuthGateProps) {
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const clientId = settings.googleClientId
    .trim()
    .replace(/^['"`]+|['"`]+$/g, '')
    .trim();
  const isValidClientIdFormat = clientId.endsWith('.apps.googleusercontent.com');
  const isDevMode = import.meta.env.DEV;

  // Initialize official Google Identity Services (GIS) Sign-In button when clientId is valid
  useEffect(() => {
    if (session || !clientId || !isValidClientIdFormat) return;
    let cancelled = false;
    let tries = 0;

    const tryRender = () => {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      const container = googleBtnRef.current;
      if (gsi && container) {
        container.innerHTML = '';
        gsi.initialize({
          client_id: clientId,
          auto_select: false,
          callback: async (response) => {
            if (!response.credential) {
              setErrorMsg('Login Google dibatalkan atau token tidak diterima.');
              return;
            }
            setLoading(true);
            setErrorMsg(null);
            try {
              const res = await verifyGoogleLoginWithBackend(
                settings.driveBackendUrl,
                response.credential
              );
              if (res.ok && res.session) {
                onAuthenticated(res.session, res.message);
              } else {
                setErrorMsg(res.message || 'Gagal memverifikasi akun Google.');
              }
            } catch (err) {
              setErrorMsg(
                err instanceof Error ? err.message : 'Terjadi kesalahan saat login Google.'
              );
            } finally {
              setLoading(false);
            }
          },
        });
        gsi.renderButton(container, {
          theme: 'filled_blue',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 310,
          locale: 'id',
        });
      } else if (tries < 25) {
        tries += 1;
        setTimeout(tryRender, 200);
      }
    };

    tryRender();
    return () => {
      cancelled = true;
    };
  }, [clientId, isValidClientIdFormat, settings.driveBackendUrl, session, onAuthenticated]);

  const handleRefreshPending = async () => {
    if (!session) return;
    setCheckingStatus(true);
    setErrorMsg(null);
    try {
      const res = await refreshSessionStatus(settings.driveBackendUrl, session);
      if (res.expired) {
        onLogout();
        return;
      }
      const updated = res.session;
      if (updated.user.status === 'Approved') {
        onAuthenticated(updated, `Akun ${updated.user.email} telah disetujui Admin!`);
      } else if (updated.user.status === 'Blocked') {
        onAuthenticated(updated, 'Akses akun Anda dinonaktifkan oleh Admin.');
      } else {
        setErrorMsg(
          'Status masih Menunggu Persetujuan Admin. Silakan hubungi Admin untuk menyetujui email Anda.'
        );
      }
    } catch {
      setErrorMsg('Gagal memeriksa status persetujuan. Periksa koneksi internet Anda.');
    } finally {
      setCheckingStatus(false);
    }
  };

  // Screen 1: Logged in with Google, but status is Pending or Blocked
  if (session && session.user.status !== 'Approved') {
    const isBlocked = session.user.status === 'Blocked';
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/70 to-sky-100/60 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-blue-100 rounded-3xl shadow-xl shadow-blue-900/10 p-6 sm:p-7 space-y-5 text-center">
          <div
            className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
              isBlocked ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
            }`}
          >
            {isBlocked ? <ShieldAlert className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-slate-900">
              {isBlocked ? 'Akses Akun Dinonaktifkan' : 'Menunggu Persetujuan Admin'}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isBlocked
                ? 'Maaf, akun Google ini saat ini tidak memiliki izin masuk ke BiruMotion Studio. Silakan hubungi Admin.'
                : 'Akun Google Anda sudah tercatat otomatis. Admin perlu menyetujui email Anda terlebih dahulu sebelum Anda bisa mengakses studio.'}
            </p>
          </div>

          {/* Account Info Pill */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-left">
            {session.user.picture ? (
              <img
                src={session.user.picture}
                alt={session.user.name}
                className="w-10 h-10 rounded-full object-cover border border-blue-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                {(session.user.name || session.user.email).slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-slate-900 truncate">
                {session.user.name}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{session.user.email}</div>
            </div>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                isBlocked ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isBlocked ? 'Diblokir' : 'Pending'}
            </span>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {!isBlocked && (
              <button
                type="button"
                disabled={checkingStatus}
                onClick={handleRefreshPending}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm shadow-blue-600/25 transition-colors"
              >
                {checkingStatus ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Cek Status Persetujuan
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Keluar / Ganti Akun Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Screen 2: Clean Public Login Gate (zero internal credentials/URLs exposed!)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/75 to-sky-100/60 flex items-center justify-center p-4">
      <div className="w-full max-w-[440px] bg-white border border-blue-100 rounded-3xl shadow-2xl shadow-blue-900/10 overflow-hidden">
        {/* Top Cobalt Hero */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 px-6 py-7 text-white space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 backdrop-blur flex items-center justify-center">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight">BiruMotion Studio</div>
              <div className="text-[11px] text-blue-100">
                Studio Video Motion Graphics AI · 106+ Gaya
              </div>
            </div>
          </div>
          <p className="text-xs text-blue-50/95 leading-relaxed pt-1">
            Silakan masuk menggunakan akun Google Anda. Akses studio dikelola secara aman oleh Admin.
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="space-y-3 text-center">
            {clientId && !isValidClientIdFormat ? (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-left space-y-1.5">
                <div className="text-xs font-extrabold text-rose-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" /> Konfigurasi Login Belum Valid
                </div>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  Layanan Login Google sedang memerlukan pembaruan konfigurasi oleh Admin server.
                </p>
              </div>
            ) : clientId ? (
              <div className="flex flex-col items-center gap-3 py-2">
                <div ref={googleBtnRef} className="min-h-[44px] flex items-center justify-center" />
                {loading && (
                  <div className="text-xs font-bold text-blue-700 inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memverifikasi akun Google...
                  </div>
                )}
                <p className="text-[11px] text-slate-400">
                  Akun baru akan menunggu persetujuan Admin sebelum dapat masuk ke studio.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-left space-y-1.5">
                <div className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" /> Login Google Sedang Disiapkan
                </div>
                <p className="text-[11px] text-blue-800/85 leading-relaxed">
                  Admin belum mengaktifkan variabel login pada server. Silakan hubungi pengelola aplikasi.
                </p>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 text-left">
                {errorMsg}
              </div>
            )}
          </div>

          {(onStartTrial || onBackToLanding) && (
            <div className="space-y-2 pt-1">
              {onStartTrial && (
                <button
                  type="button"
                  onClick={onStartTrial}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Coba Studio Gratis Tanpa Login
                </button>
              )}
              {onBackToLanding && (
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="w-full py-2 px-4 rounded-xl text-slate-600 hover:bg-slate-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Halaman Utama
                </button>
              )}
            </div>
          )}

          {/* Local Demo Access Buttons (DEV localhost only — never rendered in production Vercel builds) */}
          {isDevMode && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-bold text-slate-500 text-center">
                Mode Pengembangan Lokal (localhost)
              </div>
              <button
                type="button"
                onClick={() => {
                  const demo = loginAsDemoAccount('admin');
                  onAuthenticated(demo, 'Masuk sebagai Admin Studio (Mode Demo Lokal).');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm shadow-blue-600/25 transition-colors"
              >
                <Sparkles className="w-4 h-4" /> Masuk sebagai Admin (Demo)
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const demo = loginAsDemoAccount('approved');
                    onAuthenticated(demo, 'Masuk sebagai User Disetujui (Demo).');
                  }}
                  className="py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> User Disetujui
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const demo = loginAsDemoAccount('pending');
                    onAuthenticated(demo, 'Simulasi akun baru menunggu persetujuan Admin.');
                  }}
                  className="py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <UserCheck className="w-3.5 h-3.5" /> User Pending
                </button>
              </div>
              <div className="text-xs text-slate-400 text-center pt-1">
                {APP_VERSION} · Build {APP_BUILD_TIME} WITA
              </div>
            </div>
          )}

          {!isDevMode && (
            <div className="pt-2 border-t border-slate-100 text-[10px] font-semibold text-slate-400 text-center">
              BiruMotion Studio {APP_VERSION} · Update {APP_BUILD_TIME} WITA
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
