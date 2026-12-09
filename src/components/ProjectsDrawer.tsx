import { useRef, useState } from 'react';
import {
  Cloud,
  Copy,
  Download,
  FolderPlus,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import Swal from 'sweetalert2';
import type { Project, StyleDefinition } from '../data/types';
import { formatDateApp, formatRelativeTimeId } from '../utils/formatters';

interface ProjectsDrawerProps {
  projects: Project[];
  activeProjectId: string;
  styles: StyleDefinition[];
  driveConnected: boolean;
  syncingDrive: boolean;
  onSyncFromDrive: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: () => void;
  onRenameProject: (id: string, newTitle: string) => void;
  onDuplicateProject: (id: string) => void;
  onExportProjectJson: (project: Project) => void;
  onImportProjectJson: (file: File) => void;
  onDeleteProject: (id: string) => void;
}

export function ProjectsDrawer({
  projects,
  activeProjectId,
  styles,
  driveConnected,
  syncingDrive,
  onSyncFromDrive,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDuplicateProject,
  onExportProjectJson,
  onImportProjectJson,
  onDeleteProject,
}: ProjectsDrawerProps) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  const confirmDelete = async (p: Project) => {
    const res = await Swal.fire({
      title: 'Hapus proyek ini?',
      text: `Proyek "${p.title}" akan dihapus dari penyimpanan browser. Pastikan sudah menyimpan cadangan .satset.json jika masih dibutuhkan.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
    });
    if (res.isConfirmed) {
      onDeleteProject(p.id);
    }
  };

  const commitRename = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) onRenameProject(id, trimmed);
    setEditingId(null);
  };

  return (
    <aside className="w-[276px] shrink-0 bg-white border-l border-blue-100 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-3.5 border-b border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Proyek Saya</h2>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            {projects.length}/20
          </span>
        </div>

        {/* Google Drive Sync Strip */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[10px]">
          <span className="inline-flex items-center gap-1 font-bold text-slate-700 truncate">
            <Cloud className={`w-3.5 h-3.5 shrink-0 ${driveConnected ? 'text-emerald-600' : 'text-slate-400'}`} />
            {driveConnected ? 'Google Drive Aktif' : 'Penyimpanan Lokal'}
          </span>
          {driveConnected && (
            <button
              type="button"
              disabled={syncingDrive}
              onClick={onSyncFromDrive}
              className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${syncingDrive ? 'animate-spin' : ''}`} /> Muat
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-600/20 transition-colors"
        >
          <FolderPlus className="w-4 h-4" />
          Tambah Proyek Baru
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full inline-flex items-center justify-center gap-2 py-1.5 px-3 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-semibold transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          Impor proyek (.json)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,.satset.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportProjectJson(f);
            e.target.value = '';
          }}
        />

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari proyek…"
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
          />
        </div>
      </div>

      {/* Project List */}
      <div className="flex-1 overflow-y-auto studio-scroll p-2.5 space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-8 px-3 text-xs text-slate-400">
            Tidak ada proyek yang cocok dengan pencarian.
          </div>
        )}

        {filtered.map((p) => {
          const isActive = p.id === activeProjectId;
          const style = styles.find((s) => s.id === p.styleId) || styles[0];
          const totalDur = Math.round(
            p.scenes.reduce((acc, s) => acc + (s.duration || 4), 0)
          );

          return (
            <div
              key={p.id}
              onClick={() => onSelectProject(p.id)}
              className={`group rounded-xl border p-2.5 cursor-pointer transition-all ${
                isActive
                  ? 'bg-blue-50/75 border-blue-400 shadow-sm shadow-blue-600/10'
                  : 'bg-white border-slate-200/80 hover:border-blue-300 hover:bg-slate-50/80'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {/* Mini Style Preview Tile */}
                <div
                  className="w-11 h-14 rounded-lg shrink-0 relative overflow-hidden border border-slate-900/10 flex flex-col justify-between p-1"
                  style={{
                    background: `linear-gradient(145deg, ${style.render.bgPrimary}, ${style.render.bgSecondary})`,
                  }}
                >
                  <span className="self-start text-[9px] font-extrabold px-1 py-0.2 rounded bg-slate-900/75 text-white">
                    {style.mode}
                  </span>
                  <div
                    className="h-1.5 rounded-full w-4/5"
                    style={{ backgroundColor: style.render.accent }}
                  />
                </div>

                {/* Metadata */}
                <div className="min-w-0 flex-1">
                  {editingId === p.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={draftName}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setDraftName(e.target.value)}
                      onBlur={() => commitRename(p.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(p.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="w-full px-1.5 py-0.5 text-xs font-bold bg-white border border-blue-500 rounded outline-none"
                    />
                  ) : (
                    <div className="text-xs font-bold text-slate-900 truncate" title={p.title}>
                      {p.title}
                    </div>
                  )}

                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                    <span>{p.scenes.length} scene</span>
                    <span>•</span>
                    <span>{totalDur} dtk</span>
                    <span>•</span>
                    <span>{p.aspectRatio}</span>
                  </div>

                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {formatRelativeTimeId(p.updatedTs)} ({formatDateApp(p.updatedAt)})
                  </div>
                </div>
              </div>

              {/* Inline 4 Action Icons */}
              <div
                className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-end gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  title="Ganti nama proyek"
                  onClick={() => {
                    setEditingId(p.id);
                    setDraftName(p.title);
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-100/70 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Duplikat proyek"
                  onClick={() => onDuplicateProject(p.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-100/70 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Simpan proyek ke file (.satset.json)"
                  onClick={() => onExportProjectJson(p)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-100/70 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Hapus proyek"
                  onClick={() => confirmDelete(p)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
