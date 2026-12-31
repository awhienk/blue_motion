import { GEMINI_VOICES } from '../data/presets';
import type { BuiltInBgmId, SceneItem } from '../data/types';

export interface BuiltInBgmTrack {
  id: BuiltInBgmId;
  name: string;
  mood: string;
  bpm: number;
  chords: number[][];
}

export const BUILT_IN_BGM_TRACKS: BuiltInBgmTrack[] = [
  { id: 'none', name: 'Tanpa Musik Bawaan', mood: 'Hening', bpm: 0, chords: [] },
  {
    id: 'umkm-upbeat',
    name: 'UMKM ceria & Promo',
    mood: 'Energik · Iklan',
    bpm: 118,
    chords: [
      [261.63, 329.63, 392.0],
      [392.0, 493.88, 587.33],
      [220.0, 261.63, 329.63],
      [349.23, 440.0, 523.25],
    ],
  },
  {
    id: 'tech-pulse',
    name: 'Tech Pulse Modern',
    mood: 'SaaS · Produktivitas',
    bpm: 112,
    chords: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
    ],
  },
  {
    id: 'cinematic-inspire',
    name: 'Cinematic Inspire',
    mood: 'Agensi · Bisnis',
    bpm: 92,
    chords: [
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
    ],
  },
  {
    id: 'lofi-focus',
    name: 'Lo-Fi Dokumenter',
    mood: 'Edukasi · Tenang',
    bpm: 82,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0, 523.25],
      [196.0, 246.94, 293.66, 349.23],
    ],
  },
  {
    id: 'acoustic-warm',
    name: 'Hangat & Muhasabah',
    mood: 'Storytelling · Dakwah',
    bpm: 76,
    chords: [
      [174.61, 220.0, 261.63],
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
    ],
  },
  {
    id: 'epic-drive',
    name: 'Epic Viral Drive',
    mood: '3D · Hook Cepat',
    bpm: 126,
    chords: [
      [146.83, 220.0, 293.66],
      [174.61, 261.63, 349.23],
      [220.0, 329.63, 440.0],
      [196.0, 293.66, 392.0],
    ],
  },
];

let sharedAudioCtx: AudioContext | null = null;
const bgmPreviewCache = new Map<BuiltInBgmId, string>();

