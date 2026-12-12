import React from 'react';
import { Download } from 'lucide-react';

export type StudioPanelTab =
  | 'media'
  | 'effects'
  | 'creatures'
  | 'ambience'
  | 'subtitles';

interface TopBarProps {
  activeTab: StudioPanelTab;
  onSelectTab: (tab: StudioPanelTab) => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: Array<{ id: StudioPanelTab; label: string }> = [
  { id: 'media', label: 'Médias' },
  { id: 'effects', label: 'Effets' },
  { id: 'creatures', label: 'Créatures' },
  { id: 'ambience', label: 'Ambiance' },
  { id: 'subtitles', label: 'Sous-titres' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenExport,
}) => {
  return (
    <header className="w-full bg-white border-b border-blue-100 px-6 h-16 flex items-center justify-between gap-8 shrink-0">
      <a
        href="#studio"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('media');
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
      >
        Horror Studio <span className="text-blue-600">Pro</span>
      </a>

      <nav
        aria-label="Outils du studio"
        className="hidden md:flex items-center gap-7 text-sm font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                isActive
                  ? 'text-blue-600 border-blue-600'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-blue-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Download className="w-4 h-4" />
          Exporter
        </button>
      </div>
    </header>
  );
};
