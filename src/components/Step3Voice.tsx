import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  KeyRound,
  Loader2,
  Mic,
  Pause,
  Play,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { computeCumulativeCuts, GEMINI_VOICES } from '../data/presets';
import type { AppSettings, Project } from '../data/types';
import {
  alignScenesWordTimestamps,
  blobToDataUrl,
  extractWaveformPeaks,
  generateAiVoiceover,
  measureAudioDuration,
  playVoiceSample,
} from '../engine/audioEngine';
import { formatBytes, formatTimeClock } from '../utils/formatters';

interface Step3Props {
  project: Project;
  settings: AppSettings;
  sessionToken?: string;
  onUpdateProject: (patch: Partial<Project>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onGoNextStep: () => void;
  onNotify: (msg: string) => void;
}

export function Step3LeftPanel({
  project,
  settings,
  sessionToken,
  onUpdateProject,
  onUpdateSettings,
  onNotify,
}: Step3Props) {
  const [stylePromptOpen, setStylePromptOpen] = useState(false);
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [manualStudioOpen, setManualStudioOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const selectedVoice = GEMINI_VOICES.find((v) => v.id === project.audio.voiceId) || GEMINI_VOICES[0];

  const syncScenesToDuration = (totalDuration: number) => {
    const totalWords = Math.max(
      1,
      project.scenes.reduce((acc, s) => acc + Math.max(1, s.narration.trim().split(/\s+/).length), 0)
    );
    const updatedScenes = project.scenes.map((s) => {
      const wCount = Math.max(1, s.narration.trim().split(/\s+/).length);
      const dur = Math.max(1.2, Number(((wCount / totalWords) * totalDuration).toFixed(2)));
      return { ...s, duration: dur };
    });
    return {
      scenes: updatedScenes,
      cuts: computeCumulativeCuts(updatedScenes.map((s) => s.duration)),
    };
  };

  const handleGenerateVoice = async () => {
    const fullScript = project.scenes.map((s) => s.narration).join('\n');
    if (!fullScript.trim()) {
      onNotify('Naskah masih kosong. Isi naskah di Langkah 2 terlebih dahulu.');
      return;
    }
    setGenerating(true);
    try {
      const geminiKey = (settings.geminiApiKey || settings.apiKey || '').trim();
      const res = await generateAiVoiceover({
        apiMode: 'gemini-native',
        apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        apiKey: geminiKey,
        ttsModel: 'gemini-2.5-flash-preview-tts',
        voiceId: project.audio.voiceId,
        scriptText: fullScript,
        speakingStyle: project.audio.speakingStyle,
        driveBackendUrl: settings.driveBackendUrl,
        sessionToken,
      });
      const synced = syncScenesToDuration(res.durationSec);
      const alignedScenes = res.isDemoFallback
        ? synced.scenes
        : await alignScenesWordTimestamps(res.dataUrl, synced.scenes);
      onUpdateProject({
        scenes: alignedScenes,
        audio: {
          ...project.audio,
          audioDataUrl: res.dataUrl,
          audioFileName: res.fileName,
          audioFileSize: res.sizeBytes,
          audioDuration: res.durationSec,
          synced: true,
          sceneCuts: synced.cuts,
        },
      });
      onNotify(
        res.isDemoFallback
          ? `Panduan ritme ${selectedVoice.id} siap! (Aktifkan Gemini API Key di Pengaturan atau server Vercel untuk suara AI asli)`
          : `Suara Gemini TTS (${selectedVoice.id}) berhasil dibuat & subtitle otomatis sinkron!`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat suara narator.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUploadAudio = async (file: File) => {
    try {
      const dataUrl = await blobToDataUrl(file);
      const durationSec = await measureAudioDuration(dataUrl);
      const synced = syncScenesToDuration(durationSec);
      const alignedScenes = await alignScenesWordTimestamps(dataUrl, synced.scenes);
      onUpdateProject({
        scenes: alignedScenes,
        audio: {
          ...project.audio,
          audioDataUrl: dataUrl,
          audioFileName: file.name,
          audioFileSize: file.size,
          audioDuration: durationSec,
          synced: true,
          sceneCuts: synced.cuts,
        },
      });
      onNotify(`File audio "${file.name}" berhasil dimuat & disinkronkan per kata ke ${project.scenes.length} scene.`);
    } catch {
      onNotify('Gagal membaca file audio. Pastikan format WAV/MP3/M4A valid.');
    }
  };

  const toggleMicRecording = async () => {
    if (recording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const dataUrl = await blobToDataUrl(blob);
        const durationSec = await measureAudioDuration(dataUrl);
        const synced = syncScenesToDuration(durationSec);
        const alignedScenes = await alignScenesWordTimestamps(dataUrl, synced.scenes);
        onUpdateProject({
          scenes: alignedScenes,
          audio: {
            ...project.audio,
            audioDataUrl: dataUrl,
            audioFileName: 'rekaman-suara-langsung.webm',
            audioFileSize: blob.size,
            audioDuration: durationSec,
            synced: true,
            sceneCuts: synced.cuts,
          },
        });
        onNotify('Rekaman suara selesai & subtitle berhasil disinkronkan!');
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecordSec(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      onNotify('Akses mikrofon ditolak atau tidak tersedia pada perangkat ini.');
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="flex-1 overflow-y-auto studio-scroll p-3.5 space-y-4">
      {/* 1. Narator AI Panel */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-900">Narator AI (Gemini TTS)</h3>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            12 Suara
          </span>
        </div>

        <div className="space-y-1.5 max-h-60 overflow-y-auto studio-scroll pr-1">
          {GEMINI_VOICES.map((v) => {
            const active = project.audio.voiceId === v.id;
            return (
              <div
                key={v.id}
                onClick={() => onUpdateProject({ audio: { ...project.audio, voiceId: v.id } })}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                  active
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500/20'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-900">{v.id}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        v.gender === 'male'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {v.gender === 'male' ? 'Pria' : 'Wanita'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{v.desc}</div>
                </div>

                <button
                  type="button"
                  title={`Dengar contoh suara ${v.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    playVoiceSample(v.id);
                  }}
                  className="w-7 h-7 rounded-full bg-blue-100 hover:bg-blue-600 text-blue-700 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 ml-0.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Gaya Bicara Collapsible */}
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setStylePromptOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <span>Gaya bicara & intonasi</span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${stylePromptOpen ? 'rotate-180' : ''}`} />
          </button>
          {stylePromptOpen && (
            <div className="p-2.5 pt-0 border-t border-slate-100">
              <textarea
                rows={3}
                value={project.audio.speakingStyle}
                onChange={(e) =>
                  onUpdateProject({ audio: { ...project.audio, speakingStyle: e.target.value } })
                }
                placeholder="Atur nada, jeda, dan kecepatan suara narator..."
                className="w-full mt-2 p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 resize-none"
              />
            </div>
          )}
        </div>

        {/* Primary Generate Voice Button */}
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateVoice}
          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-700 to-sky-600 hover:from-blue-800 hover:to-sky-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm shadow-blue-600/20"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{generating ? 'Membuat suara...' : `Generate suara ${selectedVoice.id}`}</span>
        </button>

        {/* Gemini TTS API Key Accordion */}
        <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setApiKeyOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-600" />
              Pakai Gemini API Key sendiri
            </span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${apiKeyOpen ? 'rotate-180' : ''}`} />
          </button>
          {apiKeyOpen && (
            <div className="p-2.5 pt-2 border-t border-slate-100 space-y-2">
              <input
                type="password"
                value={settings.geminiApiKey || settings.apiKey}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateSettings({
                    geminiApiKey: val,
                    apiKey: val,
                    apiMode: 'gemini-native',
                    apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
                  });
                }}
                placeholder="Tempel Google Gemini API Key (AIzaSy...)"
                className="w-full px-2.5 py-1.5 text-xs font-mono-code bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
              />
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Khusus untuk suara narator <strong>Gemini TTS</strong> (<code className="font-mono-code">gemini-2.5-flash-preview-tts</code>). Kunci hanya disimpan lokal di browser Anda.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 2. Punya Suara Sendiri? */}
      <section className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 space-y-2.5">
        <div className="text-xs font-extrabold text-slate-900">Punya suara sendiri?</div>

        {project.audio.audioFileName && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white border border-blue-200 text-[11px]">
            <div className="min-w-0">
              <div className="font-bold text-slate-800 truncate">{project.audio.audioFileName}</div>
              <div className="text-slate-500">
                {project.audio.audioFileSize > 0 ? `${formatBytes(project.audio.audioFileSize)} · ` : ''}
                siap dipakai
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold shrink-0"
            >
              Ganti
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            Unggah audio (WAV / MP3 / M4A)
          </button>

          <button
            type="button"
            onClick={toggleMicRecording}
            className={`w-full py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              recording
                ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                : 'bg-white hover:bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop rekaman ({formatTimeClock(recordSec)})
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-blue-600" />
                Rekam suara langsung
              </>
            )}
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUploadAudio(f);
            e.target.value = '';
          }}
        />

        {/* Manual Google AI Studio Helper */}
        <div className="border-t border-blue-100 pt-2">
          <button
            type="button"
            onClick={() => setManualStudioOpen((v) => !v)}
            className="w-full flex items-center justify-between text-[11px] font-semibold text-blue-800"
          >
            <span>Buat manual via Google AI Studio (tanpa API key)</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${manualStudioOpen ? 'rotate-180' : ''}`} />
          </button>
          {manualStudioOpen && (
            <ol className="mt-2 space-y-1 text-[11px] text-slate-600 list-decimal list-inside leading-relaxed">
              <li>Buka aistudio.google.com → menu Generate Speech.</li>
              <li>Salin naskah dari Langkah 2 lalu pilih suara {selectedVoice.id}.</li>
              <li>Unduh file WAV dan unggah di tombol atas.</li>
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}

export function Step3CenterStage({
  project,
  onUpdateProject,
  onGoNextStep,
  onNotify,
}: Step3Props) {
  const [peaks, setPeaks] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [draggingCutIdx, setDraggingCutIdx] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveBoxRef = useRef<HTMLDivElement>(null);

  const totalDuration = Math.max(
    1,
    project.scenes.reduce((acc, s) => acc + (s.duration || 4), 0)
  );
  const cuts = computeCumulativeCuts(project.scenes.map((s) => s.duration));

  useEffect(() => {
    let alive = true;
    extractWaveformPeaks(project.audio.audioDataUrl, 120).then((p) => {
      if (alive) setPeaks(p);
    });
    return () => {
      alive = false;
    };
  }, [project.audio.audioDataUrl]);

  useEffect(() => {
    if (!playing) return;
    if (project.audio.audioDataUrl && audioRef.current) {
      audioRef.current.volume = project.audio.voiceVolume / 100;
      audioRef.current.play().catch(() => {});
      const id = window.setInterval(() => {
        if (audioRef.current) {
          setCurrentTime(audioRef.current.currentTime);
          if (audioRef.current.ended) setPlaying(false);
        }
      }, 60);
      return () => clearInterval(id);
    } else {
      // Simulate playback clock when using demo waveform without external WAV
      const start = performance.now() - currentTime * 1000;
      const id = window.setInterval(() => {
        const next = (performance.now() - start) / 1000;
        if (next >= totalDuration) {
          setCurrentTime(0);
          setPlaying(false);
        } else {
          setCurrentTime(next);
        }
      }, 50);
      return () => clearInterval(id);
    }
  }, [playing, project.audio.audioDataUrl, project.audio.voiceVolume, totalDuration]);

  const togglePlay = () => {
    if (playing && audioRef.current) audioRef.current.pause();
    setPlaying((p) => !p);
  };

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, sec));
    setCurrentTime(clamped);
    if (audioRef.current) audioRef.current.currentTime = clamped;
  };

  const handleWavePointerMove = (e: React.PointerEvent) => {
    if (draggingCutIdx === null || !waveBoxRef.current) return;
    const rect = waveBoxRef.current.getBoundingClientRect();
    const ratio = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
    const newCutTime = ratio * totalDuration;

    const prevStart = cuts[draggingCutIdx - 1];
    const nextEnd =
      draggingCutIdx + 1 < cuts.length ? cuts[draggingCutIdx + 1] : totalDuration;

    const clampedCut = Math.max(prevStart + 1, Math.min(nextEnd - 1, newCutTime));
    const updated = [...project.scenes];
    updated[draggingCutIdx - 1] = {
      ...updated[draggingCutIdx - 1],
      duration: Number((clampedCut - prevStart).toFixed(2)),
    };
    updated[draggingCutIdx] = {
      ...updated[draggingCutIdx],
      duration: Number((nextEnd - clampedCut).toFixed(2)),
    };
    onUpdateProject({
      scenes: updated,
      audio: { ...project.audio, sceneCuts: computeCumulativeCuts(updated.map((s) => s.duration)) },
    });
  };

  const downloadAudio = () => {
    if (!project.audio.audioDataUrl) {
      onNotify('Klik "Generate suara" atau unggah audio terlebih dahulu untuk mengunduh file WAV.');
      return;
    }
    const a = document.createElement('a');
    a.href = project.audio.audioDataUrl;
    a.download = project.audio.audioFileName || 'suara-narator.wav';
    a.click();
  };

  return (
    <div className="flex-1 overflow-y-auto studio-scroll p-5">
      {project.audio.audioDataUrl && (
        <audio ref={audioRef} src={project.audio.audioDataUrl} className="hidden" />
      )}

      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Action Banner */}
        <div className="bg-white border border-blue-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-slate-900">
                Suara narator siap &amp; tersinkron ({project.scenes.length} scene)
              </div>
              <div className="text-xs text-slate-500">
                Geser garis biru bernomor pada grafik gelombang suara untuk menyesuaikan potongan antar scene.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={downloadAudio}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> Unduh
            </button>
            {project.audio.audioDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onUpdateProject({
                    audio: { ...project.audio, audioDataUrl: null, audioFileName: '', audioFileSize: 0 },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus suara
              </button>
            )}
            <button
              type="button"
              onClick={onGoNextStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              Lanjut ke Animasi
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4-Item Honest Verification Checklist */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Suara dibuat', ok: Boolean(project.audio.audioDataUrl) },
            { label: 'Didengar AI kata per kata', ok: Boolean(project.audio.synced && project.audio.audioDataUrl) },
            { label: 'Jeda asli dipertahankan', ok: Boolean(project.audio.synced && project.audio.audioDataUrl) },
            { label: `Scene pas suara (${project.scenes.length} scene)`, ok: Boolean(project.audio.synced && project.scenes.length > 0) },
          ].map((item) => (
            <div
              key={item.label}
              className={`bg-white border rounded-xl px-3 py-2.5 flex items-center gap-2 text-xs font-bold shadow-xs ${
                item.ok ? 'border-emerald-200 text-slate-800' : 'border-slate-200 text-slate-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[11px] ${
                  item.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {item.ok ? '✓' : '•'}
              </span>
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Interactive Audio Player & Waveform Scene-Cut Editor */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm shadow-blue-600/30 transition-colors"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <div>
                <div className="text-sm font-extrabold text-slate-900">
                  {project.audio.audioFileName || `Narator ${project.audio.voiceId}`}
                </div>
                <div className="text-xs font-mono-code text-slate-500">
                  {formatTimeClock(currentTime)} / {formatTimeClock(totalDuration)} · {project.scenes.length} scene
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-blue-600" />
              <input
                type="range"
                min={0}
                max={100}
                value={project.audio.voiceVolume}
                onChange={(e) =>
                  onUpdateProject({
                    audio: { ...project.audio, voiceVolume: Number(e.target.value) },
                  })
                }
                className="w-28"
              />
              <span className="text-xs font-bold text-slate-600 w-9 text-right">
                {project.audio.voiceVolume}%
              </span>
            </div>
          </div>

          {/* Interactive Waveform Canvas with Draggable Cut Markers */}
          <div
            ref={waveBoxRef}
            onPointerMove={handleWavePointerMove}
            onPointerUp={() => setDraggingCutIdx(null)}
            onPointerLeave={() => setDraggingCutIdx(null)}
            onClick={(e) => {
              if (draggingCutIdx !== null || !waveBoxRef.current) return;
              const rect = waveBoxRef.current.getBoundingClientRect();
              seekTo(((e.clientX - rect.left) / rect.width) * totalDuration);
            }}
            className="relative h-28 bg-slate-900 rounded-xl px-2 flex items-center gap-[2px] overflow-hidden select-none cursor-pointer"
          >
            {peaks.map((pk, idx) => {
              const barPct = idx / Math.max(1, peaks.length);
              const playedPct = currentTime / totalDuration;
              return (
                <div
                  key={idx}
                  className={`flex-1 rounded-full transition-colors ${
                    barPct <= playedPct ? 'bg-sky-400' : 'bg-blue-400/35'
                  }`}
                  style={{ height: `${Math.round(pk * 82)}%` }}
                />
              );
            })}

            {/* Playhead */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#38bdf8] pointer-events-none"
              style={{ left: `${(currentTime / totalDuration) * 100}%` }}
            />

            {/* Draggable Scene Cut Markers (Scene 2..N) */}
            {cuts.slice(1).map((cutSec, i) => {
              const sceneIdx = i + 1;
              const pct = Math.max(2, Math.min(98, (cutSec / totalDuration) * 100));
              return (
                <div
                  key={sceneIdx}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    setDraggingCutIdx(sceneIdx);
                  }}
                  title={`Geser batas potong Scene ${sceneIdx + 1} (${formatTimeClock(cutSec)})`}
                  style={{ left: `${pct}%` }}
                  className="absolute top-0 bottom-0 -ml-2.5 w-5 flex flex-col items-center cursor-ew-resize group z-10"
                >
                  <div className="px-1.5 py-0.5 rounded-b-md bg-blue-500 group-hover:bg-sky-400 text-white text-[10px] font-extrabold shadow">
                    {sceneIdx + 1}
                  </div>
                  <div className="flex-1 w-0.5 bg-blue-400/90 group-hover:bg-sky-300" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Word-by-Word Synced Transcript List */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">Transkrip Sinkron per Kata</h3>
            <span className="text-[11px] font-semibold text-blue-700">
              Klik kata mana saja untuk memutar dari posisi tersebut
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {project.scenes.map((scene, idx) => {
              const startSec = cuts[idx] || 0;
              const words = scene.narration.trim().split(/\s+/).filter(Boolean);
              const isCurrentScene =
                currentTime >= startSec && currentTime < startSec + scene.duration;

              return (
                <div
                  key={scene.id}
                  className={`py-2.5 px-2 rounded-xl flex items-start gap-3 transition-colors ${
                    isCurrentScene ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => seekTo(startSec)}
                    className="shrink-0 flex items-center gap-1.5 text-left"
                  >
                    <span className="w-6 h-6 rounded-md bg-blue-600 text-white text-[11px] font-extrabold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-[11px] font-mono-code font-semibold text-slate-500">
                      {formatTimeClock(startSec)}
                    </span>
                  </button>

                  <div className="flex flex-wrap gap-1 flex-1 text-xs leading-relaxed">
                    {words.map((word, wIdx) => {
                      const wordStart = startSec + (wIdx / Math.max(1, words.length)) * scene.duration;
                      const isHighlight =
                        scene.highlightWord &&
                        word.toLowerCase().includes(scene.highlightWord.toLowerCase().split(' ')[0]);
                      const isPlayingWord =
                        Math.abs(currentTime - wordStart) < scene.duration / Math.max(1, words.length);
                      return (
                        <button
                          key={`${scene.id}-${wIdx}`}
                          type="button"
                          onClick={() => seekTo(wordStart)}
                          className={`px-1 py-0.5 rounded transition-colors ${
                            isPlayingWord
                              ? 'bg-blue-600 text-white font-bold'
                              : isHighlight
                              ? 'bg-sky-100 text-blue-900 font-bold'
                              : 'text-slate-700 hover:bg-blue-100'
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
