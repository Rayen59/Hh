import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, type StudioPanelTab } from './components/TopBar';
import { LeftDirectorSidebar } from './components/LeftDirectorSidebar';
import { RightInspector } from './components/RightInspector';
import { TimelineDock } from './components/TimelineDock';
import { ExportModal } from './components/ExportModal';
import {
  CREATURE_CATALOG,
  DEFAULT_AMBIENCE,
  DEFAULT_AUDIO,
  DEFAULT_EFFECTS,
  DEFAULT_SUBTITLES,
  MOOD_PRESETS,
  SAMPLE_CLIPS,
} from './data/presets';
import { HorrorCanvasRenderer } from './engine/horrorRenderer';
import { HorrorAudioEngine } from './engine/horrorAudio';
import type {
  AmbienceSettings,
  AudioSettings,
  CreatureLayer,
  CreatureType,
  DirectorPlanResponse,
  ExportAspectRatio,
  ExportResolution,
  JumpScareCue,
  JumpScareSound,
  MediaClip,
  MoodPreset,
  SubtitleCue,
  VisualEffects,
} from './types/studio';

function getCanvasDimensions(
  ratio: ExportAspectRatio,
  resolution: ExportResolution,
): { width: number; height: number } {
  const high = resolution === '1080p';
  switch (ratio) {
    case '9:16':
      return high ? { width: 1080, height: 1920 } : { width: 720, height: 1280 };
    case '1:1':
      return high ? { width: 1080, height: 1080 } : { width: 720, height: 720 };
    case '4:5':
      return high ? { width: 1080, height: 1350 } : { width: 720, height: 900 };
    case '16:9':
    default:
      return high ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
  }
}

const STORAGE_KEY = 'horror_studio_pro_state_v1';

interface PersistedStudioState {
  aspectRatio?: ExportAspectRatio;
  clips?: MediaClip[];
  effects?: VisualEffects;
  ambience?: AmbienceSettings;
  audio?: AudioSettings;
  creatures?: CreatureLayer[];
  jumpScares?: JumpScareCue[];
  subtitles?: SubtitleCue[];
}

