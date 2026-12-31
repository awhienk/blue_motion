import type {
  AiProvider,
  AppSettings,
  IdeaCandidate,
  Project,
  SceneItem,
  SceneVisualType,
  SocialCopyItem,
  SocialPlatform,
  StyleDefinition,
} from '../data/types';
import { uid } from '../utils/formatters';
import { inferSemanticIconKey, validateSatsetSceneCode } from './satsetCodeRunner';

export interface AiPromptPackage {
  title: string;
  promptText: string;
  targetStep: 'ideas' | 'script' | 'animation' | 'social' | 'custom-style';
}

export function buildAiProviderUrl(provider: AiProvider, promptText: string): string {
  const encoded = encodeURIComponent(promptText.slice(0, 3500));
  switch (provider) {
    case 'claude':
      return `https://claude.ai/new?q=${encoded}`;
    case 'chatgpt':
      return `https://chatgpt.com/?q=${encoded}`;
    case 'gemini':
    default:
      return `https://gemini.google.com/app?q=${encoded}`;
  }
}

export function buildPromptForStep(
  project: Project,
  targetStep: AiPromptPackage['targetStep'],
  extra?: { customStyleIdea?: string; activeStyle?: StyleDefinition }
): AiPromptPackage {
  const sceneCount = project.customSceneCount || Math.max(4, Math.round(project.targetDurationSec / 4));
  const langLabel =
    project.language === 'en' ? 'English' : project.language === 'ms' ? 'Bahasa Melayu' : 'Bahasa Indonesia';
  const photoHints = project.photos.length
    ? `\nFoto proyek yang tersedia:\n${project.photos
        .map((p) => `- ${p.tag}: ${p.description || p.name}`)
        .join('\n')}`
    : '';

  if (targetStep === 'ideas') {
    const promptText = `Kamu adalah sutradara konten video pendek profesional (TikTok/Reels/Shorts).
Buatkan 4 ide video pendek dalam ${langLabel} untuk topik: "${project.topicInput || 'Tips produktivitas harian'}".
Jenis konten: ${project.genre}. Durasi target: ${project.targetDurationSec} detik (±${sceneCount} scene).
${project.ctaNotes ? `Catatan/CTA: ${project.ctaNotes}` : ''}

Balas HANYA dalam format JSON array valid seperti ini:
[
  {
    "title": "Judul singkat menarik",
    "hook": "Kalimat pembuka 3 detik pertama yang bikin berhenti scroll",
    "angle": "Sudut pandang penyajian singkat",
    "estimatedScenes": ${sceneCount}
  }
]`;
    return { title: 'Prompt Ide Video', promptText, targetStep };
  }

  if (targetStep === 'animation') {
    const st = extra?.activeStyle;
    const paletteInfo = st
      ? `Warna gaya aktif "${st.name}": bgPrimary=${st.render.bgPrimary}, surface=${st.render.surface}, accent=${st.render.accent}, accent2=${st.render.accent2}, textColor=${st.render.textColor}, dark=${Boolean(st.render.dark)}`
      : 'Gunakan warna biru kobalt modern (#1d4ed8), cyan (#38bdf8), putih (#ffffff), dan teks gelap kontras (#0f172a).';

    const scenesBrief = project.scenes
      .map(
        (sc, i) =>
          `Scene ${i}: dur=${sc.duration}s | narasi="${sc.narration}" | highlight="${sc.highlightWord}" | tipe="${sc.visualType}"`
      )
      .join('\n');

    const promptText = `Kamu adalah Motion Graphics Engineer senior untuk BiruMotion Studio.
Tugasmu menulis KODE ANIMASI PROSEDURAL \`s.*\` (JavaScript murni di stage virtual 720×1280) yang BERBEDA, KAYA, dan LAYAK JUAL untuk tiap scene berikut!
${paletteInfo}

DAFTAR SCENE:
${scenesBrief}

ATURAN DESAIN WAJIB:
1. JANGAN menulis ulang seluruh kalimat narasi di layar (karena subtitle sudah tampil terpisah di y≈940). Fokus pada VISUAL, IKON, ANGKA, GRAFIK, KARTU BENTO, dan 2-4 KATA KUNCI.
2. Jaga elemen utama di area aman: x ∈ [60..660], y ∈ [220..780].
3. Setiap scene WAJIB memakai animasi masuk bertahap (s.pop / s.at), gerak halus kontinu (s.wave / s.particles), dan minimal 1 sfx (s.sfx).

API \`s.*\` YANG TERSEDIA:
- s.t (detik lokal), s.d (durasi), s.at(t0, dur), s.pop(t0, dur), s.wave(freq, amp, phase), s.clamp(v,min,max), s.ease.out/back/elastic
- s.group({ x, y, rotate, scale, alpha }, () => { ... })
- s.rect(x,y,w,h,{r,fill,stroke,width,alpha}), s.circle(x,y,r,opts), s.line(x1,y1,x2,y2,opts), s.polyline(pts,{stroke,width,draw})
- s.text3d(str,x,y,{size,depth,color,align,maxWidth,alpha})
- s.bentoCard(x,y,w,h,{r,fill,stroke,shadow,accentTop,alpha})
- s.icon(name,x,y,{size,color,bg,alpha}) — pilih dari: rocket, money, cart, clock, chart, check, shield, idea, phone, star, fire, heart, trophy, target, bolt, sparkles, store, tag, users, book, camera, play, lock, globe, gift, megaphone, brain, wallet, coffee, warning, thumbsup, crown
- s.badge(label,x,y,{fill,color,size,icon,alpha})
- s.priceTag(oldPrice,newPrice,x,y,{accent,color,scale,alpha})
- s.progressRing(percent,x,y,radius,{stroke,track,width,label,color,alpha})
- s.barChart(values0to1[],labels[],x,y,w,h,{accent,secondary,textColor,progress})
- s.chatBubble(msg,x,y,{sender,align,fill,color,maxW,alpha})
- s.particles(count,{color,alpha,speed})
- s.sfx(name, atSec, vol) — name: whoosh, whip, pop, click, tick, ding, impact, boom, thud, tada, buzzer

Balas HANYA JSON array valid:
[
  {
    "index": 0,
    "camera": "zoom-in",
    "highlightWord": "kata kunci",
    "code": "s.sfx(\\"whoosh\\",0.05,0.6); s.particles(16,{color:\\"#38bdf8\\",alpha:0.35}); ..."
  }
]`;
    return { title: 'Prompt Koreografi Animasi s.*', promptText, targetStep };
  }

  if (targetStep === 'script') {
    const sourceText =
      project.startMode === 'script'
        ? `Narasi sumber pengguna (mode ${project.fidelity === 'exact' ? 'pertahankan kata per kata' : 'rapikan agar luwes'}):\n"""\n${project.rawNarrative}\n"""`
        : project.startMode === 'promo'
        ? `Promosi produk: ${project.productName || 'Produk unggulan'}\nKeunggulan: ${project.productBenefit || '-'}\nHarga/Promo: ${project.productPrice || '-'}`
        : `Topik utama: ${project.topicInput || project.title}`;

    const promptText = `Kamu adalah penulis naskah & sutradara motion graphics untuk BiruMotion Studio.
Bahasa: ${langLabel} | Genre: ${project.genre} | Tempo: ${project.tempo} | Rasio: ${project.aspectRatio}
Jumlah scene target: ${sceneCount} scene (±4 detik per scene, total ±${project.targetDurationSec} detik).
${sourceText}${photoHints}
${project.ctaNotes ? `Catatan & ajakan penutup: ${project.ctaNotes}` : ''}

Balas HANYA dalam JSON array valid berisi objek scene berikut:
[
  {
    "duration": 4.2,
    "narration": "Teks narasi pendek yang diucapkan narator pada scene ini",
    "visualNote": "Arahan visual, elemen grafis, dan gerakan animasi yang tampil di layar",
    "highlightWord": "1-2 kata penting yang ditebalkan di subtitle",
    "camera": "zoom-in",
    "visualType": "chapter-title",
    "metricBadge": "HOOK 01"
  }
]
Pilihan camera: auto, zoom-in, zoom-out, pan-left, pan-right, tilt-up, tilt-down, tilt, handheld, crash, push, pull, orbit, shake.
Pilihan visualType: kinetic-hero, product-promo, bento-grid, timeline-steps, chat-story, stat-chart, ui-card, checklist, quote-card, comparison, character-story, icon-spotlight, chapter-title.`;

    return { title: 'Prompt Naskah per Scene', promptText, targetStep };
  }

  if (targetStep === 'social') {
    const scriptSummary = project.scenes.map((s) => s.narration).join(' ');
    const promptText = `Buatkan caption dan hashtag siap posting dalam ${langLabel} untuk video berjudul "${project.title}".
Ringkasan isi video: ${scriptSummary.slice(0, 600)}

Balas HANYA dalam format JSON valid:
{
  "tiktok": { "caption": "...", "hashtags": "#... #birumotion" },
  "instagram": { "caption": "...", "hashtags": "#... #birumotion" },
  "shorts": { "caption": "...", "hashtags": "#shorts #... #birumotion" },
  "youtube": { "caption": "...", "hashtags": "#... #birumotion" },
  "facebook": { "caption": "...", "hashtags": "#... #birumotion" }
}`;
    return { title: 'Prompt Judul & Deskripsi Medsos', promptText, targetStep };
  }

  const promptText = `Kembangkan ide gaya visual motion graphics berikut: "${extra?.customStyleIdea || 'Gaya biru futuristik bersih'}".
Balas HANYA dalam JSON valid:
{
  "name": "Nama Gaya Ringkas",
  "mode": "2D",
  "description": "Deskripsi visual 1-2 kalimat dalam Bahasa Indonesia",
  "bgPrimary": "#0c2d57",
  "bgSecondary": "#1d4ed8",
  "accent": "#38bdf8",
  "accent2": "#facc15",
  "textColor": "#ffffff",
  "pattern": "blueprint",
  "font": "Space Grotesk"
}`;
  return { title: 'Prompt Pengembangan Gaya Sendiri', promptText, targetStep: 'custom-style' };
}

