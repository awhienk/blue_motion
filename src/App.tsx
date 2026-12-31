import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  FolderOpen,
  FolderPlus,
  Info,
  LayoutTemplate,
  MonitorPlay,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AdminUsersModal } from './components/AdminUsersModal';
import { AiPasteModal } from './components/AiPasteModal';
import { AuthGate } from './components/AuthGate';
import { CustomStyleModal } from './components/CustomStyleModal';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { ProjectsDrawer } from './components/ProjectsDrawer';
import { SettingsModal } from './components/SettingsModal';
import { Step1CenterStage, Step1LeftPanel } from './components/Step1Idea';
import { Step2CenterStage, Step2LeftPanel } from './components/Step2Script';
import { Step3CenterStage, Step3LeftPanel } from './components/Step3Voice';
import { Step4CenterStage, Step4LeftPanel } from './components/Step4Animation';
import { StyleGalleryModal } from './components/StyleGalleryModal';
import { TemplateGalleryModal } from './components/TemplateGalleryModal';
import {
  instantiateCommercialTemplate,
  type CommercialTemplateDefinition,
} from './data/commercialTemplates';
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
  BrandKitItem,
  IdeaCandidate,
  Project,
  SceneVisualType,
  SendMethod,
  StyleDefinition,
  UserPlan,
  WorkflowStep,
} from './data/types';
import {
  buildAiProviderUrl,
  buildPromptForStep,
  callManagedOrDirectAiJson,
  generateLocalIdeas,
  generateLocalScenes,
  generateProceduralSceneCode,
  parseAnimationResponse,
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
  registerLocalTrialSession,
  saveProjectToDrive,
  upgradeLocalSessionPlan,
} from './engine/driveBackendService';
import {
  loadAllProjectsFromStorage,
  saveAllProjectsToStorage,
} from './engine/projectStorage';
import { getDatabaseTimestamp, uid } from './utils/formatters';
import { parseSatsetProjectFile } from './utils/satsetImporter';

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
  brandKits: [],
  checkoutCreatorUrl: '',
  checkoutAgencyUrl: '',
  supportWhatsapp: '',
};

const STEPS: { id: WorkflowStep; num: string; label: string; hint: string }[] = [
  {
    id: 1,
    num: '1',
    label: 'Ide',
    hint: 'Pilih template komersial atau sumber ide (topik, narasi, promosi), gaya video, dan rasio aspek.',
  },
  {
    id: 2,
    num: '2',
    label: 'Narasi',
    hint: 'Sunting kalimat per scene, arahan visual, kata sorot subtitle, tipe visual, serta gerakan kamera.',
  },
  {
    id: 3,
    num: '3',
    label: 'Suara',
    hint: 'Buat suara narator AI, rekam mikrofon, atau unggah audio dengan sinkronisasi kata otomatis.',
  },
  {
    id: 4,
    num: '4',
    label: 'Animasi',
    hint: 'Pratinjau 60fps, pilih BGM bawaan + auto-ducking, Safe-Zone, thumbnail hook, dan Export MP4.',
  },
];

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
        brandKits: Array.isArray(saved.brandKits) ? saved.brandKits : [],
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

