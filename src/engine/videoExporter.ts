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
 * Render the entire motion-graphics project to a real downloadable MP4 file
 * directly in the browser using WebCodecs (H.264 + mp4-muxer), with automatic
 * MediaRecorder fallback if WebCodecs H.264 is unsupported.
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
    message: 'Memuat font & aset visual proyek...',
  });

  await document.fonts.ready;
  await preloadProjectImages(project);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Kanvas 2D tidak tersedia di browser ini.');

  // Check WebCodecs H.264 support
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
  project: Project;
  style: StyleDefinition;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; extension: 'mp4' }> {
  const { canvas, ctx, width, height, fps, totalFrames, codec, bitrate, project, style, onProgress, signal } = params;

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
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

    // Yield periodically to prevent UI freeze & handle encoder backpressure
    if (encoder.encodeQueueSize > 12) {
      await new Promise((r) => setTimeout(r, 8));
    } else if (frameIdx % 6 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }

    if (frameIdx % 5 === 0 || frameIdx === totalFrames - 1) {
      const pct = Math.min(94, Math.round(5 + (frameIdx / totalFrames) * 89));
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
    percent: 96,
    currentFrame: totalFrames,
    totalFrames,
    message: 'Mengemas file video MP4...',
  });

  await encoder.flush();
  encoder.close();
  muxer.finalize();

  onProgress({
    phase: 'done',
    percent: 100,
    currentFrame: totalFrames,
    totalFrames,
    message: 'Video MP4 siap diunduh!',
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
  project: Project;
  style: StyleDefinition;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; extension: 'mp4' | 'webm' }> {
  const { canvas, ctx, width, height, fps, totalDuration, totalFrames, project, style, onProgress, signal } = params;

  const stream = canvas.captureStream(fps);
  const mimeCandidates = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start();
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
        message: `Merekam video real-time (${elapsedSec.toFixed(1)}s / ${totalDuration.toFixed(1)}s)...`,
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
    message: 'Video selesai dirender!',
  });

  return {
    blob,
    extension: mimeType.includes('mp4') ? 'mp4' : 'webm',
  };
}