function getAudioCtx(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Unified procedural Web Audio SFX scheduler supporting BOTH live AudioContext and OfflineAudioContext
 * so every whoosh, whip, pop, tick, ding, impact, boom, tada, click, thud, and buzzer plays identically in MP4 exports!
 */
export function scheduleProceduralSfxCue(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cueName: string,
  atTimeSec: number,
  volume01 = 0.5,
  mode: 'cinematic' | 'classic' = 'cinematic',
  variant = 0
) {
  const start = Math.max(0, atTimeSec);
  const vol = Math.max(0.01, Math.min(0.65, volume01 * 0.42));
  const cue = (cueName || 'pop').toLowerCase().trim();

  if (cue === 'whoosh' || cue === 'whip' || (cue === 'transition' && mode === 'cinematic')) {
    const dur = cue === 'whip' ? 0.24 : 0.36;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 2 - 1;
      ch[i] *= Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(260 + (variant % 3) * 90, start);
    filter.frequency.exponentialRampToValueAtTime(cue === 'whip' ? 2200 : 1450, start + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(190, start + dur);
    filter.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(vol, start + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(filter).connect(g).connect(destination);
    src.start(start);
    src.stop(start + dur + 0.02);
    return;
  }

  if (cue === 'impact' || cue === 'boom' || cue === 'thud') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(cue === 'boom' ? 165 : 135, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.28);
    g.gain.setValueAtTime(vol * 0.95, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
    osc.connect(g).connect(destination);
    osc.start(start);
    osc.stop(start + 0.34);
    return;
  }

  if (cue === 'ding' || cue === 'tada') {
    const notes = cue === 'tada' ? [523.25, 659.25, 783.99] : [880, 1318.5];
    notes.forEach((freq, idx) => {
      const t0 = start + idx * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol * 0.45, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      osc.connect(g).connect(destination);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });
    return;
  }

  if (cue === 'click' || cue === 'tick') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(cue === 'click' ? 1200 : 880, start);
    osc.frequency.exponentialRampToValueAtTime(240, start + 0.045);
    g.gain.setValueAtTime(vol * 0.6, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.055);
    osc.connect(g).connect(destination);
    osc.start(start);
    osc.stop(start + 0.06);
    return;
  }

  if (cue === 'buzzer' || cue === 'warning') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, start);
    g.gain.setValueAtTime(vol * 0.3, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    osc.connect(g).connect(destination);
    osc.start(start);
    osc.stop(start + 0.2);
    return;
  }

  // Default pop / classic transition
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  const baseFreq = 420 + (variant % 4) * 85;
  osc.frequency.setValueAtTime(baseFreq, start);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.55, start + 0.11);
  g.gain.setValueAtTime(vol * 0.68, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
  osc.connect(g).connect(destination);
  osc.start(start);
  osc.stop(start + 0.15);
}

/**
 * Play procedural Web Audio SFX on live preview transitions or interactive feedback
 */
export function playTransitionSfx(
  mode: 'cinematic' | 'classic',
  volumePct = 60,
  variant = 0,
  cueName?: string
) {
  try {
    const ctx = getAudioCtx();
    scheduleProceduralSfxCue(
      ctx,
      ctx.destination,
      cueName || (mode === 'cinematic' ? 'whoosh' : 'pop'),
      ctx.currentTime,
      volumePct / 100,
      mode,
      variant
    );
  } catch {
    // Ignore autoplay lock errors before user interaction
  }
}

/**
 * Synthesizes a warm, royalty-free stereo background music buffer directly in Web Audio
 * (zero copyright risk, works offline in preview and MP4 export!).
 */
export function synthesizeBuiltInBgmBuffer(
  ctx: BaseAudioContext,
  trackId: BuiltInBgmId,
  durationSec: number
): AudioBuffer | null {
  const track = BUILT_IN_BGM_TRACKS.find((t) => t.id === trackId);
  if (!track || track.id === 'none' || !track.chords.length) return null;

  const sampleRate = ctx.sampleRate;
  const totalDur = Math.max(4, durationSec);
  const length = Math.ceil(totalDur * sampleRate);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const beatSec = 60 / track.bpm;
  const barSec = beatSec * 4;
  const isWarm = track.id === 'acoustic-warm' || track.id === 'lofi-focus';

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barSec) % track.chords.length;
    const chord = track.chords[barIdx];
    const beatPos = (t % beatSec) / beatSec;

    // Warm pad chord
    let pad = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      pad += Math.sin(2 * Math.PI * f * t) * 0.22;
      pad += Math.sin(2 * Math.PI * (f * 0.5) * t) * 0.14;
    }
    pad /= chord.length;

    // Subtle arpeggio / pulse for rhythmic momentum
    const arpIdx = Math.floor(t / (beatSec / 2)) % chord.length;
    const arpEnv = Math.exp(-((t % (beatSec / 2)) * (isWarm ? 5 : 8)));
    const arp = Math.sin(2 * Math.PI * (chord[arpIdx] * 2) * t) * arpEnv * (isWarm ? 0.08 : 0.12);

    // Gentle low kick pulse on upbeat tracks
    const kickEnv = Math.exp(-beatPos * 14);
    const kick =
      isWarm ? 0 : Math.sin(2 * Math.PI * (55 + 45 * kickEnv) * t) * kickEnv * 0.16;

    // Smooth fade-in and fade-out at track edges
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, Math.max(0, (totalDur - t) / 1.0));
    const mix = (pad + arp + kick) * fadeIn * fadeOut * 0.42;

    left[i] = mix + Math.sin(2 * Math.PI * chord[0] * t) * 0.02;
    right[i] = mix - Math.sin(2 * Math.PI * chord[0] * t) * 0.02;
  }

  return buffer;
}