export const API_ENDPOINT_PRESETS = [
  {
    id: 'gemini-official',
    label: 'Google Gemini Resmi',
    mode: 'gemini-native' as const,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
  },
  {
    id: 'openai-official',
    label: 'OpenAI Resmi',
    mode: 'openai-compatible' as const,
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    mode: 'openai-compatible' as const,
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
  },
  {
    id: 'groq',
    label: 'Groq Cloud',
    mode: 'openai-compatible' as const,
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek Resmi',
    mode: 'openai-compatible' as const,
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
  },
];

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export async function callUniversalAiJson(
  settings: Pick<AppSettings, 'apiMode' | 'apiBaseUrl' | 'apiKey' | 'apiModel'>,
  promptText: string
): Promise<string> {
  const cleanKey = settings.apiKey.trim();
  if (!cleanKey) throw new Error('API Key belum diisi di menu Pengaturan.');

  const baseUrl = normalizeBaseUrl(settings.apiBaseUrl);
  const modelName = settings.apiModel.trim() || 'gemini-2.5-flash';
  const isGeminiNative =
    settings.apiMode === 'gemini-native' ||
    baseUrl.includes('generativelanguage.googleapis.com');

  if (isGeminiNative) {
    const root = baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
    const url = `${root}/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.6,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API gagal (${res.status}): ${errText.slice(0, 160)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!text) throw new Error('API mengembalikan respons kosong.');
    return text;
  }

  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl || 'https://api.openai.com/v1'}/chat/completions`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey}`,
    },
    body: JSON.stringify({
      model: modelName,
      temperature: 0.6,
      messages: [
        {
          role: 'system',
          content:
            'Kamu adalah sutradara motion graphics profesional. Selalu balas dengan JSON valid murni tanpa teks pengantar tambahan.',
        },
        { role: 'user', content: promptText },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`API gagal (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  const text = Array.isArray(content)
    ? content.map((p: { text?: string }) => p.text || '').join('')
    : String(content || '');

  if (!text.trim()) throw new Error('Endpoint API mengembalikan respons kosong.');
  return text;
}

/**
 * Unified AI caller priority:
 * 1) User's own BYO API key (Gemini or OpenAI-compatible)
 * 2) Managed Vercel serverless proxy (/api/ai)
 * 3) Google Apps Script backend proxy (generateGeminiJson)
 */
export async function callManagedOrDirectAiJson(
  settings: AppSettings,
  promptText: string,
  sessionToken?: string
): Promise<string> {
  const userKey = (settings.geminiApiKey || settings.apiKey || '').trim();
  if (userKey) {
    const isGemini = userKey.startsWith('AIza') || settings.apiMode === 'gemini-native';
    return callUniversalAiJson(
      isGemini
        ? {
            apiMode: 'gemini-native',
            apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            apiKey: userKey,
            apiModel: 'gemini-2.5-flash',
          }
        : settings,
      promptText
    );
  }

  // Try Vercel serverless proxy (/api/ai) on deployed hosts (Vite preview/dev does not mount /api/*.js)
  const isLocalHost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  if (!isLocalHost) {
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'json', promptText }),
      });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; text?: string };
        if (json.ok && json.text) return json.text;
      }
    } catch {
      // Offline or serverless proxy not configured
    }
  }

  // Try Apps Script backend proxy if connected
  if (settings.driveBackendUrl.trim() && sessionToken) {
    const res = await fetch(settings.driveBackendUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'generateGeminiJson', args: [sessionToken, promptText] }),
    });
    const text = await res.text();
    const json = JSON.parse(text) as { ok?: boolean; text?: string; message?: string };
    if (json.ok && json.text) return json.text;
    throw new Error(json.message || 'Proxy AI backend belum aktif.');
  }

  throw new Error('Tidak ada API Key atau proxy AI aktif.');
}

