import React from 'react';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Zap,
  Volume2,
  VolumeX,
  Subtitles,
} from 'lucide-react';
import { CREATURE_CATALOG, MOOD_PRESETS } from '../data/presets';
import type { StudioPanelTab } from './TopBar';
import type {
  AmbienceSettings,
  AudioSettings,
  ColorGrade,
  CreatureLayer,
  CreatureType,
  JumpScareCue,
  JumpScareSound,
  MediaClip,
  MoodPreset,
  SubtitleCue,
  SubtitlePosition,
  SubtitleStyle,
  VisualEffects,
  WeatherType,
} from '../types/studio';

interface RightInspectorProps {
  activeTab: StudioPanelTab;
  onSelectTab: (tab: StudioPanelTab) => void;
  currentTime: number;
  clips: MediaClip[];
  onMoveClip: (index: number, dir: -1 | 1) => void;
  onUpdateClipDuration: (id: string, duration: number) => void;
  onDeleteClip: (id: string) => void;
  effects: VisualEffects;
  onChangeEffects: (patch: Partial<VisualEffects>) => void;
  jumpScares: JumpScareCue[];
  onAddJumpScare: () => void;
  onUpdateJumpScare: (id: string, patch: Partial<JumpScareCue>) => void;
  onDeleteJumpScare: (id: string) => void;
  onTriggerTestJumpScare: (sound: JumpScareSound, creature: CreatureType) => void;
  creatures: CreatureLayer[];
  onAddCreature: (type: CreatureType) => void;
  onUpdateCreature: (id: string, patch: Partial<CreatureLayer>) => void;
  onDeleteCreature: (id: string) => void;
  ambience: AmbienceSettings;
  onChangeAmbience: (patch: Partial<AmbienceSettings>) => void;
  onApplyMoodPreset: (mood: MoodPreset) => void;
  audio: AudioSettings;
  onChangeAudio: (patch: Partial<AudioSettings>) => void;
  subtitles: SubtitleCue[];
  onAddSubtitle: (rtl: boolean) => void;
  onUpdateSubtitle: (id: string, patch: Partial<SubtitleCue>) => void;
  onDeleteSubtitle: (id: string) => void;
}

const COLOR_GRADES: Array<{ id: ColorGrade; label: string }> = [
  { id: 'none', label: 'Naturel' },
  { id: 'cold-cobalt', label: 'Bleu glacial' },
  { id: 'sickly-green', label: 'Vert maladif' },
  { id: 'blood-red', label: 'Rouge sang' },
  { id: 'ash-sepia', label: 'Cendre sépia' },
];

const WEATHER_OPTIONS: Array<{ id: WeatherType; label: string }> = [
  { id: 'none', label: 'Calme' },
  { id: 'fog', label: 'Brouillard' },
  { id: 'rain', label: 'Pluie' },
  { id: 'storm', label: 'Orage' },
  { id: 'ash', label: 'Cendres' },
];

const TAB_LIST: Array<{ id: StudioPanelTab; label: string }> = [
  { id: 'media', label: 'Médias' },
  { id: 'effects', label: 'Effets' },
  { id: 'creatures', label: 'Créatures' },
  { id: 'ambience', label: 'Ambiance' },
  { id: 'subtitles', label: 'Texte' },
];

interface SliderRowProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '%',
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="font-mono text-slate-500 tabular-nums">
        {step < 1 ? value.toFixed(1) : Math.round(value)}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full studio-slider"
    />
  </div>
);

