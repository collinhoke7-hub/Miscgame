// Shared drawing helpers, shapes and particle effects for the MISC. canvas games.

export const C = {
  ink: '#17151F', inkSoft: '#3A3548', cream: '#FFF6E5', paper: '#F3E9D7', paperDeep: '#E8DBC3',
  blue: '#2F5BFF', blueLight: '#4A70FF', blueDark: '#1F3FCC', orange: '#FF6B35', yellow: '#FFD23F',
  yellowDark: '#F2B91D', lime: '#B9F24B', green: '#22B573', pink: '#FF8FAB', lilac: '#B7A6FF',
  lilacDark: '#8B78E6', teal: '#19B69C', tealDark: '#0E7F75', red: '#E5322D', sky: '#8FD6FF', white: '#FFFFFF',
  steel: '#D8DEEA', brown: '#9A5B2E'
};

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeOutBack = (t) => {
  t = clamp01(t);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function withAlpha(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.round(clamp(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt), 0, 255));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export const FONT = {
  display: '"Bungee", "Arial Black", Impact, sans-serif',
  body: '"Space Grotesk", "Trebuchet MS", "Segoe UI", sans-serif',
  mono: '"DM Mono", ui-monospace, "Courier New", monospace'
};

export function fontStr(size, weight = 600, family = 'body') {
  return `${weight} ${Math.max(1, size)}px ${FONT[family]}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(typeof r === 'number' ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill, stroke = null, lw = 3) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

export function panel(ctx, x, y, w, h, r, fill, opts = {}) {
  const { stroke = C.ink, lw = 4, shadow = 0, shadowColor = C.ink, dash = null } = opts;
  if (shadow) {
    ctx.save();
    fillRound(ctx, x + shadow, y + shadow, w, h, r, shadowColor);
    ctx.restore();
  }
  ctx.save();
  if (dash) ctx.setLineDash(dash);
  fillRound(ctx, x, y, w, h, r, fill, stroke, lw);
  ctx.restore();
}

export function text(ctx, str, x, y, opts = {}) {
  const {
    size = 16, weight = 700, family = 'body', color = C.ink, align = 'left', baseline = 'middle',
    stroke = null, lw = 4, alpha = 1, rot = 0, outline = false
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.font = fontStr(size, weight, family);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeText(String(str), 0, 0);
  }
  if (outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeText(String(str), 0, 0);
  } else {
    ctx.fillStyle = color;
    ctx.fillText(String(str), 0, 0);
  }
  ctx.restore();
}

export function fitText(ctx, str, maxWidth, size, weight, family) {
  let s = size;
  ctx.font = fontStr(s, weight, family);
  while (ctx.measureText(str).width > maxWidth && s > 8) {
    s -= 1;
    ctx.font = fontStr(s, weight, family);
  }
  return s;
}

export function starPath(ctx, cx, cy, outer, inner = 0.46, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : outer * inner;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawStar(ctx, cx, cy, outer, opts = {}) {
  const { fill = C.yellow, stroke = C.ink, lw = 3, inner = 0.46, points = 5, rot = -Math.PI / 2 } = opts;
  ctx.save();
  starPath(ctx, cx, cy, outer, inner, points, rot);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}

export function drawSun(ctx, cx, cy, outer, inner, fill, stroke = C.ink, lw = 3.5, points = 12, rot = 0) {
  ctx.save();
  starPath(ctx, cx, cy, outer, inner, points, rot);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}

export function drawSparkle(ctx, cx, cy, r, fill = C.cream, rot = 0, stroke = null, lw = 2) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.32;
    const a = (i * Math.PI) / 4;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}

export function bgDots(ctx, w, h, color, gap = 28, r = 2, ox = 0, oy = 0) {
  ctx.save();
  ctx.fillStyle = color;
  let row = 0;
  for (let y = gap / 2 + oy; y < h + gap; y += gap * 0.86, row++) {
    for (let x = (row % 2 ? gap / 2 : 0) + gap / 2 + ox; x < w + gap; x += gap) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function bgStripes(ctx, w, h, color, width = 26, gap = 64, angle = -Math.PI / 4) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  const span = Math.hypot(w, h) + gap;
  ctx.fillStyle = color;
  for (let x = -span; x < span; x += gap + width) ctx.fillRect(x, -span, width, span * 2);
  ctx.restore();
}

export function bgRays(ctx, cx, cy, r, color, count = 14, rot = 0) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a0 = rot + (i * TAU) / count;
    const a1 = a0 + TAU / count / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// A tall, curvy paperclip in local coordinates (centered, roughly 1.08 * size tall).
export function drawPaperclip(ctx, cx, cy, size, rot = 0, color = C.steel, lw = null, outline = C.ink, outlineExtra = 4.5) {
  const s = size;
  const width = lw ?? Math.max(3, s * 0.09);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0.0 * s, 0.22 * s);
    ctx.lineTo(0.0 * s, -0.24 * s);
    ctx.bezierCurveTo(0.0 * s, -0.36 * s, 0.18 * s, -0.36 * s, 0.18 * s, -0.24 * s);
    ctx.lineTo(0.18 * s, 0.36 * s);
    ctx.bezierCurveTo(0.18 * s, 0.54 * s, -0.18 * s, 0.54 * s, -0.18 * s, 0.36 * s);
    ctx.lineTo(-0.18 * s, -0.30 * s);
    ctx.bezierCurveTo(-0.18 * s, -0.52 * s, 0.30 * s, -0.52 * s, 0.30 * s, -0.30 * s);
    ctx.lineTo(0.30 * s, 0.14 * s);
  };
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width + outlineExtra;
    path(); ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  path(); ctx.stroke();
  ctx.restore();
}

// Smiling coffee mug. (cx, by) is the bottom-center of the mug body; size is its height.
export function drawMug(ctx, cx, by, size, opts = {}) {
  const {
    fill = C.cream, stripe = C.orange, shadow = true, face = true, steam = false,
    rot = 0, handle = true, rim = true, stripeAlpha = 1, mood = 0
  } = opts;
  const s = size;
  ctx.save();
  ctx.translate(cx, by);
  if (rot) ctx.rotate(rot);
  if (shadow) {
    ctx.save();
    ctx.fillStyle = 'rgba(23,21,31,0.22)';
    ctx.beginPath();
    ctx.ellipse(0.04 * s, 0.02 * s, 0.56 * s, 0.10 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  if (handle) {
    const drawHandle = () => {
      ctx.beginPath();
      ctx.moveTo(0.36 * s, -0.68 * s);
      ctx.bezierCurveTo(0.74 * s, -0.72 * s, 0.74 * s, -0.24 * s, 0.36 * s, -0.26 * s);
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 0.17 * s; drawHandle(); ctx.stroke();
    ctx.strokeStyle = fill; ctx.lineWidth = 0.085 * s; drawHandle(); ctx.stroke();
  }
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-0.46 * s, -0.90 * s);
    ctx.lineTo(0.46 * s, -0.90 * s);
    ctx.lineTo(0.46 * s, -0.18 * s);
    ctx.quadraticCurveTo(0.46 * s, 0, 0.28 * s, 0);
    ctx.lineTo(-0.28 * s, 0);
    ctx.quadraticCurveTo(-0.46 * s, 0, -0.46 * s, -0.18 * s);
    ctx.closePath();
  };
  // body fill
  bodyPath();
  ctx.fillStyle = fill; ctx.fill();
  // stripe clipped to body
  ctx.save();
  bodyPath(); ctx.clip();
  ctx.globalAlpha *= stripeAlpha;
  ctx.fillStyle = stripe;
  ctx.fillRect(-0.5 * s, -0.66 * s, s, 0.17 * s);
  ctx.restore();
  // body outline
  bodyPath();
  ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2.5, s * 0.062); ctx.lineJoin = 'round'; ctx.stroke();
  // rim shine
  if (rim) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = Math.max(1.5, s * 0.028);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.35 * s, -0.84 * s);
    ctx.lineTo(-0.35 * s, -0.72 * s);
    ctx.stroke();
  }
  if (face) {
    const ey = -0.37 * s;
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(-0.16 * s, ey, 0.045 * s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0.16 * s, ey, 0.045 * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, s * 0.042); ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood < 0) ctx.arc(0, -0.20 * s, 0.11 * s, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(0, -0.31 * s, 0.12 * s, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }
  if (steam) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const x = (i === 0 ? -0.18 : 0.12) * s;
      ctx.beginPath();
      ctx.moveTo(x, -1.0 * s);
      ctx.bezierCurveTo(x - 0.10 * s, -1.09 * s, x + 0.10 * s, -1.14 * s, x, -1.24 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Bold cream symbol icons used on the Memory Fax keypad and help roster.
export function drawSymbol(ctx, id, cx, cy, size, opts = {}) {
  const { fill = C.cream, stroke = C.ink, lw = 4.2 } = opts;
  const s = size / 56;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (id === 'clip') {
    drawPaperclip(ctx, 1 * s, 0, 47 * s, -0.32, fill, 5.2 * s * 1.0, stroke, 4.6 * s + 0.8);
  } else if (id === 'mug') {
    ctx.scale(s, s);
    // steam
    ctx.strokeStyle = stroke; ctx.lineWidth = lw + 1.5;
    const steam = () => {
      ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(-13, -21, -8, -27);
      ctx.moveTo(5, -16); ctx.quadraticCurveTo(0, -21, 5, -27);
    };
    steam(); ctx.stroke();
    // handle
    ctx.beginPath(); ctx.arc(15, 4, 12, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.strokeStyle = stroke; ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = fill; ctx.lineWidth = 5.5; ctx.stroke();
    // body
    roundRect(ctx, -22, -13, 34, 31, 7);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
    // stripe accent
    ctx.save(); roundRect(ctx, -22, -13, 34, 31, 7); ctx.clip();
    ctx.globalAlpha *= 0.22; ctx.fillStyle = stroke; ctx.fillRect(-24, -2, 40, 6); ctx.restore();
    // face
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(-11, 0, 2.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(1, 0, 2.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-5, 3, 5.5, 0.18 * Math.PI, 0.82 * Math.PI); ctx.lineWidth = 2.6; ctx.strokeStyle = stroke; ctx.stroke();
  } else if (id === 'phone') {
    ctx.scale(s * 1.03, s * 1.03);
    ctx.rotate(-0.06);
    const handset = () => {
      ctx.beginPath();
      ctx.moveTo(-29, -13);
      ctx.bezierCurveTo(-31, -20, -24, -24, -17, -22);
      ctx.lineTo(17, -22);
      ctx.bezierCurveTo(24, -24, 31, -20, 29, -13);
      ctx.lineTo(28, 2);
      ctx.bezierCurveTo(28, 10, 22, 13, 17, 12);
      ctx.bezierCurveTo(10, 11, 8, 6, 9, 0);
      ctx.lineTo(9, -4);
      ctx.bezierCurveTo(9, -8, 6, -10, 2, -10);
      ctx.lineTo(-2, -10);
      ctx.bezierCurveTo(-6, -10, -9, -8, -9, -4);
      ctx.lineTo(-9, 0);
      ctx.bezierCurveTo(-8, 6, -10, 11, -17, 12);
      ctx.bezierCurveTo(-22, 13, -28, 10, -28, 2);
      ctx.closePath();
    };
    handset(); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
    // speaker dots
    ctx.fillStyle = stroke; ctx.globalAlpha *= 0.55;
    ctx.beginPath(); ctx.arc(-18, 1, 2.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(18, 1, 2.2, 0, TAU); ctx.fill();
  } else if (id === 'star') {
    ctx.scale(s, s);
    drawStar(ctx, 0, 1, 27, { fill, stroke, lw: 4.6, inner: 0.47 });
    ctx.strokeStyle = stroke; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 4, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(-8, -3, 2.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -3, 2.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Generic particles, rings, and floating text.
export class FX {
  constructor() { this.parts = []; this.rings = []; this.floaters = []; }

  burst(x, y, opts = {}) {
    const {
      count = 10, colors = [C.cream, C.yellow, C.pink, C.lime], speed = [70, 250],
      size = [4, 10], life = [0.35, 0.65], gravity = 520, angle = null, spread = Math.PI * 2,
      shapes = ['square', 'circle', 'star']
    } = opts;
    for (let i = 0; i < count; i++) {
      const a = angle === null ? rand(0, TAU) : angle + rand(-spread / 2, spread / 2);
      const v = rand(speed[0], speed[1]);
      this.parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity,
        rot: rand(0, TAU), vr: rand(-8, 8), size: rand(size[0], size[1]),
        life: rand(life[0], life[1]), max: 1, color: pick(colors), shape: pick(shapes)
      });
      const p = this.parts[this.parts.length - 1];
      p.max = p.life;
    }
    if (this.parts.length > 220) this.parts.splice(0, this.parts.length - 220);
  }

  ring(x, y, opts = {}) {
    const { color = C.cream, r0 = 8, r1 = 70, life = 0.35, lw = 5 } = opts;
    this.rings.push({ x, y, r0, r1, life, max: life, color, lw });
    if (this.rings.length > 30) this.rings.shift();
  }

  float(text, x, y, opts = {}) {
    const { color = C.ink, size = 24, life = 0.7, family = 'display', weight = 400, vy = -52, stroke = C.cream, lw = 5, rot = 0 } = opts;
    this.floaters.push({ text, x, y, color, size, life, max: life, family, weight, vy, stroke, lw, rot });
    if (this.floaters.length > 30) this.floaters.shift();
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.life -= dt; if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i]; f.life -= dt; f.y += f.vy * dt; if (f.life <= 0) this.floaters.splice(i, 1);
    }
  }

  draw(ctx) {
    ctx.save();
    for (const r of this.rings) {
      const t = 1 - r.life / r.max;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = r.color; ctx.lineWidth = r.lw * (1 - t * 0.6);
      ctx.beginPath(); ctx.arc(r.x, r.y, lerp(r.r0, r.r1, easeOutCubic(t)), 0, TAU); ctx.stroke();
    }
    for (const p of this.parts) {
      const t = p.life / p.max;
      ctx.save();
      ctx.globalAlpha = clamp01(t * 2.2);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
      if (p.shape === 'square') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
        ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
      } else if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.42, 0, TAU); ctx.fill(); ctx.stroke();
      } else {
        starPath(ctx, 0, 0, p.size * 0.62, 0.46, 5, 0); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      const t = f.life / f.max;
      const pop = 1 + Math.max(0, 1 - (1 - t) * 7) * 0.22;
      ctx.save();
      ctx.globalAlpha = clamp01(t * 2.6);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.scale(pop, pop);
      text(ctx, f.text, 0, 0, {
        size: f.size, family: f.family, weight: f.weight, color: f.color, align: 'center',
        stroke: f.stroke, lw: f.lw
      });
      ctx.restore();
    }
    ctx.restore();
  }
}
