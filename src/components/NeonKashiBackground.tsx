import { useEffect, useRef } from 'react';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { subscribeSceneEvents } from '../utilities/sceneEvents';

interface Diya {
  x: number; // 0..1 normalized
  y: number; // 0..1 within river band
  speed: number;
  size: number;
  phase: number;
}

interface RiverRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  color: string;
  phase: number;
  alpha: number;
}

const KASHI_GOLD = '#FFB347';
const KASHI_CYAN = '#00D9FF';

/**
 * Ornate custom SVG silhouette of Banaras (Varanasi) ghats, stepped staircases,
 * Nagara-style temple shikharas, amalaka crowns, kalasha finials, and chhatri pavilions.
 * Anchored to left & right banks so the central typing stage stays dark, calm, and readable.
 */
function BanarasBanksSVG({ isFlowState }: { isFlowState: boolean }) {
  const glowOpacity = isFlowState ? 0.92 : 0.62;
  const goldStroke = isFlowState ? '#FFD080' : KASHI_GOLD;

  return (
    <svg
      viewBox="0 0 1440 420"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="fixed inset-x-0 bottom-[21vh] w-full h-[46vh] max-h-[460px] pointer-events-none z-[1] transition-opacity duration-700"
    >
      <defs>
        <linearGradient id="kashi-stone" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#121B31" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#070B16" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="kashi-far" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0E172C" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#070B16" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="kashi-gold-fade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={goldStroke} stopOpacity={glowOpacity} />
          <stop offset="100%" stopColor={goldStroke} stopOpacity="0.08" />
        </linearGradient>
        <filter id="kashi-soft-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Distant subtle architectural skyline (low opacity, keeps center quiet) */}
      <g fill="url(#kashi-far)" opacity="0.55">
        <path d="M0 420 L0 315 L55 315 L68 278 L81 315 L140 315 L140 290 L165 260 L190 290 L190 325 L260 325 L260 350 L360 350 L360 375 L460 375 L460 420 Z" />
        <path d="M1440 420 L1440 310 L1375 310 L1360 272 L1345 310 L1280 310 L1280 288 L1255 256 L1230 288 L1230 330 L1160 330 L1160 352 L1065 352 L1065 376 L980 376 L980 420 Z" />
      </g>

      {/* =============== LEFT BANK: Kashi Temple & Ghat Staircases =============== */}
      <g>
        {/* Main temple haveli & pavilion base */}
        <path
          d="M0 420 L0 218 L72 218 L72 248 L148 248 L148 206 L218 206 L218 258 L286 258 L286 300 L345 300 L345 342 L392 342 L392 420 Z"
          fill="url(#kashi-stone)"
        />

        {/* Iconic Left Nagara Shikhara (Curved Kashi spire) */}
        <path
          d="M150 208 C153 158, 165 118, 183 88 C201 118, 213 158, 216 208 Z"
          fill="url(#kashi-stone)"
          stroke="url(#kashi-gold-fade)"
          strokeWidth="1.6"
          filter="url(#kashi-soft-glow)"
          className="kashi-breathe"
        />
        {/* Secondary tiered sub-shikhara (urushringa) */}
        <path
          d="M164 208 C166 172, 173 145, 183 125 C193 145, 200 172, 202 208 Z"
          fill="none"
          stroke={goldStroke}
          strokeOpacity="0.38"
          strokeWidth="1.1"
        />
        {/* Amalaka ribbed crown & Kalasha finial */}
        <ellipse cx="183" cy="86" rx="10" ry="3.5" fill={goldStroke} opacity={glowOpacity} />
        <path d="M183 83 L183 63" stroke={goldStroke} strokeWidth="2" strokeLinecap="round" />
        <circle cx="183" cy="69" r="3" fill={goldStroke} />

        {/* Left Chhatri Pavilion (domed kiosk) */}
        <path
          d="M22 218 L22 184 L62 184 L62 218 Z"
          fill="url(#kashi-stone)"
          stroke={KASHI_CYAN}
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <path
          d="M18 184 C20 156, 36 146, 42 142 C48 146, 64 156, 66 184 Z"
          fill="url(#kashi-stone)"
          stroke="url(#kashi-gold-fade)"
          strokeWidth="1.4"
          className="kashi-breathe"
        />
        <path d="M42 142 L42 128" stroke={goldStroke} strokeWidth="1.6" strokeLinecap="round" />
        {/* Pavilion arch pillars */}
        <path d="M32 218 L32 195 Q42 186 52 195 L52 218" fill="none" stroke={goldStroke} strokeOpacity="0.55" strokeWidth="1.2" />

        {/* Smaller right-side ghat shrine */}
        <path
          d="M235 258 C237 228, 246 206, 257 188 C268 206, 277 228, 279 258 Z"
          fill="url(#kashi-stone)"
          stroke={goldStroke}
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />
        <circle cx="257" cy="182" r="2.2" fill={goldStroke} opacity="0.8" />

        {/* Glowing arched jharokha windows */}
        {[92, 118, 165, 192, 246].map((wx, i) => (
          <path
            key={`lw-${i}`}
            d={`M${wx} ${i < 2 ? 290 : 275} L${wx} ${i < 2 ? 270 : 254} Q${wx + 7} ${i < 2 ? 260 : 245} ${wx + 14} ${i < 2 ? 270 : 254} L${wx + 14} ${i < 2 ? 290 : 275} Z`}
            fill={goldStroke}
            opacity={i % 2 === 0 ? 0.32 : 0.2}
          />
        ))}

        {/* Recognizable Banaras Stepped Ghat Staircases descending to Ganga */}
        <g stroke={KASHI_CYAN} strokeOpacity="0.28" strokeWidth="1">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((step) => {
            const y = 338 + step * 10.5;
            const endX = 360 + step * 16;
            return (
              <g key={`ls-${step}`}>
                <line x1="0" y1={y} x2={endX} y2={y} stroke={step % 2 === 0 ? goldStroke : KASHI_CYAN} strokeOpacity={step % 2 === 0 ? 0.24 : 0.2} />
                <rect x="0" y={y} width={endX} height="10.5" fill="#0A1224" fillOpacity="0.88" stroke="none" />
              </g>
            );
          })}
        </g>

        {/* Subtle glowing edge outline along left terrace */}
        <path
          d="M0 338 L345 338 L345 300 L286 300 L286 258 L218 258"
          fill="none"
          stroke={KASHI_CYAN}
          strokeOpacity={isFlowState ? '0.68' : '0.32'}
          strokeWidth="1.2"
        />
      </g>

      {/* =============== RIGHT BANK: Vishwanath-inspired Spire & Ghats =============== */}
      <g>
        {/* Main right haveli & ghat terraces */}
        <path
          d="M1440 420 L1440 214 L1362 214 L1362 246 L1284 246 L1284 202 L1212 202 L1212 256 L1144 256 L1144 300 L1088 300 L1088 342 L1040 342 L1040 420 Z"
          fill="url(#kashi-stone)"
        />

        {/* Iconic Right Nagara Shikhara */}
        <path
          d="M1214 204 C1217 150, 1230 108, 1248 76 C1266 108, 1279 150, 1282 204 Z"
          fill="url(#kashi-stone)"
          stroke="url(#kashi-gold-fade)"
          strokeWidth="1.7"
          filter="url(#kashi-soft-glow)"
          className="kashi-breathe"
        />
        <path
          d="M1228 204 C1230 164, 1238 136, 1248 114 C1258 136, 1266 164, 1268 204 Z"
          fill="none"
          stroke={goldStroke}
          strokeOpacity="0.4"
          strokeWidth="1.1"
        />
        <ellipse cx="1248" cy="74" rx="11" ry="3.8" fill={goldStroke} opacity={glowOpacity} />
        <path d="M1248 71 L1248 48" stroke={goldStroke} strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="1248" cy="56" r="3.2" fill={goldStroke} />
        {/* Tiny sacred flag fluttering gently */}
        <path
          d="M1248 49 L1266 54 L1248 59 Z"
          fill={goldStroke}
          opacity="0.72"
          className="kashi-flag"
        />

        {/* Right Chhatri Pavilion */}
        <path
          d="M1374 214 L1374 180 L1418 180 L1418 214 Z"
          fill="url(#kashi-stone)"
          stroke={KASHI_CYAN}
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <path
          d="M1370 180 C1372 152, 1388 142, 1396 138 C1404 142, 1420 152, 1422 180 Z"
          fill="url(#kashi-stone)"
          stroke="url(#kashi-gold-fade)"
          strokeWidth="1.4"
          className="kashi-breathe"
        />
        <path d="M1396 138 L1396 122" stroke={goldStroke} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M1386 214 L1386 191 Q1396 182 1406 191 L1406 214" fill="none" stroke={goldStroke} strokeOpacity="0.55" strokeWidth="1.2" />

        {/* Secondary right ghat turret */}
        <path
          d="M1156 256 C1158 226, 1167 204, 1178 186 C1189 204, 1198 226, 1200 256 Z"
          fill="url(#kashi-stone)"
          stroke={goldStroke}
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />
        <circle cx="1178" cy="180" r="2.2" fill={goldStroke} opacity="0.8" />

        {/* Glowing arched jharokha windows */}
        {[1232, 1258, 1304, 1330, 1169].map((wx, i) => (
          <path
            key={`rw-${i}`}
            d={`M${wx} ${i < 2 ? 276 : 290} L${wx} ${i < 2 ? 255 : 270} Q${wx + 7} ${i < 2 ? 246 : 261} ${wx + 14} ${i < 2 ? 255 : 270} L${wx + 14} ${i < 2 ? 276 : 290} Z`}
            fill={goldStroke}
            opacity={i % 2 === 0 ? 0.3 : 0.2}
          />
        ))}

        {/* Right Stepped Ghat Staircases */}
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((step) => {
            const y = 338 + step * 10.5;
            const startX = 1080 - step * 16;
            return (
              <g key={`rs-${step}`}>
                <rect x={startX} y={y} width={1440 - startX} height="10.5" fill="#0A1224" fillOpacity="0.88" />
                <line x1={startX} y1={y} x2="1440" y2={y} stroke={step % 2 === 0 ? goldStroke : KASHI_CYAN} strokeOpacity={step % 2 === 0 ? 0.24 : 0.2} strokeWidth="1" />
              </g>
            );
          })}
        </g>

        <path
          d="M1440 338 L1088 338 L1088 300 L1144 300 L1144 256 L1212 256"
          fill="none"
          stroke={KASHI_CYAN}
          strokeOpacity={isFlowState ? '0.68' : '0.32'}
          strokeWidth="1.2"
        />
      </g>
    </svg>
  );
}