export function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const frames = buffer.length;
  const pcm = new Int16Array(frames * channels);
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i] || 0));
      pcm[i * channels + ch] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
  }
  return encodeWavFromPcm16(new Uint8Array(pcm.buffer), sampleRate, channels);
}

export async function getBuiltInBgmPreviewUrl(trackId: BuiltInBgmId): Promise<string | null> {
  if (!trackId || trackId === 'none') return null;
  const cached = bgmPreviewCache.get(trackId);
  if (cached) return cached;
  const offline = new OfflineAudioContext(2, 44100 * 16, 44100);
  const buf = synthesizeBuiltInBgmBuffer(offline, trackId, 16);
  if (!buf) return null;
  const wav = encodeAudioBufferToWavBlob(buf);
  const url = await blobToDataUrl(wav);
  bgmPreviewCache.set(trackId, url);
  return url;
}

/**
 * Play quick narrator voice sample via browser SpeechSynthesis
 */
export function playVoiceSample(voiceId: string, sampleText?: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const preset = GEMINI_VOICES.find((v) => v.id === voiceId) || GEMINI_VOICES[0];
  const utter = new SpeechSynthesisUtterance(
    sampleText ||
      `Halo, saya ${preset.id}. Suara narator ini siap membawakan cerita videomu dengan jelas dan menarik.`
  );
  utter.lang = 'id-ID';
  utter.pitch = preset.pitch;
  utter.rate = preset.rate;
  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
  if (idVoice) utter.voice = idVoice;
  window.speechSynthesis.speak(utter);
}

export function encodeWavFromPcm16(pcmBytes: Uint8Array, sampleRate = 24000, channels = 1): Blob {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  const byteRate = sampleRate * channels * 2;
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.byteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.byteLength, true);
  const copy = new Uint8Array(pcmBytes.byteLength);
  copy.set(pcmBytes);
  return new Blob([header, copy.buffer], { type: 'audio/wav' });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca data audio.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Generate Voiceover Audio via:
 * 1) User's own Gemini API Key (or OpenAI-compatible /audio/speech)
 * 2) Managed Vercel serverless proxy (/api/ai action: 'tts')
 * 3) Google Apps Script backend proxy (generateGeminiTts)
 * 4) Gentle rhythmic marimba guide WAV fallback (no harsh buzz!)
 */