export async function fetchAvailableModels(
  settings: Pick<AppSettings, 'apiMode' | 'apiBaseUrl' | 'apiKey'>
): Promise<string[]> {
  const cleanKey = settings.apiKey.trim();
  const baseUrl = normalizeBaseUrl(settings.apiBaseUrl);
  if (!baseUrl) throw new Error('URL Base API belum diisi.');

  const isGeminiNative =
    settings.apiMode === 'gemini-native' ||
    baseUrl.includes('generativelanguage.googleapis.com');

  if (isGeminiNative) {
    const res = await fetch(`${baseUrl}/models?key=${encodeURIComponent(cleanKey)}`);
    if (!res.ok) throw new Error(`Gagal memuat model (${res.status})`);
    const json = await res.json();
    const list: string[] = (json.models || [])
      .map((m: { name?: string }) => String(m.name || '').replace(/^models\//, ''))
      .filter(Boolean);
    return list;
  }

  const headers: Record<string, string> = {};
  if (cleanKey) headers.Authorization = `Bearer ${cleanKey}`;
  const res = await fetch(`${baseUrl}/models`, { headers });
  if (!res.ok) throw new Error(`Gagal memuat daftar model (${res.status})`);
  const json = await res.json();
  const rawList = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
  return rawList
    .map((m: { id?: string; name?: string }) => String(m.id || m.name || ''))
    .filter(Boolean)
    .sort();
}

export async function testApiConnection(
  settings: Pick<AppSettings, 'apiMode' | 'apiBaseUrl' | 'apiKey' | 'apiModel'>
): Promise<{ ok: boolean; message: string }> {
  try {
    const reply = await callUniversalAiJson(
      settings,
      'Balas HANYA dengan JSON valid: {"status": "ok", "pesan": "Koneksi berhasil"}'
    );
    return {
      ok: true,
      message: `Terhubung ke ${settings.apiModel || 'model'} (${reply.slice(0, 80)})`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal terhubung ke endpoint API.',
    };
  }
}

function extractJsonBlock(raw: string): unknown {
  const trimmed = raw.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const arrStart = candidate.indexOf('[');
    const arrEnd = candidate.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(candidate.slice(arrStart, arrEnd + 1));
    }
    const objStart = candidate.indexOf('{');
    const objEnd = candidate.lastIndexOf('}');
    if (objStart !== -1 && objEnd > objStart) {
      return JSON.parse(candidate.slice(objStart, objEnd + 1));
    }
    throw new Error('Format JSON tidak dikenali.');
  }
}

