import type {
  AmbienceSettings,
  CreatureLayer,
  CreatureType,
  JumpScareCue,
  SubtitleCue,
  VisualEffects,
} from '../types/studio';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  seed: number;
}

export interface RenderFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number; // current timeline time in seconds
  clipLocalTime: number;
  clipDuration: number;
  source: HTMLImageElement | HTMLVideoElement | null;
  effects: VisualEffects;
  ambience: AmbienceSettings;
  creatures: CreatureLayer[];
  subtitles: SubtitleCue[];
  activeJumpScare: {
    cue: JumpScareCue;
    progress: number; // 0..1
  } | null;
  lightningFlash: number; // 0..1
}

export class HorrorCanvasRenderer {
  private grainCanvas: HTMLCanvasElement;
  private grainCtx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private fogBlobs: Particle[] = [];
  private bloodSeeds: Array<{ x: number; y: number; r: number; drip: number }> = [];

  constructor() {
    this.grainCanvas = document.createElement('canvas');
    this.grainCanvas.width = 160;
    this.grainCanvas.height = 160;
    const gctx = this.grainCanvas.getContext('2d');
    if (!gctx) {
      throw new Error('Impossible de créer le tampon de grain vidéo.');
    }
    this.grainCtx = gctx;
    this.refreshGrainTile();

    for (let i = 0; i < 140; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: -0.08 + Math.random() * 0.04,
        vy: 0.45 + Math.random() * 0.65,
        size: 1 + Math.random() * 2.2,
        alpha: 0.2 + Math.random() * 0.6,
        seed: Math.random() * 100,
      });
    }

    for (let i = 0; i < 14; i++) {
      this.fogBlobs.push({
        x: Math.random(),
        y: 0.35 + Math.random() * 0.65,
        vx: 0.015 + Math.random() * 0.025,
        vy: 0,
        size: 0.25 + Math.random() * 0.35,
        alpha: 0.12 + Math.random() * 0.22,
        seed: Math.random() * 100,
      });
    }

    for (let i = 0; i < 28; i++) {
      const edgeBias = i % 2 === 0 ? Math.random() * 0.25 : 0.75 + Math.random() * 0.25;
      this.bloodSeeds.push({
        x: i % 3 === 0 ? Math.random() : edgeBias,
        y: Math.random() * 0.85,
        r: 8 + Math.random() * 34,
        drip: 25 + Math.random() * 120,
      });
    }
  }

  private refreshGrainTile(): void {
    const { width, height } = this.grainCanvas;
    const imgData = this.grainCtx.createImageData(width, height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    this.grainCtx.putImageData(imgData, 0, 0);
  }

  public renderFrame(input: RenderFrameInput): void {
    const {
      ctx,
      width,
      height,
      time,
      clipLocalTime,
      clipDuration,
      source,
      effects,
      ambience,
      creatures,
      subtitles,
      activeJumpScare,
      lightningFlash,
    } = input;

    ctx.save();
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, width, height);

    // Camera shake & jump scare punch
    const shakeStrength =
      (effects.cameraShake / 100) * 14 +
      (activeJumpScare ? (activeJumpScare.cue.intensity / 100) * 28 : 0);
    const shakeX =
      shakeStrength > 0 ? (Math.sin(time * 47.3) + Math.cos(time * 73.1)) * shakeStrength * 0.5 : 0;
    const shakeY =
      shakeStrength > 0 ? (Math.cos(time * 53.7) - Math.sin(time * 61.9)) * shakeStrength * 0.5 : 0;

    const moodBreath =
      ambience.mood === 'panic'
        ? Math.sin(time * 5.2) * 0.025
        : ambience.mood === 'dead-silence'
          ? 0
          : Math.sin(time * 1.1) * 0.012;

    const jumpZoom = activeJumpScare
      ? 1 + Math.sin(activeJumpScare.progress * Math.PI) * 0.24
      : 1;

    // 1. Base Media Layer with Blur & Desaturation
    if (source) {
      const srcW =
        source instanceof HTMLVideoElement
          ? source.videoWidth || 1280
          : source.naturalWidth || 1280;
      const srcH =
        source instanceof HTMLVideoElement
          ? source.videoHeight || 720
          : source.naturalHeight || 720;

      const kenBurns =
        source instanceof HTMLVideoElement
          ? 1
          : 1.03 + (clipLocalTime / Math.max(1, clipDuration)) * 0.07;
      const baseScale = Math.max(width / srcW, height / srcH) * kenBurns * (1 + moodBreath) * jumpZoom;
      const drawW = srcW * baseScale;
      const drawH = srcH * baseScale;
      const drawX = (width - drawW) / 2 + shakeX;
      const drawY = (height - drawH) / 2 + shakeY;

      const filterParts: string[] = [];
      if (effects.blur > 0.05) {
        filterParts.push(`blur(${effects.blur.toFixed(1)}px)`);
      }
      if (effects.desaturation > 0) {
        filterParts.push(`saturate(${Math.max(0, 100 - effects.desaturation)}%)`);
      }
      if (ambience.mood === 'panic') {
        filterParts.push('contrast(118%)');
      } else if (ambience.mood === 'possessed') {
        filterParts.push('contrast(124%) brightness(92%)');
      } else if (ambience.mood === 'dead-silence') {
        filterParts.push('contrast(112%) brightness(86%)');
      }

      ctx.save();
      if (filterParts.length > 0) {
        ctx.filter = filterParts.join(' ');
      }
      ctx.drawImage(source, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // 2. Color Grading Overlay
    this.drawColorGrade(ctx, width, height, effects.colorGrade, time);

    // 3. Creatures & Elements Layer
    for (const creature of creatures) {
      this.drawCreatureLayer(ctx, width, height, creature, time);
    }

    // 4. Jump Scare Surfacing Creature + Flash
    if (activeJumpScare) {
      const p = activeJumpScare.progress;
      const popOpacity = Math.sin(p * Math.PI) * (activeJumpScare.cue.intensity / 100);
      this.drawCreatureLayer(
        ctx,
        width,
        height,
        {
          id: 'js-creature',
          type: activeJumpScare.cue.creatureType,
          label: 'Jump Scare',
          x: 50 + Math.sin(time * 90) * 3,
          y: 48 + Math.cos(time * 80) * 3,
          scale: 1.55 + p * 0.45,
          opacity: Math.min(98, Math.round(popOpacity * 105)),
          flicker: true,
        },
        time,
      );

      // Strobe white/red burst at peak
      if (p < 0.28 || (p > 0.45 && p < 0.58)) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 * activeJumpScare.cue.intensity) / 100})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }

    // 5. Weather Engine (Fog, Rain, Storm, Ash)
    this.drawWeather(ctx, width, height, ambience.weather, ambience.weatherIntensity, time, lightningFlash);

    // 6. Blood Splatter & Drips
    if (effects.bloodSplatter > 0) {
      this.drawBloodSplatter(ctx, width, height, effects.bloodSplatter, time);
    }

    // 7. Glitch / RGB Shift / VHS Tape Tear
    if (effects.rgbShift > 0 || effects.glitch > 0 || effects.tapeTear > 0) {
      this.drawGlitchAndTape(ctx, width, height, effects, time);
    }

    // 8. Old Tape Scratches
    if (effects.vhsScratches > 0) {
      this.drawScratches(ctx, width, height, effects.vhsScratches, time);
    }

    // 9. Film Grain
    if (effects.grain > 0) {
      if (Math.random() < 0.65) {
        this.refreshGrainTile();
      }
      ctx.save();
      ctx.globalAlpha = (effects.grain / 100) * 0.24;
      ctx.globalCompositeOperation = 'overlay';
      const pattern = ctx.createPattern(this.grainCanvas, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }

    // 10. Vignette
    if (effects.vignette > 0) {
      const v = effects.vignette / 100;
      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * (0.28 - v * 0.14),
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72,
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.65, `rgba(2, 6, 20, ${v * 0.45})`);
      grad.addColorStop(1, `rgba(2, 4, 12, ${Math.min(0.96, v * 0.94)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // 11. Found Footage REC Overlay
    if (effects.recOverlay) {
      this.drawRecOverlay(ctx, width, height, time);
    }

    // 12. Bilingual Subtitles (Arabic RTL + Cinema LTR)
    const activeSubs = subtitles.filter(
      (s) => time >= s.startTime && time <= s.endTime && s.text.trim().length > 0,
    );
    for (const sub of activeSubs) {
      this.drawSubtitle(ctx, width, height, sub);
    }

    ctx.restore();
  }

  private drawColorGrade(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    grade: VisualEffects['colorGrade'],
    time: number,
  ): void {
    if (grade === 'none') return;
    ctx.save();
    if (grade === 'sickly-green') {
      ctx.fillStyle = 'rgba(34, 84, 52, 0.34)';
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = 'rgba(132, 204, 22, 0.08)';
      ctx.fillRect(0, 0, width, height);
    } else if (grade === 'blood-red') {
      const pulse = 0.28 + Math.sin(time * 2.5) * 0.04;
      ctx.fillStyle = `rgba(127, 29, 29, ${pulse})`;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
      ctx.fillRect(0, 0, width, height);
    } else if (grade === 'cold-cobalt') {
      ctx.fillStyle = 'rgba(15, 42, 92, 0.32)';
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.fillRect(0, 0, width, height);
    } else if (grade === 'ash-sepia') {
      ctx.fillStyle = 'rgba(68, 64, 60, 0.35)';
      ctx.globalCompositeOperation = 'color';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  private drawCreatureLayer(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    layer: CreatureLayer,
    time: number,
  ): void {
    const cx = (layer.x / 100) * width;
    const cy = (layer.y / 100) * height;
    const unit = Math.min(width, height) * 0.22 * layer.scale;
    const flickerMult = layer.flicker
      ? 0.55 + Math.abs(Math.sin(time * 13.7 + cx)) * 0.45
      : 1;
    const alpha = Math.max(0, Math.min(1, (layer.opacity / 100) * flickerMult));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    this.renderCreatureGraphic(ctx, layer.type, unit, time);
    ctx.restore();
  }

  private renderCreatureGraphic(
    ctx: CanvasRenderingContext2D,
    type: CreatureType,
    unit: number,
    time: number,
  ): void {
    if (type === 'ghost') {
      const floatY = Math.sin(time * 2.2) * unit * 0.08;
      ctx.translate(0, floatY);
      const grad = ctx.createRadialGradient(0, -unit * 0.2, unit * 0.08, 0, 0, unit * 1.1);
      grad.addColorStop(0, 'rgba(226, 238, 255, 0.92)');
      grad.addColorStop(0.55, 'rgba(148, 178, 224, 0.42)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -unit * 0.85);
      ctx.bezierCurveTo(unit * 0.55, -unit * 0.82, unit * 0.65, -unit * 0.1, unit * 0.52, unit * 0.72);
      ctx.lineTo(unit * 0.24, unit * 0.56);
      ctx.lineTo(0, unit * 0.84);
      ctx.lineTo(-unit * 0.24, unit * 0.58);
      ctx.lineTo(-unit * 0.54, unit * 0.74);
      ctx.bezierCurveTo(-unit * 0.65, -unit * 0.1, -unit * 0.55, -unit * 0.82, 0, -unit * 0.85);
      ctx.fill();

      // Hollow eyes & mouth
      ctx.fillStyle = 'rgba(2, 6, 23, 0.95)';
      ctx.beginPath();
      ctx.ellipse(-unit * 0.15, -unit * 0.34, unit * 0.08, unit * 0.11, 0, 0, Math.PI * 2);
      ctx.ellipse(unit * 0.15, -unit * 0.34, unit * 0.08, unit * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -unit * 0.1, unit * 0.07, unit * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'shadow') {
      const sway = Math.sin(time * 3.1) * unit * 0.03;
      ctx.fillStyle = 'rgba(3, 5, 12, 0.94)';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = unit * 0.25;
      // Head
      ctx.beginPath();
      ctx.ellipse(sway, -unit * 0.74, unit * 0.17, unit * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Elongated torso & limbs
      ctx.beginPath();
      ctx.moveTo(-unit * 0.26, -unit * 0.45);
      ctx.lineTo(unit * 0.26, -unit * 0.45);
      ctx.lineTo(unit * 0.48 + sway, unit * 0.55);
      ctx.lineTo(unit * 0.32 + sway, unit * 0.55);
      ctx.lineTo(unit * 0.18, -unit * 0.12);
      ctx.lineTo(unit * 0.22, unit * 0.95);
      ctx.lineTo(unit * 0.05, unit * 0.95);
      ctx.lineTo(0, unit * 0.2);
      ctx.lineTo(-unit * 0.05, unit * 0.95);
      ctx.lineTo(-unit * 0.22, unit * 0.95);
      ctx.lineTo(-unit * 0.18, -unit * 0.12);
      ctx.lineTo(-unit * 0.32 + sway, unit * 0.55);
      ctx.lineTo(-unit * 0.48 + sway, unit * 0.55);
      ctx.closePath();
      ctx.fill();
      // Faint pinpoint eyes
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.beginPath();
      ctx.arc(sway - unit * 0.06, -unit * 0.76, unit * 0.022, 0, Math.PI * 2);
      ctx.arc(sway + unit * 0.06, -unit * 0.76, unit * 0.022, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'reaper') {
      // Hooded cloak
      ctx.fillStyle = 'rgba(5, 7, 15, 0.95)';
      ctx.beginPath();
      ctx.moveTo(0, -unit * 0.95);
      ctx.quadraticCurveTo(unit * 0.42, -unit * 0.55, unit * 0.45, unit * 0.85);
      ctx.lineTo(unit * 0.15, unit * 0.72);
      ctx.lineTo(0, unit * 0.92);
      ctx.lineTo(-unit * 0.18, unit * 0.72);
      ctx.lineTo(-unit * 0.45, unit * 0.85);
      ctx.quadraticCurveTo(-unit * 0.42, -unit * 0.55, 0, -unit * 0.95);
      ctx.fill();
      // Scythe staff & blade
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.8)';
      ctx.lineWidth = Math.max(2, unit * 0.04);
      ctx.beginPath();
      ctx.moveTo(unit * 0.52, -unit * 0.88);
      ctx.lineTo(unit * 0.36, unit * 0.95);
      ctx.stroke();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.beginPath();
      ctx.moveTo(unit * 0.52, -unit * 0.88);
      ctx.quadraticCurveTo(-unit * 0.35, -unit * 1.12, -unit * 0.55, -unit * 0.52);
      ctx.quadraticCurveTo(-unit * 0.08, -unit * 0.82, unit * 0.49, -unit * 0.76);
      ctx.closePath();
      ctx.fill();
      // Glowing eyes inside hood
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(-unit * 0.07, -unit * 0.54, unit * 0.025, 0, Math.PI * 2);
      ctx.arc(unit * 0.07, -unit * 0.54, unit * 0.025, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'wolf') {
      // Wolf head/bust silhouette
      ctx.fillStyle = 'rgba(8, 10, 18, 0.94)';
      ctx.beginPath();
      ctx.moveTo(-unit * 0.48, unit * 0.65);
      ctx.lineTo(-unit * 0.42, -unit * 0.1);
      ctx.lineTo(-unit * 0.5, -unit * 0.68); // left ear
      ctx.lineTo(-unit * 0.18, -unit * 0.35);
      ctx.lineTo(unit * 0.18, -unit * 0.35);
      ctx.lineTo(unit * 0.5, -unit * 0.68); // right ear
      ctx.lineTo(unit * 0.42, -unit * 0.1);
      ctx.lineTo(unit * 0.48, unit * 0.65);
      ctx.closePath();
      ctx.fill();
      // Glowing predatory eyes
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(-unit * 0.16, -unit * 0.08, unit * 0.06, unit * 0.032, 0.25, 0, Math.PI * 2);
      ctx.ellipse(unit * 0.16, -unit * 0.08, unit * 0.06, unit * 0.032, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Fangs
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-unit * 0.14, unit * 0.24);
      ctx.lineTo(-unit * 0.09, unit * 0.42);
      ctx.lineTo(-unit * 0.04, unit * 0.24);
      ctx.moveTo(unit * 0.04, unit * 0.24);
      ctx.lineTo(unit * 0.09, unit * 0.42);
      ctx.lineTo(unit * 0.14, unit * 0.24);
      ctx.fill();
    } else if (type === 'red-eyes') {
      const blink = Math.sin(time * 2.4) > 0.96 ? 0.15 : 1;
      const pairs = [
        { ox: 0, oy: 0, s: 1 },
        { ox: -unit * 0.55, oy: -unit * 0.28, s: 0.6 },
        { ox: unit * 0.62, oy: unit * 0.24, s: 0.55 },
      ];
      for (const pair of pairs) {
        ctx.save();
        ctx.translate(pair.ox, pair.oy);
        ctx.scale(pair.s, pair.s * blink);
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(-unit * 0.18, 0, unit * 0.075, unit * 0.038, 0.18, 0, Math.PI * 2);
        ctx.ellipse(unit * 0.18, 0, unit * 0.075, unit * 0.038, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (type === 'dark-magic') {
      const rot = time * 0.45;
      const pulse = 0.75 + Math.sin(time * 3.8) * 0.25;
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(96, 165, 250, ${0.85 * pulse})`;
      ctx.shadowColor = '#2563eb';
      ctx.shadowBlur = 16;
      ctx.lineWidth = Math.max(1.5, unit * 0.025);

      // Outer circles
      ctx.beginPath();
      ctx.arc(0, 0, unit * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, unit * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      // Hexagram
      for (let t = 0; t < 2; t++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const ang = (k * (Math.PI * 2)) / 3 + t * Math.PI;
          const px = Math.cos(ang) * unit * 0.74;
          const py = Math.sin(ang) * unit * 0.74;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Runic ticks
      for (let i = 0; i < 12; i++) {
        const ang = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * unit * 0.77, Math.sin(ang) * unit * 0.77);
        ctx.lineTo(Math.cos(ang) * unit * 0.87, Math.sin(ang) * unit * 0.87);
        ctx.stroke();
      }
    } else if (type === 'haunted-house') {
      ctx.fillStyle = 'rgba(6, 9, 18, 0.94)';
      // Main mansion silhouette
      ctx.beginPath();
      ctx.moveTo(-unit * 0.95, unit * 0.75);
      ctx.lineTo(-unit * 0.95, -unit * 0.15);
      ctx.lineTo(-unit * 0.65, -unit * 0.55);
      ctx.lineTo(-unit * 0.35, -unit * 0.25);
      ctx.lineTo(-unit * 0.28, -unit * 0.95); // central spire
      ctx.lineTo(0, -unit * 1.18);
      ctx.lineTo(unit * 0.28, -unit * 0.95);
      ctx.lineTo(unit * 0.35, -unit * 0.25);
      ctx.lineTo(unit * 0.68, -unit * 0.58);
      ctx.lineTo(unit * 0.95, -unit * 0.15);
      ctx.lineTo(unit * 0.95, unit * 0.75);
      ctx.closePath();
      ctx.fill();

      // Flickering attic window
      const winFlicker = Math.sin(time * 11) > -0.35 ? 0.9 : 0.2;
      ctx.fillStyle = `rgba(251, 191, 36, ${winFlicker})`;
      ctx.fillRect(-unit * 0.08, -unit * 0.65, unit * 0.16, unit * 0.22);
      ctx.fillRect(-unit * 0.68, -unit * 0.05, unit * 0.14, unit * 0.18);
      ctx.fillRect(unit * 0.54, -unit * 0.05, unit * 0.14, unit * 0.18);
    } else if (type === 'cemetery') {
      ctx.fillStyle = 'rgba(7, 10, 19, 0.94)';
      // Ground hill
      ctx.beginPath();
      ctx.ellipse(0, unit * 0.7, unit * 1.15, unit * 0.32, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      // Tombstones & crooked cross
      const stones = [
        { x: -unit * 0.68, w: unit * 0.24, h: unit * 0.44, tilt: -0.1 },
        { x: -unit * 0.15, w: unit * 0.28, h: unit * 0.52, tilt: 0.05 },
        { x: unit * 0.58, w: unit * 0.22, h: unit * 0.38, tilt: -0.14 },
      ];
      for (const s of stones) {
        ctx.save();
        ctx.translate(s.x, unit * 0.58);
        ctx.rotate(s.tilt);
        ctx.beginPath();
        ctx.roundRect(-s.w / 2, -s.h, s.w, s.h, [s.w / 2, s.w / 2, 0, 0]);
        ctx.fill();
        ctx.restore();
      }
      // Cross
      ctx.save();
      ctx.translate(unit * 0.24, unit * 0.56);
      ctx.rotate(0.08);
      ctx.fillRect(-unit * 0.04, -unit * 0.72, unit * 0.08, unit * 0.72);
      ctx.fillRect(-unit * 0.22, -unit * 0.54, unit * 0.44, unit * 0.08);
      ctx.restore();
    }
  }

  private drawWeather(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    weather: AmbienceSettings['weather'],
    intensity: number,
    time: number,
    lightningFlash: number,
  ): void {
    if (weather === 'none' || intensity <= 0) return;
    const norm = intensity / 100;

    if (weather === 'fog' || weather === 'storm') {
      const fogAlpha = weather === 'fog' ? norm : norm * 0.45;
      for (const blob of this.fogBlobs) {
        const bx = ((blob.x + time * blob.vx) % 1.4 - 0.2) * width;
        const by = blob.y * height;
        const r = blob.size * Math.max(width, height);
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, r);
        grad.addColorStop(0, `rgba(203, 213, 225, ${blob.alpha * fogAlpha})`);
        grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    }

    if (weather === 'rain' || weather === 'storm') {
      const count = Math.floor(this.particles.length * norm);
      ctx.save();
      ctx.strokeStyle = `rgba(191, 219, 254, ${0.35 + norm * 0.35})`;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = ((p.x + time * p.vx + 10) % 1) * width;
        const py = ((p.y + time * p.vy * 1.6) % 1) * height;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 6, py + 22);
        ctx.stroke();
      }
      ctx.restore();

      if (weather === 'storm' && lightningFlash > 0.02) {
        ctx.save();
        ctx.fillStyle = `rgba(219, 234, 254, ${lightningFlash * 0.72})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }

    if (weather === 'ash') {
      const count = Math.floor(this.particles.length * 0.75 * norm);
      ctx.save();
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const px = ((p.x + Math.sin(time * 0.8 + p.seed) * 0.04 + 1) % 1) * width;
        const py = ((1 - ((p.y + time * p.vy * 0.2) % 1)) + 1) % 1 * height;
        const isEmber = i % 5 === 0;
        ctx.fillStyle = isEmber
          ? `rgba(249, 115, 22, ${0.55 * norm})`
          : `rgba(226, 232, 240, ${0.42 * norm})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (isEmber ? 1.1 : 1.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawBloodSplatter(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    intensity: number,
    time: number,
  ): void {
    const count = Math.ceil((intensity / 100) * this.bloodSeeds.length);
    ctx.save();
    for (let i = 0; i < count; i++) {
      const s = this.bloodSeeds[i];
      const bx = s.x * width;
      const by = s.y * height;
      const r = (s.r * Math.min(width, height)) / 720;
      const dripLen = ((s.drip * ((time * 0.15) % 1 + 0.35)) * height) / 720;

      ctx.fillStyle = `rgba(136, 8, 8, ${0.55 + (intensity / 100) * 0.32})`;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();

      // Drip streak
      ctx.beginPath();
      ctx.roundRect(bx - r * 0.18, by, r * 0.36, dripLen, r * 0.18);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawGlitchAndTape(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    effects: VisualEffects,
    time: number,
  ): void {
    ctx.save();

    // RGB chromatic aberration edge bands
    if (effects.rgbShift > 0) {
      const shift = (effects.rgbShift / 100) * 14;
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(shift, 0, width * 0.04, height);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
      ctx.fillRect(width - width * 0.04 - shift, 0, width * 0.04, height);
    }

    // Horizontal glitch slices
    if (effects.glitch > 0 && Math.sin(time * 24) > 0.2) {
      const slices = Math.max(1, Math.floor((effects.glitch / 100) * 6));
      for (let i = 0; i < slices; i++) {
        const sy = Math.random() * height;
        const sh = 4 + Math.random() * 24;
        const offset = (Math.random() - 0.5) * (effects.glitch / 100) * 60;
        ctx.drawImage(ctx.canvas, 0, sy, width, sh, offset, sy, width, sh);
      }
    }

    // VHS Tape Tear tracking band
    if (effects.tapeTear > 0) {
      const bandY = ((time * 0.25) % 1) * height;
      const bandH = 14 + (effects.tapeTear / 100) * 34;
      ctx.fillStyle = `rgba(255, 255, 255, ${(effects.tapeTear / 100) * 0.16})`;
      ctx.fillRect(0, bandY, width, bandH);
      ctx.fillStyle = `rgba(59, 130, 246, ${(effects.tapeTear / 100) * 0.22})`;
      ctx.fillRect(0, bandY + bandH * 0.4, width, 3);
    }

    ctx.restore();
  }

  private drawScratches(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    intensity: number,
    time: number,
  ): void {
    const count = Math.ceil((intensity / 100) * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(248, 250, 252, ${(intensity / 100) * 0.28})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < count; i++) {
      const x = ((Math.sin(time * 7.3 + i * 31) * 0.5 + 0.5) * width);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (Math.random() - 0.5) * 4, height);
      ctx.stroke();
    }
    // Scanlines
    ctx.fillStyle = `rgba(0, 0, 0, ${(intensity / 100) * 0.18})`;
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1);
    }
    ctx.restore();
  }

  private drawRecOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    time: number,
  ): void {
    const pad = Math.round(Math.min(width, height) * 0.045);
    const fontSize = Math.max(12, Math.round(Math.min(width, height) * 0.026));
    ctx.save();
    ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';

    // Blinking REC indicator
    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pad + fontSize * 0.4, pad + fontSize * 0.48, fontSize * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.fillText('REC', pad + fontSize * 1.1, pad);

    const mins = Math.floor(time / 60)
      .toString()
      .padStart(2, '0');
    const secs = Math.floor(time % 60)
      .toString()
      .padStart(2, '0');
    const frames = Math.floor((time % 1) * 24)
      .toString()
      .padStart(2, '0');
    const tc = `00:${mins}:${secs}:${frames}`;

    ctx.textAlign = 'right';
    ctx.fillText(tc, width - pad, pad);

    // Corner viewfinder brackets
    const bLen = fontSize * 1.4;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(pad * 0.7, pad * 0.7 + bLen);
    ctx.lineTo(pad * 0.7, pad * 0.7);
    ctx.lineTo(pad * 0.7 + bLen, pad * 0.7);
    // Bottom-right
    ctx.moveTo(width - pad * 0.7, height - pad * 0.7 - bLen);
    ctx.lineTo(width - pad * 0.7, height - pad * 0.7);
    ctx.lineTo(width - pad * 0.7 - bLen, height - pad * 0.7);
    ctx.stroke();

    ctx.restore();
  }

  private drawSubtitle(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sub: SubtitleCue,
  ): void {
    const scaleFactor = width / 1280;
    const fontSize = Math.max(18, Math.round(sub.fontSize * Math.max(0.75, scaleFactor)));
    ctx.save();

    const isArabic = sub.rtl || /[\u0600-\u06FF]/.test(sub.text);
    ctx.direction = isArabic ? 'rtl' : 'ltr';

    if (sub.style === 'found-footage') {
      ctx.font = `600 ${fontSize}px ${isArabic ? 'Tahoma, Arial, sans-serif' : '"JetBrains Mono", monospace'}`;
    } else if (sub.style === 'blood') {
      ctx.font = `700 ${fontSize}px ${isArabic ? 'Tahoma, Arial, sans-serif' : '"Outfit", sans-serif'}`;
    } else if (sub.style === 'cinema') {
      ctx.font = `600 ${fontSize}px ${isArabic ? 'Tahoma, Arial, sans-serif' : 'Georgia, serif'}`;
    } else {
      ctx.font = `500 ${fontSize}px ${isArabic ? 'Tahoma, Arial, sans-serif' : '"Plus Jakarta Sans", sans-serif'}`;
    }

    const maxWidth = width * 0.84;
    const words = sub.text.split(/\s+/);
    const lines: string[] = [];
    let current = '';

    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const lineHeight = fontSize * 1.35;
    const totalH = lines.length * lineHeight;
    let baseY = height - height * 0.12 - totalH;
    if (sub.position === 'center') {
      baseY = (height - totalH) / 2;
    } else if (sub.position === 'top') {
      baseY = height * 0.1;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    lines.forEach((line, idx) => {
      const y = baseY + idx * lineHeight;
      const textWidth = ctx.measureText(line).width;

      if (sub.style === 'cinema' || sub.style === 'found-footage') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(
          width / 2 - textWidth / 2 - 14,
          y - 4,
          textWidth + 28,
          lineHeight,
        );
      }

      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = sub.style === 'blood' ? '#ef4444' : '#ffffff';
      ctx.fillText(line, width / 2, y);
    });

    ctx.restore();
  }
}
