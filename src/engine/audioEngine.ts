import { GEMINI_VOICES } from '../data/presets';

let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Play procedural Web Audio SFX on scene transitions or interactive feedback
 */
export function playTransitionSfx(
  mode: 'cinematic' | 'classic',
  volumePct = 60,
  variant = 0
) {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    const gainVal = Math.max(0.01, Math.min(0.6, (volumePct / 100) * 0.35));

    if (mode === 'cinematic') {
      // Layered cinematic whoosh + soft sub impact
      const bufferSize = Math.floor(ctx.sampleRate * 0.38);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(240 + (variant % 3) * 110, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.36);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.38);

      // Sub chime
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.25);
      oscGain.gain.setValueAtTime(gainVal * 0.55, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(oscGain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      // Classic crisp UI pop / chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 440 + (variant % 4) * 90;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.12);
      gain.gain.setValueAtTime(gainVal * 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  } catch {
    // Ignore autoplay lock errors before user interaction
  }
}

/**
 * Play quick narrator voice sample via browser SpeechSynthesis
 */
export function playVoiceSample(voiceId: string, sampleText?: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const preset = GEMINI_VOICES.find((v) => v.id === voiceId) || GEMINI_VOICES[0];
  const utter = new SpeechSynthesisUtterance(
    sampleText || `Halo, saya ${preset.id}. Suara narator ini siap membawakan cerita videomu dengan jelas dan menarik.`
  );
  utter.lang = 'id-ID';
  utter.pitch = preset.pitch;
  utter.rate = preset.rate;
  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
  if (idVoice) utter.voice = idVoice;
  window.speechSynthesis.speak(utter);
}

/**
 * Encode raw PCM (16-bit signed LE) or Float32Array into WAV Blob
 */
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
 * 1) Google Gemini Native TTS (`gemini-2.5-flash-preview-tts`) when using Gemini API
 * 2) OpenAI-compatible `/audio/speech` endpoint (e.g. OpenAI, router.ariaseta.com/v1, etc.)
 * 3) Local demo narrator WAV fallback so waveform & scene cuts always work offline
 */
export async function generateAiVoiceover(params: {
  apiMode: 'openai-compatible' | 'gemini-native';
  apiBaseUrl: string;
  apiKey: string;
  ttsModel?: string;
  voiceId: string;
  scriptText: string;
  speakingStyle: string;
}): Promise<{ dataUrl: string; sizeBytes: number; durationSec: number; fileName: string; isDemoFallback: boolean }> {
  const cleanKey = params.apiKey.trim();
  const baseUrl = params.apiBaseUrl.trim().replace(/\/+$/, '');
  const prompt = params.speakingStyle
    ? `${params.speakingStyle}\n\nBacakan naskah berikut dengan natural:\n${params.scriptText}`
    : params.scriptText;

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
          if (inline?.data) {
            const bin = atob(inline.data);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const wavBlob =
              inline.mimeType && inline.mimeType.includes('wav')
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
          }
        }
      } catch {
        // Fall through to demo fallback
      }
    } else if (baseUrl) {
      // OpenAI-compatible /audio/speech endpoint (OpenAI, custom routers supporting TTS)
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
        // Fall through to demo fallback
      }
    }
  }

  // Demo fallback: create a gentle rhythmic speech-cadence guide WAV matching the script length
  const words = params.scriptText.trim().split(/\s+/).filter(Boolean).length;
  const durationSec = Math.max(8, Math.round((words / 2.6) * 10) / 10);
  const sampleRate = 16000;
  const totalSamples = Math.floor(durationSec * sampleRate);
  const pcm = new Int16Array(totalSamples);
  const voicePreset = GEMINI_VOICES.find((v) => v.id === params.voiceId) || GEMINI_VOICES[0];
  const baseHz = voicePreset.gender === 'female' ? 235 : 145;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const syllableEnv = Math.max(0, Math.sin(t * Math.PI * 5.2)) * Math.max(0, Math.sin(t * Math.PI * 0.7 + 0.4));
    const formant =
      Math.sin(2 * Math.PI * baseHz * t) * 0.45 +
      Math.sin(2 * Math.PI * (baseHz * 2.02) * t) * 0.25 +
      Math.sin(2 * Math.PI * (baseHz * 3.1) * t) * 0.12;
    const val = formant * syllableEnv * 0.18;
    pcm[i] = Math.max(-32767, Math.min(32767, Math.floor(val * 32767)));
  }

  const wavBlob = encodeWavFromPcm16(new Uint8Array(pcm.buffer), sampleRate, 1);
  const dataUrl = await blobToDataUrl(wavBlob);
  return {
    dataUrl,
    sizeBytes: wavBlob.size,
    durationSec,
    fileName: `demo-narator-${params.voiceId.toLowerCase()}.wav`,
    isDemoFallback: true,
  };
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

/**
 * Extract normalized waveform peaks (0.05 .. 1.0) from an audio DataURL for waveform canvas rendering
 */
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
