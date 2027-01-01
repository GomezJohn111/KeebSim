import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';

export function SpectrumBars({
  bars = 16,
  height = 22,
  className = '',
}: {
  bars?: number;
  height?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const freq = new Uint8Array(64);
    let raf = 0;

    const draw = () => {
      const hasData = soundEngine.getFrequencyData(freq);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const style = getComputedStyle(canvas);
      const color = style.color || '#111827';
      const gap = 3;
      const barW = Math.max(2, (w - gap * (bars - 1)) / bars);

      ctx.fillStyle = color;
      for (let i = 0; i < bars; i++) {
        const idx = Math.min(freq.length - 1, Math.floor((i / bars) * 28));
        const val = hasData ? freq[idx] / 255 : 0;
        const barH = Math.max(3, val * h * 0.95);
        const x = i * (barW + gap);
        const y = (h - barH) / 2;
        ctx.globalAlpha = 0.25 + val * 0.75;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, barW / 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [bars]);

  return (
    <canvas
      ref={canvasRef}
      width={bars * 6}
      height={height}
      className={className}
      aria-hidden="true"
    />
  );
}