function loadSavedState(): PersistedStudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedStudioState;
  } catch {
    return {};
  }
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);

  const [activeTab, setActiveTab] = useState<StudioPanelTab>('effects');
  const [aspectRatio, setAspectRatio] = useState<ExportAspectRatio>(
    saved.aspectRatio ?? '16:9',
  );
  const [clips, setClips] = useState<MediaClip[]>(
    saved.clips && saved.clips.length > 0
      ? saved.clips
      : SAMPLE_CLIPS.slice(0, 2),
  );
  const [effects, setEffects] = useState<VisualEffects>(
    saved.effects ? { ...DEFAULT_EFFECTS, ...saved.effects } : DEFAULT_EFFECTS,
  );
  const [ambience, setAmbience] = useState<AmbienceSettings>(
    saved.ambience
      ? { ...DEFAULT_AMBIENCE, ...saved.ambience }
      : DEFAULT_AMBIENCE,
  );
  const [audio, setAudio] = useState<AudioSettings>(
    saved.audio
      ? { ...DEFAULT_AUDIO, ...saved.audio, musicSrc: null, musicName: null }
      : DEFAULT_AUDIO,
  );
  const [creatures, setCreatures] = useState<CreatureLayer[]>(
    saved.creatures ?? [
      {
        id: 'c-init',
        type: 'shadow',
        label: 'Ombre',
        x: 50,
        y: 52,
        scale: 0.78,
        opacity: 68,
        flicker: true,
      },
    ],
  );
  const [jumpScares, setJumpScares] = useState<JumpScareCue[]>(
    saved.jumpScares ?? [
      {
        id: 'js-init',
        time: 5.5,
        duration: 0.65,
        intensity: 90,
        creatureType: 'ghost',
        sound: 'scream',
      },
    ],
  );
  const [subtitles, setSubtitles] = useState<SubtitleCue[]>(
    saved.subtitles ?? DEFAULT_SUBTITLES,
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const draggingCreatureRef = useRef<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<HorrorCanvasRenderer | null>(null);
  const audioEngineRef = useRef<HorrorAudioEngine | null>(null);

  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoCacheRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const activeVideoClipIdRef = useRef<string | null>(null);

  const manualJumpScareRef = useRef<{
    cue: JumpScareCue;
    startedAt: number;
  } | null>(null);
  const triggeredJumpScaresRef = useRef<Set<string>>(new Set());
  const lightningFlashRef = useRef<number>(0);
  const nextLightningAtRef = useRef<number>(2.5);

  const isExportingRef = useRef<boolean>(false);

  // Initialize renderer & audio engine once
  useEffect(() => {
    rendererRef.current = new HorrorCanvasRenderer();
    audioEngineRef.current = new HorrorAudioEngine();
    return () => {
      audioEngineRef.current?.dispose();
    };
  }, []);

  // Persist non-blob project configuration locally
  useEffect(() => {
    try {
      const serializableClips = clips.filter((c) => !c.src.startsWith('blob:'));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          aspectRatio,
          clips: serializableClips,
          effects,
          ambience,
          audio: { ...audio, musicSrc: null, musicName: null },
          creatures,
          jumpScares,
          subtitles,
        }),
      );
    } catch {
      // ignore quota error
    }
  }, [aspectRatio, clips, effects, ambience, audio, creatures, jumpScares, subtitles]);

  // Preload clip media elements
  useEffect(() => {
    for (const clip of clips) {
      if (clip.type === 'image') {
        if (!imageCacheRef.current.has(clip.id)) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = clip.src;
          imageCacheRef.current.set(clip.id, img);
        }
      } else if (!videoCacheRef.current.has(clip.id)) {
        const video = document.createElement('video');
        video.src = clip.src;
        video.crossOrigin = 'anonymous';
        video.playsInline = true;
        video.preload = 'auto';
        video.muted = false;
        videoCacheRef.current.set(clip.id, video);
      }
    }
  }, [clips]);

  const totalDuration = useMemo(
    () => clips.reduce((sum, c) => sum + c.duration, 0),
    [clips],
  );

  // Resolve clip at timeline t
  const resolveClipAtTime = useCallback(
    (t: number): { clip: MediaClip | null; localTime: number } => {
      if (clips.length === 0) return { clip: null, localTime: 0 };
      let acc = 0;
      for (const clip of clips) {
        if (t <= acc + clip.duration || clip === clips[clips.length - 1]) {
          return { clip, localTime: Math.max(0, t - acc) };
        }
        acc += clip.duration;
      }
      return { clip: clips[0], localTime: 0 };
    },
    [clips],
  );

  // Sync audio engine state
  useEffect(() => {
    audioEngineRef.current?.syncPlayback(isPlaying, audio);
    // Update attached video volumes
    for (const video of videoCacheRef.current.values()) {
      audioEngineRef.current?.attachVideoElement(
        video,
        audio.masterMuted ? 0 : audio.originalVolume,
      );
    }
  }, [isPlaying, audio]);

  // Helper to draw a specific timeline instant onto a target canvas
  const drawTimelineAt = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      t: number,
      allowAudioTriggers: boolean,
    ) => {
      const renderer = rendererRef.current;
      if (!renderer) return;

      const { clip, localTime } = resolveClipAtTime(t);
      let source: HTMLImageElement | HTMLVideoElement | null = null;

      if (clip) {
        if (clip.type === 'image') {
          const img = imageCacheRef.current.get(clip.id);
          if (img && img.complete && img.naturalWidth > 0) {
            source = img;
          }
        } else {
          const vid = videoCacheRef.current.get(clip.id);
          if (vid) {
            source = vid;
            if (activeVideoClipIdRef.current !== clip.id) {
              // Pause previously active videos
              for (const [vidId, vEl] of videoCacheRef.current.entries()) {
                if (vidId !== clip.id && !vEl.paused) vEl.pause();
              }
              activeVideoClipIdRef.current = clip.id;
              audioEngineRef.current?.attachVideoElement(
                vid,
                audio.masterMuted ? 0 : audio.originalVolume,
              );
            }
            const targetLocal = localTime % Math.max(0.1, vid.duration || clip.duration);
            if (Math.abs(vid.currentTime - targetLocal) > 0.25) {
              try {
                vid.currentTime = targetLocal;
              } catch {
                // ignore seek error before metadata
              }
            }
            if ((isPlaying || isExportingRef.current) && vid.paused) {
              void vid.play().catch(() => {});
            } else if (!isPlaying && !isExportingRef.current && !vid.paused) {
              vid.pause();
            }
          }
        }
      }

      // Check active programmed jump scare
      let activeJumpScare: { cue: JumpScareCue; progress: number } | null = null;
      for (const js of jumpScares) {
        if (t >= js.time && t <= js.time + js.duration) {
          activeJumpScare = {
            cue: js,
            progress: (t - js.time) / Math.max(0.1, js.duration),
          };
          if (allowAudioTriggers && !triggeredJumpScaresRef.current.has(js.id)) {
            triggeredJumpScaresRef.current.add(js.id);
            audioEngineRef.current?.triggerJumpScare(
              js.sound,
              audio.masterMuted ? 0 : audio.jumpScareSfxLevel,
            );
          }
          break;
        }
      }

      // Check manual test jump scare
      if (!activeJumpScare && manualJumpScareRef.current) {
        const elapsed =
          (performance.now() - manualJumpScareRef.current.startedAt) / 1000;
        const dur = manualJumpScareRef.current.cue.duration;
        if (elapsed <= dur) {
          activeJumpScare = {
            cue: manualJumpScareRef.current.cue,
            progress: elapsed / dur,
          };
        } else {
          manualJumpScareRef.current = null;
        }
      }

      // Storm lightning flash
      if (ambience.weather === 'storm' && (isPlaying || isExportingRef.current)) {
        if (t >= nextLightningAtRef.current) {
          lightningFlashRef.current = 1;
          nextLightningAtRef.current = t + 2.4 + Math.random() * 3.8;
          if (allowAudioTriggers && !audio.masterMuted) {
            audioEngineRef.current?.triggerThunder(ambience.weatherIntensity);
          }
        } else {
          lightningFlashRef.current = Math.max(
            0,
            lightningFlashRef.current - 0.08,
          );
        }
      } else {
        lightningFlashRef.current = 0;
      }

      renderer.renderFrame({
        ctx,
        width,
        height,
        time: t,
        clipLocalTime: localTime,
        clipDuration: clip?.duration ?? 4,
        source,
        effects,
        ambience,
        creatures,
        subtitles,
        activeJumpScare,
        lightningFlash: lightningFlashRef.current,
      });
    },
    [
      ambience,
      audio.jumpScareSfxLevel,
      audio.masterMuted,
      audio.originalVolume,
      creatures,
      effects,
      isPlaying,
      jumpScares,
      resolveClipAtTime,
      subtitles,
    ],
  );

  // Main real-time animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      let nextTime = currentTime;
      if (isPlaying && !isExportingRef.current && totalDuration > 0) {
        nextTime = currentTime + dt;
        if (nextTime >= totalDuration) {
          nextTime = 0;
          triggeredJumpScaresRef.current.clear();
          nextLightningAtRef.current = 2.0;
        }
        setCurrentTime(nextTime);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawTimelineAt(
            ctx,
            canvas.width,
            canvas.height,
            nextTime,
            isPlaying && !isExportingRef.current,
          );
        }
      }

      if (isPlaying || manualJumpScareRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentTime, drawTimelineAt, isPlaying, totalDuration]);

  // Also ensure canvas renders when paused and images finish loading or aspect ratio changes
  const previewDims = useMemo(
    () => getCanvasDimensions(aspectRatio, '720p'),
    [aspectRatio],
  );

  useEffect(() => {
    if (isPlaying) return;
    const timer = window.setTimeout(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        drawTimelineAt(ctx, canvas.width, canvas.height, currentTime, false);
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [
    aspectRatio,
    clips,
    effects,
    ambience,
    creatures,
    subtitles,
    jumpScares,
    currentTime,
    isPlaying,
    drawTimelineAt,
  ]);

  const handleTogglePlay = () => {
    audioEngineRef.current?.ensureContext();
    if (!isPlaying) {
      triggeredJumpScaresRef.current.clear();
      nextLightningAtRef.current = currentTime + 1.8;
    } else {
      for (const vid of videoCacheRef.current.values()) {
        if (!vid.paused) vid.pause();
      }
    }
    setIsPlaying((p) => !p);
  };

  const handleSeek = (t: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, t));
    triggeredJumpScaresRef.current.clear();
    nextLightningAtRef.current = clamped + 1.5;
    setCurrentTime(clamped);
  };

  const triggerTestJumpScare = (
    sound: JumpScareSound = 'scream',
    creatureType: CreatureType = 'ghost',
  ) => {
    audioEngineRef.current?.ensureContext();
    manualJumpScareRef.current = {
      startedAt: performance.now(),
      cue: {
        id: 'manual-js',
        time: currentTime,
        duration: 0.65,
        intensity: 95,
        creatureType,
        sound,
      },
    };
    audioEngineRef.current?.triggerJumpScare(
      sound,
      audio.masterMuted ? 0 : audio.jumpScareSfxLevel,
    );
    // Kick a quick render pulse if paused
    if (!isPlaying) {
      setCurrentTime((t) => t + 0.0001);
    }
  };

  // Upload handlers
  const handleUploadMediaFiles = (files: FileList) => {
    const newClips: MediaClip[] = [];
    Array.from(files).forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith('audio/')) {
        audioEngineRef.current?.setMusicTrack(url);
        setAudio((prev) => ({
          ...prev,
          musicName: file.name,
          musicSrc: url,
        }));
        return;
      }

      if (file.type.startsWith('video/')) {
        const clipId = `clip-${Date.now()}-${idx}`;
        const tempVideo = document.createElement('video');
        tempVideo.src = url;
        tempVideo.onloadedmetadata = () => {
          const dur = Math.min(30, Math.max(2, Math.round(tempVideo.duration * 10) / 10));
          setClips((prev) =>
            prev.map((c) => (c.id === clipId ? { ...c, duration: dur } : c)),
          );
        };
        newClips.push({
          id: clipId,
          name: file.name.replace(/\.[^/.]+$/, ''),
          type: 'video',
          src: url,
          duration: 6,
        });
      } else if (file.type.startsWith('image/')) {
        newClips.push({
          id: `clip-${Date.now()}-${idx}`,
          name: file.name.replace(/\.[^/.]+$/, ''),
          type: 'image',
          src: url,
          duration: 4.5,
        });
      }
    });

    if (newClips.length > 0) {
      setClips((prev) => [...prev, ...newClips]);
      setActiveTab('media');
    }
  };

  const handleUploadMusicFile = (file: File) => {
    const url = URL.createObjectURL(file);
    audioEngineRef.current?.setMusicTrack(url);
    setAudio((prev) => ({
      ...prev,
      musicName: file.name,
      musicSrc: url,
    }));
    setActiveTab('ambience');
  };

  const handleAddSampleClip = (sample: MediaClip) => {
    setClips((prev) => [
      ...prev,
      {
        ...sample,
        id: `${sample.id}-${Date.now()}`,
      },
    ]);
  };

  const handleMoveClip = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= clips.length) return;
    const copy = [...clips];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setClips(copy);
  };

  const handleReorderClips = (fromIndex: number, toIndex: number) => {
    const copy = [...clips];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    setClips(copy);
  };

  const handleAddCreature = (type: CreatureType) => {
    const entry = CREATURE_CATALOG.find((c) => c.type === type);
    setCreatures((prev) => [
      ...prev,
      {
        id: `creature-${Date.now()}`,
        type,
        label: entry?.label ?? type,
        x: 50,
        y: 52,
        scale: 0.9,
        opacity: 75,
        flicker: type === 'ghost' || type === 'shadow' || type === 'red-eyes',
      },
    ]);
  };

  const handleApplyMoodPreset = (mood: MoodPreset) => {
    const preset = MOOD_PRESETS[mood];
    setAmbience((prev) => ({ ...prev, mood }));
    setEffects((prev) => ({ ...prev, ...preset.effects }));
    setAudio((prev) => ({ ...prev, ...preset.audio }));
  };

  const handleAddSubtitle = (rtl: boolean) => {
    const start = Math.round(currentTime * 10) / 10;
    const end = Math.round(Math.min(totalDuration || 10, start + 3.0) * 10) / 10;
    setSubtitles((prev) => [
      ...prev,
      {
        id: `sub-${Date.now()}`,
        text: rtl ? 'لا تفتح الباب...' : 'Il est déjà derrière vous.',
        startTime: start,
        endTime: Math.max(start + 1.5, end),
        rtl,
        style: 'cinema',
        position: 'bottom',
        fontSize: 30,
      },
    ]);
  };

  // Gemini AI Director call
  const handleApplyAiPrompt = async (prompt: string): Promise<string> => {
    const res = await fetch('/api/ai/director', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, totalDuration }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Erreur serveur lors de la configuration IA.');
    }

    const plan = data as DirectorPlanResponse;
    setEffects((prev) => ({ ...prev, ...plan.effects }));
    setAmbience({
      mood: plan.mood,
      weather: plan.weather,
      weatherIntensity: plan.weatherIntensity,
    });
    setAudio((prev) => ({
      ...prev,
      ...plan.audio,
    }));

    if (plan.creature) {
      const catalog = CREATURE_CATALOG.find(
        (c) => c.type === plan.creature?.type,
      );
      setCreatures([
        {
          id: `ai-creature-${Date.now()}`,
          type: plan.creature.type,
          label: catalog?.label ?? plan.creature.type,
          x: plan.creature.x,
          y: plan.creature.y,
          scale: plan.creature.scale,
          opacity: plan.creature.opacity,
          flicker: plan.creature.flicker,
        },
      ]);
    }

    if (plan.jumpScare) {
      setJumpScares([
        {
          id: `ai-js-${Date.now()}`,
          time: Math.max(
            0.5,
            Math.min(Math.max(1, totalDuration - 0.8), plan.jumpScare.time),
          ),
          duration: 0.65,
          intensity: plan.jumpScare.intensity,
          creatureType: plan.jumpScare.creatureType,
          sound: plan.jumpScare.sound,
        },
      ]);
    }

    if (plan.subtitle && plan.subtitle.text) {
      setSubtitles([
        {
          id: `ai-sub-${Date.now()}`,
          text: plan.subtitle.text,
          startTime: 0.8,
          endTime: Math.max(2.5, Math.min(totalDuration || 8, 5.2)),
          rtl: plan.subtitle.rtl,
          style: plan.subtitle.style,
          position: 'bottom',
          fontSize: 32,
        },
      ]);
    }

    return plan.summary;
  };

  // Real Video + Mixed Audio Export via Canvas CaptureStream + MediaRecorder
  const handleStartExport = async ({
    aspectRatio: targetRatio,
    resolution,
    fps,
    onProgress,
  }: {
    aspectRatio: ExportAspectRatio;
    resolution: ExportResolution;
    fps: number;
    onProgress: (pct: number) => void;
  }): Promise<{ blobUrl: string; filename: string; mimeType: string }> => {
    if (totalDuration <= 0) {
      throw new Error('Ajoutez au moins un média avant d’exporter.');
    }

    const { width, height } = getCanvasDimensions(targetRatio, resolution);
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const exportCtx = exportCanvas.getContext('2d');
    if (!exportCtx) {
      throw new Error('Canvas 2D indisponible pour l’export.');
    }

    const audioEngine = audioEngineRef.current;
    audioEngine?.ensureContext();

    const videoStream = exportCanvas.captureStream(fps);
    const audioTrack = audioEngine?.getExportAudioTrack();
    const combinedStream = new MediaStream(videoStream.getVideoTracks());
    if (audioTrack) {
      combinedStream.addTrack(audioTrack);
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ??
      'video/webm';

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: resolution === '1080p' ? 6_000_000 : 3_200_000,
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const finishedPromise = new Promise<{
      blobUrl: string;
      filename: string;
      mimeType: string;
    }>((resolve, reject) => {
      recorder.onerror = () =>
        reject(new Error('Erreur MediaRecorder pendant l’encodage.'));
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const blobUrl = URL.createObjectURL(blob);
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        resolve({
          blobUrl,
          filename: `horror-studio-pro-${targetRatio.replace(':', 'x')}.${ext}`,
          mimeType,
        });
      };
    });

    setIsPlaying(false);
    isExportingRef.current = true;
    triggeredJumpScaresRef.current.clear();
    nextLightningAtRef.current = 2.0;
    audioEngine?.syncPlayback(true, audio);
    recorder.start(250);

    const startTime = performance.now();
    await new Promise<void>((resolve) => {
      const renderStep = () => {
        const elapsed = (performance.now() - startTime) / 1000;
        if (elapsed >= totalDuration) {
          onProgress(100);
          resolve();
          return;
        }
        onProgress(Math.min(99, (elapsed / totalDuration) * 100));
        drawTimelineAt(exportCtx, width, height, elapsed, true);
        setCurrentTime(elapsed);
        requestAnimationFrame(renderStep);
      };
      requestAnimationFrame(renderStep);
    });

    recorder.stop();
    isExportingRef.current = false;
    audioEngine?.syncPlayback(false, audio);
    for (const vid of videoCacheRef.current.values()) {
      if (!vid.paused) vid.pause();
    }

    return finishedPromise;
  };

  const handleResetProject = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    setEffects(DEFAULT_EFFECTS);
    setAmbience(DEFAULT_AMBIENCE);
    setAudio(DEFAULT_AUDIO);
    setCreatures([]);
    setJumpScares([]);
    setSubtitles([]);
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-white text-slate-900 overflow-x-hidden lg:overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <LeftDirectorSidebar
          totalDuration={totalDuration}
          onApplyAiPrompt={handleApplyAiPrompt}
          onUploadMediaFiles={handleUploadMediaFiles}
          onUploadMusicFile={handleUploadMusicFile}
          onAddSampleClip={handleAddSampleClip}
          onResetProject={handleResetProject}
          musicName={audio.musicName}
        />

        {/* Central Preview Stage + Bottom Timeline */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-blue-50/40">
          <div className="flex-1 flex items-center justify-center p-4 md:p-6 min-h-[300px] overflow-hidden">
            <div
              className="relative max-h-full max-w-full flex items-center justify-center rounded-xl overflow-hidden bg-slate-950 border border-blue-200 shadow-sm"
              style={{
                aspectRatio: aspectRatio.replace(':', ' / '),
                height:
                  aspectRatio === '9:16' || aspectRatio === '4:5'
                    ? '100%'
                    : 'auto',
                width:
                  aspectRatio === '16:9'
                    ? '100%'
                    : aspectRatio === '1:1'
                      ? 'min(100%, 520px)'
                      : 'auto',
              }}
            >
              <canvas
                ref={canvasRef}
                width={previewDims.width}
                height={previewDims.height}
                onPointerDown={(e) => {
                  if (creatures.length === 0) return;
                  draggingCreatureRef.current = true;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
                  const ny = Math.max(10, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
                  setCreatures((prev) =>
                    prev.map((c, idx) =>
                      idx === prev.length - 1 ? { ...c, x: Math.round(nx), y: Math.round(ny) } : c,
                    ),
                  );
                }}
                onPointerMove={(e) => {
                  if (!draggingCreatureRef.current || creatures.length === 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
                  const ny = Math.max(10, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
                  setCreatures((prev) =>
                    prev.map((c, idx) =>
                      idx === prev.length - 1 ? { ...c, x: Math.round(nx), y: Math.round(ny) } : c,
                    ),
                  );
                }}
                onPointerUp={() => {
                  draggingCreatureRef.current = false;
                }}
                onPointerLeave={() => {
                  draggingCreatureRef.current = false;
                }}
                className={`w-full h-full object-contain block ${
                  creatures.length > 0 ? 'cursor-move' : ''
                }`}
              />
            </div>
          </div>

          <TimelineDock
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            currentTime={currentTime}
            totalDuration={totalDuration}
            clips={clips}
            onReorderClips={handleReorderClips}
            jumpScares={jumpScares}
            subtitles={subtitles}
            aspectRatio={aspectRatio}
            onChangeAspectRatio={setAspectRatio}
            onTestJumpScareNow={() => triggerTestJumpScare('scream', 'ghost')}
          />
        </div>

        <RightInspector
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          currentTime={currentTime}
          clips={clips}
          onMoveClip={handleMoveClip}
          onUpdateClipDuration={(id, duration) =>
            setClips((prev) =>
              prev.map((c) => (c.id === id ? { ...c, duration } : c)),
            )
          }
          onDeleteClip={(id) =>
            setClips((prev) => prev.filter((c) => c.id !== id))
          }
          effects={effects}
          onChangeEffects={(patch) =>
            setEffects((prev) => ({ ...prev, ...patch }))
          }
          jumpScares={jumpScares}
          onAddJumpScare={() =>
            setJumpScares((prev) => [
              ...prev,
              {
                id: `js-${Date.now()}`,
                time: Math.round(currentTime * 10) / 10,
                duration: 0.65,
                intensity: 90,
                creatureType: 'ghost',
                sound: 'scream',
              },
            ])
          }
          onUpdateJumpScare={(id, patch) =>
            setJumpScares((prev) =>
              prev.map((j) => (j.id === id ? { ...j, ...patch } : j)),
            )
          }
          onDeleteJumpScare={(id) =>
            setJumpScares((prev) => prev.filter((j) => j.id !== id))
          }
          onTriggerTestJumpScare={triggerTestJumpScare}
          creatures={creatures}
          onAddCreature={handleAddCreature}
          onUpdateCreature={(id, patch) =>
            setCreatures((prev) =>
              prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
            )
          }
          onDeleteCreature={(id) =>
            setCreatures((prev) => prev.filter((c) => c.id !== id))
          }
          ambience={ambience}
          onChangeAmbience={(patch) =>
            setAmbience((prev) => ({ ...prev, ...patch }))
          }
          onApplyMoodPreset={handleApplyMoodPreset}
          audio={audio}
          onChangeAudio={(patch) =>
            setAudio((prev) => ({ ...prev, ...patch }))
          }
          subtitles={subtitles}
          onAddSubtitle={handleAddSubtitle}
          onUpdateSubtitle={(id, patch) =>
            setSubtitles((prev) =>
              prev.map((s) => (s.id === id ? { ...s, ...patch } : s)),
            )
          }
          onDeleteSubtitle={(id) =>
            setSubtitles((prev) => prev.filter((s) => s.id !== id))
          }
        />
      </main>

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        aspectRatio={aspectRatio}
        onChangeAspectRatio={setAspectRatio}
        totalDuration={totalDuration}
        onStartExport={handleStartExport}
      />
    </div>
  );
}