export async function generateAiVoiceover(params: {
  apiMode: 'openai-compatible' | 'gemini-native';
  apiBaseUrl: string;
  apiKey: string;
  ttsModel?: string;
  voiceId: string;
  scriptText: string;
  speakingStyle: string;
  driveBackendUrl?: string;
  sessionToken?: string;
}): Promise<{
  dataUrl: string;
  sizeBytes: number;
  durationSec: number;
  fileName: string;
  isDemoFallback: boolean;
}> {
  const cleanKey = params.apiKey.trim();
  const baseUrl = params.apiBaseUrl.trim().replace(/\/+$/, '');
  const prompt = params.speakingStyle
    ? `${params.speakingStyle}\n\nBacakan naskah berikut dengan natural:\n${params.scriptText}`
    : params.scriptText;

  const pcmBase64ToResult = async (base64Data: string, mimeType = '') => {
    const bin = atob(base64Data);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const wavBlob = mimeType.includes('wav')
      ? new Blob([bytes], { type: 'audio/wav' })
      : encodeWavFromPcm16(bytes, 24000, 1);
    const dataUrl = await blobToDataUrl(wavBlob);
    const durationSec = await measureAudioDuration(dataUrl);
    return {
      dataUrl,
      sizeBytes: wavBlob.size,
      durationSec,
      fileName: `suara-${params.voiceId.toLowerCase()}.wav`,
      isDemoFallback: false,
    };
  };

  if (cleanKey) {
    const isGemini =
      params.apiMode === 'gemini-native' ||
      baseUrl.includes('generativelanguage.googleapis.com');

    if (isGemini) {
      try {
        const root = baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
        const endpoint = `${root}/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(cleanKey)}`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: params.voiceId,
                  },
                },
              },
            },
          }),
        });
        if (res.ok) {
          const json = await res.json();
          const inline = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (inline?.data) return await pcmBase64ToResult(inline.data, inline.mimeType);
        }
      } catch {
        // Fall through
      }
    } else if (baseUrl) {
      try {
        const openaiVoiceMap: Record<string, string> = {
          Charon: 'onyx',
          Fenrir: 'echo',
          Orus: 'ash',
          Iapetus: 'alloy',
          Algenib: 'fable',
          Umbriel: 'onyx',
          Achird: 'echo',
          Aoede: 'nova',
          Kore: 'shimmer',
          Leda: 'coral',
          Zephyr: 'sage',
          Puck: 'alloy',
        };
        const res = await fetch(`${baseUrl}/audio/speech`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cleanKey}`,
          },
          body: JSON.stringify({
            model: params.ttsModel?.trim() || 'tts-1',
            voice: openaiVoiceMap[params.voiceId] || 'alloy',
            input: params.scriptText,
            response_format: 'mp3',
          }),
        });
        if (res.ok) {
          const audioBlob = await res.blob();
          if (audioBlob.size > 1000) {
            const dataUrl = await blobToDataUrl(audioBlob);
            const durationSec = await measureAudioDuration(dataUrl);
            return {
              dataUrl,
              sizeBytes: audioBlob.size,
              durationSec,
              fileName: `suara-${params.voiceId.toLowerCase()}.mp3`,
              isDemoFallback: false,
            };
          }
        }
      } catch {
        // Fall through
      }
    }
  }

  // Try managed Vercel serverless proxy (/api/ai) on deployed hosts
  const isLocalHost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  if (!isLocalHost) {
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'tts',
          scriptText: params.scriptText,
          voiceId: params.voiceId,
          speakingStyle: params.speakingStyle,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; data?: string; mimeType?: string };
        if (json.ok && json.data) return await pcmBase64ToResult(json.data, json.mimeType);
      }
    } catch {
      // Fall through
    }
  }

  // Try Apps Script backend proxy (generateGeminiTts)
  if (params.driveBackendUrl?.trim() && params.sessionToken) {
    try {
      const res = await fetch(params.driveBackendUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'generateGeminiTts',
          args: [params.sessionToken, params.scriptText, params.voiceId, params.speakingStyle],
        }),
      });
      const text = await res.text();
      const json = JSON.parse(text) as { ok?: boolean; data?: string; mimeType?: string };
      if (json.ok && json.data) return await pcmBase64ToResult(json.data, json.mimeType);
    } catch {
      // Fall through
    }
  }

  // Gentle soft marimba pacing guide (never harsh robotic sine buzz!)
  const words = params.scriptText.trim().split(/\s+/).filter(Boolean).length;
  const durationSec = Math.max(8, Math.round((words / 2.6) * 10) / 10);
  const sampleRate = 16000;
  const totalSamples = Math.floor(durationSec * sampleRate);
  const pcm = new Int16Array(totalSamples);
  const notes = [261.63, 329.63, 392.0, 523.25];
  const stepSec = 0.55;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t / stepSec) % notes.length;
    const localT = t % stepSec;
    const env = Math.exp(-localT * 7.5);
    const val = Math.sin(2 * Math.PI * notes[noteIdx] * t) * env * 0.05;
    pcm[i] = Math.max(-32767, Math.min(32767, Math.floor(val * 32767)));
  }

  const wavBlob = encodeWavFromPcm16(new Uint8Array(pcm.buffer), sampleRate, 1);
  const dataUrl = await blobToDataUrl(wavBlob);
  return {
    dataUrl,
    sizeBytes: wavBlob.size,
    durationSec,
    fileName: `panduan-ritme-${params.voiceId.toLowerCase()}.wav`,
    isDemoFallback: true,
  };
}

/**
 * Analyzes voiceover RMS energy envelope (50ms windows) inside each scene cut
 * so word-level karaoke subtitle timestamps (`scene.wordAt`) follow real vocal cadence and skip silences!
 */
export async function alignScenesWordTimestamps(
  audioDataUrl: string | null,
  scenes: SceneItem[]
): Promise<SceneItem[]> {
  if (!audioDataUrl || !scenes.length) return scenes;
  try {
    const res = await fetch(audioDataUrl);
    const arrBuf = await res.arrayBuffer();
    const ctx = getAudioCtx();
    const audioBuf = await ctx.decodeAudioData(arrBuf.slice(0));
    const samples = audioBuf.getChannelData(0);
    const sr = audioBuf.sampleRate;
    const winSamples = Math.max(1, Math.floor(sr * 0.05));

    let sceneStartSec = 0;
    return scenes.map((sc) => {
      const dur = Math.max(0.5, sc.duration || 4);
      const startIdx = Math.floor(sceneStartSec * sr);
      const endIdx = Math.min(samples.length, Math.floor((sceneStartSec + dur) * sr));
      const words = sc.narration.trim().split(/\s+/).filter(Boolean);
      sceneStartSec += dur;

      if (!words.length || endIdx <= startIdx + winSamples) return sc;

      // Compute RMS windows for this scene
      const rms: number[] = [];
      let maxRms = 0.001;
      for (let p = startIdx; p < endIdx; p += winSamples) {
        let sum = 0;
        const limit = Math.min(endIdx, p + winSamples);
        for (let k = p; k < limit; k += 4) {
          sum += samples[k] * samples[k];
        }
        const val = Math.sqrt(sum / Math.max(1, (limit - p) / 4));
        rms.push(val);
        if (val > maxRms) maxRms = val;
      }

      const activeIndices = rms
        .map((v, i) => (v > maxRms * 0.14 ? i : -1))
        .filter((i) => i >= 0);

      const activeStart = activeIndices.length ? activeIndices[0] * 0.05 : 0.08;
      const activeEnd = activeIndices.length
        ? Math.min(dur - 0.05, (activeIndices[activeIndices.length - 1] + 1) * 0.05)
        : Math.max(0.4, dur - 0.1);
      const span = Math.max(0.3, activeEnd - activeStart);

      const weights = words.map((w) => Math.max(1, w.replace(/[^\p{L}\p{N}]/gu, '').length * 0.6 + 1));
      const totalWeight = weights.reduce((a, b) => a + b, 0);

      let acc = 0;
      const wordAt = weights.map((wt) => {
        const at = Number((activeStart + (acc / totalWeight) * span).toFixed(2));
        acc += wt;
        return at;
      });
      return { ...sc, wordAt };
    });
  } catch {
    return scenes;
  }
}

export function measureAudioDuration(src: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      resolve(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 25);
    };
    audio.onerror = () => resolve(25);
    audio.src = src;
  });
}

export async function extractWaveformPeaks(dataUrl: string | null, barCount = 140): Promise<number[]> {
  if (!dataUrl) {
    return Array.from({ length: barCount }, (_, i) => {
      const wave = Math.abs(Math.sin(i * 0.27) * Math.cos(i * 0.11));
      return 0.15 + wave * 0.78;
    });
  }
  try {
    const res = await fetch(dataUrl);
    const arrayBuf = await res.arrayBuffer();
    const ctx = getAudioCtx();
    const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));
    const raw = audioBuf.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(raw.length / barCount));
    const peaks: number[] = [];
    let maxPeak = 0.01;
    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      const start = i * blockSize;
      for (let j = 0; j < blockSize && start + j < raw.length; j += 4) {
        sum += Math.abs(raw[start + j]);
      }
      const avg = sum / Math.max(1, blockSize / 4);
      peaks.push(avg);
      if (avg > maxPeak) maxPeak = avg;
    }
    return peaks.map((p) => Math.max(0.08, Math.min(1, p / maxPeak)));
  } catch {
    return Array.from({ length: barCount }, (_, i) => 0.18 + Math.abs(Math.sin(i * 0.35)) * 0.72);
  }
}
