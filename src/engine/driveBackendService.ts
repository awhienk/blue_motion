import type {
  AuthSession,
  AuthUser,
  Project,
  UserAccessStatus,
  UserPlan,
  UserRole,
} from '../data/types';
import { getDatabaseTimestamp, uid } from '../utils/formatters';

const DEMO_USERS_KEY = 'birumotion_demo_users_v1';
const AUTH_CACHE_KEY = 'birumotion_auth_cache_v1';
const AUTH_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

interface GasResponse<T = Record<string, unknown>> {
  ok: boolean;
  message?: string;
  user?: AuthUser;
  users?: AuthUser[];
  sessionToken?: string;
  expiresAt?: number;
  pendingCount?: number;
  projects?: Project[];
  driveFileId?: string;
  folderName?: string;
  savedAt?: string;
  data?: T;
}

/**
 * Menyimpan cache sesi login aman (hanya menyimpan opaque server session token `bm_sess_...`
 * atau sesi demo lokal — TIDAK PERNAH menyimpan Google ID Token JWT mentah di localStorage).
 */
export function saveCachedSession(session: AuthSession) {
  try {
    const isOpaqueOrDemo =
      session.isDemoMode || session.idToken.startsWith('bm_sess_');
    const payload = {
      user: session.user,
      sessionToken: isOpaqueOrDemo ? session.idToken : '',
      isDemoMode: session.isDemoMode,
      pendingCount: session.pendingCount,
      expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
    };
    if (!payload.sessionToken) return;
    localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCachedSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      user?: AuthUser;
      sessionToken?: string;
      isDemoMode?: boolean;
      pendingCount?: number;
      expiresAt?: number;
    };
    if (!parsed?.user || !parsed.sessionToken) return null;
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      localStorage.removeItem(AUTH_CACHE_KEY);
      return null;
    }
    return {
      user: parsed.user,
      idToken: parsed.sessionToken,
      isDemoMode: Boolean(parsed.isDemoMode),
      pendingCount: Number(parsed.pendingCount || 0),
    };
  } catch {
    return null;
  }
}

export function clearCachedSession() {
  try {
    localStorage.removeItem(AUTH_CACHE_KEY);
  } catch {
    // ignore
  }
}

export async function logoutFromBackend(
  driveBackendUrl: string,
  session: AuthSession | null
): Promise<void> {
  clearCachedSession();
  if (!session || session.isDemoMode || !driveBackendUrl.trim()) return;
  if (!session.idToken.startsWith('bm_sess_')) return;
  try {
    await callGasBackend(driveBackendUrl, 'logoutSession', [session.idToken]);
  } catch {
    // non-fatal
  }
}

function getDefaultDemoUsers(): AuthUser[] {
  const now = getDatabaseTimestamp();
  return [
    {
      id: 'usr_admin_demo',
      email: 'admin@birumotion.id',
      name: 'Admin Studio (Demo)',
      picture: '',
      role: 'Admin',
      status: 'Approved',
      plan: 'Agency',
      createdAt: now,
      lastLoginAt: now,
    },
    {
      id: 'usr_pending_demo',
      email: 'kreator.baru@gmail.com',
      name: 'Kreator Baru (Menunggu)',
      picture: '',
      role: 'User',
      status: 'Pending',
      plan: 'Trial',
      createdAt: now,
      lastLoginAt: now,
    },
    {
      id: 'usr_approved_demo',
      email: 'tim.konten@gmail.com',
      name: 'Tim Konten (Disetujui)',
      picture: '',
      role: 'User',
      status: 'Approved',
      plan: 'Creator',
      createdAt: now,
      lastLoginAt: now,
    },
  ];
}

