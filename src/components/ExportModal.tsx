import React, { useState } from 'react';
import { Download, Film, X, CheckCircle2 } from 'lucide-react';
import type { ExportAspectRatio, ExportResolution } from '../types/studio';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  aspectRatio: ExportAspectRatio;
  onChangeAspectRatio: (ratio: ExportAspectRatio) => void;
  totalDuration: number;
  onStartExport: (options: {
    aspectRatio: ExportAspectRatio;
    resolution: ExportResolution;
    fps: number;
    onProgress: (pct: number) => void;
  }) => Promise<{ blobUrl: string; filename: string; mimeType: string }>;
}

const ASPECT_OPTIONS: Array<{
  id: ExportAspectRatio;
  label: string;
  usage: string;
}> = [
  { id: '9:16', label: '9:16 Vertical', usage: 'TikTok · Reels · Shorts' },
  { id: '16:9', label: '16:9 Cinéma', usage: 'YouTube · Paysage HD' },
  { id: '1:1', label: '1:1 Carré', usage: 'Instagram · Flux social' },
  { id: '4:5', label: '4:5 Portrait', usage: 'Feed Instagram · Facebook' },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  aspectRatio,
  onChangeAspectRatio,
  totalDuration,
  onStartExport,
}) => {
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [fps, setFps] = useState<number>(30);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blobUrl: string;
    filename: string;
    mimeType: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleExport = async () => {
    setError(null);
    setResult(null);
    setProgress(0);
    setExporting(true);
    try {
      const output = await onStartExport({
        aspectRatio,
        resolution,
        fps,
        onProgress: (pct) => setProgress(pct),
      });
      setProgress(100);
      setResult(output);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Le rendu vidéo a échoué dans ce navigateur.',
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white border border-blue-100 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-blue-600" />
            <h2
              id="export-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Exporter le montage
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            aria-label="Fermer"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Format et cadrage
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {ASPECT_OPTIONS.map((opt) => {
                const active = aspectRatio === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={exporting}
                    onClick={() => onChangeAspectRatio(opt.id)}
                    className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-950'
                        : 'border-slate-200 hover:border-blue-300 bg-white text-slate-700'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {opt.usage}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Résolution
              </label>
              <div className="flex p-1 bg-slate-100 rounded-lg">
                {(['720p', '1080p'] as ExportResolution[]).map((res) => (
                  <button
                    key={res}
                    type="button"
                    disabled={exporting}
                    onClick={() => setResolution(res)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      resolution === res
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Cadence
              </label>
              <div className="flex p-1 bg-slate-100 rounded-lg">
                {[24, 30].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={exporting}
                    onClick={() => setFps(val)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md tabular-nums transition-colors cursor-pointer ${
                      fps === val
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {val} FPS
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 py-2 border-y border-slate-100 tabular-nums">
            <span>Durée totale : {totalDuration.toFixed(1)} s</span>
            <span>Flux audio mixé inclus</span>
          </div>

          {exporting && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-blue-800 tabular-nums">
                <span>Encodage temps réel en cours...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {result && (
            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {result.filename}
                  </div>
                  <div className="text-xs text-slate-600">
                    Rendu terminé ({result.mimeType.includes('mp4') ? 'MP4' : 'WebM'})
                  </div>
                </div>
              </div>
              <a
                href={result.blobUrl}
                download={result.filename}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Télécharger
              </a>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || totalDuration <= 0}
            className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-lg transition-colors cursor-pointer"
          >
            {exporting ? `Rendu ${Math.round(progress)}%` : 'Lancer le rendu'}
          </button>
        </div>
      </div>
    </div>
  );
};
