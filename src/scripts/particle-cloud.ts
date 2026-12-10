/**
 * ASCII cloud — a cloud drawn in monospace characters. Each cell picks a glyph
 * from a density ramp; on load the glyphs rise, scramble and "decode" into
 * place, then shimmer as a slow wave passes through. The cloud parts around the
 * hero copy and scatters away from the pointer before springing back.
 *
 * All geometry is described in "cloud units" (cloud width = 1) and mapped to
 * pixels on every layout, so it scales cleanly from phone to ultrawide.
 */

type Dot = {
  hx: number; // home position (px)
  hy: number;
  sx: number; // intro start position (px)
  sy: number;
  dx: number; // pointer displacement (px) + velocity
  dy: number;
  vx: number;
  vy: number;
  v: number; // density 0–1 (picks the glyph)
  kind: 0 | 1 | 2 | 3 | 4; // 0 ink, 1 halo, 2-4 accents
  delay: number; // intro delay (s)
  phase: number;
};

const LIGHT = {
  ink: '11, 13, 18',
  halo: '150, 156, 166',
  accents: ['32, 116, 213', '46, 210, 168', '0, 49, 129'], // blue, teal, navy
};
// Dark mode: light ink, dimmer halo, and navy swapped for a pale blue so it stays visible.
const DARK = {
  ink: '208, 212, 218',
  halo: '84, 90, 100',
  accents: ['91, 156, 240', '46, 210, 168', '150, 184, 240'],
};
const currentPalette = () => {
  const c = document.documentElement.dataset.theme === 'dark' ? DARK : LIGHT;
  return [c.ink, c.halo, ...c.accents];
};

// Density ramp, light → heavy. Index 0 is used for the vapour halo.
const RAMP = ['.', ':', '-', '=', '+', '*', '#', '%', '@'];
const ROW_RATIO = 1.55; // rows are taller than columns, like a terminal

const INTRO_DURATION = 1.6; // seconds per glyph
const SCRAMBLE_RATE = 14; // glyph swaps per second while decoding
const POINTER_RADIUS = 130;
const POINTER_FORCE = 5200;
const SPRING = 70;
const DAMPING = 11;

/* ---------------- Shape ---------------- */

// Cloud silhouette: three puffs + a rounded base, smoothly blended.
// Coordinates in cloud units; overall size ≈ 1 × 0.6.
const PUFFS: [number, number, number][] = [
  [0.27, 0.4, 0.165],
  [0.555, 0.31, 0.265],
  [0.8, 0.455, 0.145],
];
const BASE = { x0: 0.14, x1: 0.86, y: 0.47, r: 0.125 };
export const CLOUD_HEIGHT = 0.6; // bottom edge of the base
const CLOUD_CENTER_Y = 0.36; // vertical point aligned with the copy's center

function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

/** Signed distance to the cloud edge, in cloud units (negative = inside). */
function cloudSDF(x: number, y: number) {
  const bx = Math.min(Math.max(x, BASE.x0), BASE.x1);
  let d = Math.hypot(x - bx, y - BASE.y) - BASE.r;
  for (const [cx, cy, r] of PUFFS) d = smin(d, Math.hypot(x - cx, y - cy) - r, 0.06);
  return d;
}

/* ---------------- Noise ---------------- */

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const fbm = (x: number, y: number) => 0.65 * valueNoise(x, y) + 0.35 * valueNoise(x * 2.1 + 7.3, y * 2.1 - 3.1);

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);

/* ---------------- Mount ---------------- */

