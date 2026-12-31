export type WorkflowStep = 1 | 2 | 3 | 4;

export type StartMode = 'topic' | 'script' | 'promo';
export type LanguageCode = 'id' | 'en' | 'ms';
export type ContentGenre = 'auto' | 'motivation' | 'story' | 'facts' | 'tips';
export type ScriptFidelity = 'polish' | 'exact';
export type AspectRatio = '9:16' | '16:9' | '1:1' | '3:4';
export type TempoMode = 'energetic' | 'calm';
export type TransitionType =
  | 'auto'
  | 'whip-left'
  | 'whip-right'
  | 'slide-up'
  | 'slide-down'
  | 'zoom'
  | 'fade';

export type CameraMotion =
  | 'auto'
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'tilt-up'
  | 'tilt-down'
  | 'tilt'
  | 'handheld'
  | 'crash'
  | 'push'
  | 'pull'
  | 'orbit'
  | 'shake';

export type AiProvider = 'claude' | 'chatgpt' | 'gemini';
export type SendMethod = 'direct' | 'link' | 'md';

export type StyleCategory =
  | 'Semua'
  | '3D & Viral'
  | 'Cerita'
  | 'Ceria & Energik'
  | 'Rapi & Modern'
  | 'Tenang & Lembut'
  | 'Teknologi & Data'
  | 'Gambar Tangan'
  | 'Spesial'
  | 'Buatan Sendiri';

export type BackgroundPattern =
  | 'blueprint'
  | 'scribble3d'
  | 'scribble2d'
  | 'flat-clean'
  | 'cinematic-bars'
  | 'futuristic-hud'
  | 'pop-dots'
  | 'paper-cutout'
  | 'retro-grid'
  | 'ui-browser'
  | 'chalkboard'
  | 'isometric'
  | 'aurora-glass'
  | 'pixel-grid'
  | 'one-line'
  | 'ink-wash'
  | 'sunset-silhouette'
  | 'vintage-archive'
  | 'night-lantern'
  | 'split-color'
  | 'roblox3d'
  | 'voxel3d'
  | 'clay3d'
  | 'lego3d'
  | 'hologram3d'
  | 'lowpoly3d'
  | 'anime-speed'
  | 'glass-bento'
  | 'vox-map'
  | 'kurzgesagt'
  | 'manga-panel'
  | 'swiss-grid'
  | 'brutalist'
  | 'risograph'
  | 'y2k-chrome'
  | 'glitch-vhs'
  | 'code-ide';

export interface StyleRenderConfig {
  bgPrimary: string;
  bgSecondary: string;
  surface: string;
  accent: string;
  accent2: string;
  textColor: string;
  mutedColor: string;
  pattern: BackgroundPattern;
  font: string;
  strokeWidth: number;
  handDrawn?: boolean;
  glow?: boolean;
  dark?: boolean;
}

export interface StyleDefinition {
  id: string;
  name: string;
  category: Exclude<StyleCategory, 'Semua'>;
  /** Optional multi-category tags so styles appear across all matching BiruMotion categories */
  categories?: Exclude<StyleCategory, 'Semua'>[];
  mode: '2D' | '3D';
  description: string;
  modelHint: string;
  renderLoad: 'Ringan' | 'Sedang' | 'Berat';
  isCustom?: boolean;
  customPrompt?: string;
  render: StyleRenderConfig;
}

export type SceneVisualType =
  | 'kinetic-hero'
  | 'stat-chart'
  | 'ui-card'
  | 'checklist'
  | 'quote-card'
  | 'comparison'
  | 'character-story'
  | 'icon-spotlight'
  | 'photo-showcase'
  | 'chapter-title'
  | 'product-promo'
  | 'bento-grid'
  | 'timeline-steps'
  | 'chat-story';

export type BuiltInBgmId =
  | 'none'
  | 'umkm-upbeat'
  | 'cinematic-inspire'
  | 'tech-pulse'
  | 'lofi-focus'
  | 'acoustic-warm'
  | 'epic-drive';

export interface BgSpecEntry {
  top: string;
  bottom: string;
  pattern?: string;
}

export interface SceneItem {
  id: string;
  duration: number;
  narration: string;
  visualNote: string;
  highlightWord: string;
  camera: CameraMotion;
  photoId: string | null;
  themeOverride: 'auto' | 'light' | 'dark';
  visualType: SceneVisualType;
  metricBadge?: string;
  animated: boolean;
  /** Optional Satset procedural animation code executed by the s.* Canvas DSL runtime */
  code?: string;
  /** Optional Satset scene background theme key ('paper' | 'dusk' | 'night') */
  satsetTheme?: 'paper' | 'dusk' | 'night';
  /** Optional word-level start timestamps (seconds relative to scene start) */
  wordAt?: number[];
}

export interface ProjectPhoto {
  id: string;
  tag: string;
  name: string;
  dataUrl: string;
  description: string;
}

export interface IdeaCandidate {
  id: string;
  title: string;
  hook: string;
  angle: string;
  estimatedScenes: number;
}

export type AnchorPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type SubtitleStyleId =
  | 'tulisan-tangan'
  | 'mesin-ketik'
  | 'sorot-kata'
  | 'stiker-kertas'
  | 'pop-tebal'
  | 'karaoke'
  | 'kotak-putih'
  | 'kotak-gelap'
  | 'glitch'
  | 'panduan-atas'
  | 'elegan-atas'
  | 'satu-kata'
  | 'neon'
  | 'kartu-selotip'
  | 'garis-bawah'
  | 'karaoke-redup'
  | 'tanpa-subtitle';