export function parseIdeasResponse(raw: string): IdeaCandidate[] {
  const parsed = extractJsonBlock(raw);
  if (!Array.isArray(parsed)) throw new Error('Respons ide harus berupa daftar JSON.');
  return parsed.slice(0, 8).map((item, idx) => ({
    id: uid(`idea${idx}`),
    title: String(item.title || `Ide Video #${idx + 1}`),
    hook: String(item.hook || 'Kalimat pembuka yang menarik perhatian penonton.'),
    angle: String(item.angle || 'Pendekatan visual ringkas & edukatif'),
    estimatedScenes: Math.max(3, Math.min(30, Number(item.estimatedScenes) || 6)),
  }));
}

export function parseScenesResponse(raw: string): SceneItem[] {
  try {
    const parsed = extractJsonBlock(raw);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { scenes?: unknown[] })?.scenes)
      ? (parsed as { scenes: Record<string, unknown>[] }).scenes
      : null;

    if (list && list.length > 0) {
      const validVisuals: SceneVisualType[] = [
        'kinetic-hero',
        'product-promo',
        'bento-grid',
        'timeline-steps',
        'chat-story',
        'stat-chart',
        'ui-card',
        'checklist',
        'quote-card',
        'comparison',
        'character-story',
        'icon-spotlight',
        'photo-showcase',
        'chapter-title',
      ];
      return list.map((item: Record<string, unknown>, idx: number) => {
        const vt = String(item.visualType || '');
        const narration = String(item.narration || item.text || `Adegan ${idx + 1}`).trim();
        const words = narration.split(/\s+/).filter(Boolean);
        const rawCode = typeof item.code === 'string' ? item.code.trim() : '';
        return {
          id: uid('sc'),
          duration: Math.max(1.5, Math.min(10, Number(item.duration) || 4.2)),
          narration,
          visualNote: String(item.visualNote || item.visual || 'Animasi grafis dinamis mengikuti narasi.'),
          highlightWord: String(item.highlightWord || words[Math.floor(words.length / 2)] || ''),
          camera: (item.camera as SceneItem['camera']) || 'auto',
          photoId: null,
          themeOverride: 'auto',
          visualType: validVisuals.includes(vt as SceneVisualType)
            ? (vt as SceneVisualType)
            : validVisuals[idx % validVisuals.length],
          metricBadge: item.metricBadge ? String(item.metricBadge) : `POIN ${String(idx + 1).padStart(2, '0')}`,
          animated: true,
          code: rawCode && validateSatsetSceneCode(rawCode) ? rawCode : undefined,
        };
      });
    }
  } catch {
    // Fallback: parse plain line-by-line script text
  }

  const lines = raw
    .split(/\n+/)
    .map((l) => l.replace(/^\d+[.)\-:]\s*/, '').trim())
    .filter((l) => l.length > 4);

  if (!lines.length) throw new Error('Tidak ditemukan teks naskah yang dapat diproses.');

  const cycle: SceneVisualType[] = [
    'chapter-title',
    'stat-chart',
    'bento-grid',
    'comparison',
    'timeline-steps',
    'checklist',
    'ui-card',
    'quote-card',
  ];
  return lines.map((line, idx) => {
    const words = line.split(/\s+/).filter(Boolean);
    return {
      id: uid('sc'),
      duration: Math.max(2.5, Math.min(7.5, Number((words.length / 2.8 + 1.2).toFixed(1)))),
      narration: line,
      visualNote: `Visual ${cycle[idx % cycle.length]} menampilkan kata kunci utama dengan gerakan halus.`,
      highlightWord: words.find((w) => w.length > 5)?.replace(/[.,!?]/g, '') || words[0] || '',
      camera: 'auto',
      photoId: null,
      themeOverride: 'auto',
      visualType: cycle[idx % cycle.length],
      metricBadge: `POIN ${String(idx + 1).padStart(2, '0')}`,
      animated: true,
    };
  });
}

/**
 * Parses AI choreography response containing `s.*` code per scene index.
 * Every generated snippet is validated against a dry-run canvas before applying.
 */
export function parseAnimationResponse(raw: string, existingScenes: SceneItem[]): SceneItem[] {
  const parsed = extractJsonBlock(raw);
  const items = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as { scenes?: unknown[] })?.scenes)
    ? (parsed as { scenes: Record<string, unknown>[] }).scenes
    : [];

  if (!items.length) throw new Error('Respons koreografi tidak berisi daftar scene.');

  const next = existingScenes.map((sc) => ({ ...sc }));
  items.forEach((rawItem: Record<string, unknown>, pos: number) => {
    const idx = typeof rawItem.index === 'number' ? rawItem.index : pos;
    if (!next[idx]) return;
    const code = typeof rawItem.code === 'string' ? rawItem.code.trim() : '';
    if (code && validateSatsetSceneCode(code)) {
      next[idx].code = code;
    }
    if (typeof rawItem.camera === 'string') {
      next[idx].camera = rawItem.camera as SceneItem['camera'];
    }
    if (typeof rawItem.highlightWord === 'string' && rawItem.highlightWord.trim()) {
      next[idx].highlightWord = rawItem.highlightWord.trim();
    }
    next[idx].animated = true;
  });
  return next;
}

/**
 * Generates genuinely dynamic, multi-element `s.*` v2 procedural scene choreography locally
 * (zero API key required) tailored to each scene's narration, metric numbers, price tags & style palette.
 */
