import type { AudioSettings, JumpScareSound } from '../types/studio';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneLfo: OscillatorNode | null = null;

  private whisperGain: GainNode | null = null;
  private whisperSource: AudioBufferSourceNode | null = null;
  private whisperLfo: OscillatorNode | null = null;

  private musicElement: HTMLAudioElement | null = null;
  private musicSource: MediaElementAudioSourceNode | null = null;
  private musicGain: GainNode | null = null;

  private videoSourceMap = new WeakMap<
    HTMLVideoElement,
    { source: MediaElementAudioSourceNode; gain: GainNode }
  >();

  private heartbeatTimer: number | null = null;
  private settings: AudioSettings | null = null;
  private isPlaying = false;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.streamDest = this.ctx.createMediaStreamDestination();

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public getExportAudioTrack(): MediaStreamTrack | null {
    this.ensureContext();
    const tracks = this.streamDest?.stream.getAudioTracks() ?? [];
    return tracks[0] ?? null;
  }

  public attachVideoElement(
    video: HTMLVideoElement,
    originalVolume: number,
  ): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    let entry = this.videoSourceMap.get(video);
    if (!entry) {
      try {
        const source = ctx.createMediaElementSource(video);
        const gain = ctx.createGain();
        source.connect(gain);
        gain.connect(this.masterGain);
        entry = { source, gain };
        this.videoSourceMap.set(video, entry);
      } catch {
        // Element may already be attached or restricted
        return;
      }
    }
    entry.gain.gain.setTargetAtTime(
      Math.max(0, Math.min(1, originalVolume / 100)),
      ctx.currentTime,
      0.04,
    );
  }

  public setMusicTrack(src: string | null): void {
    if (this.musicElement) {
      this.musicElement.pause();
      this.musicElement.src = '';
    }
    this.musicElement = null;
    this.musicSource = null;

    if (!src) return;

    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const audio = new Audio(src);
    audio.loop = true;
    audio.crossOrigin = 'anonymous';
    const source = ctx.createMediaElementSource(audio);
    const gain = ctx.createGain();
    gain.gain.value = (this.settings?.musicVolume ?? 65) / 100;
    source.connect(gain);
    gain.connect(this.masterGain);

    this.musicElement = audio;
    this.musicSource = source;
    this.musicGain = gain;

    if (this.isPlaying) {
      void audio.play().catch(() => {});
    }
  }

  public syncPlayback(playing: boolean, settings: AudioSettings): void {
    this.settings = settings;
    this.isPlaying = playing;
    const ctx = this.ensureContext();

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        settings.masterMuted ? 0 : 0.9,
        ctx.currentTime,
        0.04,
      );
    }

    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        settings.musicVolume / 100,
        ctx.currentTime,
        0.05,
      );
    }

    if (this.musicElement) {
      if (playing && !settings.masterMuted) {
        if (this.musicElement.paused) {
          void this.musicElement.play().catch(() => {});
        }
      } else if (!this.musicElement.paused) {
        this.musicElement.pause();
      }
    }

    if (playing) {
      this.updateDrone(settings.droneEnabled, settings.droneLevel);
      this.updateWhisper(settings.whisperEnabled, settings.whisperLevel);
      this.updateHeartbeat(
        settings.heartbeatEnabled,
        settings.heartbeatBpm,
        settings.heartbeatLevel,
      );
    } else {
      this.stopContinuousGenerators();
    }
  }

  public updateSettings(settings: AudioSettings): void {
    this.syncPlayback(this.isPlaying, settings);
  }

  private updateDrone(enabled: boolean, level: number): void {
    if (!enabled || level <= 0) {
      this.stopDrone();
      return;
    }

    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    if (!this.droneOsc1) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 165;
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      gain.gain.value = (level / 100) * 0.28;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 41.2;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 41.9;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 55;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start();
      osc2.start();
      lfo.start();

      this.droneOsc1 = osc1;
      this.droneOsc2 = osc2;
      this.droneLfo = lfo;
      this.droneGain = gain;
    } else if (this.droneGain) {
      this.droneGain.gain.setTargetAtTime(
        (level / 100) * 0.28,
        ctx.currentTime,
        0.08,
      );
    }
  }

  private stopDrone(): void {
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      this.droneLfo?.stop();
    } catch {
      // ignore already stopped
    }
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneLfo = null;
    this.droneGain = null;
  }

  private updateWhisper(enabled: boolean, level: number): void {
    if (!enabled || level <= 0) {
      this.stopWhisper();
      return;
    }

    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    if (!this.whisperSource) {
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 920;
      bandpass.Q.value = 4.5;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.28;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 380;
      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      const gain = ctx.createGain();
      gain.gain.value = (level / 100) * 0.32;

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.masterGain);

      source.start();
      lfo.start();

      this.whisperSource = source;
      this.whisperLfo = lfo;
      this.whisperGain = gain;
    } else if (this.whisperGain) {
      this.whisperGain.gain.setTargetAtTime(
        (level / 100) * 0.32,
        ctx.currentTime,
        0.08,
      );
    }
  }

  private stopWhisper(): void {
    try {
      this.whisperSource?.stop();
      this.whisperLfo?.stop();
    } catch {
      // ignore
    }
    this.whisperSource = null;
    this.whisperLfo = null;
    this.whisperGain = null;
  }

  private updateHeartbeat(enabled: boolean, bpm: number, level: number): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    if (!enabled || level <= 0) return;

    const intervalMs = Math.max(320, Math.round((60 / Math.max(40, bpm)) * 1000));
    const triggerBeat = () => {
      if (!this.isPlaying || !this.settings?.heartbeatEnabled) return;
      this.playSingleHeartbeat((this.settings.heartbeatLevel / 100) * 0.65);
    };

    triggerBeat();
    this.heartbeatTimer = window.setInterval(triggerBeat, intervalMs);
  }

  private playSingleHeartbeat(amplitude: number): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    const pulse = (offset: number, peakFreq: number, amp: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(peakFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(amp, now + offset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    };

    pulse(0, 62, amplitude);
    pulse(0.16, 52, amplitude * 0.65);
  }

  public triggerJumpScare(sound: JumpScareSound, level = 85): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.1, Math.min(1, level / 100));

    // Sub impact slam
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(115, now);
    subOsc.frequency.exponentialRampToValueAtTime(26, now + 0.55);
    subGain.gain.setValueAtTime(vol * 0.9, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.7);

    // Dissonant shriek / sting
    const freqs =
      sound === 'scream'
        ? [520, 685, 910, 1240]
        : sound === 'sting'
          ? [880, 932, 1318]
          : [180, 212, 310];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      if (sound === 'scream') {
        osc.frequency.linearRampToValueAtTime(f * 0.72, now + 0.55);
      }

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = f * 1.1;
      filter.Q.value = 1.8;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime((vol * 0.24) / freqs.length, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.75);
    });

    // Noise burst
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.14));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nGain = ctx.createGain();
    nGain.gain.value = vol * 0.38;
    noise.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public triggerThunder(level = 55): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.55));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 190;
    const gain = ctx.createGain();
    gain.gain.value = (level / 100) * 0.45;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  private stopContinuousGenerators(): void {
    this.stopDrone();
    this.stopWhisper();
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  public dispose(): void {
    this.stopContinuousGenerators();
    if (this.musicElement) {
      this.musicElement.pause();
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
