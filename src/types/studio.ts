export type MediaType = 'video' | 'image';

export interface MediaClip {
  id: string;
  name: string;
  type: MediaType;
  src: string;
  duration: number; // seconds
  isSample?: boolean;
}

export type ColorGrade =
  | 'none'
  | 'sickly-green'
  | 'blood-red'
  | 'cold-cobalt'
  | 'ash-sepia';

export interface VisualEffects {
  blur: number; // 0..20 px
  grain: number; // 0..100
  glitch: number; // 0..100
  rgbShift: number; // 0..100
  tapeTear: number; // 0..100
  vignette: number; // 0..100
  desaturation: number; // 0..100
  colorGrade: ColorGrade;
  bloodSplatter: number; // 0..100
  vhsScratches: number; // 0..100
  recOverlay: boolean;
  cameraShake: number; // 0..100
}

export type CreatureType =
  | 'ghost'
  | 'wolf'
  | 'shadow'
  | 'reaper'
  | 'haunted-house'
  | 'cemetery'
  | 'dark-magic'
  | 'red-eyes';

export interface CreatureLayer {
  id: string;
  type: CreatureType;
  label: string;
  x: number; // 0..100 (% of frame width)
  y: number; // 0..100 (% of frame height)
  scale: number; // 0.3..2.0
  opacity: number; // 0..100
  flicker: boolean;
}

export type WeatherType = 'none' | 'fog' | 'rain' | 'storm' | 'ash';
export type MoodPreset = 'anguish' | 'panic' | 'possessed' | 'dead-silence';

export interface AmbienceSettings {
  weather: WeatherType;
  weatherIntensity: number; // 0..100
  mood: MoodPreset;
}

export type JumpScareSound = 'scream' | 'sting' | 'slam';

export interface JumpScareCue {
  id: string;
  time: number; // seconds from start
  duration: number; // seconds (0.3..1.5)
  intensity: number; // 0..100
  creatureType: CreatureType;
  sound: JumpScareSound;
}

export interface AudioSettings {
  masterMuted: boolean;
  originalVolume: number; // 0..100
  droneEnabled: boolean;
  droneLevel: number; // 0..100
  heartbeatEnabled: boolean;
  heartbeatBpm: number; // 45..160
  heartbeatLevel: number; // 0..100
  whisperEnabled: boolean;
  whisperLevel: number; // 0..100
  musicVolume: number; // 0..100
  musicName: string | null;
  musicSrc: string | null;
  jumpScareSfxLevel: number; // 0..100
}

export type SubtitleStyle = 'cinema' | 'found-footage' | 'blood' | 'minimal';
export type SubtitlePosition = 'bottom' | 'center' | 'top';

export interface SubtitleCue {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  rtl: boolean;
  style: SubtitleStyle;
  position: SubtitlePosition;
  fontSize: number; // 18..56
}

export type ExportAspectRatio = '9:16' | '16:9' | '1:1' | '4:5';
export type ExportResolution = '720p' | '1080p';

export interface DirectorPlanResponse {
  summary: string;
  mood: MoodPreset;
  weather: WeatherType;
  weatherIntensity: number;
  effects: Partial<VisualEffects>;
  creature?: {
    type: CreatureType;
    x: number;
    y: number;
    scale: number;
    opacity: number;
    flicker: boolean;
  } | null;
  jumpScare?: {
    time: number;
    intensity: number;
    creatureType: CreatureType;
    sound: JumpScareSound;
  } | null;
  audio: {
    droneEnabled: boolean;
    droneLevel: number;
    heartbeatEnabled: boolean;
    heartbeatBpm: number;
    heartbeatLevel: number;
    whisperEnabled: boolean;
    whisperLevel: number;
  };
  subtitle?: {
    text: string;
    rtl: boolean;
    style: SubtitleStyle;
  } | null;
}
