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
  extra?: { customStyleIdea?: string }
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

  if (targetStep === 'script' || targetStep === 'animation') {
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
Pilihan camera: auto, zoom-in, zoom-out, pan-left, pan-right, tilt-up, tilt-down, tilt, handheld.
Pilihan visualType: kinetic-hero, stat-chart, ui-card, checklist, quote-card, comparison, character-story, icon-spotlight, chapter-title.`;

    return {
      title: targetStep === 'script' ? 'Prompt Naskah per Scene' : 'Prompt Blueprint Animasi',
      promptText,
      targetStep,
    };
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
    id: 'ariaseta',
    label: 'Ariaseta Router',
    mode: 'openai-compatible' as const,
    baseUrl: 'https://router.ariaseta.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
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

/**
 * Universal AI JSON caller:
 * - Supports ANY OpenAI-compatible endpoint (e.g. https://router.ariaseta.com/v1, OpenAI, OpenRouter, Groq, DeepSeek, local Ollama/LiteLLM)
 * - Supports Google Gemini Native REST API (generativelanguage.googleapis.com/v1beta)
 */
export async function callUniversalAiJson(
  settings: Pick<AppSettings, 'apiMode' | 'apiBaseUrl' | 'apiKey' | 'apiModel'>,
  promptText: string
): Promise<string> {
  const cleanKey = settings.apiKey.trim();
  if (!cleanKey) throw new Error('API Key belum diisi di menu Pengaturan.');

  const baseUrl = normalizeBaseUrl(settings.apiBaseUrl);
  const modelName = settings.apiModel.trim() || 'gpt-4o-mini';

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
          temperature: 0.55,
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

  // OpenAI-compatible /chat/completions endpoint (router.ariaseta.com/v1, OpenAI, OpenRouter, Groq, DeepSeek, etc.)
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl || 'https://router.ariaseta.com/v1'}/chat/completions`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey}`,
    },
    body: JSON.stringify({
      model: modelName,
      temperature: 0.55,
      messages: [
        {
          role: 'system',
          content:
            'Kamu adalah asisten sutradara motion graphics profesional. Selalu balas dengan JSON valid murni tanpa teks pengantar tambahan.',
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
 * Fetch available model IDs from any OpenAI-compatible /models or Gemini /models endpoint
 */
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
          metricBadge: item.metricBadge ? String(item.metricBadge) : `SCENE ${String(idx + 1).padStart(2, '0')}`,
          animated: true,
        };
      });
    }
  } catch {
    // Fallback: parse plain line-by-line script text!
  }

  const lines = raw
    .split(/\n+/)
    .map((l) => l.replace(/^\d+[.)\-:]\s*/, '').trim())
    .filter((l) => l.length > 4);

  if (!lines.length) throw new Error('Tidak ditemukan teks naskah yang dapat diproses.');

  const cycle: SceneVisualType[] = [
    'chapter-title',
    'stat-chart',
    'comparison',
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
      metricBadge: `SCENE ${String(idx + 1).padStart(2, '0')}`,
      animated: true,
    };
  });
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

/**
 * Offline / Instant Demo Generators (Zero API Key Required)
 */
export function generateLocalIdeas(topic: string, sceneCount: number): IdeaCandidate[] {
  const clean = topic.trim() || 'Strategi Produktivitas Harian';
  return [
    {
      id: uid('idea'),
      title: `3 Rahasia ${clean} yang Jarang Dibahas`,
      hook: `Banyak orang gagal di "${clean}" padahal kuncinya cuma satu hal sederhana ini...`,
      angle: 'Hook penasaran + 3 langkah konkret berbentuk checklist animasi',
      estimatedScenes: sceneCount,
    },
    {
      id: uid('idea'),
      title: `Kesalahan Fatal Saat Mencoba ${clean}`,
      hook: `Stop lakukan cara lama ini kalau kamu ingin hasil ${clean} naik berkali lipat!`,
      angle: 'Perbandingan cara lama vs cara sat-set dengan grafik data',
      estimatedScenes: sceneCount,
    },
    {
      id: uid('idea'),
      title: `Fakta Mengejutkan di Balik ${clean}`,
      hook: `Tahukah kamu 80% keberhasilan ${clean} justru ditentukan di 5 menit pertama?`,
      angle: 'Edukasi berbasis angka & visual kartu UI interaktif',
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
  const cta = project.ctaNotes || 'Simpan video ini dan follow agar tidak ketinggalan tips berikutnya!';

  const templates: { narration: string; visualNote: string; highlight: string; type: SceneVisualType; badge: string }[] = [
    {
      narration: `Pernah bingung bagaimana mulai ${subject} agar hasilnya langsung terasa nyata?`,
      visualNote: `Judul hook pembuka besar dengan sorotan kata "${subject}" dan transisi zoom-in cepat.`,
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
      narration: `Bedanya jelas: cara lama serba acak, sedangkan pendekatan sat-set jauh lebih terarah dan terukur.`,
      visualNote: 'Layar terbelah perbandingan Cara Lama vs Cara Sat-Set dengan panah biru menyala.',
      highlight: 'terarah',
      type: 'comparison',
      badge: 'VS',
    },
    {
      narration: `Langkah pertama, fokus pada satu prioritas utama untuk ${benefit}.`,
      visualNote: 'Kartu checklist animasi muncul berurutan dengan ikon centang biru.',
      highlight: 'prioritas',
      type: 'checklist',
      badge: 'LANGKAH 1',
    },
    {
      narration: `Kedua, gunakan sistem visual yang rapi agar setiap kemajuan bisa dipantau setiap hari.`,
      visualNote: 'Simulasi antarmuka kartu dashboard UI dengan batang progres naik mulus ke 100%.',
      highlight: 'sistem',
      type: 'ui-card',
      badge: 'SISTEM',
    },
    {
      narration: `Ketiga, evaluasi singkat selama lima menit di akhir hari agar kualitas terus meningkat.`,
      visualNote: 'Sorotan ikon kilat di tengah lingkaran bercahaya biru dengan animasi denyut lembut.',
      highlight: 'evaluasi',
      type: 'icon-spotlight',
      badge: '5 MENIT',
    },
    {
      narration: `Dengan kebiasaan kecil yang konsisten, perubahan besar hanya tinggal menunggu waktu.`,
      visualNote: 'Ilustrasi karakter narator tersenyum dengan balon pesan penyemangat.',
      highlight: 'konsisten',
      type: 'character-story',
      badge: 'KONSISTEN',
    },
    {
      narration: cta,
      visualNote: 'Kartu kutipan penutup bersih dengan aksen biru dan ajakan aksi di tengah layar.',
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

export function createCustomStyleFromIdea(name: string, prompt: string, mode: '2D' | '3D' = '2D'): StyleDefinition {
  const lower = prompt.toLowerCase();
  const isDark = lower.includes('gelap') || lower.includes('neon') || lower.includes('cyber') || lower.includes('malam');
  const isRetro = lower.includes('retro') || lower.includes('80') || lower.includes('cyber');
  const isSketch = lower.includes('pensil') || lower.includes('sketsa') || lower.includes('tangan');
  const isPaper = lower.includes('kertas') || lower.includes('tanah liat') || lower.includes('clay');

  return {
    id: uid('custom_style'),
    name: name.trim() || 'Gaya Kustom Biru',
    category: 'Buatan Sendiri',
    mode,
    description: prompt.trim() || 'Gaya animasi kustom buatan sendiri dengan sentuhan warna biru modern.',
    modelHint: 'Gaya Buatan Sendiri',
    renderLoad: mode === '3D' ? 'Sedang' : 'Ringan',
    isCustom: true,
    customPrompt: prompt,
    render: {
      bgPrimary: isDark ? '#071329' : '#f0f7ff',
      bgSecondary: isDark ? '#162d59' : '#dbeafe',
      surface: isDark ? '#0f2347' : '#ffffff',
      accent: isRetro ? '#38bdf8' : '#2563eb',
      accent2: isRetro ? '#f43f5e' : '#0ea5e9',
      textColor: isDark ? '#f8fafc' : '#0f172a',
      mutedColor: isDark ? '#93c5fd' : '#475569',
      pattern: isRetro ? 'retro-grid' : isSketch ? 'scribble2d' : isPaper ? 'paper-cutout' : mode === '3D' ? 'scribble3d' : 'blueprint',
      font: isSketch ? 'Caveat' : isRetro ? 'Chakra Petch' : 'Plus Jakarta Sans',
      strokeWidth: isSketch ? 3.5 : 2.5,
      handDrawn: isSketch,
      glow: isDark || isRetro,
      dark: isDark,
    },
  };
}