export const RightInspector: React.FC<RightInspectorProps> = ({
  activeTab,
  onSelectTab,
  currentTime,
  clips,
  onMoveClip,
  onUpdateClipDuration,
  onDeleteClip,
  effects,
  onChangeEffects,
  jumpScares,
  onAddJumpScare,
  onUpdateJumpScare,
  onDeleteJumpScare,
  onTriggerTestJumpScare,
  creatures,
  onAddCreature,
  onUpdateCreature,
  onDeleteCreature,
  ambience,
  onChangeAmbience,
  onApplyMoodPreset,
  audio,
  onChangeAudio,
  subtitles,
  onAddSubtitle,
  onUpdateSubtitle,
  onDeleteSubtitle,
}) => {
  return (
    <aside className="w-full lg:w-80 xl:w-96 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
      {/* Compact segmented tab bar for mobile & desktop quick switching */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
        <div className="grid grid-cols-5 gap-1 p-1 bg-slate-200/70 rounded-lg">
          {TAB_LIST.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`py-1.5 px-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-6">
        {activeTab === 'media' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Séquence timeline
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {clips.length} plan{clips.length > 1 ? 's' : ''}
              </span>
            </div>

            {clips.length === 0 ? (
              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                Importez une vidéo ou ajoutez une scène à gauche pour démarrer le montage.
              </div>
            ) : (
              <div className="space-y-3">
                {clips.map((clip, idx) => (
                  <div
                    key={clip.id}
                    className="p-3 rounded-lg border border-slate-200 bg-white space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {idx + 1}. {clip.name}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {clip.type === 'video' ? 'Vidéo' : 'Photo'} ·{' '}
                          {clip.duration.toFixed(1)} s
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveClip(idx, -1)}
                          aria-label="Monter le plan"
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === clips.length - 1}
                          onClick={() => onMoveClip(idx, 1)}
                          aria-label="Descendre le plan"
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClip(clip.id)}
                          aria-label="Supprimer le plan"
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <SliderRow
                      label="Durée du plan"
                      value={clip.duration}
                      min={1}
                      max={20}
                      step={0.5}
                      unit=" s"
                      onChange={(val) => onUpdateClipDuration(clip.id, val)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'effects' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Optique et grain
              </h3>
              <SliderRow
                label="Flou cauchemardesque"
                value={effects.blur}
                min={0}
                max={20}
                step={0.2}
                unit=" px"
                onChange={(blur) => onChangeEffects({ blur })}
              />
              <SliderRow
                label="Grain pellicule / VHS"
                value={effects.grain}
                onChange={(grain) => onChangeEffects({ grain })}
              />
              <SliderRow
                label="Vignettage"
                value={effects.vignette}
                onChange={(vignette) => onChangeEffects({ vignette })}
              />
              <SliderRow
                label="Désaturation"
                value={effects.desaturation}
                onChange={(desaturation) => onChangeEffects({ desaturation })}
              />
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Teinte cinématographique
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_GRADES.map((g) => {
                  const active = effects.colorGrade === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onChangeEffects({ colorGrade: g.id })}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-left cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 hover:border-blue-300 text-slate-700'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Glitch, cassette et sang
              </h3>
              <SliderRow
                label="Distorsion glitch"
                value={effects.glitch}
                onChange={(glitch) => onChangeEffects({ glitch })}
              />
              <SliderRow
                label="Décalage RVB"
                value={effects.rgbShift}
                onChange={(rgbShift) => onChangeEffects({ rgbShift })}
              />
              <SliderRow
                label="Déchirure d’image"
                value={effects.tapeTear}
                onChange={(tapeTear) => onChangeEffects({ tapeTear })}
              />
              <SliderRow
                label="Rayures vieille cassette"
                value={effects.vhsScratches}
                onChange={(vhsScratches) => onChangeEffects({ vhsScratches })}
              />
              <SliderRow
                label="Éclaboussures de sang"
                value={effects.bloodSplatter}
                onChange={(bloodSplatter) => onChangeEffects({ bloodSplatter })}
              />
              <SliderRow
                label="Secousse caméra"
                value={effects.cameraShake}
                onChange={(cameraShake) => onChangeEffects({ cameraShake })}
              />

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs font-medium text-slate-700">
                  Incrustation caméscope REC
                </span>
                <input
                  type="checkbox"
                  checked={effects.recOverlay}
                  onChange={(e) =>
                    onChangeEffects({ recOverlay: e.target.checked })
                  }
                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Jump Scares synchronisés
                </h3>
                <button
                  type="button"
                  onClick={onAddJumpScare}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  À {currentTime.toFixed(1)}s
                </button>
              </div>

              {jumpScares.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aucun jump scare programmé. Placez la tête de lecture et cliquez pour en ajouter un.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {jumpScares.map((js) => (
                    <div
                      key={js.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 tabular-nums">
                          Flash à {js.time.toFixed(1)} s
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onTriggerTestJumpScare(js.sound, js.creatureType)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded cursor-pointer"
                          >
                            <Zap className="w-3 h-3" />
                            Tester
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteJumpScare(js.id)}
                            aria-label="Supprimer jump scare"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={js.creatureType}
                          onChange={(e) =>
                            onUpdateJumpScare(js.id, {
                              creatureType: e.target.value as CreatureType,
                            })
                          }
                          className="text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800"
                        >
                          {CREATURE_CATALOG.map((c) => (
                            <option key={c.type} value={c.type}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={js.sound}
                          onChange={(e) =>
                            onUpdateJumpScare(js.id, {
                              sound: e.target.value as JumpScareSound,
                            })
                          }
                          className="text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800"
                        >
                          <option value="scream">Cri strident</option>
                          <option value="sting">Accord glaçant</option>
                          <option value="slam">Impact sourd</option>
                        </select>
                      </div>

                      <SliderRow
                        label="Moment exact"
                        value={js.time}
                        min={0.2}
                        max={30}
                        step={0.1}
                        unit=" s"
                        onChange={(time) => onUpdateJumpScare(js.id, { time })}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'creatures' && (
          <div className="space-y-5">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
                Bibliothèque de créatures et décors
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {CREATURE_CATALOG.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => onAddCreature(item.type)}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/60 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.category}
                      </div>
                    </div>
                    <Plus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Éléments sur la scène
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {creatures.length} actif{creatures.length > 1 ? 's' : ''}
                </span>
              </div>

              {creatures.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Cliquez sur une créature ou un décor ci-dessus pour l’intégrer en temps réel.
                </p>
              ) : (
                <div className="space-y-3">
                  {creatures.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">
                          {c.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteCreature(c.id)}
                          aria-label="Retirer la créature"
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <SliderRow
                        label="Position horizontale"
                        value={c.x}
                        min={5}
                        max={95}
                        onChange={(x) => onUpdateCreature(c.id, { x })}
                      />
                      <SliderRow
                        label="Position verticale"
                        value={c.y}
                        min={10}
                        max={95}
                        onChange={(y) => onUpdateCreature(c.id, { y })}
                      />
                      <SliderRow
                        label="Taille"
                        value={c.scale}
                        min={0.3}
                        max={2.0}
                        step={0.05}
                        unit="x"
                        onChange={(scale) => onUpdateCreature(c.id, { scale })}
                      />
                      <SliderRow
                        label="Opacité"
                        value={c.opacity}
                        min={10}
                        max={100}
                        onChange={(opacity) =>
                          onUpdateCreature(c.id, { opacity })
                        }
                      />
                      <label className="flex items-center justify-between pt-1 cursor-pointer">
                        <span className="text-xs text-slate-700">
                          Scintillement spectral
                        </span>
                        <input
                          type="checkbox"
                          checked={c.flicker}
                          onChange={(e) =>
                            onUpdateCreature(c.id, {
                              flicker: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ambience' && (
          <div className="space-y-6">
            {/* Mood presets */}
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Humeur dramatique
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(MOOD_PRESETS) as MoodPreset[]).map((key) => {
                  const item = MOOD_PRESETS[key];
                  const active = ambience.mood === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onApplyMoodPreset(key)}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-950'
                          : 'border-slate-200 hover:border-blue-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {item.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weather */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Météo en temps réel
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {WEATHER_OPTIONS.map((w) => {
                  const active = ambience.weather === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onChangeAmbience({ weather: w.id })}
                      className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 hover:border-blue-300 text-slate-700'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
              {ambience.weather !== 'none' && (
                <SliderRow
                  label="Densité météo"
                  value={ambience.weatherIntensity}
                  onChange={(weatherIntensity) =>
                    onChangeAmbience({ weatherIntensity })
                  }
                />
              )}
            </div>

            {/* Audio Mixer */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Mixeur audio horreur
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onChangeAudio({ masterMuted: !audio.masterMuted })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                    audio.masterMuted
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {audio.masterMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                  )}
                  {audio.masterMuted ? 'Muet' : 'Actif'}
                </button>
              </div>

              <SliderRow
                label="Son vidéo original"
                value={audio.originalVolume}
                onChange={(originalVolume) =>
                  onChangeAudio({ originalVolume })
                }
              />

              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-800">
                    Drone abyssal grave
                  </span>
                  <input
                    type="checkbox"
                    checked={audio.droneEnabled}
                    onChange={(e) =>
                      onChangeAudio({ droneEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                </label>
                {audio.droneEnabled && (
                  <SliderRow
                    label="Niveau drone"
                    value={audio.droneLevel}
                    onChange={(droneLevel) => onChangeAudio({ droneLevel })}
                  />
                )}
              </div>

              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-800">
                    Battements de cœur
                  </span>
                  <input
                    type="checkbox"
                    checked={audio.heartbeatEnabled}
                    onChange={(e) =>
                      onChangeAudio({ heartbeatEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                </label>
                {audio.heartbeatEnabled && (
                  <>
                    <SliderRow
                      label="Rythme cardiaque"
                      value={audio.heartbeatBpm}
                      min={45}
                      max={160}
                      unit=" BPM"
                      onChange={(heartbeatBpm) =>
                        onChangeAudio({ heartbeatBpm })
                      }
                    />
                    <SliderRow
                      label="Volume battements"
                      value={audio.heartbeatLevel}
                      onChange={(heartbeatLevel) =>
                        onChangeAudio({ heartbeatLevel })
                      }
                    />
                  </>
                )}
              </div>

              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-800">
                    Murmures et souffle spectral
                  </span>
                  <input
                    type="checkbox"
                    checked={audio.whisperEnabled}
                    onChange={(e) =>
                      onChangeAudio({ whisperEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                </label>
                {audio.whisperEnabled && (
                  <SliderRow
                    label="Niveau murmures"
                    value={audio.whisperLevel}
                    onChange={(whisperLevel) =>
                      onChangeAudio({ whisperLevel })
                    }
                  />
                )}
              </div>

              {audio.musicSrc && (
                <SliderRow
                  label={`Musique (${audio.musicName ?? 'piste'})`}
                  value={audio.musicVolume}
                  onChange={(musicVolume) => onChangeAudio({ musicVolume })}
                />
              )}

              <SliderRow
                label="Puissance cris Jump Scare"
                value={audio.jumpScareSfxLevel}
                onChange={(jumpScareSfxLevel) =>
                  onChangeAudio({ jumpScareSfxLevel })
                }
              />
            </div>
          </div>
        )}

        {activeTab === 'subtitles' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Subtitles className="w-4 h-4 text-blue-600" />
                Sous-titres bilingues
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onAddSubtitle(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Français / LTR
              </button>
              <button
                type="button"
                onClick={() => onAddSubtitle(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Arabe RTL
              </button>
            </div>

            <div className="space-y-3">
              {subtitles.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onUpdateSubtitle(sub.id, { rtl: !sub.rtl })}
                      className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {sub.rtl ? 'Direction : Arabe (RTL)' : 'Direction : LTR'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSubtitle(sub.id)}
                      aria-label="Supprimer le sous-titre"
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    dir={sub.rtl ? 'rtl' : 'ltr'}
                    value={sub.text}
                    onChange={(e) =>
                      onUpdateSubtitle(sub.id, { text: e.target.value })
                    }
                    placeholder={
                      sub.rtl ? 'أدخل النص العربي هنا...' : 'Saisissez votre texte...'
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-slate-600 space-y-1">
                      <span>Début (s)</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={sub.startTime}
                        onChange={(e) =>
                          onUpdateSubtitle(sub.id, {
                            startTime: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono tabular-nums"
                      />
                    </label>
                    <label className="text-[11px] text-slate-600 space-y-1">
                      <span>Fin (s)</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0.5}
                        value={sub.endTime}
                        onChange={(e) =>
                          onUpdateSubtitle(sub.id, {
                            endTime: Math.max(
                              sub.startTime + 0.3,
                              parseFloat(e.target.value) || sub.startTime + 1,
                            ),
                          })
                        }
                        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs font-mono tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={sub.style}
                      onChange={(e) =>
                        onUpdateSubtitle(sub.id, {
                          style: e.target.value as SubtitleStyle,
                        })
                      }
                      className="text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800"
                    >
                      <option value="cinema">Style Cinéma</option>
                      <option value="found-footage">Found-Footage</option>
                      <option value="blood">Titre Sang</option>
                      <option value="minimal">Épuré</option>
                    </select>
                    <select
                      value={sub.position}
                      onChange={(e) =>
                        onUpdateSubtitle(sub.id, {
                          position: e.target.value as SubtitlePosition,
                        })
                      }
                      className="text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800"
                    >
                      <option value="bottom">Bas</option>
                      <option value="center">Centre</option>
                      <option value="top">Haut</option>
                    </select>
                  </div>

                  <SliderRow
                    label="Taille du texte"
                    value={sub.fontSize}
                    min={18}
                    max={56}
                    unit=" px"
                    onChange={(fontSize) =>
                      onUpdateSubtitle(sub.id, { fontSize })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