export interface SubtitleConfig {
  styleId: SubtitleStyleId;
  font: string;
  maxWidthPct: number;
  sizePct: number;
  wordsPerChunk: '2-3' | '3' | '4' | '5' | 'sentence';
  scope: 'all' | 'scene';
  anchor: AnchorPosition;
  posX: number; // 4..96 (%)
  posY: number; // 4..96 (%)
  rotation: number; // -45..45 deg
  dragEnabled: boolean;
  sceneOverrides: Record<string, { posX: number; posY: number; rotation: number }>;
}

export interface WatermarkConfig {
  textEnabled: boolean;
  text: string;
  textAnchor: AnchorPosition;
  textSizePct: number;
  textOpacityPct: number;
  textStyle: 'pill' | 'plain';
  logoDataUrl: string | null;
  logoAnchor: AnchorPosition;
  logoSizePct: number;
  logoOpacityPct: number;
  logoPosX: number;
  logoPosY: number;
  logoDragEnabled: boolean;
}

export interface ThumbnailConfig {
  enabled: boolean;
  sceneIndex: number;
  templateId: string;
  headlineOverride: string;
  paletteMode: 'auto' | 'custom';
  accentColor: string;
  lightColor: string;
  darkColor: string;
  customCoverDataUrl: string | null;
  chatgptStyleId: string;
}

export interface AudioConfig {
  voiceId: string;
  speakingStyle: string;
  audioDataUrl: string | null;
  audioFileName: string;
  audioFileSize: number;
  audioDuration: number;
  voiceVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  sfxMode: 'cinematic' | 'classic';
  ambienceVolume: number;
  bgmDataUrl: string | null;
  bgmFileName: string;
  bgmVolume: number;
  builtInBgmId?: BuiltInBgmId;
  bgmAutoDuck?: boolean;
  synced: boolean;
  sceneCuts: number[]; // cumulative start timestamps per scene
}

export type SocialPlatform = 'tiktok' | 'instagram' | 'shorts' | 'youtube' | 'facebook';

export interface SocialCopyItem {
  caption: string;
  hashtags: string;
}

export interface BrandColorConfig {
  enabled: boolean;
  presetId: string;
  primary: string;
  secondary: string;
  accent: string;
}

export interface BrandKitItem {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  font: string;
  watermarkText: string;
  logoDataUrl: string | null;
  ctaNotes: string;
}

export interface CharacterConfig {
  presetId: string;
  narratorGender: 'male' | 'female';
  displayMode: 'props' | 'full-scene';
}

export interface Project {
  id: string;
  title: string;
  ownerEmail?: string;
  driveFileId?: string;
  createdAt: string; // dd/MM/yyyy HH:mm:ss
  updatedAt: string; // dd/MM/yyyy HH:mm:ss
  updatedTs: number;
  activeStep: WorkflowStep;
  startMode: StartMode;
  language: LanguageCode;
  genre: ContentGenre;
  topicInput: string;
  rawNarrative: string;
  productName: string;
  productBenefit: string;
  productPrice: string;
  fidelity: ScriptFidelity;
  targetDurationSec: number;
  customSceneCount: number | null;
  ctaNotes: string;
  styleId: string;
  character: CharacterConfig;
  brandColor: BrandColorConfig;
  tempo: TempoMode;
  transition: TransitionType;
  aspectRatio: AspectRatio;
  backgroundOverrideMode: 'auto' | 'custom';
  backgroundCustomColor: string;
  bgSpec?: Record<string, BgSpecEntry>;
  photos: ProjectPhoto[];
  ideas: IdeaCandidate[];
  selectedIdeaId: string | null;
  scenes: SceneItem[];
  batchSize: number;
  audio: AudioConfig;
  subtitle: SubtitleConfig;
  watermark: WatermarkConfig;
  thumbnail: ThumbnailConfig;
  socialCopy: Record<SocialPlatform, SocialCopyItem>;
}

export type ApiMode = 'openai-compatible' | 'gemini-native';

export type UserRole = 'Admin' | 'User';
export type UserAccessStatus = 'Approved' | 'Pending' | 'Blocked';
export type UserPlan = 'Trial' | 'Creator' | 'Agency';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  picture: string;
  role: UserRole;
  status: UserAccessStatus;
  plan?: UserPlan;
  exportsUsed?: number;
  aiCredits?: number;
  createdAt: string;
  lastLoginAt: string;
}

export interface AuthSession {
  user: AuthUser;
  /** Held strictly in memory or opaque server token — never raw Google JWT in localStorage */
  idToken: string;
  isDemoMode: boolean;
  pendingCount: number;
}

export interface AppSettings {
  /** Primary Gemini API Key (khusus Gemini TTS + opsional AI teks/koreografi) */
  geminiApiKey: string;
  /** Google OAuth 2.0 Client ID (Sign In With Google / GIS) */
  googleClientId: string;
  /** URL Web App Google Apps Script (`backend/Code.gs`) untuk Login & Proyek di Google Drive */
  driveBackendUrl: string;
  /** Backward-compatible API config */
  apiMode: ApiMode;
  apiBaseUrl: string;
  apiKey: string;
  apiModel: string;
  ttsModel: string;
  aiProvider: AiProvider;
  sendMethod: SendMethod;
  replyAsTxt: boolean;
  guidedMode: boolean;
  globalLogoDataUrl: string | null;
  globalCtaNotes: string;
  brandKits?: BrandKitItem[];
  checkoutCreatorUrl?: string;
  checkoutAgencyUrl?: string;
  supportWhatsapp?: string;
}
