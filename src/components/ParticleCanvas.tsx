import { useEffect, useRef } from 'react';
import { particleEngine } from '../particle-engine/ParticleEngine';

export function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    particleEngine.attach(canvas);
    return () => {
      particleEngine.detach();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40"
    />
  );
}
