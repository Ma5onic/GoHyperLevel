import { useEffect, useRef } from 'react';
import './login-constellation.css';

/**
 * The "constellation" effect of the login page (Agency → White label → Login page): stars that drift slowly, linked by faint
 * lines when they come close, and that always slip away from the pointer, so it can never land on one. A click (outside the
 * login card) adds a star right under the pointer; it only slowly learns to dodge, until it moves like the others. Every star
 * has its own reach and push, so the gap around the pointer is never a perfect circle. Now and then, at random, a star
 * twinkles: it flares up for a moment with a small four-pointed sparkle.
 *
 * One canvas over the page background and under the card (pointer-events: none, so it never takes a click from the form).
 * Light stars on the dark theme, dark ones on the light theme. With "reduce motion" on, the stars stand still and do not twinkle.
 */

interface Star {
  x: number;
  y: number;
  /** own slow drift, px per frame (60 fps) */
  vx: number;
  vy: number;
  /** extra speed from being pushed away, fades back to the drift */
  px: number;
  py: number;
  r: number;
  /** how far this star feels the pointer, and how hard it is pushed */
  reach: number;
  push: number;
  /** 0..1: how much it dodges yet (new stars start at 0) */
  charge: number;
  added: boolean;
  /** twinkle: frames until the next one starts, and the running one (0..1 of its length, < 0 = none) */
  wait: number;
  tw: number;
  twLen: number;
}

const LINK = 140; // px: stars closer than this are linked
const MAX_ADDED = 80; // clicked-in stars kept at most (the oldest go first)
const LEARN_FRAMES = 60 * 8; // a new star needs about 8 s to dodge like the others

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Mostly small stars, a few big ones: 0.6 to 3 px, the biggest only a little over the old 2.6 px. */
const radius = () => 0.6 + 2.4 * Math.random() ** 1.7;
/** Frames until a star twinkles again: 3 to 20 s, so across all stars there is a sparkle every moment or so. */
const twinkleWait = () => rand(60 * 3, 60 * 20);

function star(x: number, y: number, added: boolean): Star {
  const a = rand(0, Math.PI * 2);
  const speed = rand(0.12, 0.42);
  return {
    x,
    y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    px: 0,
    py: 0,
    r: radius(),
    reach: rand(80, 165),
    push: rand(0.7, 1.35),
    charge: added ? 0 : 1,
    added,
    wait: twinkleWait(),
    tw: -1,
    twLen: 0,
  };
}

