import { useEffect, useMemo, useState } from 'react';
import { Check, FolderPlus, Info, Sparkles } from 'lucide-react';
import { AdminUsersModal } from './components/AdminUsersModal';
import { AiPasteModal } from './components/AiPasteModal';
import { AuthGate } from './components/AuthGate';
import { CustomStyleModal } from './components/CustomStyleModal';
import { Header } from './components/Header';
import { ProjectsDrawer } from './components/ProjectsDrawer';
import { SettingsModal } from './components/SettingsModal';
import { Step1CenterStage, Step1LeftPanel } from './components/Step1Idea';
import { Step2CenterStage, Step2LeftPanel } from './components/Step2Script';
import { Step3CenterStage, Step3LeftPanel } from './components/Step3Voice';
import { Step4CenterStage, Step4LeftPanel } from './components/Step4Animation';
import { StyleGalleryModal } from './components/StyleGalleryModal';
import {
  computeCumulativeCuts,
  createBlankProject,
  createStarterProject,
} from './data/presets';
import { BUILT_IN_STYLES } from './data/stylesCatalog';
import type {
  AiProvider,
  AppSettings,
  AuthSession,
  IdeaCandidate,
  Project,
  SceneVisualType,
  SendMethod,
  StyleDefinition,
  WorkflowStep,
} from './data/types';
import {
  buildAiProviderUrl,
  buildPromptForStep,
  callUniversalAiJson,
  generateLocalIdeas,
  generateLocalScenes,
  parseIdeasResponse,
  parseScenesResponse,
  parseSocialCopyResponse,
  type AiPromptPackage,
} from './engine/aiService';
import {
  deleteProjectFromDrive,
  listProjectsFromDrive,
  loadCachedSession,
  logoutFromBackend,
  refreshSessionStatus,
  saveProjectToDrive,
} from './engine/driveBackendService';
import { getDatabaseTimestamp, uid } from './utils/formatters';
import { parseSatsetProjectFile } from './utils/satsetImporter';

const STORAGE_PROJECTS_KEY = 'birumotion_projects_v1';
const STORAGE_STYLES_KEY = 'birumotion_custom_styles_v1';
const STORAGE_SETTINGS_KEY = 'birumotion_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_API_KEY || '',
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  driveBackendUrl: import.meta.env.VITE_DRIVE_BACKEND_URL || '',
  apiMode: 'gemini-native',
  apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  apiKey: import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_API_KEY || '',
  apiModel: 'gemini-2.5-flash',
  ttsModel: 'gemini-2.5-flash-preview-tts',
  aiProvider: 'claude',
  sendMethod: 'direct',
  replyAsTxt: false,
  guidedMode: false,
  globalLogoDataUrl: null,
  globalCtaNotes: 'Tutup dengan ajakan simpan video dan follow akun ini.',
};

const STEPS: { id: WorkflowStep; num: string; label: string; hint: string }[] = [
  {
    id: 1,
    num: '1',
    label: 'Ide',
    hint: 'Pilih sumber ide (topik, narasi sendiri, atau promosi produk), gaya video, dan ukuran layar.',
  },
  {
    id: 2,
    num: '2',
    label: 'Narasi',
    hint: 'Sunting kalimat per scene, arahan visual, kata yang ditebalkan di subtitle, serta gerakan kamera.',
  },
  {
    id: 3,
    num: '3',
    label: 'Suara',
    hint: 'Buat suara narator AI, rekam mikrofon langsung, atau unggah audio lalu geser batas potong tiap scene.',
  },
  {
    id: 4,
    num: '4',
    label: 'Animasi',
    hint: 'Tonton pratinjau langsung, atur 17 gaya subtitle, watermark, thumbnail hook, dan Export MP4.',
  },
];

function loadInitialProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback to starter on first visit only
  }
  return [createStarterProject()];
}