export function generateProceduralSceneCode(
  scene: SceneItem,
  index: number,
  project: Project,
  style: StyleDefinition,
  variantSeed = 0
): string {
  const accent = project.brandColor.enabled && project.brandColor.presetId !== 'auto'
    ? style.render.dark ? project.brandColor.accent : project.brandColor.primary
    : style.render.accent;
  const accent2 = style.render.accent2 || '#38bdf8';
  const surface = style.render.surface || '#ffffff';
  const textCol = style.render.dark ? '#ffffff' : '#0f172a';
  const mutedCol = style.render.dark ? '#cbd5e1' : '#475569';
  const iconKey = inferSemanticIconKey(`${scene.highlightWord} ${scene.narration} ${scene.visualNote}`);

  const cleanText = scene.narration.replace(/["\\]/g, '').trim();
  const metricMatch = cleanText.match(/Rp\s?[\d.,]+(?:\s?(?:rb|ribu|jt|juta))?|[+-]?\d+(?:[.,]\d+)?\s?(?:%|×|x|kali|menit|jam|hari|langkah|kursi|paket)/i);
  const keyWord = (scene.highlightWord || cleanText.split(/\s+/).slice(0, 2).join(' ') || `POIN ${index + 1}`)
    .replace(/["\\]/g, '')
    .toUpperCase()
    .slice(0, 22);
  const badge = (scene.metricBadge && !/^scene\s*\d+$/i.test(scene.metricBadge) ? scene.metricBadge : `POIN 0${index + 1}`)
    .replace(/["\\]/g, '')
    .toUpperCase()
    .slice(0, 18);

  const clauses = cleanText
    .split(/[,:;.]/)
    .map((c) => c.trim())
    .filter((c) => c.length > 5)
    .slice(0, 3);
  while (clauses.length < 3) clauses.push(`Langkah ${clauses.length + 1}`);

  const mode = (index + variantSeed) % 5;
  const fgOnAccent = ['#facc15', '#fde047', '#a3e635', '#38bdf8', '#7dd3fc', '#67e8f9', '#fef08a'].includes(accent.toLowerCase())
    ? '#0f172a'
    : '#ffffff';

  if (scene.visualType === 'product-promo' || mode === 0 && metricMatch && /rp/i.test(metricMatch[0])) {
    const newPrice = (metricMatch?.[0] || project.productPrice || 'PROMO SPESIAL').replace(/["\\]/g, '');
    return `
s.sfx("boom", 0.08, 0.7);
s.sfx("ding", 0.85, 0.8);
s.particles(18, { color: "${accent}", alpha: 0.35, speed: 1.0 });
s.badge("${badge}", 360, 265, { fill: "${accent}", color: "${fgOnAccent}", size: 24, icon: "${iconKey}", alpha: s.at(0.05, 0.35) });
s.bentoCard(75, 330, 570, 420, { r: 34, fill: "${surface}", stroke: "${accent}", shadow: true, accentTop: "${accent}", alpha: s.at(0.1, 0.35) });
s.icon("${iconKey}", 360, 445 + s.wave(2.5, 6), { size: 96, color: "${fgOnAccent}", bg: "${accent}" });
s.text3d("${keyWord}", 360, 555, { size: 42, color: "${textCol}", maxWidth: 490, alpha: s.at(0.25, 0.35) });
s.priceTag("NORMAL", "${newPrice}", 360, 665, { accent: "${accent}", color: "${fgOnAccent}", scale: s.pop(0.45, 0.4) });`;
  }

  if (scene.visualType === 'stat-chart' || mode === 1) {
    const pctNum = metricMatch && metricMatch[0].includes('%') ? parseInt(metricMatch[0].replace(/[^\d]/g, ''), 10) || 85 : 84;
    const clampedPct = Math.max(15, Math.min(99, pctNum));
    return `
s.sfx("pop", 0.15, 0.65);
s.sfx("ding", 1.15, 0.75);
s.particles(14, { color: "${accent}", alpha: 0.28, speed: 0.7 });
s.badge("${badge}", 360, 255, { fill: "${accent}", color: "${fgOnAccent}", size: 24, icon: "chart", alpha: s.at(0.05, 0.35) });
s.text3d("${(metricMatch?.[0] || `${clampedPct}%`).toUpperCase()}", 360, 355, { size: 88, color: "${textCol}", depth: 4, maxWidth: 560, alpha: s.at(0.15, 0.4) });
s.bentoCard(70, 425, 580, 330, { r: 28, fill: "${surface}", stroke: "${accent}", shadow: true, accentTop: "${accent2}" });
s.barChart([0.28, 0.48, 0.72, ${clampedPct / 100}], ["M1", "M2", "M3", "HASIL"], 115, 475, 490, 235, { accent: "${accent}", secondary: "${accent2}", textColor: "${textCol}", progress: s.at(0.25, 1.2) });`;
  }

  if (scene.visualType === 'bento-grid' || mode === 2) {
    return `
s.sfx("pop", 0.15, 0.6);
s.sfx("pop", 0.5, 0.6);
s.sfx("ding", 0.95, 0.75);
s.particles(16, { color: "${accent2}", alpha: 0.32, speed: 0.8 });
const a = s.pop(0.1, 0.4), b = s.pop(0.4, 0.4), c = s.pop(0.75, 0.4);
s.group({ x: 205, y: 395, scale: a }, () => {
  s.bentoCard(-135, -105, 270, 210, { r: 28, fill: "${accent}", stroke: "none", shadow: true });
  s.text3d("${(metricMatch?.[0] || '0' + (index + 1)).toUpperCase()}", 0, -18, { size: 68, color: "${fgOnAccent}", maxWidth: 220 });
  s.text3d("${badge}", 0, 52, { size: 22, color: "${fgOnAccent}", maxWidth: 220 });
});
s.group({ x: 515, y: 395, scale: b }, () => {
  s.bentoCard(-135, -105, 270, 210, { r: 28, fill: "${surface}", stroke: "${accent}", shadow: true });
  s.icon("${iconKey}", 0, 0 + s.wave(2.8, 5), { size: 92, color: "${accent}", bg: "rgba(37,99,235,0.12)" });
});
s.group({ x: 360, y: 635, scale: c }, () => {
  s.bentoCard(-290, -86, 580, 172, { r: 28, fill: "${surface}", stroke: "${accent2}", shadow: true, accentTop: "${accent}" });
  s.text3d("${keyWord}", 0, -18, { size: 38, color: "${textCol}", maxWidth: 500 });
  s.rect(-230, 32, 460, 18, { r: 9, fill: "rgba(148,163,184,0.28)" });
  s.rect(-230, 32, 460 * s.at(0.95, 1.0), 18, { r: 9, fill: "${accent}" });
});`;
  }

  if (scene.visualType === 'timeline-steps' || scene.visualType === 'checklist' || mode === 3) {
    const c0 = clauses[0].slice(0, 28);
    const c1 = clauses[1].slice(0, 28);
    const c2 = clauses[2].slice(0, 28);
    return `
s.sfx("tick", 0.2, 0.65);
s.sfx("tick", 0.7, 0.65);
s.sfx("tick", 1.2, 0.65);
s.badge("${badge}", 360, 255, { fill: "${accent}", color: "${fgOnAccent}", size: 24, icon: "check", alpha: s.at(0.05, 0.35) });
const list = ["${c0}", "${c1}", "${c2}"];
list.forEach((lbl, i) => {
  const k = s.pop(0.18 + i * 0.45, 0.42);
  const y = 355 + i * 145;
  s.group({ x: 360, y, scale: k }, () => {
    s.bentoCard(-290, -56, 580, 112, { r: 24, fill: "${surface}", stroke: "${accent}", shadow: true });
    s.circle(-220, 0, 30, { fill: "${accent}" });
    s.text3d("0" + (i + 1), -220, 2, { size: 26, color: "${fgOnAccent}" });
    s.text3d(lbl, 38, 2, { size: 28, color: "${textCol}", maxWidth: 420 });
  });
});`;
  }

  // Editorial kinetic spotlight + progress ring
  return `
s.sfx("whoosh", 0.05, 0.6);
s.sfx("ding", 0.9, 0.75);
s.particles(20, { color: "${accent}", alpha: 0.38, speed: 0.85 });
s.glow(360, 445, 250, "rgba(56,189,248,0.22)");
s.badge("${badge}", 360, 260, { fill: "${accent}", color: "${fgOnAccent}", size: 24, icon: "${iconKey}", alpha: s.at(0.05, 0.35) });
s.progressRing(92 * s.at(0.15, 1.1), 360, 445, 128, { stroke: "${accent}", track: "rgba(148,163,184,0.22)", width: 22, label: "", color: "${textCol}" });
s.icon("${iconKey}", 360, 445 + s.wave(2.4, 6), { size: 96, color: "${fgOnAccent}", bg: "${accent}" });
s.text3d("${keyWord}", 360, 645, { size: 54, color: "${textCol}", depth: 3, maxWidth: 610, alpha: s.at(0.3, 0.35) });
s.text3d("${(clauses[0] || '').slice(0, 34)}", 360, 712, { size: 26, color: "${mutedCol}", maxWidth: 580, alpha: s.at(0.6, 0.4) });`;
}

export function parseSocialCopyResponse(raw: string): Record<SocialPlatform, SocialCopyItem> {
  const parsed = extractJsonBlock(raw) as Record<string, { caption?: string; hashtags?: string }>;
  const platforms: SocialPlatform[] = ['tiktok', 'instagram', 'shorts', 'youtube', 'facebook'];
  const result = {} as Record<SocialPlatform, SocialCopyItem>;
  for (const p of platforms) {
    result[p] = {
      caption: String(parsed?.[p]?.caption || 'Tonton sampai habis dan simpan video ini!'),
      hashtags: String(parsed?.[p]?.hashtags || '#birumotion #edukasi #reels'),
    };
  }
  return result;
}

export function generateLocalIdeas(topic: string, sceneCount: number): IdeaCandidate[] {
  const clean = topic.trim() || 'Strategi Produktivitas Harian';
  return [
    {
      id: uid('idea'),
      title: `3 Rahasia ${clean} yang Jarang Dibahas`,
      hook: `Banyak orang gagal di "${clean}" padahal kuncinya cuma satu hal sederhana ini...`,
      angle: 'Hook penasaran + 3 langkah konkret berbentuk timeline animasi',
      estimatedScenes: sceneCount,
    },
    {
      id: uid('idea'),
      title: `Kesalahan Fatal Saat Mencoba ${clean}`,
      hook: `Stop lakukan cara lama ini kalau kamu ingin hasil ${clean} naik berkali lipat!`,
      angle: 'Perbandingan tanpa sistem vs terstruktur dengan grafik data',
      estimatedScenes: sceneCount,
    },
    {
      id: uid('idea'),
      title: `Fakta Mengejutkan di Balik ${clean}`,
      hook: `Tahukah kamu 80% keberhasilan ${clean} justru ditentukan di 5 menit pertama?`,
      angle: 'Edukasi berbasis angka & visual Bento Grid interaktif',
      estimatedScenes: sceneCount,
    },
    {
      id: uid('idea'),
      title: `Panduan Cepat ${clean} untuk Pemula`,
      hook: `Kalau hari ini kamu mulai dari nol, ikuti urutan ${clean} ini agar langsung terasa hasilnya.`,
      angle: 'Alur langkah terstruktur dengan contoh nyata & penutup CTA',
      estimatedScenes: sceneCount,
    },
  ];
}

export function generateLocalScenes(project: Project): SceneItem[] {
  const targetCount = Math.max(4, Math.min(18, project.customSceneCount || Math.round(project.targetDurationSec / 4.5)));

  if (project.startMode === 'script' && project.rawNarrative.trim().length > 15) {
    const sentences = project.rawNarrative
      .replace(/\n+/g, '. ')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 4);

    if (sentences.length > 0) {
      return parseScenesResponse(sentences.join('\n'));
    }
  }

  const subject =
    project.startMode === 'promo'
      ? project.productName || 'Produk Unggulan Ini'
      : project.topicInput || project.title || 'Tips Kerja Cerdas';

  const benefit = project.productBenefit || 'hemat waktu dan hasil jauh lebih konsisten';
  const priceText = project.productPrice ? ` Harga spesial mulai ${project.productPrice}!` : '';
  const cta = project.ctaNotes || 'Simpan video ini dan follow agar tidak ketinggalan tips berikutnya!';

  const templates: { narration: string; visualNote: string; highlight: string; type: SceneVisualType; badge: string }[] = [
    {
      narration: `Pernah bingung bagaimana mulai ${subject} agar hasilnya langsung terasa nyata?`,
      visualNote: `Tipografi kinetik besar dengan sorotan kata "${subject}" dan transisi whip.`,
      highlight: subject.split(' ')[0],
      type: 'chapter-title',
      badge: 'HOOK',
    },
    {
      narration: `Faktanya, sebagian besar orang melewatkan fondasi terpenting sehingga progres terasa lambat.`,
      visualNote: 'Grafik data batang menampilkan perbandingan hasil rata-rata vs metode terstruktur.',
      highlight: 'fondasi',
      type: 'stat-chart',
      badge: 'DATA 82%',
    },
    {
      narration: `Bedanya jelas: cara tanpa sistem serba acak, sedangkan pendekatan terstruktur jauh lebih terukur.`,
      visualNote: 'Layar perbandingan Tanpa Sistem vs Terstruktur.',
      highlight: 'terstruktur',
      type: 'comparison',
      badge: 'VS',
    },
    {
      narration: `Langkah pertama, fokus pada satu prioritas utama untuk ${benefit}.${priceText}`,
      visualNote: project.startMode === 'promo' ? 'Kartu promo produk & harga spesial.' : 'Kartu Bento Grid 3 keunggulan.',
      highlight: project.startMode === 'promo' ? (project.productPrice || 'SPESIAL') : 'prioritas',
      type: project.startMode === 'promo' ? 'product-promo' : 'bento-grid',
      badge: project.startMode === 'promo' ? 'PROMO' : 'LANGKAH 1',
    },
    {
      narration: `Kedua, gunakan sistem visual yang rapi agar setiap kemajuan bisa dipantau setiap hari.`,
      visualNote: 'Alur timeline 01 → 02 → 03 dengan animasi menyala bertahap.',
      highlight: 'sistem',
      type: 'timeline-steps',
      badge: 'SISTEM',
    },
    {
      narration: `Ketiga, evaluasi singkat selama lima menit di akhir hari agar kualitas terus meningkat.`,
      visualNote: 'Sorotan ikon kilat di tengah lingkaran bercahaya biru dengan animasi denyut lembut.',
      highlight: '5 menit',
      type: 'icon-spotlight',
      badge: '5 MENIT',
    },
    {
      narration: `Banyak pengguna merasakan perubahan nyata hanya dalam dua minggu konsisten.`,
      visualNote: 'Testimoni chat story dua sisi yang muncul bergantian.',
      highlight: 'dua minggu',
      type: 'chat-story',
      badge: 'TESTIMONI',
    },
    {
      narration: cta,
      visualNote: 'Kartu penutup bersih dengan aksen kontras dan ajakan aksi di tengah layar.',
      highlight: 'Simpan',
      type: 'quote-card',
      badge: 'CTA',
    },
  ];

  const picked = templates.slice(0, Math.min(templates.length, targetCount));
  while (picked.length < targetCount) {
    const idx = picked.length;
    picked.splice(picked.length - 1, 0, {
      narration: `Poin tambahan ke-${idx}: terapkan prinsip ${subject} secara bertahap tanpa menunda.`,
      visualNote: `Kartu poin ke-${idx} muncul dengan animasi slide bersih dan penekanan kata kunci.`,
      highlight: 'bertahap',
      type: idx % 2 === 0 ? 'kinetic-hero' : 'checklist',
      badge: `POIN ${idx}`,
    });
  }

  return picked.map((t, i) => ({
    id: uid('sc'),
    duration: Number((project.targetDurationSec / picked.length).toFixed(1)),
    narration: t.narration,
    visualNote: t.visualNote,
    highlightWord: t.highlight,
    camera: (['zoom-in', 'pan-right', 'zoom-out', 'tilt-up', 'pan-left', 'zoom-in'][i % 6] as SceneItem['camera']),
    photoId: project.photos[i] ? project.photos[i].id : null,
    themeOverride: 'auto',
    visualType: project.photos[i] ? 'photo-showcase' : t.type,
    metricBadge: t.badge,
    animated: true,
  }));
}

/**
 * Extracts a harmonious commercial palette directly from an uploaded brand photo or video frame.
 */
export async function extractPaletteFromImageDataUrl(dataUrl: string): Promise<{
  bgPrimary: string;
  bgSecondary: string;
  surface: string;
  accent: string;
  accent2: string;
  textColor: string;
  mutedColor: string;
  dark: boolean;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 48;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('no ctx');
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        const buckets = new Map<string, { r: number; g: number; b: number; count: number; sat: number; lum: number }>();
        let lumSum = 0;
        let pxCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          lumSum += lum;
          pxCount += 1;
          const key = `${Math.floor(r / 32)}_${Math.floor(g / 32)}_${Math.floor(b / 32)}`;
          const prev = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0, sat: 0, lum: 0 };
          prev.r += r;
          prev.g += g;
          prev.b += b;
          prev.sat += sat;
          prev.lum += lum;
          prev.count += 1;
          buckets.set(key, prev);
        }

        const toHex = (r: number, g: number, b: number) =>
          `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

        const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
        const vivid = Array.from(buckets.values())
          .filter((b) => b.count >= 3)
          .sort((a, b) => b.sat / b.count - a.sat / a.count);

        const avgLum = pxCount > 0 ? lumSum / pxCount : 0.5;
        const isDark = avgLum < 0.48;

        const dom = sorted[0];
        const acc = vivid[0] || sorted[1] || dom;
        const acc2 = vivid[1] || sorted[2] || acc;

        resolve({
          bgPrimary: dom ? toHex(dom.r / dom.count, dom.g / dom.count, dom.b / dom.count) : isDark ? '#0f172a' : '#f0f7ff',
          bgSecondary: isDark ? '#1e293b' : '#dbeafe',
          surface: isDark ? '#13223f' : '#ffffff',
          accent: acc ? toHex(acc.r / acc.count, acc.g / acc.count, acc.b / acc.count) : '#2563eb',
          accent2: acc2 ? toHex(acc2.r / acc2.count, acc2.g / acc2.count, acc2.b / acc2.count) : '#38bdf8',
          textColor: isDark ? '#f8fafc' : '#0f172a',
          mutedColor: isDark ? '#cbd5e1' : '#475569',
          dark: isDark,
        });
      } catch {
        resolve({
          bgPrimary: '#0c2d57',
          bgSecondary: '#1d4ed8',
          surface: '#132447',
          accent: '#38bdf8',
          accent2: '#facc15',
          textColor: '#f8fafc',
          mutedColor: '#93c5fd',
          dark: true,
        });
      }
    };
    img.onerror = () =>
      resolve({
        bgPrimary: '#eff6ff',
        bgSecondary: '#dbeafe',
        surface: '#ffffff',
        accent: '#2563eb',
        accent2: '#0ea5e9',
        textColor: '#0f172a',
        mutedColor: '#475569',
        dark: false,
      });
    img.src = dataUrl;
  });
}

export function createCustomStyleFromIdea(
  name: string,
  prompt: string,
  mode: '2D' | '3D' = '2D',
  extractedPalette?: Partial<StyleDefinition['render']>
): StyleDefinition {
  const lower = prompt.toLowerCase();
  const isDark =
    extractedPalette?.dark ??
    (lower.includes('gelap') || lower.includes('neon') || lower.includes('cyber') || lower.includes('malam'));
  const isRetro = lower.includes('retro') || lower.includes('80') || lower.includes('cyber');
  const isSketch = lower.includes('pensil') || lower.includes('sketsa') || lower.includes('tangan');
  const isPaper = lower.includes('kertas') || lower.includes('tanah liat') || lower.includes('clay');

  return {
    id: uid('custom_style'),
    name: name.trim() || 'Gaya Kustom Biru',
    category: 'Buatan Sendiri',
    mode,
    description: prompt.trim() || 'Gaya animasi kustom buatan sendiri dengan palet brand pilihan.',
    modelHint: 'Gaya Buatan Sendiri',
    renderLoad: mode === '3D' ? 'Sedang' : 'Ringan',
    isCustom: true,
    customPrompt: prompt,
    render: {
      bgPrimary: extractedPalette?.bgPrimary || (isDark ? '#071329' : '#f0f7ff'),
      bgSecondary: extractedPalette?.bgSecondary || (isDark ? '#162d59' : '#dbeafe'),
      surface: extractedPalette?.surface || (isDark ? '#0f2347' : '#ffffff'),
      accent: extractedPalette?.accent || (isRetro ? '#38bdf8' : '#2563eb'),
      accent2: extractedPalette?.accent2 || (isRetro ? '#f43f5e' : '#0ea5e9'),
      textColor: extractedPalette?.textColor || (isDark ? '#f8fafc' : '#0f172a'),
      mutedColor: extractedPalette?.mutedColor || (isDark ? '#93c5fd' : '#475569'),
      pattern: isRetro ? 'retro-grid' : isSketch ? 'scribble2d' : isPaper ? 'paper-cutout' : mode === '3D' ? 'scribble3d' : 'blueprint',
      font: isSketch ? 'Caveat' : isRetro ? 'Chakra Petch' : 'Plus Jakarta Sans',
      strokeWidth: isSketch ? 3.5 : 2.5,
      handDrawn: isSketch,
      glow: isDark || isRetro,
      dark: isDark,
    },
  };
}