export function NeonKashiBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const performanceMode = useSyntaxXStore((s) => s.settings.performanceMode);
  const reducedMotion = useSyntaxXStore((s) => s.settings.reducedMotion);
  const liveWpm = useSyntaxXStore((s) => s.liveWpm);
  const isFlowState = useSyntaxXStore((s) => s.isFlowState);

  const smoothWpmRef = useRef(0);
  const latestRef = useRef({ liveWpm, isFlowState });
  latestRef.current = { liveWpm, isFlowState };

  // Reactive scene impulses driven by typing engine events
  const ripplesRef = useRef<RiverRipple[]>([]);
  const gridWaveRef = useRef<{ progress: number; active: boolean }>({ progress: 0, active: false });
  const celebrationRef = useRef<number>(0);

  useEffect(() => {
    return subscribeSceneEvents((type) => {
      if (type === 'wordDestroyed') {
        ripplesRef.current.push({
          x: 0.28 + Math.random() * 0.44,
          y: 0.25 + Math.random() * 0.45,
          radius: 8,
          maxRadius: 150 + Math.random() * 90,
          color: KASHI_GOLD,
          alpha: 0.72,
        });
      } else if (type === 'combo10') {
        gridWaveRef.current = { progress: 0, active: true };
      } else if (type === 'personalBest') {
        celebrationRef.current = 1;
        for (let i = 0; i < 4; i++) {
          ripplesRef.current.push({
            x: 0.2 + i * 0.2,
            y: 0.35 + (i % 2) * 0.25,
            radius: 10,
            maxRadius: 260,
            color: i % 2 === 0 ? KASHI_GOLD : KASHI_CYAN,
            alpha: 0.9,
          });
        }
      }
    });
  }, []);

  useEffect(() => {
    if (performanceMode || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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

    // Subtle stars (upper sky)
    const stars = Array.from({ length: width < 640 ? 28 : 52 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.56,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));

    // Floating golden diyas drifting serenely across the Ganga river
    const diyaCount = width < 640 ? 7 : 13;
    const diyas: Diya[] = Array.from({ length: diyaCount }, (_, i) => ({
      x: i / diyaCount + Math.random() * 0.06,
      y: 0.22 + Math.random() * 0.62,
      speed: 0.008 + Math.random() * 0.011,
      size: 0.75 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
    }));

    // Slowly rising golden embers & cyan ambient motes
    const motes: AmbientMote[] = Array.from({ length: width < 640 ? 18 : 34 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(10 + Math.random() * 18),
      vx: (Math.random() - 0.5) * 10,
      size: 1 + Math.random() * 2.1,
      color: i % 3 === 0 ? KASHI_CYAN : KASHI_GOLD,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.34,
    }));

    let gridScroll = 0;
    let rafId: number | null = null;
    let last = performance.now();
    let paused = document.hidden;

    const tick = (now: number) => {
      rafId = null;
      if (paused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const { liveWpm: targetWpm, isFlowState: flow } = latestRef.current;
      smoothWpmRef.current += (targetWpm - smoothWpmRef.current) * Math.min(1, dt * 2.0);
      const speedMult = (0.7 + Math.min(1.6, smoothWpmRef.current / 95)) * (flow ? 1.35 : 1);

      ctx.clearRect(0, 0, width, height);

      const riverTop = height * 0.77;
      const riverHeight = height - riverTop;

      // Celebration golden sky wash on New Personal Best
      if (celebrationRef.current > 0.01) {
        const g = ctx.createRadialGradient(
          width * 0.5,
          riverTop,
          20,
          width * 0.5,
          riverTop,
          width * 0.65
        );
        g.addColorStop(0, `rgba(255, 179, 71, ${celebrationRef.current * 0.28})`);
        g.addColorStop(0.6, `rgba(0, 217, 255, ${celebrationRef.current * 0.12})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
        celebrationRef.current = Math.max(0, celebrationRef.current - dt * 0.55);
      }

      // Layer 1: Subtle twinkling midnight stars
      for (const s of stars) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.0014 + s.phase));
        ctx.fillStyle = `rgba(245, 236, 215, ${twinkle * 0.5})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layer 5: Animated Ganga River base gradient
      const riverGrad = ctx.createLinearGradient(0, riverTop, 0, height);
      riverGrad.addColorStop(0, 'rgba(11, 20, 38, 0.96)');
      riverGrad.addColorStop(0.4, 'rgba(7, 13, 28, 0.98)');
      riverGrad.addColorStop(1, 'rgba(5, 8, 20, 1)');
      ctx.fillStyle = riverGrad;
      ctx.fillRect(0, riverTop, width, riverHeight);

      // Subtle horizon golden mist reflection where temples meet Ganga
      const leftRefl = ctx.createRadialGradient(width * 0.14, riverTop, 8, width * 0.14, riverTop, width * 0.22);
      leftRefl.addColorStop(0, `rgba(255, 179, 71, ${flow ? 0.28 : 0.18})`);
      leftRefl.addColorStop(1, 'transparent');
      ctx.fillStyle = leftRefl;
      ctx.fillRect(0, riverTop, width * 0.45, riverHeight);

      const rightRefl = ctx.createRadialGradient(width * 0.86, riverTop, 8, width * 0.86, riverTop, width * 0.22);
      rightRefl.addColorStop(0, `rgba(255, 179, 71, ${flow ? 0.28 : 0.18})`);
      rightRefl.addColorStop(1, 'transparent');
      ctx.fillStyle = rightRefl;
      ctx.fillRect(width * 0.55, riverTop, width * 0.45, riverHeight);

      // Futuristic perspective grid integrated into the flowing Ganga river
      gridScroll = (gridScroll + dt * 0.18 * speedMult) % 1;
      const horizonY = riverTop;
      const vpX = width * 0.5;
      ctx.save();
      // Horizontal receding wave/grid lines
      for (let i = 0; i < 10; i++) {
        const p = (i / 10 + gridScroll * 0.1) % 1;
        const y = horizonY + Math.pow(p, 1.85) * riverHeight;
        const waveWave = Math.sin(now * 0.0012 + i) * 1.4;
        const isCyanWave =
          gridWaveRef.current.active &&
          Math.abs(p - gridWaveRef.current.progress) < 0.14;
        ctx.strokeStyle = isCyanWave
          ? `rgba(0, 217, 255, ${0.55 * (1 - p * 0.3)})`
          : `rgba(0, 217, 255, ${(flow ? 0.18 : 0.1) * p})`;
        ctx.lineWidth = isCyanWave ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, y + waveWave);
        ctx.lineTo(width, y - waveWave);
        ctx.stroke();
      }
      // Radial perspective lines
      const rays = width < 640 ? 10 : 18;
      ctx.strokeStyle = `rgba(128, 90, 213, ${flow ? 0.16 : 0.09})`;
      ctx.lineWidth = 1;
      for (let i = -rays; i <= rays; i++) {
        const bottomX = vpX + i * (width / (rays * 0.9));
        ctx.beginPath();
        ctx.moveTo(vpX + i * 24, horizonY);
        ctx.lineTo(bottomX, height);
        ctx.stroke();
      }
      ctx.restore();

      if (gridWaveRef.current.active) {
        gridWaveRef.current.progress += dt * 0.95;
        if (gridWaveRef.current.progress > 1.15) {
          gridWaveRef.current.active = false;
        }
      }

      // Reactive golden/cyan ripples on the river
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4) + 38 * dt;
        r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
        if (r.alpha <= 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(r.x * width, riverTop + r.y * riverHeight, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha * 0.55;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // Layer 6: Floating Golden Diyas with flickering flames & reflections
      for (const d of diyas) {
        d.x += d.speed * dt * speedMult * 0.65;
        if (d.x > 1.04) d.x = -0.04;
        const bob = Math.sin(now * 0.002 + d.phase) * 2.2;
        const dx = d.x * width;
        const dy = riverTop + d.y * riverHeight + bob;
        const flicker = 0.72 + 0.28 * Math.sin(now * 0.011 + d.phase * 3);
        const r = 4.2 * d.size;

        // Vertical water reflection
        const reflGrad = ctx.createLinearGradient(dx, dy, dx, dy + 22 * d.size);
        reflGrad.addColorStop(0, `rgba(255, 179, 71, ${0.42 * flicker})`);
        reflGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = reflGrad;
        ctx.fillRect(dx - r * 0.7, dy + 2, r * 1.4, 22 * d.size);

        // Soft warm aura
        const aura = ctx.createRadialGradient(dx, dy, 0, dx, dy, r * 4.5);
        aura.addColorStop(0, `rgba(255, 179, 71, ${0.38 * flicker})`);
        aura.addColorStop(1, 'transparent');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(dx, dy, r * 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Clay diya saucer
        ctx.fillStyle = '#3B2314';
        ctx.beginPath();
        ctx.ellipse(dx, dy + 1.5, r * 1.35, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flame tip
        ctx.fillStyle = '#FFD980';
        ctx.beginPath();
        ctx.arc(dx, dy - 1, r * 0.52 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gently rising golden & cyan embers
      for (const m of motes) {
        m.y += m.vy * dt * speedMult;
        m.x += (m.vx + Math.sin(now * 0.001 + m.phase) * 8) * dt;
        if (m.y < -15) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -15) m.x = width + 10;
        if (m.x > width + 15) m.x = -10;

        ctx.save();
        ctx.globalAlpha = m.alpha * (flow ? 1.25 : 0.9);
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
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
  }, [performanceMode, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 55% at 50% 18%, rgba(128, 90, 213, 0.14), transparent 65%), radial-gradient(ellipse 90% 45% at 50% 78%, rgba(255, 179, 71, 0.1), transparent 70%), linear-gradient(180deg, #070B16 0%, #0B1426 68%, #070B16 100%)',
      }}
    >
      {/* Layer 2 & 3: Custom architectural Banaras ghat & temple silhouettes */}
      <BanarasBanksSVG isFlowState={isFlowState} />

      {/* Layer 4: Drifting soft atmospheric river fog */}
      {!performanceMode && !reducedMotion && (
        <div className="kashi-fog fixed inset-x-0 bottom-[19vh] h-[16vh] pointer-events-none z-[1]" />
      )}

      {/* Layer 5 & 6: Static river fallback in Performance/Reduced Motion, otherwise full reactive Canvas */}
      {performanceMode || reducedMotion ? (
        <div
          className="fixed inset-x-0 bottom-0 h-[23vh]"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,20,38,0.95) 0%, #050814 100%)',
            borderTop: '1px solid rgba(255,179,71,0.2)',
          }}
        />
      ) : (
        <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[2]" />
      )}
    </div>
  );
}
