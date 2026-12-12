import React, { useRef, useState } from 'react';
import {
  Wand2,
  Upload,
  Plus,
  Music,
  Image as ImageIcon,
  Video as VideoIcon,
  RotateCcw,
} from 'lucide-react';
import { AI_PROMPT_EXAMPLES, SAMPLE_CLIPS } from '../data/presets';
import type { MediaClip } from '../types/studio';

interface LeftDirectorSidebarProps {
  totalDuration: number;
  onApplyAiPrompt: (prompt: string) => Promise<string>;
  onUploadMediaFiles: (files: FileList) => void;
  onUploadMusicFile: (file: File) => void;
  onAddSampleClip: (clip: MediaClip) => void;
  onResetProject: () => void;
  musicName: string | null;
}

export const LeftDirectorSidebar: React.FC<LeftDirectorSidebarProps> = ({
  totalDuration,
  onApplyAiPrompt,
  onUploadMediaFiles,
  onUploadMusicFile,
  onAddSampleClip,
  onResetProject,
  musicName,
}) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const mediaInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setAiError(null);
    setAiMessage(null);
    try {
      const summary = await onApplyAiPrompt(prompt.trim());
      setAiMessage(summary);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Impossible de générer les réglages.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadMediaFiles(e.dataTransfer.files);
    }
  };

  return (
    <aside className="w-full lg:w-72 xl:w-80 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col shrink-0 overflow-y-auto studio-scroll">
      {/* AI Free-Text Director */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Direction par IA
          </h2>
          <button
            type="button"
            onClick={onResetProject}
            title="Réinitialiser les effets"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-3">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="Décrivez l’ambiance : ex. hôpital abandonné, teinte verdâtre, pluie battante, ombre au fond et texte arabe..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none resize-none"
          />

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-lg transition-colors cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            {loading ? 'Configuration...' : 'Configurer la scène'}
          </button>
        </form>

        {aiMessage && (
          <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-950 leading-relaxed">
            {aiMessage}
          </div>
        )}

        {aiError && (
          <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
            {aiError}
          </div>
        )}

        <div className="mt-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-500">
            Exemples rapides
          </div>
          <div className="space-y-1.5">
            {AI_PROMPT_EXAMPLES.map((ex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPrompt(ex)}
                className="w-full text-left text-xs text-slate-600 hover:text-blue-700 hover:bg-blue-50/70 px-2.5 py-1.5 rounded-md border border-slate-100 transition-colors line-clamp-2 cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Media & Audio Import */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Import média
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {totalDuration.toFixed(1)} s
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => mediaInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              mediaInputRef.current?.click();
            }
          }}
          className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-blue-600 bg-blue-50'
              : 'border-blue-200 bg-blue-50/30 hover:border-blue-400 hover:bg-blue-50/60'
          }`}
        >
          <Upload className="w-5 h-5 text-blue-600 mx-auto mb-2" />
          <div className="text-xs font-semibold text-slate-800">
            Glisser-déposer vidéos ou photos
          </div>
          <div className="text-xs text-slate-500 mt-1">
            MP4 · WebM · JPG · PNG
          </div>
          <input
            ref={mediaInputRef}
            type="file"
            multiple
            accept="video/*,image/*,audio/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadMediaFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <button
          type="button"
          onClick={() => musicInputRef.current?.click()}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-200 hover:border-blue-300 bg-white text-xs font-medium text-slate-700 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Music className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">
              {musicName ? musicName : 'Importer une musique (MP3/WAV)'}
            </span>
          </span>
          <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>
        <input
          ref={musicInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              onUploadMusicFile(f);
              e.target.value = '';
            }
          }}
        />

        {/* Sample Horror Scenes */}
        <div className="pt-2">
          <div className="text-xs font-medium text-slate-500 mb-2">
            Scènes d’horreur intégrées
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_CLIPS.map((clip) => (
              <button
                key={clip.id}
                type="button"
                onClick={() => onAddSampleClip(clip)}
                className="group relative rounded-lg overflow-hidden border border-slate-200 hover:border-blue-500 bg-slate-900 text-left transition-colors cursor-pointer"
              >
                <div className="aspect-video w-full overflow-hidden bg-slate-900">
                  <img
                    src={clip.src}
                    alt={clip.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="p-1.5 bg-white border-t border-slate-100 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-slate-800 truncate">
                    {clip.name}
                  </span>
                  {clip.type === 'video' ? (
                    <VideoIcon className="w-3 h-3 text-blue-600 shrink-0" />
                  ) : (
                    <ImageIcon className="w-3 h-3 text-blue-600 shrink-0" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