type MobileTab = 'steps' | 'preview' | 'projects';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [storageReady, setStorageReady] = useState(false);

  const [customStyles, setCustomStyles] = useState<StyleDefinition[]>(loadInitialCustomStyles);
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1200 : true
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('steps');
  const [styleGalleryOpen, setStyleGalleryOpen] = useState(false);
  const [templateGalleryOpen, setTemplateGalleryOpen] = useState(false);
  const [customStyleOpen, setCustomStyleOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [activePromptPkg, setActivePromptPkg] = useState<AiPromptPackage | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [exportTriggerNonce, setExportTriggerNonce] = useState(0);

  const [session, setSession] = useState<AuthSession | null>(() => loadCachedSession());
  const [showAuthGate, setShowAuthGate] = useState(false);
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

  const isAdmin = session?.user.role === 'Admin';
  const userPlan: UserPlan = isAdmin ? 'Agency' : session?.user.plan || 'Trial';
  const maxProjects = userPlan === 'Agency' ? 999 : userPlan === 'Creator' ? 50 : 3;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const handleSyncFromDrive = useCallback(
    async (activeSess?: AuthSession) => {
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
    },
    [session, settings.driveBackendUrl, showToast]
  );

  // Boot projects asynchronously from IndexedDB (migrating legacy localStorage seamlessly)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await loadAllProjectsFromStorage();
      if (cancelled) return;
      setProjects(loaded);
      setActiveProjectId((prev) => prev || loaded[0]?.id || '');
      setStorageReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-validate cached session & sync Drive projects on app boot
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
          showToast('Sesi login telah berakhir. Silakan masuk ulang.');
          return;
        }
        setSession(res.session);
        if (
          res.session.user.status === 'Approved' &&
          !res.session.isDemoMode &&
          settings.driveBackendUrl.trim()
        ) {
          await handleSyncFromDrive(res.session);
        }
      } catch {
        // Keep cached session active offline
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist full projects payload (including audio/BGM/images) to IndexedDB
  useEffect(() => {
    if (!storageReady) return;
    saveAllProjectsToStorage(projects).catch(() => {});
  }, [projects, storageReady]);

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

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const openUpgradeModal = (reason?: string) => {
    setUpgradeReason(reason || null);
    setUpgradeModalOpen(true);
  };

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

  const checkCanAddProject = (): boolean => {
    if (projects.length >= maxProjects) {
      openUpgradeModal(
        `Paket ${userPlan} dibatasi maksimal ${maxProjects} proyek aktif. Upgrade ke Creator (50 proyek) atau Agency (tanpa batas) untuk menambah proyek baru.`
      );
      return false;
    }
    return true;
  };

  // Start Instant Free Trial from LandingPage or AuthGate
  const handleStartTrial = (initialTemplate?: CommercialTemplateDefinition) => {
    const trialSession = registerLocalTrialSession();
    setSession(trialSession);
    setShowAuthGate(false);

    if (initialTemplate) {
      const instantiated = instantiateCommercialTemplate(
        initialTemplate,
        settings.globalLogoDataUrl
      );
      setProjects((prev) => {
        const next = [instantiated, ...prev.slice(0, 2)];
        saveAllProjectsToStorage(next).catch(() => {});
        return next;
      });
      setActiveProjectId(instantiated.id);
      setMobileTab('preview');
      showToast(`Template "${initialTemplate.name}" siap diedit di Studio!`);
    } else {
      showToast('Mode Free Trial aktif! Semua 9 template & 106+ gaya siap dicoba.');
    }
  };

  const handleApplyTemplate = (tpl: CommercialTemplateDefinition) => {
    if (!checkCanAddProject()) return;
    const created = instantiateCommercialTemplate(tpl, settings.globalLogoDataUrl);
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setMobileTab('preview');
    showToast(`Template "${tpl.name}" berhasil diterapkan!`);
  };

  const handleApplyBrandKit = (kit: BrandKitItem) => {
    if (!activeProject) return;
    updateProject({
      brandColor: {
        enabled: true,
        presetId: 'custom',
        primary: kit.primary,
        secondary: kit.secondary,
        accent: kit.accent,
      },
      subtitle: {
        ...activeProject.subtitle,
        font: kit.font || activeProject.subtitle.font,
      },
      watermark: {
        ...activeProject.watermark,
        textEnabled: Boolean(kit.watermarkText),
        text: kit.watermarkText || activeProject.watermark.text,
        logoDataUrl: kit.logoDataUrl ?? activeProject.watermark.logoDataUrl,
      },
      ctaNotes: kit.ctaNotes || activeProject.ctaNotes,
    });
    showToast(`Brand Kit "${kit.name}" diterapkan ke proyek aktif!`);
  };

  // Project Management Actions
  const handleCreateProject = () => {
    if (!checkCanAddProject()) return;
    const created = createBlankProject(
      projects.length,
      settings.globalLogoDataUrl,
      settings.globalCtaNotes
    );
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setMobileTab('steps');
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
    if (!checkCanAddProject()) return;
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
    const safe = (project.title || 'proyek').replace(/[^\w-]+/g, '_');
    a.download = `${safe}.birumotion.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(`Cadangan "${safe}.birumotion.json" diunduh!`);
  };

  const handleImportProjectJson = async (file: File) => {
    if (!checkCanAddProject()) return;
    try {
      const text = await file.text();
      const result = parseSatsetProjectFile(text, file.name);
      const imported = result.project;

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
          // Keep duration from scene totals
        }
      }

      setProjects((prev) => [imported, ...prev]);
      setActiveProjectId(imported.id);
      setMobileTab('preview');

      const extras: string[] = [`${imported.scenes.length} scene`];
      if (result.hasSceneCode) extras.push('animasi kode s.*');
      if (result.hasEmbeddedVoice) extras.push('audio narator');
      const formatLabel = result.sourceFormat === 'satset-v1' ? 'Format Lama v1' : 'BiruMotion';
      showToast(`Proyek "${imported.title}" (${formatLabel}: ${extras.join(', ')}) berhasil diimpor!`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      showToast(
        detail
          ? `Gagal mengimpor file: ${detail}`
          : 'Gagal mengimpor file. Pastikan format file adalah .birumotion.json / .json yang valid.'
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
    await saveAllProjectsToStorage(remaining).catch(() => {});

    const titleLabel = target?.title ? `"${target.title}"` : 'Proyek';
    if (session && !session.isDemoMode && settings.driveBackendUrl.trim()) {
      const res = await deleteProjectFromDrive(settings.driveBackendUrl, session, id);
      if (res.ok) {
        showToast(`${titleLabel} berhasil dihapus dari Google Drive & IndexedDB!`);
      } else {
        showToast(`${titleLabel} dihapus lokal, namun gagal di Drive: ${res.message}`);
      }
      return;
    }

    showToast(`${titleLabel} berhasil dihapus!`);
  };

  const handleSaveActiveToDrive = async () => {
    if (!session || !activeProject) return;
    if (session.isDemoMode || !settings.driveBackendUrl.trim()) {
      setSettingsOpen(true);
      showToast('Isi URL Web App Google Drive Backend di tab Pengaturan agar proyek tersimpan ke Drive.');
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
    setShowAuthGate(false);
    showToast(message);
    if (nextSession.user.status === 'Approved' && !nextSession.isDemoMode && settings.driveBackendUrl.trim()) {
      handleSyncFromDrive(nextSession);
    }
  };

  const handleLogout = () => {
    try {
      window.google?.accounts?.id?.disableAutoSelect();
    } catch {
      // ignore
    }
    logoutFromBackend(settings.driveBackendUrl, session).catch(() => {});
    setSession(null);
    setShowAuthGate(false);
    setAdminPanelOpen(false);
    showToast('Anda telah keluar dari akun.');
  };

  // AI Orchestration (BYO Key → Vercel /api/ai Proxy → Apps Script Proxy → Local Procedural Fallback)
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

      try {
        const raw = await callManagedOrDirectAiJson(settings, pkg.promptText, session?.idToken);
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
        // Fallback smoothly to local generator
      }

      if (targetStep === 'ideas') {
        const count = activeProject.customSceneCount || Math.max(5, Math.round(activeProject.targetDurationSec / 4.5));
        const ideas = generateLocalIdeas(activeProject.topicInput || activeProject.title, count);
        updateProject({ ideas, selectedIdeaId: ideas[0]?.id || null });
        showToast(`${ideas.length} pilihan ide dibuat! Klik salah satu ide untuk langsung jadi naskah.`);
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
      try {
        const pkg = buildPromptForStep(
          { ...tempProj, topicInput: `${idea.title}. Hook: ${idea.hook}` },
          'script'
        );
        const raw = await callManagedOrDirectAiJson(settings, pkg.promptText, session?.idToken);
        scenes = parseScenesResponse(raw);
      } catch {
        // Keep clean local scenes fallback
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
      try {
        const pkg = buildPromptForStep(activeProject, 'script');
        const raw = await callManagedOrDirectAiJson(settings, pkg.promptText, session?.idToken);
        scenes = parseScenesResponse(raw);
      } catch {
        // Fallback smoothly to local scenes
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

  const handleRegenerateBatch = async (startIdx: number, endIdx: number) => {
    if (!activeProject || activeProject.scenes.length === 0) return;
    const safeStart = Math.max(0, startIdx);
    const safeEnd = Math.min(activeProject.scenes.length - 1, endIdx);
    setIsGenerating(true);

    try {
      // 1) Try AI-authored s.* v2 choreography first
      const targetSlice = activeProject.scenes.slice(safeStart, safeEnd + 1);
      try {
        const pkg = buildPromptForStep(
          { ...activeProject, scenes: targetSlice },
          'animation',
          { activeStyle }
        );
        const raw = await callManagedOrDirectAiJson(settings, pkg.promptText, session?.idToken);
        const parsedSlice = parseAnimationResponse(raw, targetSlice);
        const nextScenes = activeProject.scenes.map((sc, i) =>
          i >= safeStart && i <= safeEnd ? parsedSlice[i - safeStart] || sc : sc
        );
        updateProject({ scenes: nextScenes });
        showToast(`Koreografi AI s.* Scene ${safeStart + 1}–${safeEnd + 1} berhasil diracik!`);
        return;
      } catch {
        // 2) Graceful zero-key procedural s.* v2 choreographer fallback
      }

      const visuals: SceneVisualType[] = [
        'kinetic-hero',
        'product-promo',
        'bento-grid',
        'timeline-steps',
        'chat-story',
        'stat-chart',
        'ui-card',
        'checklist',
        'comparison',
        'icon-spotlight',
        'character-story',
        'quote-card',
      ];
      const cams = ['zoom-in', 'pan-right', 'zoom-out', 'tilt-up', 'pan-left', 'handheld', 'push', 'orbit'] as const;
      const seedBase = (Date.now() % 97) + 1;

      const updated = activeProject.scenes.map((sc, i) => {
        if (i < safeStart || i > safeEnd) return sc;
        const nextVis = sc.photoId
          ? 'photo-showcase'
          : visuals[(visuals.indexOf(sc.visualType) + 1 + i + seedBase) % visuals.length];
        const nextScene = {
          ...sc,
          visualType: nextVis,
          camera: cams[(i + seedBase) % cams.length],
          animated: true,
        };
        const code = generateProceduralSceneCode(
          nextScene,
          i,
          activeProject,
          activeStyle,
          seedBase + i
        );
        return {
          ...nextScene,
          code,
        };
      });
      updateProject({ scenes: updated });
      showToast(`Koreografi s.* v2 Scene ${safeStart + 1}–${safeEnd + 1} diperbarui!`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateSocial = async () => {
    if (!activeProject) return;
    try {
      try {
        const pkg = buildPromptForStep(activeProject, 'social');
        const raw = await callManagedOrDirectAiJson(settings, pkg.promptText, session?.idToken);
        const socialCopy = parseSocialCopyResponse(raw);
        updateProject({ socialCopy });
        showToast('Caption & hashtag 5 platform berhasil diperbarui oleh AI!');
        return;
      } catch {
        // Fallback to local copy generator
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
    const pkg = buildPromptForStep(activeProject, overrideTarget || getTargetStepForAi(), {
      activeStyle,
    });
    await navigator.clipboard.writeText(pkg.promptText);
    showToast('Prompt siap tempel disalin ke clipboard!');
  };

  const handleSendToExternalAi = async (provider: AiProvider, method: SendMethod) => {
    if (!activeProject) return;
    const pkg = buildPromptForStep(activeProject, getTargetStepForAi(), { activeStyle });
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
    setActivePromptPkg(
      buildPromptForStep(activeProject, overrideTarget || getTargetStepForAi(), { activeStyle })
    );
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
      } else if (target === 'animation') {
        const scenes = parseAnimationResponse(rawText, activeProject.scenes);
        updateProject({ scenes });
        showToast(`Koreografi s.* diterapkan ke ${scenes.length} scene!`);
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

  const handleExportComplete = () => {
    if (!session) return;
    const nextUsed = (session.user.exportsUsed || 0) + 1;
    setSession({
      ...session,
      user: { ...session.user, exportsUsed: nextUsed },
    });
  };

  const openExternalUpgrade = (plan: 'creator' | 'agency') => {
    const raw = plan === 'agency' ? settings.checkoutAgencyUrl : settings.checkoutCreatorUrl;
    const url = (raw || '').trim();
    if (url && /^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    const cleanWa = (settings.supportWhatsapp || '').replace(/[^\d]/g, '');
    if (cleanWa.length >= 9) {
      const text = encodeURIComponent(
        `Halo Admin BiruMotion, saya ingin upgrade ke paket ${
          plan === 'agency' ? 'Agency & Reseller License (Rp 199.000/bln)' : 'Creator / UMKM (Rp 79.000/bln)'
        }.`
      );
      window.open(`https://wa.me/${cleanWa}?text=${text}`, '_blank', 'noopener,noreferrer');
      return;
    }
    if (session?.isDemoMode) {
      const upgraded = upgradeLocalSessionPlan(
        session,
        plan === 'agency' ? 'Agency' : 'Creator'
      );
      setSession(upgraded);
      setUpgradeModalOpen(false);
      showToast(`Simulasi lokal: Paket diubah ke ${plan === 'agency' ? 'Agency' : 'Creator'}!`);
      return;
    }
    showToast('Hubungi Admin untuk mengaktifkan link checkout pada Pengaturan → Billing.');
  };

  const activeStepMeta = STEPS.find((s) => s.id === (activeProject?.activeStep || 1)) || STEPS[0];

  const isStepDone = (stepId: WorkflowStep) => {
    if (!activeProject) return false;
    if (stepId === 1) return Boolean(activeProject.topicInput || activeProject.rawNarrative || activeProject.scenes.length > 0);
    if (stepId === 2) return activeProject.scenes.length > 0;
    if (stepId === 3) return activeProject.audio.synced;
    return activeProject.scenes.length > 0 && activeProject.scenes.every((s) => s.animated);
  };

  // Unauthenticated view: Commercial Landing Page or Google AuthGate
  if (!session || session.user.status !== 'Approved') {
    const showGate = Boolean(session && session.user.status !== 'Approved') || showAuthGate;
    return (
      <>
        {showGate ? (
          <AuthGate
            settings={settings}
            session={session}
            onAuthenticated={handleAuthenticated}
            onLogout={handleLogout}
            onBackToLanding={() => setShowAuthGate(false)}
            onStartTrial={() => handleStartTrial()}
          />
        ) : (
          <LandingPage
            settings={settings}
            onStartTrial={handleStartTrial}
            onOpenLogin={() => setShowAuthGate(true)}
          />
        )}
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
        onOpenTemplateGallery={() => setTemplateGalleryOpen(true)}
        onOpenUpgradeModal={() => openUpgradeModal()}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAdminPanel={() => setAdminPanelOpen(true)}
        onSaveToDrive={handleSaveActiveToDrive}
        onLogout={handleLogout}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
        onQuickExport={() => {
          setStep(4);
          setMobileTab('preview');
          setExportTriggerNonce((n) => n + 1);
        }}
      />

      {/* Responsive Workspace Body: 3-column desktop (`lg:`) & tabbed full-width mobile (`< lg`) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!activeProject ? (
          <main
            className={`flex-1 min-w-0 items-center justify-center p-6 studio-dot-grid ${
              mobileTab === 'projects' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="max-w-md w-full bg-white border border-blue-100 rounded-3xl shadow-xl shadow-blue-900/5 p-7 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FolderPlus className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Belum Ada Proyek (0/{maxProjects >= 999 ? '∞' : maxProjects})
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Mulai dari salah satu dari 9 template komersial siap jual, atau buat proyek kosong baru.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setTemplateGalleryOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm shadow-blue-600/25 transition-colors"
                >
                  <LayoutTemplate className="w-4 h-4" /> Pilih Template
                </button>
                <button
                  type="button"
                  onClick={handleCreateProject}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold transition-colors"
                >
                  <Sparkles className="w-4 h-4" /> Proyek Baru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const demo = createStarterProject();
                    setProjects([demo]);
                    setActiveProjectId(demo.id);
                    showToast('Proyek contoh dimuat!');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-colors"
                >
                  Contoh
                </button>
              </div>
            </div>
          </main>
        ) : (
          <>
            {/* LEFT SIDEBAR: 4-Step Horizontal Stepper + Step Inspector */}
            <aside
              className={`${
                mobileTab === 'steps' ? 'flex w-full' : 'hidden'
              } lg:flex lg:w-[350px] shrink-0 bg-white lg:border-r border-blue-100 flex-col h-full overflow-hidden`}
            >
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
                  onOpenTemplateGallery={() => setTemplateGalleryOpen(true)}
                  onApplyBrandKit={handleApplyBrandKit}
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
                  sessionToken={session.idToken}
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
                  isGenerating={isGenerating}
                  userPlan={userPlan}
                  isAdmin={Boolean(isAdmin)}
                  onUpdateProject={updateProject}
                  onUpdateSettings={updateSettings}
                  onOpenStyleGallery={() => setStyleGalleryOpen(true)}
                  onOpenTemplateGallery={() => setTemplateGalleryOpen(true)}
                  onRegenerateBatch={handleRegenerateBatch}
                  onRegenerateSocial={handleRegenerateSocial}
                  onOpenPasteModal={() => handleOpenPasteModal('animation')}
                  onCopyPrompt={() => handleCopyPrompt('animation')}
                  onExportComplete={handleExportComplete}
                  onRequestUpgrade={openUpgradeModal}
                  onNotify={showToast}
                />
              )}

              {/* Mobile quick switch CTA to Canvas Preview */}
              {activeProject.activeStep === 4 && (
                <div className="lg:hidden p-2.5 border-t border-blue-100 bg-blue-50/70 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileTab('preview')}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <MonitorPlay className="w-4 h-4" /> Buka Preview Kanvas &amp; Export →
                  </button>
                </div>
              )}
            </aside>

            {/* CENTER WORKSPACE (Blueprint Dot-Grid Canvas Stage) */}
            <main
              className={`${
                mobileTab === 'preview' ? 'flex w-full' : 'hidden'
              } lg:flex flex-1 min-w-0 flex-col overflow-hidden studio-dot-grid`}
            >
              {/* Compact step pill strip on mobile when viewing Preview tab */}
              <div className="lg:hidden shrink-0 px-2.5 py-2 bg-white border-b border-blue-100 grid grid-cols-4 gap-1">
                {STEPS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStep(st.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                      activeProject.activeStep === st.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {st.num}. {st.label}
                  </button>
                ))}
              </div>

              {activeProject.activeStep === 1 && (
                <Step1CenterStage
                  project={activeProject}
                  settings={settings}
                  activeStyle={activeStyle}
                  isGenerating={isGenerating}
                  onUpdateProject={updateProject}
                  onUpdateSettings={updateSettings}
                  onOpenStyleGallery={() => setStyleGalleryOpen(true)}
                  onOpenTemplateGallery={() => setTemplateGalleryOpen(true)}
                  onApplyBrandKit={handleApplyBrandKit}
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
                  sessionToken={session.idToken}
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
                  isGenerating={isGenerating}
                  userPlan={userPlan}
                  isAdmin={Boolean(isAdmin)}
                  onUpdateProject={updateProject}
                  onUpdateSettings={updateSettings}
                  onOpenStyleGallery={() => setStyleGalleryOpen(true)}
                  onOpenTemplateGallery={() => setTemplateGalleryOpen(true)}
                  onRegenerateBatch={handleRegenerateBatch}
                  onRegenerateSocial={handleRegenerateSocial}
                  onOpenPasteModal={() => handleOpenPasteModal('animation')}
                  onCopyPrompt={() => handleCopyPrompt('animation')}
                  onExportComplete={handleExportComplete}
                  onRequestUpgrade={openUpgradeModal}
                  onNotify={showToast}
                  exportTriggerNonce={exportTriggerNonce}
                />
              )}
            </main>
          </>
        )}

        {/* RIGHT SIDEBAR: Projects Drawer (desktop toggle / mobile full tab) */}
        <div
          className={`${
            mobileTab === 'projects' ? 'flex w-full' : 'hidden'
          } ${drawerOpen ? 'lg:flex lg:w-auto' : 'lg:hidden'} shrink-0 h-full`}
        >
          <ProjectsDrawer
            projects={projects}
            activeProjectId={activeProject?.id || ''}
            styles={allStyles}
            driveConnected={driveConnected}
            syncingDrive={syncingDrive}
            maxProjects={maxProjects}
            fullWidthMobile={mobileTab === 'projects'}
            onSyncFromDrive={() => handleSyncFromDrive()}
            onSelectProject={(id) => {
              setActiveProjectId(id);
              setMobileTab('preview');
            }}
            onCreateProject={handleCreateProject}
            onRenameProject={handleRenameProject}
            onDuplicateProject={handleDuplicateProject}
            onExportProjectJson={handleExportProjectJson}
            onImportProjectJson={handleImportProjectJson}
            onDeleteProject={handleDeleteProject}
          />
        </div>
      </div>

      {/* Mobile-First Bottom Tab Navigation (< 1024px) */}
      <nav
        aria-label="Navigasi utama mobile"
        className="lg:hidden h-14 shrink-0 bg-white border-t border-blue-100 grid grid-cols-4 z-20"
      >
        <button
          type="button"
          onClick={() => setMobileTab('steps')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
            mobileTab === 'steps' ? 'text-blue-700' : 'text-slate-500'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Langkah</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
            mobileTab === 'preview' ? 'text-blue-700' : 'text-slate-500'
          }`}
        >
          <MonitorPlay className="w-4 h-4" />
          <span>Preview</span>
        </button>
        <button
          type="button"
          onClick={() => setTemplateGalleryOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-500 hover:text-blue-700"
        >
          <LayoutTemplate className="w-4 h-4" />
          <span>Template</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('projects')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
            mobileTab === 'projects' ? 'text-blue-700' : 'text-slate-500'
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          <span>Proyek</span>
        </button>
      </nav>

      {/* Native <dialog> Modals */}
      <TemplateGalleryModal
        open={templateGalleryOpen}
        onApplyTemplate={handleApplyTemplate}
        onClose={() => setTemplateGalleryOpen(false)}
      />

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
        isAdmin={Boolean(isAdmin)}
        onUpdateSettings={updateSettings}
        onApplyBrandKit={handleApplyBrandKit}
        onClose={() => setSettingsOpen(false)}
      />

      {isAdmin && (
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

      {/* Upgrade Plan Modal */}
      {upgradeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setUpgradeModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-blue-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-blue-700 to-sky-600 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 id="upgrade-modal-title" className="text-base font-extrabold">
                    Upgrade Paket BiruMotion Studio
                  </h2>
                  <p className="text-[11px] text-blue-100">
                    Paket aktif Anda saat ini: <strong>{userPlan}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog upgrade"
                onClick={() => setUpgradeModalOpen(false)}
                className="p-1.5 rounded-xl text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {upgradeReason && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
                  {upgradeReason}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border-2 border-blue-500 bg-blue-50/40 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-blue-700 uppercase">Creator / UMKM</div>
                    <div className="text-2xl font-extrabold text-slate-950">
                      Rp 79.000 <span className="text-xs font-semibold text-slate-500">/ bln</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600" /> Export 1080p tanpa watermark</li>
                      <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600" /> Hingga 50 proyek + Google Drive</li>
                      <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600" /> 6 BGM bebas royalti + SFX MP4</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => openExternalUpgrade('creator')}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold"
                  >
                    {session.isDemoMode && !settings.checkoutCreatorUrl && !settings.supportWhatsapp
                      ? 'Aktifkan Simulasi Creator'
                      : 'Upgrade ke Creator'}
                  </button>
                </div>

                <div className="p-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50/40 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-indigo-700 uppercase">Agency &amp; Reseller</div>
                    <div className="text-2xl font-extrabold text-slate-950">
                      Rp 199.000 <span className="text-xs font-semibold text-slate-500">/ bln</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-600" /> Export 4K Ultra HD tanpa watermark</li>
                      <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-600" /> Lisensi komersial jual ulang klien</li>
                      <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-600" /> Proyek &amp; Brand Kit tak terbatas</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => openExternalUpgrade('agency')}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold"
                  >
                    {session.isDemoMode && !settings.checkoutAgencyUrl && !settings.supportWhatsapp
                      ? 'Aktifkan Simulasi Agency'
                      : 'Upgrade ke Agency'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Crisp Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-xl border border-blue-500/40 flex items-center gap-2 max-w-[90vw]"
        >
          <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
