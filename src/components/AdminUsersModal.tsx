import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  Cloud,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  AuthSession,
  AuthUser,
  UserAccessStatus,
  UserPlan,
  UserRole,
} from '../data/types';
import {
  deleteUserInBackend,
  listUsersFromBackend,
  preApproveUserInBackend,
  updateUserAccessInBackend,
} from '../engine/driveBackendService';
import { formatDateApp } from '../utils/formatters';

interface AdminUsersModalProps {
  open: boolean;
  settings: AppSettings;
  session: AuthSession;
  onPendingCountChange: (count: number) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function AdminUsersModal({
  open,
  settings,
  session,
  onPendingCountChange,
  onNotify,
  onClose,
}: AdminUsersModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | UserAccessStatus>('All');
  const [query, setQuery] = useState('');

  // Pre-approve new Gmail form
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('User');
  const [adding, setAdding] = useState(false);

  const syncPendingCount = (list: AuthUser[]) => {
    onPendingCountChange(list.filter((u) => u.status === 'Pending').length);
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await listUsersFromBackend(settings.driveBackendUrl, session);
      if (res.ok) {
        setUsers(res.users);
        syncPendingCount(res.users);
      } else if (res.message) {
        onNotify(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
      loadUsers();
    } else if (dlg.open) {
      dlg.close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const counts = useMemo(
    () => ({
      all: users.length,
      approved: users.filter((u) => u.status === 'Approved').length,
      pending: users.filter((u) => u.status === 'Pending').length,
      blocked: users.filter((u) => u.status === 'Blocked').length,
    }),
    [users]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter !== 'All' && u.status !== filter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.plan || '').toLowerCase().includes(q)
      );
    });
  }, [users, filter, query]);

  const handleAddWhitelist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setAdding(true);
    try {
      const res = await preApproveUserInBackend(
        settings.driveBackendUrl,
        session,
        newEmail,
        newName,
        newRole
      );
      if (res.ok) {
        setUsers(res.users);
        syncPendingCount(res.users);
        setNewEmail('');
        setNewName('');
        setNewRole('User');
      }
      onNotify(res.message);
    } finally {
      setAdding(false);
    }
  };

  const handleUpdate = async (
    targetEmail: string,
    patch: { status?: UserAccessStatus; role?: UserRole; plan?: UserPlan }
  ) => {
    setBusyEmail(targetEmail);
    try {
      const res = await updateUserAccessInBackend(
        settings.driveBackendUrl,
        session,
        targetEmail,
        patch
      );
      if (res.ok) {
        setUsers(res.users);
        syncPendingCount(res.users);
      }
      onNotify(res.message);
    } finally {
      setBusyEmail(null);
    }
  };

  const handleDelete = async (targetEmail: string) => {
    setBusyEmail(targetEmail);
    try {
      const res = await deleteUserInBackend(settings.driveBackendUrl, session, targetEmail);
      if (res.ok) {
        setUsers(res.users);
        syncPendingCount(res.users);
      }
      onNotify(res.message);
    } finally {
      setBusyEmail(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-users-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="studio-dialog w-[95vw] max-w-[820px] overflow-hidden"
    >
      {open && (
        <div className="bg-white flex flex-col max-h-[88vh]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-blue-100 bg-gradient-to-r from-blue-700 to-sky-600 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h1 id="admin-users-title" className="text-base font-extrabold">
                  Panel Admin — Persetujuan Akun Google
                </h1>
                <p className="text-[11px] text-blue-100">
                  Tentukan akun Gmail mana saja yang diizinkan masuk ke BiruMotion Studio.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel admin"
              className="p-2 rounded-xl text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-4">
            {/* Sync Source Indicator */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-blue-900">
                <Cloud className="w-4 h-4 text-blue-600" />
                {session.isDemoMode
                  ? 'Mode Demo Lokal (daftar akun tersimpan di browser ini — isi URL Drive Backend di Pengaturan untuk sinkron ke Google Drive)'
                  : 'Tersinkronisasi langsung dengan Google Drive (birumotion_users.json)'}
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={loadUsers}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-100 border border-blue-200 text-blue-700 text-[11px] font-bold"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
              </button>
            </div>

            {/* 4 Summary KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Total Akun</div>
                <div className="text-xl font-extrabold text-slate-900 mt-0.5">{counts.all}</div>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] font-bold text-emerald-700 uppercase">Disetujui</div>
                <div className="text-xl font-extrabold text-emerald-800 mt-0.5">{counts.approved}</div>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                <div className="text-[10px] font-bold text-amber-700 uppercase">Menunggu</div>
                <div className="text-xl font-extrabold text-amber-800 mt-0.5">{counts.pending}</div>
              </div>
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                <div className="text-[10px] font-bold text-rose-700 uppercase">Diblokir</div>
                <div className="text-xl font-extrabold text-rose-800 mt-0.5">{counts.blocked}</div>
              </div>
            </div>

            {/* Manual Whitelist Gmail Form */}
            <form
              onSubmit={handleAddWhitelist}
              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-blue-600" /> Tambah &amp; Izinkan Email Google Secara Manual
              </div>
              <div className="grid sm:grid-cols-[1.4fr_1fr_auto_auto] gap-2">
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nama.pengguna@gmail.com"
                  className="px-3 py-2 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                />
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama (opsional)"
                  className="px-3 py-2 text-xs bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl outline-none"
                >
                  <option value="User">User</option>
                  <option value="Admin">Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  {adding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Izinkan
                </button>
              </div>
            </form>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'All', label: `Semua (${counts.all})` },
                    { id: 'Pending', label: `Menunggu (${counts.pending})` },
                    { id: 'Approved', label: `Disetujui (${counts.approved})` },
                    { id: 'Blocked', label: `Diblokir (${counts.blocked})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      filter === f.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama atau email..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
                />
              </div>
            </div>

            {/* User List */}
            <div className="space-y-2">
              {loading && users.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Memuat daftar akun...
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
                  Belum ada akun pada filter ini.
                </div>
              ) : (
                filtered.map((u) => {
                  const isSelf = u.email.toLowerCase() === session.user.email.toLowerCase();
                  const isBusy = busyEmail === u.email;
                  return (
                    <div
                      key={u.id || u.email}
                      className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-blue-200 flex flex-wrap items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {u.picture ? (
                          <img
                            src={u.picture}
                            alt={u.name}
                            className="w-9 h-9 rounded-full object-cover border border-blue-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                            {(u.name || u.email).slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {u.name}
                            </span>
                            {isSelf && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                                Anda
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                                u.role === 'Admin'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {u.role}
                            </span>
                            <span
                              className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border ${
                                u.status === 'Approved'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : u.status === 'Pending'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {u.status === 'Approved'
                                ? 'Disetujui'
                                : u.status === 'Pending'
                                ? 'Menunggu'
                                : 'Diblokir'}
                            </span>
                            <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              {u.plan || (u.role === 'Admin' ? 'Agency' : 'Trial')}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {u.email} · Daftar: {formatDateApp(u.createdAt)}
                          </div>
                        </div>
                      </div>

                      {/* Admin Quick Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <select
                          aria-label={`Pilih paket untuk ${u.email}`}
                          disabled={isBusy}
                          value={u.plan || (u.role === 'Admin' ? 'Agency' : 'Trial')}
                          onChange={(e) =>
                            handleUpdate(u.email, { plan: e.target.value as UserPlan })
                          }
                          className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 outline-none focus:border-blue-500"
                        >
                          <option value="Trial">Trial</option>
                          <option value="Creator">Creator</option>
                          <option value="Agency">Agency</option>
                        </select>
                        {u.status !== 'Approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdate(u.email, { status: 'Approved' })}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" /> Setujui
                          </button>
                        )}
                        {!isSelf && u.status !== 'Blocked' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdate(u.email, { status: 'Blocked' })}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                          >
                            <Ban className="w-3 h-3" /> Blokir
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdate(u.email, {
                                role: u.role === 'Admin' ? 'User' : 'Admin',
                              })
                            }
                            title={u.role === 'Admin' ? 'Turunkan jadi User' : 'Jadikan Admin'}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                          >
                            {u.role === 'Admin' ? (
                              <>
                                <Shield className="w-3 h-3" /> User
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="w-3 h-3" /> Admin
                              </>
                            )}
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(u.email)}
                            title="Hapus akun dari daftar"
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