function loadInitialCustomStyles(): StyleDefinition[] {
  try {
    const raw = localStorage.getItem(STORAGE_STYLES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function cleanEnvOrInput(val: unknown): string {
  return String(val || '')
    .trim()
    .replace(/^['"`]+|['"`]+$/g, '')
    .trim();
}

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AppSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...saved,
        googleClientId:
          cleanEnvOrInput(DEFAULT_SETTINGS.googleClientId) || cleanEnvOrInput(saved.googleClientId),
        driveBackendUrl:
          cleanEnvOrInput(DEFAULT_SETTINGS.driveBackendUrl) || cleanEnvOrInput(saved.driveBackendUrl),
        geminiApiKey:
          cleanEnvOrInput(saved.geminiApiKey) || cleanEnvOrInput(DEFAULT_SETTINGS.geminiApiKey),
        apiKey:
          cleanEnvOrInput(saved.apiKey) || cleanEnvOrInput(DEFAULT_SETTINGS.apiKey),
      };
    }
  } catch {
    // ignore
  }
  return {
    ...DEFAULT_SETTINGS,
    googleClientId: cleanEnvOrInput(DEFAULT_SETTINGS.googleClientId),
    driveBackendUrl: cleanEnvOrInput(DEFAULT_SETTINGS.driveBackendUrl),
    geminiApiKey: cleanEnvOrInput(DEFAULT_SETTINGS.geminiApiKey),
    apiKey: cleanEnvOrInput(DEFAULT_SETTINGS.apiKey),
  };
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => loadInitialProjects()[0]?.id || '');
  const [customStyles, setCustomStyles] = useState<StyleDefinition[]>(loadInitialCustomStyles);
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1200 : true
  );
  const [styleGalleryOpen, setStyleGalleryOpen] = useState(false);
  const [customStyleOpen, setCustomStyleOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [activePromptPkg, setActivePromptPkg] = useState<AiPromptPackage | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [exportTriggerNonce, setExportTriggerNonce] = useState(0);

  // Restore cached 7-day login session immediately (opaque server token only, never raw Google JWT)
  const [session, setSession] = useState<AuthSession | null>(() => loadCachedSession());
  const [syncingDrive, setSyncingDrive] = useState(false);

  const allStyles = useMemo(() => [...BUILT_IN_STYLES, ...customStyles], [customStyles]);

  const activeProject: Project | null = useMemo(
    () => (projects.length > 0 ? projects.find((p) => p.id === activeProjectId) || projects[0] : null),
    [projects, activeProjectId]
  );

  const activeStyle = useMemo(
    () => allStyles.find((s) => s.id === activeProject?.styleId) || allStyles[0],
    [allStyles, activeProject?.styleId]
  );

  // Silently re-validate cached login session & sync Drive projects on app boot
  useEffect(() => {
    const cached = loadCachedSession();
    if (!cached) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await refreshSessionStatus(settings.driveBackendUrl, cached);
        if (cancelled) return;
        if (res.expired) {
          setSession(null);
          showToast('Sesi login telah berakhir. Silakan masuk ulang dengan akun Google.');
          return;
        }
        setSession(res.session);
        if (
          res.session.user.status === 'Approved' &&
          !res.session.isDemoMode &&
          settings.driveBackendUrl.trim()
        ) {
          handleSyncFromDrive(res.session);
        }
      } catch {
        // Offline / transient error: keep cached session active
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist to localStorage safely (if large base64 audio exceeds quota, store metadata+scenes cleanly)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
    } catch {
      try {
        const lightweight = projects.map((p) => ({
          ...p,
          audio: {
            ...p.audio,
            audioDataUrl:
              p.audio.audioDataUrl && p.audio.audioDataUrl.length > 400_000
                ? null
                : p.audio.audioDataUrl,
            bgmDataUrl:
              p.audio.bgmDataUrl && p.audio.bgmDataUrl.length > 400_000
                ? null
                : p.audio.bgmDataUrl,
          },
        }));
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(lightweight));
      } catch {
        // Storage quota still full — keep live state in memory
      }
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STYLES_KEY, JSON.stringify(customStyles));
    } catch {
      // ignore
    }
  }, [customStyles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const updateProject = (patch: Partial<Project>) => {
    if (!activeProject) return;
    const now = getDatabaseTimestamp();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id
          ? { ...p, ...patch, updatedAt: now, updatedTs: Date.now() }
          : p
      )
    );
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const setStep = (step: WorkflowStep) => {
    updateProject({ activeStep: step });
  };

  // Project Management Actions
  const handleCreateProject = () => {
    if (projects.length >= 20) {
      showToast('Batas 20 proyek lokal tercapai. Simpan proyek lama ke .satset.json lalu hapus jika perlu ruang.');
      return;
    }
    const created = createBlankProject(
      projects.length,
      settings.globalLogoDataUrl,
      settings.globalCtaNotes
    );
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    showToast('Proyek baru berhasil dibuat!');
  };

  const handleRenameProject = (id: string, newTitle: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, title: newTitle, updatedAt: getDatabaseTimestamp(), updatedTs: Date.now() } : p
      )
    );
  };

  const handleDuplicateProject = (id: string) => {
    if (projects.length >= 20) {
      showToast('Batas 20 proyek tercapai. Hapus proyek lama terlebih dahulu sebelum menduplikasi.');
      return;
    }
    const src = projects.find((p) => p.id === id);
    if (!src) return;
    const now = getDatabaseTimestamp();
    const dup: Project = {
      ...JSON.parse(JSON.stringify(src)),
      id: uid('proj'),
      driveFileId: undefined,
      title: `${src.title} (Salinan)`,
      createdAt: now,
      updatedAt: now,
      updatedTs: Date.now(),
    };
    setProjects((prev) => [dup, ...prev]);
    setActiveProjectId(dup.id);
    showToast('Proyek berhasil diduplikasi!');
  };

  const handleExportProjectJson = (project: Project) => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safe = (project.title || 'proyek').replace(/[^\w\-]+/g, '_');
    a.download = `${safe}.satset.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(`Cadangan "${safe}.satset.json" diunduh!`);
  };

  const handleImportProjectJson = async (file: File) => {
    if (projects.length >= 20) {
      showToast('Batas 20 proyek tercapai. Hapus proyek lama terlebih dahulu sebelum mengimpor.');
      return;
    }
    try {
      const text = await file.text();
      const result = parseSatsetProjectFile(text, file.name);
      const imported = result.project;

      // Measure real audio duration in browser if embedded voice exists
      if (imported.audio.audioDataUrl) {
        try {
          const probe = new Audio(imported.audio.audioDataUrl);
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            probe.addEventListener('loadedmetadata', done, { once: true });
            probe.addEventListener('error', done, { once: true });
            setTimeout(done, 2500);
          });
          if (Number.isFinite(probe.duration) && probe.duration > 0.5) {
            imported.audio.audioDuration = Number(probe.duration.toFixed(2));
          }
        } catch {
          // Keep duration derived from scene total
        }
      }

      setProjects((prev) => [imported, ...prev]);
      setActiveProjectId(imported.id);

      const extras: string[] = [];
      extras.push(`${imported.scenes.length} scene`);
      if (result.hasSceneCode) extras.push('animasi kode s.*');
      if (result.hasEmbeddedVoice) extras.push('audio narator');
      const formatLabel = result.sourceFormat === 'satset-v1' ? 'Satset v1' : 'BiruMotion';
      showToast(`Proyek "${imported.title}" (${formatLabel}: ${extras.join(', ')}) berhasil diimpor!`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      showToast(
        detail
          ? `Gagal mengimpor file: ${detail}`
          : 'Gagal mengimpor file. Pastikan format file adalah .satset.json yang valid.'
      );
    }
  };

  const handleDeleteProject = async (id: string) => {
    const target = projects.find((p) => p.id === id);
    const remaining = projects.filter((p) => p.id !== id);
    const nextActiveId =
      remaining.length === 0
        ? ''
        : id === activeProjectId
        ? remaining[0].id
        : activeProjectId;

    setProjects(remaining);
    setActiveProjectId(nextActiveId);

    // Explicitly flush localStorage immediately so refresh never resurrects deleted project
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(remaining));
    } catch {
      // handled by persist effect
    }

    const titleLabel = target?.title ? `"${target.title}"` : 'Proyek';
    if (session && !session.isDemoMode && settings.driveBackendUrl.trim()) {
      const res = await deleteProjectFromDrive(settings.driveBackendUrl, session, id);
      if (res.ok) {
        showToast(`${titleLabel} berhasil dihapus dari Google Drive & browser!`);
      } else {
        showToast(`${titleLabel} dihapus di browser, namun gagal di Drive: ${res.message}`);
      }
      return;
    }

    showToast(`${titleLabel} berhasil dihapus!`);
  };

  // Google Auth & Google Drive Cloud Project Sync Handlers
  const handleSyncFromDrive = async (activeSess?: AuthSession) => {
    const s = activeSess || session;
    if (!s || s.isDemoMode || !settings.driveBackendUrl.trim()) return;
    setSyncingDrive(true);
    try {
      const res = await listProjectsFromDrive(settings.driveBackendUrl, s);
      if (res.ok && res.projects.length > 0) {
        setProjects(res.projects);
        setActiveProjectId(res.projects[0].id);
        showToast(`${res.projects.length} proyek berhasil dimuat dari Google Drive!`);
      } else if (res.ok) {
        showToast('Terhubung ke Google Drive. Belum ada proyek tersimpan di Drive.');
      }
    } finally {
      setSyncingDrive(false);
    }
  };

  const handleSaveActiveToDrive = async () => {
    if (!session || !activeProject) return;
    if (session.isDemoMode || !settings.driveBackendUrl.trim()) {
      setSettingsOpen(true);
      showToast('Isi URL Web App Google Drive Backend di tab "Login Google & Drive" agar proyek tersimpan ke Drive.');
      return;
    }
    setSyncingDrive(true);
    try {
      const res = await saveProjectToDrive(settings.driveBackendUrl, session, activeProject);
      if (res.ok && res.driveFileId) {
        updateProject({ driveFileId: res.driveFileId, ownerEmail: session.user.email });
      }
      showToast(res.message);
    } finally {
      setSyncingDrive(false);
    }
  };

  const handleAuthenticated = (nextSession: AuthSession, message: string) => {
    setSession(nextSession);
    showToast(message);
    if (nextSession.user.status === 'Approved' && !nextSession.isDemoMode && settings.driveBackendUrl.trim()) {
      handleSyncFromDrive(nextSession);
    }
  };

  const handleLogout = () => {
    try {
      window.google?.accounts?.id?.disableAutoSelect();
    } catch {
      // ignore if GIS not loaded
    }
    logoutFromBackend(settings.driveBackendUrl, session).catch(() => {});
    setSession(null);
    setAdminPanelOpen(false);
    showToast('Anda telah keluar dari akun Google.');
  };

  // AI Orchestration (Direct Universal API OR Local Demo Fallback)
  const getTargetStepForAi = (): AiPromptPackage['targetStep'] => {
    if (!activeProject) return 'ideas';
    if (activeProject.activeStep === 1 && activeProject.startMode === 'topic') return 'ideas';
    if (activeProject.activeStep === 4) return 'animation';
    return 'script';
  };

  const handleGenerateStep1 = async () => {
    if (!activeProject) return;
    setIsGenerating(true);
    try {
      const targetStep = activeProject.startMode === 'topic' ? 'ideas' : 'script';
      const pkg = buildPromptForStep(activeProject, targetStep);
      const validKey = (settings.geminiApiKey || settings.apiKey || '').trim();
      const canCallGemini = validKey.startsWith('AIza');

      if (canCallGemini) {
        try {
          const raw = await callUniversalAiJson(
            {
              ...settings,
              apiMode: 'gemini-native',
              apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
              apiKey: validKey,
              apiModel: 'gemini-2.5-flash',
            },
            pkg.promptText
          );
          if (targetStep === 'ideas') {
            const ideas = parseIdeasResponse(raw);
            updateProject({ ideas, selectedIdeaId: ideas[0]?.id || null });
            showToast(`${ideas.length} pilihan ide berhasil dibuat oleh AI!`);
          } else {
            const scenes = parseScenesResponse(raw);
            updateProject({
              scenes,
              activeStep: 2,
              audio: { ...activeProject.audio, sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)) },
            });
            showToast(`Naskah ${scenes.length} scene berhasil disusun oleh AI!`);
          }
          return;
        } catch {
          // Graceful fallback to local generator so invalid/expired key never deadlocks the user!
        }
      }

      if (targetStep === 'ideas') {
        const count = activeProject.customSceneCount || Math.max(5, Math.round(activeProject.targetDurationSec / 4.5));
        const ideas = generateLocalIdeas(activeProject.topicInput || activeProject.title, count);
        updateProject({ ideas, selectedIdeaId: ideas[0]?.id || null });
        showToast(
          validKey && !canCallGemini
            ? `${ideas.length} ide dibuat (Mode Demo — periksa Gemini API Key di Pengaturan).`
            : `${ideas.length} pilihan ide dibuat! Klik salah satu ide untuk langsung jadi naskah.`
        );
      } else {
        const scenes = generateLocalScenes(activeProject);
        updateProject({
          scenes,
          activeStep: 2,
          audio: { ...activeProject.audio, sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)) },
        });
        showToast(`Naskah ${scenes.length} scene siap di Langkah 2!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghubungi endpoint AI.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectIdea = async (idea: IdeaCandidate) => {
    if (!activeProject) return;
    const isDefaultTitle =
      !activeProject.title.trim() || /^Proyek Animasi #\d+$/i.test(activeProject.title.trim());
    const nextTitle = isDefaultTitle ? idea.title : activeProject.title;
    const shortHeadline = (isDefaultTitle ? idea.title : activeProject.title)
      .slice(0, 42)
      .toUpperCase();
    const cleanTopic = activeProject.topicInput.trim() || idea.title;

    updateProject({
      selectedIdeaId: idea.id,
      title: nextTitle,
      thumbnail: { ...activeProject.thumbnail, headlineOverride: shortHeadline },
    });

    setIsGenerating(true);
    try {
      const tempProj: Project = {
        ...activeProject,
        title: nextTitle,
        topicInput: cleanTopic,
      };
      let scenes = generateLocalScenes(tempProj);
      const validKey = (settings.geminiApiKey || settings.apiKey || '').trim();
      if (validKey.startsWith('AIza')) {
        try {
          const pkg = buildPromptForStep(
            { ...tempProj, topicInput: `${idea.title}. Hook: ${idea.hook}` },
            'script'
          );
          const raw = await callUniversalAiJson(
            {
              ...settings,
              apiMode: 'gemini-native',
              apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
              apiKey: validKey,
              apiModel: 'gemini-2.5-flash',
            },
            pkg.promptText
          );
          scenes = parseScenesResponse(raw);
        } catch {
          // Keep clean local scenes fallback
        }
      }
      updateProject({
        selectedIdeaId: idea.id,
        title: nextTitle,
        scenes,
        activeStep: 2,
        thumbnail: { ...activeProject.thumbnail, headlineOverride: shortHeadline },
        audio: { ...activeProject.audio, sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)) },
      });
      showToast(`Ide "${idea.title}" dijadikan ${scenes.length} scene naskah!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyusun scene dari ide.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateStep2 = async () => {
    if (!activeProject) return;
    setIsGenerating(true);
    try {
      let scenes = generateLocalScenes(activeProject);
      if (settings.apiKey.trim()) {
        const pkg = buildPromptForStep(activeProject, 'script');
        const raw = await callUniversalAiJson(settings, pkg.promptText);
        scenes = parseScenesResponse(raw);
      }
      updateProject({
        scenes,
        audio: { ...activeProject.audio, sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)) },
      });
      showToast(`Naskah diperbarui menjadi ${scenes.length} scene!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat ulang naskah.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateBatch = (startIdx: number, endIdx: number) => {
    if (!activeProject) return;
    const visuals: SceneVisualType[] = [
      'kinetic-hero',
      'stat-chart',
      'ui-card',
      'checklist',
      'comparison',
      'icon-spotlight',
      'character-story',
      'quote-card',
    ];
    const cams = ['zoom-in', 'pan-right', 'zoom-out', 'tilt-up', 'pan-left', 'handheld'] as const;
    const updated = activeProject.scenes.map((sc, i) => {
      if (i < startIdx || i > endIdx) return sc;
      const nextVis = visuals[(visuals.indexOf(sc.visualType) + 1 + i) % visuals.length];
      return {
        ...sc,
        visualType: sc.photoId ? 'photo-showcase' : nextVis,
        camera: cams[(i + Math.floor(Math.random() * 5)) % cams.length],
        animated: true,
      };
    });
    updateProject({ scenes: updated });
    showToast(`Variasi animasi Scene ${startIdx + 1}–${endIdx + 1} diperbarui!`);
  };

  const handleRegenerateSocial = async () => {
    if (!activeProject) return;
    try {
      if (settings.apiKey.trim()) {
        const pkg = buildPromptForStep(activeProject, 'social');
        const raw = await callUniversalAiJson(settings, pkg.promptText);
        const socialCopy = parseSocialCopyResponse(raw);
        updateProject({ socialCopy });
        showToast('Caption & hashtag 5 platform berhasil diperbarui oleh AI!');
        return;
      }
      const hook = activeProject.scenes[0]?.narration || activeProject.title;
      updateProject({
        socialCopy: {
          tiktok: {
            caption: `${hook} Tonton sampai akhir & simpan videonya supaya bisa langsung kamu praktikkan hari ini!`,
            hashtags: '#birumotion #edukasi #tips #fyp #kontenkreator',
          },
          instagram: {
            caption: `${activeProject.title} — ${hook}\n\nBagikan ke teman yang butuh pengingat ini ya!`,
            hashtags: '#reelsindonesia #edukasi #produktivitas #birumotion',
          },
          shorts: {
            caption: `${activeProject.title} — ringkas, padat, langsung praktik!`,
            hashtags: '#shorts #edukasi #tips #birumotion',
          },
          youtube: {
            caption: `${activeProject.title}\n\n${activeProject.scenes.map((s) => s.narration).join(' ')}`,
            hashtags: '#youtube #animasi #edukasi #birumotion',
          },
          facebook: {
            caption: `${activeProject.title}\n\n${hook} Semoga bermanfaat untuk aktivitasmu hari ini.`,
            hashtags: '#inspirasi #edukasi #birumotion',
          },
        },
      });
      showToast('Caption & hashtag diperbarui otomatis!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui deskripsi.');
    }
  };

  // Zero-Cost BYO-AI Dispatch Helpers
  const handleCopyPrompt = async (overrideTarget?: AiPromptPackage['targetStep']) => {
    if (!activeProject) return;
    const pkg = buildPromptForStep(activeProject, overrideTarget || getTargetStepForAi());
    await navigator.clipboard.writeText(pkg.promptText);
    showToast('Prompt siap tempel disalin ke clipboard!');
  };

  const handleSendToExternalAi = async (provider: AiProvider, method: SendMethod) => {
    if (!activeProject) return;
    const pkg = buildPromptForStep(activeProject, getTargetStepForAi());
    await navigator.clipboard.writeText(pkg.promptText).catch(() => {});

    if (method === 'md') {
      const blob = new Blob([pkg.promptText], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `birumotion-${pkg.targetStep}.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast('File prompt .md diunduh! Unggah ke AI pilihanmu lalu klik Tempel jawaban.');
      return;
    }

    const url = buildAiProviderUrl(provider, pkg.promptText);
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(`Membuka ${provider.toUpperCase()} (prompt juga sudah disalin otomatis).`);
  };

  const handleOpenPasteModal = (overrideTarget?: AiPromptPackage['targetStep']) => {
    if (!activeProject) return;
    setActivePromptPkg(buildPromptForStep(activeProject, overrideTarget || getTargetStepForAi()));
    setPasteModalOpen(true);
  };

  const handleApplyPastedAi = (rawText: string) => {
    if (!activeProject) return;
    try {
      const target = activePromptPkg?.targetStep || getTargetStepForAi();
      if (target === 'ideas') {
        const ideas = parseIdeasResponse(rawText);
        updateProject({ ideas, selectedIdeaId: ideas[0]?.id || null });
        showToast(`${ideas.length} ide berhasil diterapkan dari jawaban AI!`);
      } else if (target === 'social') {
        const socialCopy = parseSocialCopyResponse(rawText);
        updateProject({ socialCopy });
        showToast('Caption & hashtag berhasil diterapkan!');
      } else {
        const scenes = parseScenesResponse(rawText);
        updateProject({
          scenes,
          activeStep: activeProject.activeStep === 1 ? 2 : activeProject.activeStep,
          audio: { ...activeProject.audio, sceneCuts: computeCumulativeCuts(scenes.map((s) => s.duration)) },
        });
        showToast(`${scenes.length} scene berhasil diterapkan ke proyek!`);
      }
      setPasteModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Format jawaban AI belum dapat dibaca.');
    }
  };

  const activeStepMeta = STEPS.find((s) => s.id === (activeProject?.activeStep || 1)) || STEPS[0];

  const isStepDone = (stepId: WorkflowStep) => {
    if (!activeProject) return false;
    if (stepId === 1) return Boolean(activeProject.topicInput || activeProject.rawNarrative || activeProject.scenes.length > 0);
    if (stepId === 2) return activeProject.scenes.length > 0;
    if (stepId === 3) return activeProject.audio.synced;
    return activeProject.scenes.length > 0 && activeProject.scenes.every((s) => s.animated);
  };

  // Enforce Sign In With Google + Admin Approval Gate before entering Studio
  if (!session || session.user.status !== 'Approved') {
    return (
      <>
        <AuthGate
          settings={settings}
          session={session}
          onAuthenticated={handleAuthenticated}
          onLogout={handleLogout}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-xl border border-blue-500/40 flex items-center gap-2 max-w-[90vw]"
          >
            <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        )}
      </>
    );
  }

  const driveConnected = Boolean(settings.driveBackendUrl.trim()) && !session.isDemoMode;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#eef4fc] text-slate-900">
      {/* Global Top Studio Header */}
      <Header
        project={activeProject}
        settings={settings}
        session={session}
        drawerOpen={drawerOpen}
        syncingDrive={syncingDrive}
        onChangeTitle={(title) => updateProject({ title })}
        onToggleGuided={() => updateSettings({ guidedMode: !settings.guidedMode })}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAdminPanel={() => setAdminPanelOpen(true)}
        onSaveToDrive={handleSaveActiveToDrive}
        onLogout={handleLogout}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
        onQuickExport={() => {
          setStep(4);
          setExportTriggerNonce((n) => n + 1);
        }}
      />

      {/* 3-Column Studio Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!activeProject ? (
          <main className="flex-1 min-w-0 flex items-center justify-center p-6 studio-dot-grid">
            <div className="max-w-md w-full bg-white border border-blue-100 rounded-3xl shadow-xl shadow-blue-900/5 p-7 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FolderPlus className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900">Belum Ada Proyek (0/20)</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Semua proyek telah dihapus. Buat proyek baru untuk mulai merancang video motion graphics atau muat proyek contoh.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
                <button
                  type="button"
                  onClick={handleCreateProject}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm shadow-blue-600/25 transition-colors"
                >
                  <FolderPlus className="w-4 h-4" /> Tambah Proyek Baru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const demo = createStarterProject();
                    setProjects([demo]);
                    setActiveProjectId(demo.id);
                    showToast('Proyek contoh dimuat!');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold transition-colors"
                >
                  <Sparkles className="w-4 h-4" /> Muat Proyek Contoh
                </button>
              </div>
            </div>
          </main>
        ) : (
          <>
        {/* LEFT SIDEBAR: 4-Step Horizontal Stepper + Step Inspector */}
        <aside className="w-[330px] lg:w-[350px] shrink-0 bg-white border-r border-blue-100 flex flex-col h-full overflow-hidden">
          {/* 4-Step Horizontal Stepper */}
          <nav
            aria-label="Alur pembuatan video"
            className="p-2.5 border-b border-blue-100 bg-blue-50/40 grid grid-cols-4 gap-1 shrink-0"
          >
            {STEPS.map((st) => {
              const active = activeProject.activeStep === st.id;
              const done = isStepDone(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStep(st.id)}
                  className={`py-2 px-1 rounded-xl text-center transition-all flex flex-col items-center gap-1 border ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/25'
                      : 'bg-white text-slate-600 border-slate-200/80 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                      active
                        ? 'bg-white text-blue-700'
                        : done
                        ? 'bg-sky-100 text-sky-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {done && !active ? <Check className="w-3 h-3" /> : st.num}
                  </span>
                  <span className="text-[11px] font-bold leading-none">{st.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Guided Tour Contextual Banner */}
          {settings.guidedMode && (
            <div className="px-3 py-2 bg-sky-50 border-b border-sky-200 text-[11px] text-sky-900 flex items-start gap-2 shrink-0">
              <Info className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
              <span>
                <strong>Langkah {activeStepMeta.num} ({activeStepMeta.label}):</strong> {activeStepMeta.hint}
              </span>
            </div>
          )}

          {/* Active Step Left Controls */}
          {activeProject.activeStep === 1 && (
            <Step1LeftPanel
              project={activeProject}
              settings={settings}
              activeStyle={activeStyle}
              isGenerating={isGenerating}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onOpenStyleGallery={() => setStyleGalleryOpen(true)}
              onGenerateAuto={handleGenerateStep1}
              onSelectIdea={handleSelectIdea}
              onSendToExternalAi={handleSendToExternalAi}
              onCopyPrompt={() => handleCopyPrompt()}
              onOpenPasteModal={() => handleOpenPasteModal()}
              onGoNextStep={() => setStep(2)}
            />
          )}

          {activeProject.activeStep === 2 && (
            <Step2LeftPanel
              project={activeProject}
              settings={settings}
              isGenerating={isGenerating}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onGenerateAuto={handleGenerateStep2}
              onSendToExternalAi={handleSendToExternalAi}
              onCopyPrompt={() => handleCopyPrompt('script')}
              onOpenPasteModal={() => handleOpenPasteModal('script')}
              onGoPrevStep={() => setStep(1)}
              onGoNextStep={() => setStep(3)}
              onNotify={showToast}
            />
          )}

          {activeProject.activeStep === 3 && (
            <Step3LeftPanel
              project={activeProject}
              settings={settings}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onGoNextStep={() => setStep(4)}
              onNotify={showToast}
            />
          )}

          {activeProject.activeStep === 4 && (
            <Step4LeftPanel
              project={activeProject}
              settings={settings}
              activeStyle={activeStyle}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onOpenStyleGallery={() => setStyleGalleryOpen(true)}
              onRegenerateBatch={handleRegenerateBatch}
              onRegenerateSocial={handleRegenerateSocial}
              onOpenPasteModal={() => handleOpenPasteModal('animation')}
              onCopyPrompt={() => handleCopyPrompt('animation')}
              onNotify={showToast}
            />
          )}
        </aside>

        {/* CENTER WORKSPACE (Blueprint Dot-Grid Canvas Stage) */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden studio-dot-grid">
          {activeProject.activeStep === 1 && (
            <Step1CenterStage
              project={activeProject}
              settings={settings}
              activeStyle={activeStyle}
              isGenerating={isGenerating}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onOpenStyleGallery={() => setStyleGalleryOpen(true)}
              onGenerateAuto={handleGenerateStep1}
              onSelectIdea={handleSelectIdea}
              onSendToExternalAi={handleSendToExternalAi}
              onCopyPrompt={() => handleCopyPrompt()}
              onOpenPasteModal={() => handleOpenPasteModal()}
              onGoNextStep={() => setStep(2)}
            />
          )}

          {activeProject.activeStep === 2 && (
            <Step2CenterStage
              project={activeProject}
              settings={settings}
              isGenerating={isGenerating}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onGenerateAuto={handleGenerateStep2}
              onSendToExternalAi={handleSendToExternalAi}
              onCopyPrompt={() => handleCopyPrompt('script')}
              onOpenPasteModal={() => handleOpenPasteModal('script')}
              onGoPrevStep={() => setStep(1)}
              onGoNextStep={() => setStep(3)}
              onNotify={showToast}
            />
          )}

          {activeProject.activeStep === 3 && (
            <Step3CenterStage
              project={activeProject}
              settings={settings}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onGoNextStep={() => setStep(4)}
              onNotify={showToast}
            />
          )}

          {activeProject.activeStep === 4 && (
            <Step4CenterStage
              project={activeProject}
              settings={settings}
              activeStyle={activeStyle}
              onUpdateProject={updateProject}
              onUpdateSettings={updateSettings}
              onOpenStyleGallery={() => setStyleGalleryOpen(true)}
              onRegenerateBatch={handleRegenerateBatch}
              onRegenerateSocial={handleRegenerateSocial}
              onOpenPasteModal={() => handleOpenPasteModal('animation')}
              onCopyPrompt={() => handleCopyPrompt('animation')}
              onNotify={showToast}
              exportTriggerNonce={exportTriggerNonce}
            />
          )}
        </main>
          </>
        )}

        {/* RIGHT SIDEBAR: Projects Drawer */}
        {drawerOpen && (
          <ProjectsDrawer
            projects={projects}
            activeProjectId={activeProject?.id || ''}
            styles={allStyles}
            driveConnected={driveConnected}
            syncingDrive={syncingDrive}
            onSyncFromDrive={() => handleSyncFromDrive()}
            onSelectProject={(id) => setActiveProjectId(id)}
            onCreateProject={handleCreateProject}
            onRenameProject={handleRenameProject}
            onDuplicateProject={handleDuplicateProject}
            onExportProjectJson={handleExportProjectJson}
            onImportProjectJson={handleImportProjectJson}
            onDeleteProject={handleDeleteProject}
          />
        )}
      </div>

      {/* Native <dialog> Modals */}
      <StyleGalleryModal
        open={styleGalleryOpen}
        styles={allStyles}
        selectedStyleId={activeProject?.styleId || allStyles[0].id}
        onSelectStyle={(styleId) => {
          updateProject({ styleId });
          showToast('Gaya video diperbarui!');
        }}
        onOpenCustomBuilder={() => setCustomStyleOpen(true)}
        onClose={() => setStyleGalleryOpen(false)}
      />

      <CustomStyleModal
        open={customStyleOpen}
        settings={settings}
        onSaveStyle={(style) => {
          setCustomStyles((prev) => [style, ...prev]);
          updateProject({ styleId: style.id });
          showToast(`Gaya kustom "${style.name}" disimpan & langsung diterapkan!`);
        }}
        onClose={() => setCustomStyleOpen(false)}
        onNotify={showToast}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        isAdmin={session.user.role === 'Admin'}
        onUpdateSettings={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />

      {session.user.role === 'Admin' && (
        <AdminUsersModal
          open={adminPanelOpen}
          settings={settings}
          session={session}
          onPendingCountChange={(count) =>
            setSession((prev) => (prev ? { ...prev, pendingCount: count } : prev))
          }
          onNotify={showToast}
          onClose={() => setAdminPanelOpen(false)}
        />
      )}

      <AiPasteModal
        open={pasteModalOpen}
        promptPkg={activePromptPkg}
        onApplyResponse={handleApplyPastedAi}
        onClose={() => setPasteModalOpen(false)}
        onNotify={showToast}
      />

      {/* Crisp Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-xl border border-blue-500/40 flex items-center gap-2 max-w-[90vw]"
        >
          <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
