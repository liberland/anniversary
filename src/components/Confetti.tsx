import { useEffect, useRef } from 'react';
import { motionOK } from '../lib/motion';

const COLOURS = ['#F1C823', '#FFE07A', '#D4A21C', '#FFF6D6', '#B8860B'];

/** A single, short burst of gold confetti over the hero on page load. Decorative; skipped with reduced motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !motionOK()) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => { c.width = c.offsetWidth * dpr; c.height = c.offsetHeight * dpr; };
    size();
    const W = () => c.width, H = () => c.height;
    const N = window.innerWidth < 640 ? 70 : 150;
    const bits = Array.from({ length: N }, () => ({
      x: Math.random() * W(),
      y: -Math.random() * H() * 0.6,
      w: (5 + Math.random() * 7) * dpr,
      h: (8 + Math.random() * 10) * dpr,
      vy: (1.2 + Math.random() * 2.2) * dpr,
      vx: (Math.random() - 0.5) * 1.2 * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.2,
      sway: Math.random() * Math.PI * 2,
      col: COLOURS[(Math.random() * COLOURS.length) | 0],
      round: Math.random() < 0.25,
    }));
    const start = performance.now();
    const LIFE = 6500;
    let raf = 0;
    const tick = (t: number) => {
      const age = t - start;
      ctx.clearRect(0, 0, W(), H());
      ctx.globalAlpha = age > LIFE - 1500 ? Math.max(0, (LIFE - age) / 1500) : 1;
      for (const b of bits) {
        b.sway += 0.03;
        b.x += b.vx + Math.sin(b.sway) * 0.6 * dpr;
        b.y += b.vy;
        b.r += b.vr;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.r);
        ctx.fillStyle = b.col;
        if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 1.7)) + dpr);
        ctx.restore();
      }
      if (age < LIFE) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W(), H());
    };
    const t0 = window.setTimeout(() => { raf = requestAnimationFrame(tick); }, 450);
    window.addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); clearTimeout(t0); window.removeEventListener('resize', size); };
  }, []);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
