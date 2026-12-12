import { useEffect, useRef } from 'react';
import { THEMES } from '../themes';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';

interface AmbientNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  char?: string;
}

const MATRIX_CHARS = '01アイウエオカキクケコサシスセソタチツテトSYNTAXX';

export function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeId = useSyntaxXStore((s) => s.settings.theme);
  const enabled = useSyntaxXStore((s) => s.settings.backgroundAnimation);
  const performanceMode = useSyntaxXStore((s) => s.settings.performanceMode);
  const reducedMotion = useSyntaxXStore((s) => s.settings.reducedMotion);
  const animIntensity = useSyntaxXStore((s) => s.settings.animationIntensity);
  const liveWpm = useSyntaxXStore((s) => s.liveWpm);
  const isFlowState = useSyntaxXStore((s) => s.isFlowState);

  // Smooth velocity ref so ambient never flickers
  const smoothWpmRef = useRef(0);
  const latestStateRef = useRef({ liveWpm, isFlowState, animIntensity });
  latestStateRef.current = { liveWpm, isFlowState, animIntensity };

  useEffect(() => {
    if (!enabled || performanceMode || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = THEMES[themeId];
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count =
      palette.ambientType === 'rain'
        ? Math.min(48, Math.floor(width / 30))
        : palette.ambientType === 'stars'
          ? 70
          : 34;

    const nodes: AmbientNode[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: palette.ambientType === 'petals' ? 18 + Math.random() * 20 : (Math.random() - 0.5) * 18,
      vy:
        palette.ambientType === 'embers'
          ? -(22 + Math.random() * 34)
          : palette.ambientType === 'rain'
            ? 90 + Math.random() * 140
            : palette.ambientType === 'frost' || palette.ambientType === 'petals'
              ? 18 + Math.random() * 28
              : (Math.random() - 0.5) * 14,
      size: palette.ambientType === 'stars' ? 1 + Math.random() * 2 : 1.5 + Math.random() * 3.5,
      alpha: 0.14 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2 + i,
      char: MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)],
    }));

    let rafId: number | null = null;
    let last = performance.now();
    let offset = 0;
    let paused = document.hidden;

    const tick = (now: number) => {
      rafId = null;
      if (paused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const { liveWpm: targetWpm, isFlowState: flow, animIntensity: ai } = latestStateRef.current;
      smoothWpmRef.current += (targetWpm - smoothWpmRef.current) * Math.min(1, dt * 2.2);
      const speedMult = (0.55 + Math.min(2.2, smoothWpmRef.current / 75)) * (flow ? 1.45 : 1);
      const opacityMult = (0.35 + (ai / 100) * 0.65) * (flow ? 1.35 : 1);

      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric radial aura responding to typing velocity
      const auraAlpha = Math.min(0.22, (0.06 + smoothWpmRef.current / 1400) * opacityMult);
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        20,
        width * 0.5,
        height * 0.42,
        Math.max(width, height) * 0.55
      );
      grad.addColorStop(0, palette.primary);
      grad.addColorStop(0.55, palette.secondary);
      grad.addColorStop(1, 'transparent');
      ctx.save();
      ctx.globalAlpha = auraAlpha;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      if (palette.ambientType === 'grid') {
        offset = (offset + dt * 24 * speedMult) % 64;
        ctx.save();
        ctx.strokeStyle = palette.primary;
        ctx.globalAlpha = 0.045 * opacityMult;
        ctx.lineWidth = 1;
        const step = 64;
        ctx.beginPath();
        for (let x = 0; x <= width; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let y = -step + offset; y <= height + step; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      for (const n of nodes) {
        n.x += n.vx * dt * speedMult;
        n.y += n.vy * dt * speedMult;

        if (palette.ambientType === 'petals' || palette.ambientType === 'frost') {
          n.x += Math.sin(now * 0.001 + n.phase) * 14 * dt;
        }

        if (n.y < -20) n.y = height + 20;
        if (n.y > height + 20) n.y = -20;
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;

        const twinkle =
          palette.ambientType === 'stars'
            ? 0.5 + 0.5 * Math.sin(now * 0.002 + n.phase)
            : 1;

        ctx.save();
        ctx.globalAlpha = Math.min(0.6, n.alpha * opacityMult * twinkle);
        ctx.fillStyle =
          palette.ambientType === 'embers' && n.phase % 2 > 1
            ? palette.secondary
            : palette.primary;

        if (palette.ambientType === 'rain') {
          ctx.font = '13px JetBrains Mono, monospace';
          ctx.fillText(n.char || '1', n.x, n.y);
          if (Math.random() < 0.02) {
            n.char = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
          }
        } else if (palette.ambientType === 'petals') {
          ctx.translate(n.x, n.y);
          ctx.rotate(Math.sin(now * 0.0012 + n.phase) * 1.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, n.size * 1.4, n.size * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVis = () => {
      paused = document.hidden;
      if (!paused) {
        last = performance.now();
        if (rafId === null) rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [themeId, enabled, performanceMode, reducedMotion]);

  if (!enabled || performanceMode || reducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
