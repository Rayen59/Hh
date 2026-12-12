import type {
  AmbienceSettings,
  AudioSettings,
  CreatureType,
  MediaClip,
  MoodPreset,
  SubtitleCue,
  VisualEffects,
} from '../types/studio';

export const SAMPLE_CLIPS: MediaClip[] = [
  {
    id: 'sample-corridor',
    name: 'Couloir hôpital abandonné',
    type: 'image',
    src: '/src/assets/images/scene_corridor_1797111113380.jpg',
    duration: 4.5,
    isSample: true,
  },
  {
    id: 'sample-forest',
    name: 'Forêt brumeuse de nuit',
    type: 'image',
    src: '/src/assets/images/scene_forest_1797111115056.jpg',
    duration: 4.5,
    isSample: true,
  },
  {
    id: 'sample-staircase',
    name: 'Escalier du sous-sol',
    type: 'image',
    src: '/src/assets/images/scene_staircase_1797111113669.jpg',
    duration: 4.0,
    isSample: true,
  },
  {
    id: 'sample-attic',
    name: 'Grenier victorien',
    type: 'image',
    src: '/src/assets/images/scene_attic_1797111114114.jpg',
    duration: 4.0,
    isSample: true,
  },
];

export const DEFAULT_EFFECTS: VisualEffects = {
  blur: 0.4,
  grain: 34,
  glitch: 10,
  rgbShift: 18,
  tapeTear: 12,
  vignette: 62,
  desaturation: 38,
  colorGrade: 'cold-cobalt',
  bloodSplatter: 0,
  vhsScratches: 22,
  recOverlay: true,
  cameraShake: 12,
};

export const DEFAULT_AMBIENCE: AmbienceSettings = {
  weather: 'fog',
  weatherIntensity: 45,
  mood: 'anguish',
};

export const DEFAULT_AUDIO: AudioSettings = {
  masterMuted: false,
  originalVolume: 85,
  droneEnabled: true,
  droneLevel: 55,
  heartbeatEnabled: true,
  heartbeatBpm: 72,
  heartbeatLevel: 48,
  whisperEnabled: false,
  whisperLevel: 35,
  musicVolume: 65,
  musicName: null,
  musicSrc: null,
  jumpScareSfxLevel: 85,
};

export const DEFAULT_SUBTITLES: SubtitleCue[] = [
  {
    id: 'sub-1',
    text: 'Ne te retourne pas.',
    startTime: 0.6,
    endTime: 3.4,
    rtl: false,
    style: 'cinema',
    position: 'bottom',
    fontSize: 30,
  },
  {
    id: 'sub-2',
    text: 'لا تلتفت إلى الوراء... إنه يراقبك',
    startTime: 4.8,
    endTime: 8.2,
    rtl: true,
    style: 'cinema',
    position: 'bottom',
    fontSize: 32,
  },
];

export const CREATURE_CATALOG: Array<{
  type: CreatureType;
  label: string;
  category: string;
}> = [
  { type: 'ghost', label: 'Fantôme', category: 'Entité' },
  { type: 'shadow', label: 'Ombre', category: 'Entité' },
  { type: 'reaper', label: 'Faucheuse', category: 'Entité' },
  { type: 'wolf', label: 'Loup', category: 'Créature' },
  { type: 'red-eyes', label: 'Yeux rouges', category: 'Regard' },
  { type: 'dark-magic', label: 'Magie noire', category: 'Rituel' },
  { type: 'haunted-house', label: 'Maison hantée', category: 'Décor' },
  { type: 'cemetery', label: 'Cimetière', category: 'Décor' },
];

export const MOOD_PRESETS: Record<
  MoodPreset,
  {
    label: string;
    description: string;
    effects: Partial<VisualEffects>;
    audio: Partial<AudioSettings>;
  }
> = {
  anguish: {
    label: 'Angoisse',
    description: 'Tension lente, grain froid, battements sourds',
    effects: {
      blur: 0.6,
      grain: 38,
      glitch: 8,
      rgbShift: 15,
      tapeTear: 10,
      vignette: 68,
      desaturation: 45,
      colorGrade: 'cold-cobalt',
      cameraShake: 10,
    },
    audio: {
      droneEnabled: true,
      droneLevel: 60,
      heartbeatEnabled: true,
      heartbeatBpm: 68,
      heartbeatLevel: 50,
      whisperEnabled: false,
    },
  },
  panic: {
    label: 'Panique',
    description: 'Secousses rapides, glitch nerveux, pouls accéléré',
    effects: {
      blur: 1.8,
      grain: 55,
      glitch: 52,
      rgbShift: 64,
      tapeTear: 48,
      vignette: 78,
      desaturation: 62,
      colorGrade: 'blood-red',
      cameraShake: 58,
    },
    audio: {
      droneEnabled: true,
      droneLevel: 72,
      heartbeatEnabled: true,
      heartbeatBpm: 132,
      heartbeatLevel: 78,
      whisperEnabled: true,
      whisperLevel: 45,
    },
  },
  possessed: {
    label: 'Possédé',
    description: 'Teinte verdâtre malsaine, déchirures VHS, murmures',
    effects: {
      blur: 1.2,
      grain: 62,
      glitch: 42,
      rgbShift: 48,
      tapeTear: 54,
      vignette: 82,
      desaturation: 52,
      colorGrade: 'sickly-green',
      vhsScratches: 65,
      cameraShake: 28,
    },
    audio: {
      droneEnabled: true,
      droneLevel: 68,
      heartbeatEnabled: false,
      whisperEnabled: true,
      whisperLevel: 75,
    },
  },
  'dead-silence': {
    label: 'Silence mortel',
    description: 'Image glacée quasi immobile, désaturation extrême',
    effects: {
      blur: 0.2,
      grain: 22,
      glitch: 0,
      rgbShift: 6,
      tapeTear: 0,
      vignette: 85,
      desaturation: 88,
      colorGrade: 'ash-sepia',
      vhsScratches: 12,
      cameraShake: 2,
    },
    audio: {
      droneEnabled: true,
      droneLevel: 22,
      heartbeatEnabled: false,
      whisperEnabled: false,
    },
  },
};

export const AI_PROMPT_EXAMPLES: string[] = [
  'Caméra VHS retrouvée dans un hôpital abandonné, teinte verdâtre, silhouette d’ombre au fond et jump scare à 4 secondes.',
  'Orage violent dans une forêt maudite, yeux rouges qui brillent dans la brume, sous-titre arabe effrayant.',
  'Ambiance rituel de magie noire dans un grenier avec cendres flottantes, désaturation élevée et murmures.',
  'Panique absolue avec taches de sang, gros glitch RVB et battements de cœur rapides.',
];
