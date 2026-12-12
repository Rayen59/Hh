import React, { useRef, useState } from 'react';
import { Play, Pause, SkipBack, Zap, GripVertical } from 'lucide-react';
import type {
  ExportAspectRatio,
  JumpScareCue,
  MediaClip,
  SubtitleCue,
} from '../types/studio';

interface TimelineDockProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  currentTime: number;
  totalDuration: number;
  clips: MediaClip[];
  onReorderClips: (fromIndex: number, toIndex: number) => void;
  jumpScares: JumpScareCue[];
  subtitles: SubtitleCue[];
  aspectRatio: ExportAspectRatio;
  onChangeAspectRatio: (ratio: ExportAspectRatio) => void;
  onTestJumpScareNow: () => void;
}

const RATIOS: ExportAspectRatio[] = ['9:16', '16:9', '1:1', '4:5'];

export const TimelineDock: React.FC<TimelineDockProps> = ({
  isPlaying,
  onTogglePlay,
  onSeek,
  currentTime,
  totalDuration,
  clips,
  onReorderClips,
  jumpScares,
  subtitles,
  aspectRatio,
  onChangeAspectRatio,
  onTestJumpScareNow,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trackRef.current || totalDuration <= 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)),
    );
    onSeek(ratio * totalDuration);
  };

  const progressPct =
    totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  return (
    <section
      aria-label="Timeline de montage"
      className="bg-white border-t border-slate-200 px-4 md:px-6 py-3 shrink-0"
    >
      {/* Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSeek(0)}
            aria-label="Revenir au début"
            className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Lecture
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onTestJumpScareNow}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            Flash Jump Scare
          </button>
        </div>

        <div className="font-mono text-xs text-slate-700 tabular-nums">
          {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {RATIOS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChangeAspectRatio(r)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                aspectRatio === r
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Scrubbing Ruler & Multi-Track Timeline */}
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        className="relative rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1.5 select-none cursor-pointer"
      >
        {/* Playhead Needle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-blue-600 z-20 pointer-events-none"
          style={{ left: `${progressPct}%` }}
        >
          <div className="w-2.5 h-2.5 bg-blue-600 rounded-full -translate-x-1 -translate-y-1" />
        </div>

        {/* Video/Photo Track (Draggable Reorderable Clips) */}
        <div className="flex items-center gap-1 h-10">
          {clips.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
              Aucun média dans la timeline
            </div>
          ) : (
            clips.map((clip, idx) => {
              const widthPct =
                totalDuration > 0 ? (clip.duration / totalDuration) * 100 : 25;
              return (
                <div
                  key={clip.id}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDragIndex(idx);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (dragIndex !== null && dragIndex !== idx) {
                      onReorderClips(dragIndex, idx);
                    }
                    setDragIndex(null);
                  }}
                  style={{ width: `${Math.max(8, widthPct)}%` }}
                  className="h-full rounded-md bg-blue-600/10 border border-blue-300 hover:border-blue-500 px-2 flex items-center justify-between gap-1 overflow-hidden cursor-grab active:cursor-grabbing"
                >
                  <span className="flex items-center gap-1 min-w-0">
                    <GripVertical className="w-3 h-3 text-blue-500 shrink-0" />
                    <span className="text-[11px] font-semibold text-slate-800 truncate">
                      {clip.name}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">
                    {clip.duration.toFixed(1)}s
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Jump Scares & Subtitles Marker Track */}
        <div className="relative h-5 rounded bg-white border border-slate-200/80 overflow-hidden">
          {subtitles.map((sub) => {
            if (totalDuration <= 0) return null;
            const left = (sub.startTime / totalDuration) * 100;
            const width = Math.max(
              2,
              ((sub.endTime - sub.startTime) / totalDuration) * 100,
            );
            return (
              <div
                key={sub.id}
                title={sub.text}
                style={{ left: `${left}%`, width: `${width}%` }}
                className="absolute top-0.5 bottom-0.5 rounded-xs bg-blue-100 border border-blue-300 px-1 text-[10px] text-blue-900 truncate flex items-center"
              >
                {sub.text}
              </div>
            );
          })}

          {jumpScares.map((js) => {
            if (totalDuration <= 0) return null;
            const left = Math.min(98, (js.time / totalDuration) * 100);
            return (
              <button
                key={js.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSeek(js.time);
                }}
                title={`Jump Scare à ${js.time.toFixed(1)}s`}
                style={{ left: `${left}%` }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-red-600 border border-white shadow-xs cursor-pointer z-10"
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};
