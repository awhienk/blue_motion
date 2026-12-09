import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { Project, StyleDefinition } from '../data/types';
import { getResolutionDimensions } from '../utils/formatters';
import { preloadProjectImages, renderProjectFrame } from './canvasRenderer';

export type ExportQuality = 'auto' | '720p' | '1080p' | '4k';

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'muxing' | 'done';
  percent: number;
  currentFrame: number;
  totalFrames: number;
  message: string;
}

/**
 * Decode and mix project Voiceover + BGM (looped) into a single stereo 48kHz AudioBuffer
 * so exported MP4/WebM files include crystal-clear synchronized sound.
 */
async function buildMixedAudioBuffer(
  project: Project,
  totalDuration: number
): Promise<AudioBuffer | null> {
  const hasVoice = Boolean(project.audio.audioDataUrl && project.audio.voiceVolume > 0);
  const hasBgm = Boolean(project.audio.bgmDataUrl && project.audio.bgmVolume > 0);
  if (!hasVoice && !hasBgm) return null;

  try {
    const sampleRate = 48000;
    const totalSamples = Math.max(sampleRate, Math.ceil(totalDuration * sampleRate));
    const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

    const decodeSource = async (dataUrl: string): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(dataUrl);
        const arrBuf = await res.arrayBuffer();
        return await offline.decodeAudioData(arrBuf);
      } catch {
        return null;
      }
    };

    let addedAny = false;

    if (hasVoice && project.audio.audioDataUrl) {
      const voiceBuf = await decodeSource(project.audio.audioDataUrl);
      if (voiceBuf) {
        const src = offline.createBufferSource();
        src.buffer = voiceBuf;
        const gain = offline.createGain();
        gain.gain.value = Math.max(0, Math.min(1.5, project.audio.voiceVolume / 100));
        src.connect(gain).connect(offline.destination);
        src.start(0);
        addedAny = true;
      }
    }

    if (hasBgm && project.audio.bgmDataUrl) {
      const bgmBuf = await decodeSource(project.audio.bgmDataUrl);
      if (bgmBuf) {
        const src = offline.createBufferSource();
        src.buffer = bgmBuf;
        src.loop = true;
        const gain = offline.createGain();
        gain.gain.value = Math.max(0, Math.min(1, project.audio.bgmVolume / 100));
        src.connect(gain).connect(offline.destination);
        src.start(0);
        addedAny = true;
      }
    }

    if (!addedAny) return null;
    return await offline.startRendering();
  } catch {
    return null;
  }
}

/**
 * Render the entire motion-graphics project to a real downloadable MP4 file
 * directly in the browser using WebCodecs (H.264 + AAC via mp4-muxer), with automatic
 * MediaRecorder (video + mixed audio) fallback if WebCodecs is unsupported.
 */
export async function exportProjectToMp4(params: {
  project: Project;
  style: StyleDefinition;
  quality: ExportQuality;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; extension: 'mp4' | 'webm' }> {
  const { project, style, quality, onProgress, signal } = params;
  const { width, height } = getResolutionDimensions(project.aspectRatio, quality);
  const fps = 30;
  const totalDuration = Math.max(
    1,
    project.scenes.reduce((acc, s) => acc + Math.max(0.5, s.duration || 4), 0)
  );
  const totalFrames = Math.ceil(totalDuration * fps);

  onProgress({
    phase: 'preparing',
    percent: 2,
    currentFrame: 0,
    totalFrames,
    message: 'Memuat font, aset visual & mencampur audio proyek...',
  });

  await document.fonts.ready;
  await preloadProjectImages(project);
  const mixedAudio = await buildMixedAudioBuffer(project, totalDuration);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Kanvas 2D tidak tersedia di browser ini.');

  const supportsWebCodecs =
    typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

  if (supportsWebCodecs) {
    try {
      const codec = width * height > 1920 * 1080 ? 'avc1.640033' : 'avc1.4d002a';
      const bitrate = quality === '4k' ? 14_000_000 : quality === '1080p' ? 6_000_000 : 3_200_000;
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });

      if (support.supported) {
        return await renderWithWebCodecs({
          canvas,
          ctx,
          width,
          height,
          fps,
          totalFrames,
          codec,
          bitrate,
          mixedAudio,
          project,
          style,
          onProgress,
          signal,
        });
      }
    } catch {
      // Gracefully fall back to MediaRecorder below
    }
  }

  return await renderWithMediaRecorder({
    canvas,
    ctx,
    width,
    height,
    fps,
    totalDuration,
    totalFrames,
    mixedAudio,
    project,
    style,
    onProgress,
    signal,
  });
}