export function LoginConstellation({ dark }: { dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(dark);
  darkRef.current = dark;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let last = 0;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      el.width = Math.round(nw * dpr);
      el.height = Math.round(nh * dpr);
      el.style.width = `${nw}px`;
      el.style.height = `${nh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!stars.length) {
        const n = Math.max(28, Math.min(110, Math.round((nw * nh) / 11000)));
        stars = Array.from({ length: n }, () => star(rand(0, nw), rand(0, nh), false));
      } else if (w && h) {
        for (const s of stars) {
          s.x *= nw / w;
          s.y *= nh / h;
        }
      }
      w = nw;
      h = nh;
    };

    const step = (dt: number) => {
      const p = pointer;
      for (const s of stars) {
        if (s.tw >= 0) {
          s.tw += dt / s.twLen;
          if (s.tw >= 1) {
            s.tw = -1;
            s.wait = twinkleWait();
          }
        } else if ((s.wait -= dt) <= 0) {
          s.tw = 0;
          s.twLen = rand(60 * 0.5, 60 * 1.3);
        }
        if (s.charge < 1) s.charge = Math.min(1, s.charge + dt / LEARN_FRAMES);
        const k = smooth(s.charge);
        if (p && k > 0) {
          let dx = s.x - p.x;
          let dy = s.y - p.y;
          let d = Math.hypot(dx, dy);
          if (d < 0.01) {
            const a = rand(0, Math.PI * 2);
            dx = Math.cos(a);
            dy = Math.sin(a);
            d = 1;
          }
          const reach = s.reach * k;
          if (d < reach) {
            const f = (1 - d / reach) ** 2 * s.push * 1.8 * k * dt;
            s.px += (dx / d) * f;
            s.py += (dy / d) * f;
          }
        }
        // the push fades, the drift stays
        const fade = Math.pow(0.9, dt);
        s.px *= fade;
        s.py *= fade;
        const sp = Math.hypot(s.px, s.py);
        if (sp > 14) {
          s.px *= 14 / sp;
          s.py *= 14 / sp;
        }
        s.x += (s.vx + s.px) * dt;
        s.y += (s.vy + s.py) * dt;
        // the guarantee: whatever the pointer does, a star that dodges is never under it
        if (p && k > 0) {
          const dx = s.x - p.x;
          const dy = s.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const keep = (s.r + 10 + s.reach * 0.08) * k;
          if (d < keep) {
            s.x = p.x + (dx / d) * keep;
            s.y = p.y + (dy / d) * keep;
          }
        }
        // drift out of one edge, come back in at the other
        const m = 20;
        if (s.x < -m) s.x = w + m;
        else if (s.x > w + m) s.x = -m;
        if (s.y < -m) s.y = h + m;
        else if (s.y > h + m) s.y = -m;
      }
    };

    const draw = () => {
      const rgb = darkRef.current ? '255,255,255' : '15,23,42';
      const lineAlpha = darkRef.current ? 0.32 : 0.22;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (let i = 0; i < stars.length; i++) {
        const a = stars[i];
        for (let j = i + 1; j < stars.length; j++) {
          const b = stars[j];
          const dx = a.x - b.x;
          if (dx > LINK || dx < -LINK) continue;
          const dy = a.y - b.y;
          if (dy > LINK || dy < -LINK) continue;
          const d = Math.hypot(dx, dy);
          if (d >= LINK) continue;
          ctx.strokeStyle = `rgba(${rgb},${(lineAlpha * (1 - d / LINK)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      const base = darkRef.current ? 0.7 : 0.55;
      ctx.fillStyle = `rgba(${rgb},${base})`;
      for (const s of stars) {
        if (s.tw >= 0) continue;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // the twinkling ones: brighter and a little bigger, a soft glow and a four-pointed sparkle, rising and fading
      for (const s of stars) {
        if (s.tw < 0) continue;
        const e = Math.sin(Math.PI * s.tw) ** 2;
        const r = s.r * (1 + 0.5 * e);
        const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 5);
        glow.addColorStop(0, `rgba(${rgb},${(0.35 * e).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${rgb},${(base + (1 - base) * e).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        const ray = (3 + s.r * 2.5) * e;
        ctx.strokeStyle = `rgba(${rgb},${(0.85 * e).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x - ray, s.y);
        ctx.lineTo(s.x + ray, s.y);
        ctx.moveTo(s.x, s.y - ray);
        ctx.lineTo(s.x, s.y + ray);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    };

    const tick = (t: number) => {
      // dt in 60 fps frames; capped so a tab coming back from the background does not jump
      const dt = last ? Math.min((t - last) / (1000 / 60), 3) : 1;
      last = t;
      step(dt);
      draw();
      frame = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
    };
    const onGone = (e: PointerEvent) => {
      // a finger lifted: nothing to dodge any more
      if (e.pointerType !== 'mouse') pointer = null;
    };
    const onLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) pointer = null;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      // clicks in the login card are for the form
      if ((e.target as Element | null)?.closest?.('.login-card, a, button, input, select, textarea, label')) return;
      pointer = { x: e.clientX, y: e.clientY };
      stars.push(star(e.clientX, e.clientY, true));
      const added = stars.filter((s) => s.added);
      if (added.length > MAX_ADDED) stars.splice(stars.indexOf(added[0]), 1);
    };

    size();
    window.addEventListener('resize', size);
    if (still) {
      draw();
      const redraw = () => (size(), draw());
      window.addEventListener('resize', redraw);
      return () => {
        window.removeEventListener('resize', size);
        window.removeEventListener('resize', redraw);
      };
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onGone, { passive: true });
    window.addEventListener('pointercancel', onGone, { passive: true });
    document.addEventListener('mouseout', onLeave);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onGone);
      window.removeEventListener('pointercancel', onGone);
      document.removeEventListener('mouseout', onLeave);
    };
  }, []);

  return <canvas ref={canvas} className="login-constellation" aria-hidden="true" />;
}
