import { useEffect, useRef } from 'react';
import { motionOK } from '../lib/motion';

const COLOURS = ['#F1C823', '#FFE07A', '#D4A21C', '#FFF6D6', '#B8860B'];

/** Fewer pieces on phones, where the same number would fill the screen. */
const PIECES = { phone: 70, desktop: 150 };

/* Times in milliseconds. */
const START_AFTER = 450; // let the page settle first
const LIFE = 6500; // from the first piece to the last
const FADE_OUT = 1500; // the end of LIFE, when everything fades away

/** One piece of confetti, somewhere above the top edge. scale: canvas pixels per CSS pixel. */
function newPiece(canvas: HTMLCanvasElement, scale: number) {
  return {
    x: Math.random() * canvas.width,
    y: -Math.random() * canvas.height * 0.6,
    width: (5 + Math.random() * 7) * scale,
    height: (8 + Math.random() * 10) * scale,
    fallSpeed: (1.2 + Math.random() * 2.2) * scale,
    driftSpeed: (Math.random() - 0.5) * 1.2 * scale,
    angle: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.2,
    sway: Math.random() * Math.PI * 2, // where in its left-right swing it starts
    colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
    round: Math.random() < 0.25,
  };
}
type Piece = ReturnType<typeof newPiece>;

/** Moves a piece by one frame. */
function move(piece: Piece, scale: number) {
  piece.sway += 0.03;
  piece.x += piece.driftSpeed + Math.sin(piece.sway) * 0.6 * scale;
  piece.y += piece.fallSpeed;
  piece.angle += piece.spin;
}

function draw(ctx: CanvasRenderingContext2D, piece: Piece, scale: number) {
  const { width, height } = piece;
  ctx.save();
  ctx.translate(piece.x, piece.y);
  ctx.rotate(piece.angle);
  ctx.fillStyle = piece.colour;
  if (piece.round) {
    ctx.beginPath();
    ctx.arc(0, 0, width / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // The height goes up and down with the angle, so a flat rectangle looks like paper turning in the air.
    ctx.fillRect(-width / 2, -height / 2, width, height * Math.abs(Math.cos(piece.angle * 1.7)) + scale);
  }
  ctx.restore();
}

/** A single, short burst of gold confetti over the hero on page load. Decorative; skipped with reduced motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !motionOK()) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sharp on high-density screens, but no more than double: beyond that it costs time and nobody sees it.
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const fitCanvas = () => { canvas.width = canvas.offsetWidth * scale; canvas.height = canvas.offsetHeight * scale; };
    fitCanvas();

    const count = window.innerWidth < 640 ? PIECES.phone : PIECES.desktop;
    const pieces = Array.from({ length: count }, () => newPiece(canvas, scale));

    const startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const age = now - startedAt;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = age > LIFE - FADE_OUT ? Math.max(0, (LIFE - age) / FADE_OUT) : 1;
      for (const piece of pieces) {
        move(piece, scale);
        draw(ctx, piece, scale);
      }
      if (age < LIFE) frame = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    const startTimer = window.setTimeout(() => { frame = requestAnimationFrame(tick); }, START_AFTER);
    window.addEventListener('resize', fitCanvas);

    return () => { cancelAnimationFrame(frame); clearTimeout(startTimer); window.removeEventListener('resize', fitCanvas); };
  }, []);

  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
