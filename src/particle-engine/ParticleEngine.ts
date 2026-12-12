import type { ParticleStyle } from '../types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  size: number;
  initialSize: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  vRot: number;
  drag: number;
  gravity: number;
  style: ParticleStyle | 'spark' | 'confetti';
  originX: number;
  originY: number;
  phase: number;
  aspect: number; // for glass/glitch/petals
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface BreathBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  secondaryColor: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface WordDestroyOptions {
  text: string;
  x: number; // left edge in viewport px
  y: number; // top edge in viewport px
  width: number;
  height: number;
  font: string; // CSS font shorthand e.g. "600 28px 'JetBrains Mono', monospace"
  colors: string[];
  style: ParticleStyle;
  intensity: number; // 0..100
  isFlowState?: boolean;
}

const DEFAULT_POOL_SIZE = 2800;

function detectMaxParticles(): number {
  if (typeof navigator === 'undefined') return 2200;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
  if (cores <= 2 || mem <= 2) return 900;
  if (cores <= 4 || mem <= 4) return 1800;
  return DEFAULT_POOL_SIZE;
}

class ParticleEngineImpl {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;
  private pool: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private beams: BreathBeam[] = [];
  private maxParticles = detectMaxParticles();
  private rafId: number | null = null;
  private lastTime = 0;
  private dpr = 1;
  private width = 0;
  private height = 0;
  private paused = false;
  private cursor = 0;
  private activeCount = 0;
  private visibilityHandler: (() => void) | null = null;
  private resizeHandler: (() => void) | null = null;

  constructor() {
    this.initPool(this.maxParticles);
  }