async function renderWithWebCodecs(params: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  fps: number;
  totalFrames: number;
  codec: string;
  bitrate: number;
  mixedAudio: AudioBuffer | null;
  project: Project;
  style: StyleDefinition;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; extension: 'mp4' }> {
  const {
    canvas,
    ctx,
    width,
    height,
    fps,
    totalFrames,
    codec,
    bitrate,
    mixedAudio,
    project,
    style,
    onProgress,
    signal,
  } = params;

  // Check if WebCodecs AudioEncoder supports AAC (`mp4a.40.2`)
  let canEncodeAudio = false;
  if (mixedAudio && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    try {
      const audioSupport = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: mixedAudio.numberOfChannels,
        sampleRate: mixedAudio.sampleRate,
        bitrate: 128_000,
      });
      canEncodeAudio = Boolean(audioSupport.supported);
    } catch {
      canEncodeAudio = false;
    }
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    ...(canEncodeAudio && mixedAudio
      ? {
          audio: {
            codec: 'aac' as const,
            numberOfChannels: mixedAudio.numberOfChannels,
            sampleRate: mixedAudio.sampleRate,
          },
        }
      : {}),
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure({
    codec,
    width,
    height,
    bitrate,
    framerate: fps,
  });

  const frameDurationUs = Math.round(1_000_000 / fps);

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (signal?.aborted) {
      encoder.close();
      throw new Error('Proses export dibatalkan oleh pengguna.');
    }
    if (encodeError) throw encodeError;

    const timeSec = frameIdx / fps;
    renderProjectFrame(ctx, width, height, project, style, timeSec);

    const videoFrame = new VideoFrame(canvas, {
      timestamp: frameIdx * frameDurationUs,
      duration: frameDurationUs,
    });

    const isKeyFrame = frameIdx % (fps * 2) === 0;
    encoder.encode(videoFrame, { keyFrame: isKeyFrame });
    videoFrame.close();

    if (encoder.encodeQueueSize > 12) {
      await new Promise((r) => setTimeout(r, 8));
    } else if (frameIdx % 6 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }

    if (frameIdx % 5 === 0 || frameIdx === totalFrames - 1) {
      const pct = Math.min(90, Math.round(5 + (frameIdx / totalFrames) * 85));
      onProgress({
        phase: 'rendering',
        percent: pct,
        currentFrame: frameIdx + 1,
        totalFrames,
        message: `Merender frame ${frameIdx + 1} / ${totalFrames} (${width}×${height})...`,
      });
    }
  }

  onProgress({
    phase: 'muxing',
    percent: 92,
    currentFrame: totalFrames,
    totalFrames,
    message: canEncodeAudio
      ? 'Menyematkan audio narator & musik ke MP4...'
      : 'Mengemas file video MP4...',
  });

  await encoder.flush();
  encoder.close();

  // Encode & mux AAC audio track if available
  if (canEncodeAudio && mixedAudio) {
    try {
      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: () => {
          // Non-fatal: continue with video track
        },
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        numberOfChannels: mixedAudio.numberOfChannels,
        sampleRate: mixedAudio.sampleRate,
        bitrate: 128_000,
      });

      const channels = mixedAudio.numberOfChannels;
      const sampleRate = mixedAudio.sampleRate;
      const chunkFrames = 4096;
      const totalSamples = mixedAudio.length;

      for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
        const count = Math.min(chunkFrames, totalSamples - offset);
        // Planar Float32 layout (`f32-planar`)
        const planar = new Float32Array(count * channels);
        for (let ch = 0; ch < channels; ch++) {
          const chData = mixedAudio.getChannelData(ch);
          planar.set(chData.subarray(offset, offset + count), ch * count);
        }
        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfFrames: count,
          numberOfChannels: channels,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();
      audioEncoder.close();
    } catch {
      // If browser AAC encoding fails mid-way, finalize video cleanly
    }
  }

  muxer.finalize();

  onProgress({
    phase: 'done',
    percent: 100,
    currentFrame: totalFrames,
    totalFrames,
    message: canEncodeAudio ? 'Video MP4 + Audio siap diunduh!' : 'Video MP4 siap diunduh!',
  });

  return {
    blob: new Blob([target.buffer], { type: 'video/mp4' }),
    extension: 'mp4',
  };
}

async function renderWithMediaRecorder(params: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  fps: number;
  totalDuration: number;
  totalFrames: number;
  mixedAudio: AudioBuffer | null;
  project: Project;
  style: StyleDefinition;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; extension: 'mp4' | 'webm' }> {
  const {
    canvas,
    ctx,
    width,
    height,
    fps,
    totalDuration,
    totalFrames,
    mixedAudio,
    project,
    style,
    onProgress,
    signal,
  } = params;

  const videoStream = canvas.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  // Attach synchronized mixed audio stream to MediaRecorder if audio exists
  let liveAudioCtx: AudioContext | null = null;
  let liveSource: AudioBufferSourceNode | null = null;
  if (mixedAudio) {
    try {
      liveAudioCtx = new AudioContext({ sampleRate: mixedAudio.sampleRate });
      const dest = liveAudioCtx.createMediaStreamDestination();
      liveSource = liveAudioCtx.createBufferSource();
      liveSource.buffer = mixedAudio;
      liveSource.connect(dest);
      tracks.push(...dest.stream.getAudioTracks());
    } catch {
      liveAudioCtx = null;
      liveSource = null;
    }
  }

  const combinedStream = new MediaStream(tracks);
  const mimeCandidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const recorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 5_000_000 });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      try {
        liveSource?.stop();
        liveAudioCtx?.close().catch(() => {});
      } catch {
        // ignore
      }
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start();
  liveSource?.start(0);
  const startMs = performance.now();

  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (signal?.aborted) {
        recorder.stop();
        return reject(new Error('Proses export dibatalkan oleh pengguna.'));
      }
      const elapsedSec = (performance.now() - startMs) / 1000;
      if (elapsedSec >= totalDuration) {
        recorder.stop();
        return resolve();
      }
      renderProjectFrame(ctx, width, height, project, style, elapsedSec);
      const currentFrame = Math.min(totalFrames, Math.floor(elapsedSec * fps));
      onProgress({
        phase: 'rendering',
        percent: Math.min(96, Math.round(5 + (elapsedSec / totalDuration) * 90)),
        currentFrame,
        totalFrames,
        message: `Merekam video + audio (${elapsedSec.toFixed(1)}s / ${totalDuration.toFixed(1)}s)...`,
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const blob = await stopPromise;
  onProgress({
    phase: 'done',
    percent: 100,
    currentFrame: totalFrames,
    totalFrames,
    message: 'Video + Audio selesai dirender!',
  });

  return {
    blob,
    extension: mimeType.includes('mp4') ? 'mp4' : 'webm',
  };
}