export function mountParticleCloud(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const host = canvas.parentElement as HTMLElement;
  const clearingEl = host.querySelector<HTMLElement>('[data-cloud-clearing]');
  const sparkles = Array.from(host.querySelectorAll<HTMLElement>('.spark'));
  // Sparkle anchors around the cloud, in cloud units (mirrors the logo's stars).
  const sparkleAnchors: [number, number][] = [
    [0.1, 0.2],
    [0.88, 0.1],
    [0.33, 0.12],
    [0.97, 0.42],
  ];
  const navEl = host.querySelector<HTMLElement>('.nav');
  const stripEl = host.querySelector<HTMLElement>('.strip');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dots: Dot[] = [];
  // Pre-rendered glyph sprites: atlas[colorIndex] holds every ramp glyph in a row.
  let atlas: HTMLCanvasElement | null = null;
  let cellW = 0;
  let cellH = 0;
  let PALETTE = currentPalette();
  let atlasFont = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let spacing = 10;
  const t0 = performance.now();
  let last = t0;
  let raf = 0;
  let visible = true;
  const pointer = { x: -9999, y: -9999, active: false };

  function layout() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Anchor the cloud on the copy block.
    let cx = width / 2;
    let cy = height / 2;
    let clear = { cx, cy, rw: 0, rh: 0 };
    if (clearingEl) {
      const r = clearingEl.getBoundingClientRect();
      cx = r.left - rect.left + r.width / 2;
      cy = r.top - rect.top + r.height / 2;
      clear = { cx, cy, rw: r.width / 2, rh: r.height / 2 };
    }

    // Wide screens: the cloud wraps around the copy, which carves a clearing out of it.
    // Narrow screens: the copy is nearly full-width, so the cloud floats above it
    // and only its base tucks behind the headline.
    // Keep the whole cloud (plus its vapour halo) between the nav and the bottom strip.
    const GAP = 28;
    const navBottom = navEl ? navEl.getBoundingClientRect().bottom - rect.top : 0;
    const stripTop = stripEl ? stripEl.getBoundingClientRect().top - rect.top : height;
    const topLimit = navBottom + GAP;
    const bottomLimit = stripTop - GAP * 0.5;
    const CROWN = 0.045; // top of the tallest puff, in cloud units
    const HALO = 0.035; // vapour flecks reach roughly this far past the edge

    const narrow = width < 720;
    let W: number;
    if (narrow) {
      W = Math.min(width * 1.3, (cy - clear.rh - topLimit) / (CLOUD_HEIGHT * 0.82 - CROWN + HALO));
    } else {
      W = Math.min(
        width * 0.82,
        1120,
        (cy - topLimit) / (CLOUD_CENTER_Y - CROWN + HALO),
        (bottomLimit - cy) / (CLOUD_HEIGHT - CLOUD_CENTER_Y + HALO),
      );
    }
    W = Math.max(W, 260);
    const ox = cx - W / 2;
    const oy = narrow
      ? cy - clear.rh - CLOUD_HEIGHT * W * 0.82
      : cy - CLOUD_CENTER_Y * W;

    spacing = Math.min(Math.max(W / 104, 7), 11.5);
    const s = spacing;
    const sy = s * ROW_RATIO;
    buildAtlas(s * ROW_RATIO * 0.98);

    // Clearing around the copy: a soft superellipse with a margin.
    const padX = s * 3.2;
    const padY = s * 2.6;
    const rw = clear.rw + padX;
    const rh = clear.rh + padY;

    const next: Dot[] = [];
    const cols = Math.ceil(W / s) + 6;
    const rows = Math.ceil((CLOUD_HEIGHT * W) / sy) + 4;
    const gx0 = ox - 3 * s;
    const gy0 = oy - 2 * sy;
    const top = oy + 0.04 * W;
    const bottom = oy + CLOUD_HEIGHT * W;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = gx0 + i * s;
        const y = gy0 + j * sy;
        const sd = cloudSDF((x - ox) / W, (y - oy) / W) * W; // px, negative inside

        // Distance factor from the copy clearing (0 inside, 1 well outside).
        const nx = (x - clear.cx) / rw;
        const ny = (y - clear.cy) / rh;
        const q = Math.pow(nx ** 4 + ny ** 4, 0.25);
        const open = smoothstep(0.82, 1.18, q);
        if (open <= 0.02) continue;

        const n = fbm(x / (s * 9), y / (s * 9));
        const seed = hash(i * 1.31 + 17, j * 2.77 + 5);

        let v: number;
        let kind: Dot['kind'] = 0;

        if (sd < 0) {
          // Inside: halftone shading — lighter at the crown, denser toward the base.
          const depth = -sd;
          const edge = smoothstep(0, s * 2.6, depth);
          const vertical = 0.45 + 0.55 * smoothstep(top, bottom, y);
          v = edge * (0.28 + 0.72 * n) * (0.55 + 0.45 * vertical) * open;
          if (v < 0.12) continue;
          v = Math.min(1, v * 1.25);
          if (seed > 0.958) kind = (2 + Math.floor(hash(i, j) * 3)) as Dot['kind'];
        } else if (sd < s * 2.8) {
          // Just outside: sparse vapour flecks that soften the silhouette.
          const p = 0.42 * (1 - sd / (s * 2.8)) * open;
          if (seed > p) continue;
          v = 0;
          kind = 1;
        } else {
          continue;
        }


        // Intro: dots rise like vapour and condense, rippling outward from the center.
        const ang = hash(i + 3.1, j + 9.7) * Math.PI * 2;
        const spread = 40 + hash(i + 0.5, j + 0.5) * 120;
        const rise = 160 + hash(i - 4.2, j + 1.3) * 260;
        const dist = Math.hypot(x - cx, (y - cy) * 1.6) / W;

        next.push({
          hx: x,
          hy: y,
          sx: x + Math.cos(ang) * spread,
          sy: y + rise + Math.sin(ang) * spread * 0.4,
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
          v,
          kind,
          delay: 0.05 + dist * 1.1 + hash(i * 0.7, j * 1.9) * 0.35,
          phase: hash(i * 3.3, j * 0.9) * Math.PI * 2,
        });
      }
    }
    dots = next;

    // Place sparkles relative to the cloud; hide any that would collide with the nav
    // or fall off the card.
    sparkles.forEach((el, k) => {
      const a = sparkleAnchors[k % sparkleAnchors.length];
      const sx = ox + a[0] * W;
      const sy = oy + a[1] * W;
      el.style.setProperty('--x', `${sx}px`);
      el.style.setProperty('--y', `${sy}px`);
      el.style.visibility = sy < navBottom + 16 || sx < 16 || sx > width - 16 ? 'hidden' : '';
    });
  }

  function buildAtlas(fontSize: number) {
    atlasFont = fontSize;
    PALETTE = currentPalette();
    const fs = Math.round(fontSize * dpr);
    cellW = Math.ceil(fs * 0.75);
    cellH = Math.ceil(fs * 1.25);
    atlas = atlas ?? document.createElement('canvas');
    atlas.width = cellW * RAMP.length;
    atlas.height = cellH * PALETTE.length;
    const a = atlas.getContext('2d')!;
    a.clearRect(0, 0, atlas.width, atlas.height);
    a.font = `500 ${fs}px "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace`;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    PALETTE.forEach((rgb, ci) => {
      a.fillStyle = `rgb(${rgb})`;
      RAMP.forEach((ch, gi) => a.fillText(ch, gi * cellW + cellW / 2, ci * cellH + cellH / 2));
    });
  }

  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const t = reduceMotion ? 1e6 : (now - t0) / 1000;

    ctx!.clearRect(0, 0, width, height);

    const R2 = POINTER_RADIUS * POINTER_RADIUS;

    for (const d of dots) {
      const local = (t - d.delay) / INTRO_DURATION;
      if (local <= 0) continue;
      const p = local >= 1 ? 1 : easeOutQuint(local);

      // Slow breathing wave travelling across the cloud.
      const wave = reduceMotion ? 0 : Math.sin(t * 0.9 - d.hx * 0.011 - d.hy * 0.006);
      const bx = d.sx + (d.hx - d.sx) * p;
      const by = d.sy + (d.hy - d.sy) * p + wave * 0.8;

      // Pointer: push away, spring home.
      if (!reduceMotion) {
        let fx = -SPRING * d.dx - DAMPING * d.vx;
        let fy = -SPRING * d.dy - DAMPING * d.vy;
        if (pointer.active) {
          const ex = bx + d.dx - pointer.x;
          const ey = by + d.dy - pointer.y;
          const e2 = ex * ex + ey * ey;
          if (e2 < R2 && e2 > 0.01) {
            const e = Math.sqrt(e2);
            const f = POINTER_FORCE * (1 - e / POINTER_RADIUS) ** 2;
            fx += (ex / e) * f;
            fy += (ey / e) * f;
          }
        }
        d.vx += fx * dt;
        d.vy += fy * dt;
        d.dx += d.vx * dt;
        d.dy += d.vy * dt;
      }

      const x = bx + d.dx;
      const y = by + d.dy;

      // Pick a glyph: density + travelling wave; scrambles while still decoding.
      let g: number;
      if (d.kind === 1) {
        g = 0;
      } else if (local < 1 && !reduceMotion) {
        g = 1 + Math.floor(hash(d.phase, Math.floor(t * SCRAMBLE_RATE)) * (RAMP.length - 1));
      } else {
        const lvl = d.v + 0.13 * wave + 0.05 * Math.sin(t * 2.1 + d.phase);
        g = Math.min(RAMP.length - 1, Math.max(1, Math.round(lvl * (RAMP.length - 1))));
      }

      const ci = d.kind === 0 ? 0 : d.kind === 1 ? 1 : d.kind;
      let alpha = p;
      if (d.kind === 1) alpha *= 0.75;
      else if (d.kind >= 2 && !reduceMotion) alpha *= 0.6 + 0.4 * Math.sin(t * 1.8 + d.phase);

      ctx!.globalAlpha = alpha;
      ctx!.drawImage(atlas!, g * cellW, ci * cellH, cellW, cellH, x - cellW / dpr / 2, y - cellH / dpr / 2, cellW / dpr, cellH / dpr);
    }
    ctx!.globalAlpha = 1;

    if (!reduceMotion && visible && !document.hidden) raf = requestAnimationFrame(step);
  }

  function start() {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  /* ---- Events ---- */

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  };
  const onPointerLeave = () => {
    pointer.active = false;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('blur', onPointerLeave);

  // Re-colour the glyphs when the theme toggle flips <html data-theme>.
  new MutationObserver(() => {
    if (!atlasFont) return;
    buildAtlas(atlasFont);
    start();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  let resizeTimer = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      layout();
      start();
    }, 120);
  });
  ro.observe(canvas);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  });
  io.observe(canvas);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
  });

  layout();
  start();
  // Re-measure once web fonts settle (the copy block can change size).
  document.fonts?.ready.then(() => {
    layout();
    start();
  });
}