function loadDemoUsers(): AuthUser[] {
  try {
    const raw = localStorage.getItem(DEMO_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const defaults = getDefaultDemoUsers();
  saveDemoUsers(defaults);
  return defaults;
}

function saveDemoUsers(users: AuthUser[]) {
  try {
    localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

/**
 * CORS-safe POST helper for Google Apps Script Web App (`Content-Type: text/plain;charset=utf-8`)
 */
async function callGasBackend(
  driveBackendUrl: string,
  action: string,
  args: unknown[] = []
): Promise<GasResponse> {
  const cleanUrl = driveBackendUrl.trim();
  if (!cleanUrl) {
    throw new Error('URL Backend Google Drive (Apps Script) belum diisi.');
  }

  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, args }),
  });

  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as GasResponse;
    return parsed;
  } catch {
    throw new Error(
      'Respon dari Google Apps Script bukan JSON valid. Pastikan deploy sebagai Web App dengan akses "Anyone".'
    );
  }
}

export async function pingDriveBackend(
  driveBackendUrl: string
): Promise<{ ok: boolean; message: string; folderName?: string }> {
  try {
    const res = await callGasBackend(driveBackendUrl, 'ping', []);
    if (res.ok) {
      return {
        ok: true,
        folderName: res.folderName,
        message: res.folderName
          ? `Terhubung ke Google Drive! Folder: "${res.folderName}"`
          : res.message || 'Terhubung ke Google Drive Backend!',
      };
    }
    return { ok: false, message: res.message || 'Gagal terhubung ke Drive Backend.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script.',
    };
  }
}

/**
 * Verifies a real Google Identity Services (GIS) ID Token against the Google Drive backend.
 * If no Drive backend URL is configured yet, falls back to local demo allowlist verification
 * by decoding only the display profile from the JWT payload (never persisted to localStorage).
 */
export async function verifyGoogleLoginWithBackend(
  driveBackendUrl: string,
  idToken: string
): Promise<{ ok: boolean; session?: AuthSession; message: string }> {
  const cleanUrl = driveBackendUrl.trim();

  if (cleanUrl) {
    const res = await callGasBackend(cleanUrl, 'verifyGoogleLogin', [idToken]);
    if (!res.ok || !res.user) {
      return { ok: false, message: res.message || 'Gagal memverifikasi login Google.' };
    }
    const session: AuthSession = {
      user: res.user,
      // Prefer opaque 7-day server session token so refresh cache never stores raw Google JWT
      idToken: res.sessionToken || idToken,
      isDemoMode: false,
      pendingCount: res.pendingCount || 0,
    };
    saveCachedSession(session);
    return {
      ok: true,
      session,
      message: res.message || 'Login Google berhasil!',
    };
  }

  // Fallback Local Mode (if user configured Google Client ID without deploying Code.gs yet)
  const payload = decodeJwtPayloadUnsafe(idToken);
  const email = String(payload?.email || '').trim().toLowerCase();
  if (!email) {
    return { ok: false, message: 'Email tidak ditemukan pada token Google.' };
  }

  const users = loadDemoUsers();
  const now = getDatabaseTimestamp();
  let found = users.find((u) => u.email.toLowerCase() === email);
  if (!found) {
    // First real Google account in local-only mode becomes Admin so user isn't locked out
    const hasRealAdmin = users.some((u) => u.role === 'Admin' && !u.email.endsWith('@birumotion.id'));
    found = {
      id: uid('usr'),
      email,
      name: String(payload?.name || email.split('@')[0]),
      picture: String(payload?.picture || ''),
      role: hasRealAdmin ? 'User' : 'Admin',
      status: 'Approved',
      plan: hasRealAdmin ? 'Trial' : 'Agency',
      createdAt: now,
      lastLoginAt: now,
    };
    users.unshift(found);
    saveDemoUsers(users);
  } else {
    found.name = String(payload?.name || found.name);
    found.picture = String(payload?.picture || found.picture);
    found.lastLoginAt = now;
    if (!found.plan) found.plan = found.role === 'Admin' ? 'Agency' : 'Trial';
    saveDemoUsers(users);
  }

  const pendingCount = users.filter((u) => u.status === 'Pending').length;
  const session: AuthSession = {
    user: found,
    idToken: `bm_sess_local_${found.email}`,
    isDemoMode: true,
    pendingCount: found.role === 'Admin' ? pendingCount : 0,
  };
  saveCachedSession(session);
  return {
    ok: true,
    session,
    message:
      found.status === 'Approved'
        ? `Selamat datang, ${found.name}! (Mode Lokal — isi URL Drive Backend di Pengaturan untuk sinkronisasi online)`
        : 'Akun terdaftar dengan status Menunggu Persetujuan Admin.',
  };
}