  private initPool(size: number): void {
    this.pool = new Array(size);
    for (let i = 0; i < size; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        size: 2,
        initialSize: 2,
        alpha: 1,
        life: 0,
        maxLife: 1,
        color: '#00E5FF',
        rotation: 0,
        vRot: 0,
        drag: 0.96,
        gravity: 120,
        style: 'neon',
        originX: 0,
        originY: 0,
        phase: 0,
        aspect: 1,
      };
    }
  }

  private allocate(): Particle | null {
    // Round-robin pool scan for O(1) amortized reuse
    for (let i = 0; i < this.pool.length; i++) {
      const idx = (this.cursor + i) % this.pool.length;
      const p = this.pool[idx];
      if (!p.active) {
        this.cursor = (idx + 1) % this.pool.length;
        p.active = true;
        this.activeCount++;
        return p;
      }
    }
    // Pool saturated: recycle oldest slot cleanly without allocating memory
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % this.pool.length;
    p.active = true;
    return p;
  }

  public attach(canvas: HTMLCanvasElement): void {
    this.detach();
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    if (!this.offscreen && typeof document !== 'undefined') {
      this.offscreen = document.createElement('canvas');
      this.offCtx = this.offscreen.getContext('2d', { willReadFrequently: true });
    }
    this.handleResize();

    this.resizeHandler = () => this.handleResize();
    this.visibilityHandler = () => {
      this.paused = document.hidden;
      if (!this.paused) {
        this.lastTime = performance.now();
        this.ensureLoop();
      }
    };

    window.addEventListener('resize', this.resizeHandler, { passive: true });
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.paused = document.hidden;
    this.ensureLoop();
  }

  public detach(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.canvas = null;
    this.ctx = null;
  }

  private handleResize(): void {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  public clear(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
    this.shockwaves = [];
    this.beams = [];
    this.activeCount = 0;
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  /**
   * Core SyntaxX feature: Genuine text-to-particle disintegration.
   * Renders the word onto an offscreen canvas, samples visible pixels of each
   * character, and converts them into pooled physics particles forming the word.
   */
  public destroyWord(opts: WordDestroyOptions): void {
    if (!this.offscreen || !this.offCtx || !this.ctx) return;
    if (opts.intensity <= 0 || !opts.text.trim()) return;

    const pad = 16;
    const cw = Math.max(40, Math.ceil(opts.width + pad * 2));
    const ch = Math.max(24, Math.ceil(opts.height + pad * 2));

    if (this.offscreen.width < cw) this.offscreen.width = cw;
    if (this.offscreen.height < ch) this.offscreen.height = ch;

    const octx = this.offCtx;
    octx.clearRect(0, 0, cw, ch);
    octx.font = opts.font;
    octx.textBaseline = 'middle';
    octx.textAlign = 'left';
    octx.fillStyle = '#FFFFFF';
    octx.fillText(opts.text, pad, ch / 2);

    let imgData: ImageData;
    try {
      imgData = octx.getImageData(0, 0, cw, ch);
    } catch {
      return;
    }

    const data = imgData.data;
    const intensityScale = opts.intensity / 100;
    const flowBoost = opts.isFlowState ? 1.35 : 1;

    // Adaptive sampling step so particle count stays balanced across word lengths
    const baseStep = opts.width > 200 ? 4 : 3;
    const step = Math.max(
      2,
      Math.round(baseStep + (1 - intensityScale) * 2.5 - (opts.isFlowState ? 0.5 : 0))
    );

    const maxPerWord = Math.floor(
      Math.min(420, (140 + opts.text.length * 26) * intensityScale * flowBoost)
    );

    const sampled: Array<{ sx: number; sy: number }> = [];
    for (let y = 0; y < ch; y += step) {
      for (let x = 0; x < cw; x += step) {
        const idx = (y * cw + x) * 4 + 3;
        if (data[idx] > 90) {
          sampled.push({ sx: x, sy: y });
        }
      }
    }

    if (sampled.length === 0) return;

    // If too many pixels, subsample uniformly so the entire word shape is preserved
    const stride = sampled.length > maxPerWord ? sampled.length / maxPerWord : 1;
    const centerX = opts.x + opts.width / 2;
    const centerY = opts.y + opts.height / 2;
    const colors = opts.colors.length > 0 ? opts.colors : ['#00E5FF', '#8B5CF6', '#00FF9D'];

    for (let i = 0; i < sampled.length; i += stride) {
      const pt = sampled[Math.floor(i)];
      const p = this.allocate();
      if (!p) break;

      const worldX = opts.x + (pt.sx - pad);
      const worldY = opts.y + (pt.sy - pad);
      const dx = worldX - centerX;
      const dy = worldY - centerY;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const color = colors[Math.floor(Math.random() * colors.length)];

      p.x = worldX;
      p.y = worldY;
      p.originX = centerX;
      p.originY = centerY;
      p.life = 0;
      p.alpha = 1;
      p.color = color;
      p.style = opts.style;
      p.rotation = Math.random() * Math.PI * 2;
      p.phase = Math.random() * Math.PI * 2;
      p.aspect = 1;
      p.ax = 0;
      p.ay = 0;

      const speedMult = (0.75 + Math.random() * 0.9) * flowBoost;

      switch (opts.style) {
        case 'pixel': {
          p.vx = (nx * 140 + (Math.random() - 0.5) * 90) * speedMult;
          p.vy = (ny * 130 - 95 - Math.random() * 70) * speedMult;
          p.gravity = 420;
          p.drag = 0.96;
          p.size = 2.6 + Math.random() * 2.2;
          p.maxLife = 0.58 + Math.random() * 0.42;
          p.vRot = (Math.random() - 0.5) * 10;
          break;
        }
        case 'neon': {
          p.vx = (nx * 195 + (Math.random() - 0.5) * 120) * speedMult;
          p.vy = (ny * 165 - 60 + (Math.random() - 0.5) * 110) * speedMult;
          p.gravity = 150;
          p.drag = 0.95;
          p.size = 2.1 + Math.random() * 2.6;
          p.maxLife = 0.55 + Math.random() * 0.5;
          p.vRot = 0;
          break;
        }
        case 'fire': {
          p.vx = (nx * 70 + (Math.random() - 0.5) * 80) * speedMult;
          p.vy = (-90 - Math.random() * 190) * speedMult;
          p.gravity = -160; // upward buoyancy
          p.drag = 0.97;
          p.size = 2.2 + Math.random() * 3.0;
          p.maxLife = 0.72 + Math.random() * 0.6;
          p.vRot = (Math.random() - 0.5) * 6;
          p.color = i % 3 === 0 ? '#FFD740' : i % 3 === 1 ? '#FF6B2B' : '#FF3D00';
          break;
        }
        case 'electric': {
          const angle = Math.atan2(ny, nx) + (Math.random() - 0.5) * 0.8;
          const speed = (220 + Math.random() * 260) * speedMult;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed;
          p.gravity = 80;
          p.drag = 0.91;
          p.size = 1.6 + Math.random() * 1.8;
          p.aspect = 2.8;
          p.maxLife = 0.34 + Math.random() * 0.28;
          p.rotation = angle;
          p.vRot = 0;
          break;
        }
        case 'glass': {
          p.vx = (nx * 160 + (Math.random() - 0.5) * 110) * speedMult;
          p.vy = (ny * 110 - 110 + (Math.random() - 0.5) * 80) * speedMult;
          p.gravity = 520;
          p.drag = 0.985;
          p.size = 3.2 + Math.random() * 3.2;
          p.aspect = 1.6 + Math.random();
          p.maxLife = 0.72 + Math.random() * 0.52;
          p.vRot = (Math.random() - 0.5) * 16;
          break;
        }
        case 'stardust': {
          p.vx = (nx * 110 + (Math.random() - 0.5) * 140) * speedMult;
          p.vy = (ny * 95 - 35 + (Math.random() - 0.5) * 120) * speedMult;
          p.gravity = 12;
          p.drag = 0.965;
          p.size = 1.8 + Math.random() * 2.8;
          p.maxLife = 0.9 + Math.random() * 0.75;
          p.vRot = (Math.random() - 0.5) * 4;
          break;
        }
        case 'sakura': {
          p.vx = (nx * 85 + 35 + (Math.random() - 0.5) * 70) * speedMult;
          p.vy = (-55 + (Math.random() - 0.5) * 50) * speedMult;
          p.gravity = 75;
          p.drag = 0.975;
          p.size = 3.5 + Math.random() * 3.0;
          p.aspect = 0.55;
          p.maxLife = 1.1 + Math.random() * 0.85;
          p.vRot = (Math.random() - 0.5) * 7;
          break;
        }
        case 'glitch': {
          p.vx = (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 240) * speedMult;
          p.vy = (Math.random() - 0.5) * 38;
          p.gravity = 0;
          p.drag = 0.93;
          p.size = 2.6 + Math.random() * 2.2;
          p.aspect = 3.2 + Math.random() * 3;
          p.maxLife = 0.36 + Math.random() * 0.32;
          p.rotation = 0;
          p.vRot = 0;
          break;
        }
        case 'blackhole': {
          // Orbit and implode tightly toward word center
          const tangentX = -ny;
          const tangentY = nx;
          p.vx = (tangentX * 150 + nx * 60) * speedMult;
          p.vy = (tangentY * 150 + ny * 60) * speedMult;
          p.gravity = 0;
          p.drag = 0.95;
          p.size = 2.2 + Math.random() * 2.2;
          p.maxLife = 0.62 + Math.random() * 0.32;
          p.vRot = 6;
          break;
        }
      }
      p.initialSize = p.size;
    }

    this.ensureLoop();
  }

  public emitCaretSparks(x: number, y: number, color: string, count = 5): void {
    for (let i = 0; i < count; i++) {
      const p = this.allocate();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 95;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 35;
      p.ax = 0;
      p.ay = 0;
      p.gravity = 190;
      p.drag = 0.93;
      p.size = 1.6 + Math.random() * 1.4;
      p.initialSize = p.size;
      p.alpha = 0.95;
      p.life = 0;
      p.maxLife = 0.22 + Math.random() * 0.2;
      p.color = color;
      p.rotation = 0;
      p.vRot = 0;
      p.style = 'spark';
      p.originX = x;
      p.originY = y;
      p.phase = 0;
      p.aspect = 1;
    }
    this.ensureLoop();
  }

  public emitShockwave(x: number, y: number, color: string, maxRadius = 320, lineWidth = 2.5): void {
    this.shockwaves.push({
      x,
      y,
      radius: 12,
      maxRadius,
      alpha: 0.9,
      color,
      lineWidth,
    });
    this.ensureLoop();
  }

  /**
   * Fires a glowing neon cyan-purple dragon breath stream from the companion's
   * mouth straight into the completed word as it disintegrates into particles.
   */
  public emitDragonBreath(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    colors: string[],
    powered = false
  ): void {
    this.beams.push({
      x1: fromX,
      y1: fromY,
      x2: toX,
      y2: toY,
      color: colors[0] || '#00E5FF',
      secondaryColor: colors[1] || '#8B5CF6',
      life: 0,
      maxLife: powered ? 0.34 : 0.24,
      width: powered ? 14 : 9,
    });

    // Spawn directional flame sparks flying from dragon mouth to word
    const dx = toX - fromX;
    const dy = toY - fromY;
    const count = powered ? 26 : 16;
    for (let i = 0; i < count; i++) {
      const p = this.allocate();
      if (!p) break;
      const t = Math.random() * 0.45;
      p.x = fromX + dx * t;
      p.y = fromY + dy * t;
      const speedScale = 2.4 + Math.random() * 2.2;
      p.vx = dx * speedScale + (Math.random() - 0.5) * 90;
      p.vy = dy * speedScale + (Math.random() - 0.5) * 90;
      p.ax = 0;
      p.ay = 0;
      p.gravity = -35;
      p.drag = 0.92;
      p.size = (powered ? 3.2 : 2.2) + Math.random() * 2.8;
      p.initialSize = p.size;
      p.alpha = 1;
      p.life = 0;
      p.maxLife = 0.22 + Math.random() * 0.22;
      p.color = colors[i % colors.length] || '#00E5FF';
      p.rotation = 0;
      p.vRot = 0;
      p.style = 'spark';
      p.originX = fromX;
      p.originY = fromY;
      p.phase = 0;
      p.aspect = 1;
    }

    this.ensureLoop();
  }

  public emitCelebration(colors: string[]): void {
    const cx = this.width / 2;
    const cy = this.height * 0.35;
    this.emitShockwave(cx, cy, colors[0] || '#00E5FF', Math.min(this.width * 0.65, 580), 3.5);
    setTimeout(() => {
      this.emitShockwave(cx, cy, colors[1] || '#8B5CF6', Math.min(this.width * 0.5, 420), 2.5);
    }, 180);

    for (let burst = 0; burst < 3; burst++) {
      const bx = this.width * (0.28 + burst * 0.22);
      const by = this.height * (0.3 + (burst === 1 ? -0.06 : 0.04));
      for (let i = 0; i < 65; i++) {
        const p = this.allocate();
        if (!p) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 110 + Math.random() * 340;
        p.x = bx;
        p.y = by;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 90;
        p.ax = 0;
        p.ay = 0;
        p.gravity = 240;
        p.drag = 0.96;
        p.size = 2.8 + Math.random() * 3.4;
        p.initialSize = p.size;
        p.alpha = 1;
        p.life = 0;
        p.maxLife = 1.0 + Math.random() * 0.85;
        p.color = colors[i % colors.length] || '#00E5FF';
        p.rotation = Math.random() * Math.PI * 2;
        p.vRot = (Math.random() - 0.5) * 12;
        p.style = 'confetti';
        p.originX = bx;
        p.originY = by;
        p.phase = Math.random() * 6;
        p.aspect = 1.8;
      }
    }
    this.ensureLoop();
  }

  private ensureLoop(): void {
    if (this.rafId !== null || this.paused || !this.ctx) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  private tick(now: number): void {
    this.rafId = null;
    if (this.paused || !this.ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw dragon neon flame breath beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.beams.splice(i, 1);
        continue;
      }
      const p = 1 - b.life / b.maxLife;
      ctx.save();
      const grad = ctx.createLinearGradient(b.x1, b.y1, b.x2, b.y2);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.28, b.color);
      grad.addColorStop(1, b.secondaryColor);
      ctx.lineCap = 'round';
      ctx.strokeStyle = grad;
      ctx.globalAlpha = p * 0.85;
      ctx.lineWidth = b.width * p;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 22 * p;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // White hot inner core
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = p * 0.9;
      ctx.lineWidth = Math.max(1.5, b.width * 0.3 * p);
      ctx.stroke();
      ctx.restore();
    }

    // Draw expanding shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * Math.min(1, dt * 6.5) + 45 * dt;
      s.alpha = Math.max(0, 1 - s.radius / s.maxRadius);
      if (s.alpha <= 0.02 || s.radius >= s.maxRadius) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha * 0.72;
      ctx.lineWidth = s.lineWidth * (0.4 + s.alpha * 0.8);
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 18 * s.alpha;
      ctx.stroke();
      ctx.restore();
    }

    // Update & draw particles from pool
    let alive = 0;
    const frameScale = dt * 60;

    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      alive++;

      const t = p.life / p.maxLife; // 0..1

      if (p.style === 'blackhole') {
        const dx = p.originX - p.x;
        const dy = p.originY - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = 1200 * (0.5 + t * 2.2);
        p.vx += (dx / dist) * pull * dt;
        p.vy += (dy / dist) * pull * dt;
      } else if (p.style === 'sakura') {
        p.vx += Math.sin(p.life * 5 + p.phase) * 55 * dt;
      }

      const dragFactor = Math.pow(p.drag, frameScale);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;

      const fade = p.style === 'stardust'
        ? (1 - t) * (0.55 + 0.45 * Math.sin(p.life * 18 + p.phase))
        : 1 - Math.pow(t, 1.5);
      p.alpha = Math.max(0, fade);
      p.size = Math.max(0.4, p.initialSize * (1 - t * 0.65));

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      switch (p.style) {
        case 'pixel': {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
          break;
        }
        case 'glass': {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.moveTo(0, -p.size * p.aspect * 0.6);
          ctx.lineTo(p.size * 0.7, p.size * 0.5);
          ctx.lineTo(-p.size * 0.6, p.size * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          break;
        }
        case 'electric': {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-p.size * p.aspect, -p.size * 0.4, p.size * p.aspect * 2, p.size * 0.8);
          ctx.restore();
          break;
        }
        case 'glitch': {
          ctx.fillRect(p.x, p.y, p.size * p.aspect, Math.max(1.5, p.size * 0.7));
          break;
        }
        case 'sakura': {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * p.aspect, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        }
        case 'confetti': {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
          break;
        }
        default: {
          // neon, fire, stardust, blackhole, spark
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
    }

    ctx.globalAlpha = 1;
    this.activeCount = alive;

    if (alive > 0 || this.shockwaves.length > 0 || this.beams.length > 0) {
      this.rafId = requestAnimationFrame((t) => this.tick(t));
    }
  }
}

export const particleEngine = new ParticleEngineImpl();
