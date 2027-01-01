import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';

export function SpectrumBars({
  bars = 16,
  height = 22,
  mode = 'bars',
  className = '',
}: {
  bars?: number;
  height?: number;
  mode?: 'bars' | 'wave';
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const freq = new Uint8Array(64);
    const wave = new Uint8Array(64);
    let raf = 0;

    const w = bars * 6;
    const h = height;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const color = getComputedStyle(canvas).color;

      if (mode === 'wave') {
        const hasWave = soundEngine.getTimeDomainData(wave);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        for (let i = 0; i < wave.length; i++) {
          const x = (i / (wave.length - 1)) * w;
          const v = hasWave ? (wave[i] - 128) / 128 : 0;
          const y = h / 2 + v * (h * 0.44);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        const hasData = soundEngine.getFrequencyData(freq);
        const gap = 3;
        const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
        ctx.fillStyle = color;
        for (let i = 0; i < bars; i++) {
          const idx = Math.min(freq.length - 1, Math.floor((i / bars) * 28));
          const val = hasData ? freq[idx] / 255 : 0;
          const barH = Math.max(3, val * h * 0.92);
          const x = i * (barW + gap);
          const y = (h - barH) / 2;
          ctx.globalAlpha = 0.22 + val * 0.78;
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, barW / 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [bars, height, mode]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: bars * 6, height }}
      className={className}
      aria-hidden="true"
    />
  );
}