function decodeJwtPayloadUnsafe(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = decodeURIComponent(
      atob(b64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

/**
 * Instant Free Trial local session for Landing Page visitors (zero wait for Admin approval).
 */
export function registerLocalTrialSession(): AuthSession {
  const now = getDatabaseTimestamp();
  const existing = loadCachedSession();
  if (existing && existing.user.id === 'usr_trial_local' && existing.user.status === 'Approved') {
    return existing;
  }
  const trialUser: AuthUser = {
    id: 'usr_trial_local',
    email: 'trial@lokal.birumotion',
    name: 'Kreator Trial',
    picture: '',
    role: 'User',
    status: 'Approved',
    plan: 'Trial',
    exportsUsed: 0,
    createdAt: now,
    lastLoginAt: now,
  };
  const session: AuthSession = {
    user: trialUser,
    idToken: 'bm_sess_trial_local',
    isDemoMode: true,
    pendingCount: 0,
  };
  saveCachedSession(session);
  return session;
}

/**
 * Updates active local/demo session plan (useful for previewing Trial/Creator/Agency tiers).
 */
export function upgradeLocalSessionPlan(session: AuthSession, plan: UserPlan): AuthSession {
  const updated: AuthSession = {
    ...session,
    user: {
      ...session.user,
      plan,
      status: 'Approved',
    },
  };
  if (session.isDemoMode) {
    const users = loadDemoUsers();
    const clean = session.user.email.toLowerCase();
    const next = users.map((u) => (u.email.toLowerCase() === clean ? { ...u, plan } : u));
    saveDemoUsers(next);
  }
  saveCachedSession(updated);
  return updated;
}

/**
 * Local Demo Login helper (for testing Admin, Pending User, or Approved User before deploying Google OAuth)
 */
export function loginAsDemoAccount(preset: 'admin' | 'pending' | 'approved'): AuthSession {
  const users = loadDemoUsers();
  const targetEmail =
    preset === 'admin'
      ? 'admin@birumotion.id'
      : preset === 'pending'
      ? 'kreator.baru@gmail.com'
      : 'tim.konten@gmail.com';

  let found = users.find((u) => u.email === targetEmail);
  if (!found) {
    const now = getDatabaseTimestamp();
    found = {
      id: uid('usr'),
      email: targetEmail,
      name:
        preset === 'admin'
          ? 'Admin Studio (Demo)'
          : preset === 'pending'
          ? 'Kreator Baru (Menunggu)'
          : 'Tim Konten (Disetujui)',
      picture: '',
      role: preset === 'admin' ? 'Admin' : 'User',
      status: preset === 'pending' ? 'Pending' : 'Approved',
      plan: preset === 'admin' ? 'Agency' : preset === 'approved' ? 'Creator' : 'Trial',
      createdAt: now,
      lastLoginAt: now,
    };
    users.push(found);
    saveDemoUsers(users);
  }

  const pendingCount = users.filter((u) => u.status === 'Pending').length;
  const session: AuthSession = {
    user: found,
    idToken: `demo-token-${found.email}`,
    isDemoMode: true,
    pendingCount: found.role === 'Admin' ? pendingCount : 0,
  };
  saveCachedSession(session);
  return session;
}

export async function refreshSessionStatus(
  driveBackendUrl: string,
  session: AuthSession
): Promise<{ ok: boolean; session: AuthSession; expired?: boolean }> {
  if (!session.isDemoMode && driveBackendUrl.trim()) {
    const action = session.idToken.startsWith('bm_sess_') ? 'checkSession' : 'checkMyStatus';
    const res = await callGasBackend(driveBackendUrl, action, [session.idToken]);
    if (res.ok && res.user) {
      const updated: AuthSession = {
        ...session,
        user: res.user,
        pendingCount: res.pendingCount || 0,
      };
      saveCachedSession(updated);
      return { ok: true, session: updated };
    }
    if (res.message && res.message.toLowerCase().includes('berakhir')) {
      clearCachedSession();
      return { ok: false, session, expired: true };
    }
    return { ok: false, session };
  }

  const users = loadDemoUsers();
  const found = users.find((u) => u.email.toLowerCase() === session.user.email.toLowerCase());
  const pendingCount = users.filter((u) => u.status === 'Pending').length;
  const updated: AuthSession = {
    ...session,
    user: found || session.user,
    pendingCount: (found?.role || session.user.role) === 'Admin' ? pendingCount : 0,
  };
  saveCachedSession(updated);
  return { ok: true, session: updated };
}

// ============================================================================
// ADMIN ALLOWLIST OPERATIONS
// ============================================================================

export async function listUsersFromBackend(
  driveBackendUrl: string,
  session: AuthSession
): Promise<{ ok: boolean; users: AuthUser[]; message?: string }> {
  if (!session.isDemoMode && driveBackendUrl.trim()) {
    const res = await callGasBackend(driveBackendUrl, 'listUsers', [session.idToken]);
    return {
      ok: Boolean(res.ok),
      users: Array.isArray(res.users) ? res.users : [],
      message: res.message,
    };
  }
  return { ok: true, users: loadDemoUsers() };
}

export async function preApproveUserInBackend(
  driveBackendUrl: string,
  session: AuthSession,
  email: string,
  name: string,
  role: UserRole
): Promise<{ ok: boolean; users: AuthUser[]; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, users: [], message: 'Masukkan alamat email Google yang valid.' };
  }

  if (!session.isDemoMode && driveBackendUrl.trim()) {
    const res = await callGasBackend(driveBackendUrl, 'preApproveUser', [
      session.idToken,
      cleanEmail,
      name.trim() || cleanEmail.split('@')[0],
      role,
    ]);
    return {
      ok: Boolean(res.ok),
      users: Array.isArray(res.users) ? res.users : [],
      message: res.message || (res.ok ? 'Akun berhasil disetujui!' : 'Gagal menyetujui akun.'),
    };
  }

  const users = loadDemoUsers();
  const now = getDatabaseTimestamp();
  const idx = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (idx === -1) {
    users.unshift({
      id: uid('usr'),
      email: cleanEmail,
      name: name.trim() || cleanEmail.split('@')[0],
      picture: '',
      role,
      status: 'Approved',
      plan: role === 'Admin' ? 'Agency' : 'Trial',
      createdAt: now,
      lastLoginAt: '-',
    });
  } else {
    users[idx] = {
      ...users[idx],
      name: name.trim() || users[idx].name,
      role,
      status: 'Approved',
    };
  }
  saveDemoUsers(users);
  return { ok: true, users, message: `Email ${cleanEmail} berhasil ditambahkan & disetujui!` };
}

export async function updateUserAccessInBackend(
  driveBackendUrl: string,
  session: AuthSession,
  targetEmail: string,
  patch: { status?: UserAccessStatus; role?: UserRole; plan?: UserPlan }
): Promise<{ ok: boolean; users: AuthUser[]; message: string }> {
  if (!session.isDemoMode && driveBackendUrl.trim()) {
    const res = await callGasBackend(driveBackendUrl, 'updateUserAccess', [
      session.idToken,
      targetEmail,
      patch,
    ]);
    return {
      ok: Boolean(res.ok),
      users: Array.isArray(res.users) ? res.users : [],
      message: res.message || 'Status akses diperbarui.',
    };
  }

  const users = loadDemoUsers();
  const clean = targetEmail.toLowerCase();
  const next = users.map((u) =>
    u.email.toLowerCase() === clean ? { ...u, ...patch } : u
  );
  saveDemoUsers(next);
  return { ok: true, users: next, message: `Akses untuk ${clean} berhasil diperbarui.` };
}

export async function deleteUserInBackend(
  driveBackendUrl: string,
  session: AuthSession,
  targetEmail: string
): Promise<{ ok: boolean; users: AuthUser[]; message: string }> {
  if (!session.isDemoMode && driveBackendUrl.trim()) {
    const res = await callGasBackend(driveBackendUrl, 'deleteUser', [
      session.idToken,
      targetEmail,
    ]);
    return {
      ok: Boolean(res.ok),
      users: Array.isArray(res.users) ? res.users : [],
      message: res.message || 'Akun dihapus.',
    };
  }

  const users = loadDemoUsers();
  const clean = targetEmail.toLowerCase();
  if (clean === session.user.email.toLowerCase()) {
    return { ok: false, users, message: 'Tidak dapat menghapus akun Anda sendiri.' };
  }
  const next = users.filter((u) => u.email.toLowerCase() !== clean);
  saveDemoUsers(next);
  return { ok: true, users: next, message: `Akun ${clean} dihapus dari daftar.` };
}

// ============================================================================
// GOOGLE DRIVE CLOUD PROJECT SYNC OPERATIONS
// ============================================================================

export async function listProjectsFromDrive(
  driveBackendUrl: string,
  session: AuthSession
): Promise<{ ok: boolean; projects: Project[]; message?: string }> {
  if (session.isDemoMode || !driveBackendUrl.trim()) {
    return { ok: false, projects: [], message: 'Mode lokal aktif (URL Google Drive belum diisi).' };
  }
  try {
    const res = await callGasBackend(driveBackendUrl, 'listProjects', [session.idToken]);
    return {
      ok: Boolean(res.ok),
      projects: Array.isArray(res.projects) ? res.projects : [],
      message: res.message,
    };
  } catch (err) {
    return {
      ok: false,
      projects: [],
      message: err instanceof Error ? err.message : 'Gagal memuat proyek dari Google Drive.',
    };
  }
}

export async function saveProjectToDrive(
  driveBackendUrl: string,
  session: AuthSession,
  project: Project
): Promise<{ ok: boolean; driveFileId?: string; message: string }> {
  if (session.isDemoMode || !driveBackendUrl.trim()) {
    return {
      ok: false,
      message: 'Proyek tersimpan di lokal. Isi URL Google Drive Backend di Pengaturan untuk sinkronisasi cloud.',
    };
  }
  try {
    const res = await callGasBackend(driveBackendUrl, 'saveProject', [session.idToken, project]);
    return {
      ok: Boolean(res.ok),
      driveFileId: res.driveFileId,
      message: res.message || (res.ok ? 'Tersimpan ke Google Drive!' : 'Gagal menyimpan ke Google Drive.'),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menyimpan proyek ke Google Drive.',
    };
  }
}

export async function deleteProjectFromDrive(
  driveBackendUrl: string,
  session: AuthSession,
  projectId: string
): Promise<{ ok: boolean; message: string }> {
  if (session.isDemoMode || !driveBackendUrl.trim()) {
    return { ok: true, message: 'Proyek dihapus dari lokal.' };
  }
  try {
    const res = await callGasBackend(driveBackendUrl, 'deleteProject', [
      session.idToken,
      projectId,
    ]);
    return {
      ok: Boolean(res.ok),
      message: res.message || 'Proyek dihapus dari Google Drive.',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghapus proyek di Drive.',
    };
  }
}
