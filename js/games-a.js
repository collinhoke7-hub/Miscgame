// Microgames 01–04: Clip Catch, Bubble Wrap, Perfect Stamp, Phone Frenzy.

import {
  C, TAU, clamp, clamp01, lerp, rand, pick, easeOutCubic, easeOutBack, roundRect, fillRound, panel,
  text as drawText, fitText, drawStar, drawSun, drawSparkle, bgDots, bgStripes, bgRays, drawPaperclip,
  drawMug, drawSymbol, FX, withAlpha, shade
} from './draw.js';
import { Microgame } from './microgame.js';

/* ======================================================================
   01 — CLIP CATCH
   ====================================================================== */
export class ClipCatch extends Microgame {
  constructor(env) { super(env); this.cursor = 'ew-resize'; }

  start() {
    const d = this.difficulty;
    this.target = 4 + (d > 0.32 ? 1 : 0) + (d > 0.7 ? 1 : 0);
    this.caught = 0;
    this.clips = [];
    this.fx = new FX();
    this.time = 0;
    this.squash = 0;
    this.leftKey = false;
    this.rightKey = false;
    this.clipSize = clamp(Math.min(this.w, this.h) * 0.085, 34, 56);
    this.spawnInterval = 0.60 - 0.20 * d;
    this.lastColor = null;
    this.layout();
    this.mugX = this.targetX = this.w * 0.5;
    this.spawnTimer = 0.25;
  }

  layout() {
    this.groundY = this.h * 0.84;
    this.mugS = clamp(Math.min(this.w * 0.17, this.h * 0.24), 92, 158);
    this.mugBaseY = this.groundY + this.mugS * 0.12;
    this.rimY = this.mugBaseY - this.mugS * 0.9;
    this.mugPadL = this.mugS * 0.52;
    this.mugPadR = this.mugS * 0.72;
  }

  onResize(w, h, ow, oh) {
    const nx = ow ? this.targetX / ow : 0.5;
    const ny = oh ? this.mugX / ow : 0.5;
    this.layout();
    this.targetX = nx * w;
    this.mugX = ny * w;
    const sy = h / oh;
    for (const c of this.clips) { c.x *= w / ow; c.baseX *= w / ow; c.y *= sy; }
  }

  getProgressLabel() { return `${this.caught}/${this.target} caught`; }

  spawnClip() {
    const colors = [C.cream, C.yellow, C.pink, C.lime, C.sky];
    let color = pick(colors);
    if (color === this.lastColor) color = pick(colors);
    this.lastColor = color;
    const size = this.clipSize * rand(0.9, 1.08);
    const pad = size * 0.7 + 8;
    const baseX = rand(pad, this.w - pad);
    const vy = this.h * 0.5 * (0.94 + 0.26 * this.difficulty) * rand(0.92, 1.08);
    this.clips.push({
      x: baseX, baseX, y: 58, vy, size, color, rot: rand(-0.5, 0.5), vr: rand(-1.6, 1.6),
      phase: rand(0, TAU), sway: rand(4, 13), checked: false
    });
  }

  update(dt) {
    this.time += dt;
    this.squash = Math.max(0, this.squash - dt * 4.6);
    const keySpeed = Math.max(560, this.w * 0.85);
    if (this.leftKey) this.targetX -= keySpeed * dt;
    if (this.rightKey) this.targetX += keySpeed * dt;
    this.targetX = clamp(this.targetX, this.mugPadL, this.w - this.mugPadR);
    this.mugX += (this.targetX - this.mugX) * Math.min(1, dt * 17);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnClip();
      this.spawnTimer += this.spawnInterval;
    }

    for (let i = this.clips.length - 1; i >= 0; i--) {
      const c = this.clips[i];
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.x = c.baseX + Math.sin((this.time + c.phase) * 2.1) * c.sway;
      if (!c.checked && c.y >= this.rimY - c.size * 0.12) {
        c.checked = true;
        if (Math.abs(c.x - this.mugX) <= this.mugS * 0.45) {
          this.clips.splice(i, 1);
          this.caught++;
          this.squash = 1;
          this.sound.catch();
          this.fx.burst(c.x, this.rimY, { count: 9, colors: [c.color, C.cream, C.yellow], speed: [90, 240], size: [4, 9], gravity: 620, angle: -Math.PI / 2, spread: Math.PI * 1.25, life: [0.3, 0.55] });
          this.fx.ring(c.x, this.rimY, { color: C.cream, r0: 10, r1: this.mugS * 0.55, life: 0.25, lw: 4 });
          this.fx.float('+1', this.mugX, this.rimY - 26, { color: C.yellow, size: clamp(this.mugS * 0.21, 18, 26), life: 0.5, stroke: C.ink, lw: 5 });
          if (this.caught >= this.target) { this.end(true); return; }
        }
      }
      if (c.checked && c.y > this.groundY + 6) {
        this.clips.splice(i, 1);
        this.fx.burst(c.x, this.groundY - 2, { count: 4, colors: [C.ink, '#B98B1E'], speed: [30, 90], size: [3, 6], gravity: 200, angle: -Math.PI / 2, spread: Math.PI, life: [0.2, 0.35] });
      }
    }
    this.fx.update(dt);
  }

  draw(ctx) {
    const { w, h, groundY } = this;
    // Background
    ctx.fillStyle = C.blue;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3B66FF';
    ctx.beginPath(); ctx.arc(w * 0.84, h * 0.24, Math.min(w, h) * 0.29, 0, TAU); ctx.fill();
    ctx.fillStyle = '#284FE6';
    ctx.beginPath(); ctx.arc(w * 0.08, h * 0.56, Math.min(w, h) * 0.2, 0, TAU); ctx.fill();
    bgDots(ctx, w, h, 'rgba(255,246,229,0.14)', 30, 2.1);
    // faint oversized paperclips in the background
    drawPaperclip(ctx, w * 0.13, h * 0.28, 84, 0.55, 'rgba(255,246,229,0.13)', 9, null);
    drawPaperclip(ctx, w * 0.86, h * 0.62, 70, -0.5, 'rgba(255,246,229,0.13)', 8, null);
    drawSparkle(ctx, w * 0.72, h * 0.2, 12, C.yellow, 0.2);
    drawSparkle(ctx, w * 0.25, h * 0.18, 8, C.cream, 0.5);
    drawSparkle(ctx, w * 0.55, h * 0.34, 7, C.pink, 0.1);

    // Desk
    ctx.fillStyle = C.yellow;
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#FFE27A';
    ctx.fillRect(0, groundY, w, 16);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 10;
    for (let x = -60; x < w + 80; x += 58) {
      ctx.beginPath(); ctx.moveTo(x, h + 10); ctx.lineTo(x + 70, groundY + 30); ctx.stroke();
    }
    ctx.restore();
    // desk sticker
    ctx.save();
    ctx.translate(Math.max(58, w * 0.1), groundY + (h - groundY) * 0.55);
    ctx.rotate(-0.035);
    const label = w < 520 ? 'MISC. CORP · FRAGILE-ISH' : 'MISC. CORP · HANDLE WITH A LITTLE CARE';
    ctx.font = '500 10px "DM Mono", monospace';
    const lw = ctx.measureText(label).width + 20;
    fillRound(ctx, -lw / 2, -13, lw, 26, 5, withAlpha(C.cream, 0.9), C.ink, 2);
    drawText(ctx, label, 0, 0.5, { size: 10, weight: 500, family: 'mono', align: 'center', color: C.ink, alpha: 0.75 });
    ctx.restore();

    // Falling clips
    for (const c of this.clips) {
      drawPaperclip(ctx, c.x, c.y, c.size, c.rot, c.color, Math.max(3.5, c.size * 0.1), C.ink, 5);
    }

    // Mug player
    ctx.save();
    ctx.translate(this.mugX, this.mugBaseY);
    const sq = this.squash;
    ctx.scale(1 + 0.072 * sq, 1 - 0.085 * sq);
    drawMug(ctx, 0, 0, this.mugS, { fill: C.cream, stripe: C.orange, steam: false, shadow: true });
    ctx.restore();
    // little speed lines when moving
    if (Math.abs(this.targetX - this.mugX) > 8) {
      ctx.save();
      ctx.globalAlpha = 0.45; ctx.strokeStyle = C.cream; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const dir = Math.sign(this.targetX - this.mugX);
      for (let i = 0; i < 2; i++) {
        const yy = this.mugBaseY - this.mugS * (0.35 + i * 0.28);
        ctx.beginPath();
        ctx.moveTo(this.mugX - dir * (this.mugS * 0.62), yy);
        ctx.lineTo(this.mugX - dir * (this.mugS * 0.82 + i * 8), yy);
        ctx.stroke();
      }
      ctx.restore();
    }

    this.fx.draw(ctx);
  }

  pointerDown(x, y) { this.targetX = x; }
  pointerMove(x) { this.targetX = x; }

  keyDown(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') this.leftKey = true;
    if (code === 'ArrowRight' || code === 'KeyD') this.rightKey = true;
  }
  keyUp(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') this.leftKey = false;
    if (code === 'ArrowRight' || code === 'KeyD') this.rightKey = false;
  }
  onPause() { this.leftKey = false; this.rightKey = false; }
}

/* ======================================================================
   02 — BUBBLE WRAP
   ====================================================================== */
export class BubbleWrap extends Microgame {
  constructor(env) { super(env); this.cursor = 'pointer'; }

  start() {
    const d = this.difficulty;
    this.targetCount = d < 0.32 ? 10 : d < 0.68 ? 13 : 16;
    this.popped = 0;
    this.bubbles = [];
    this.fx = new FX();
    this.time = 0;
    this.layout(true);
  }

  layout(reset = false) {
    const n = this.targetCount;
    const mx = this.w < 560 ? 14 : Math.max(26, this.w * 0.055);
    const top = 72;
    const bottom = Math.max(20, this.h * 0.042);
    const sheet = { x: mx, y: top, w: this.w - mx * 2, h: this.h - top - bottom };
    this.sheet = sheet;
    this.pad = clamp(Math.min(sheet.w, sheet.h) * 0.085, 16, 36);
    const sw = sheet.w - this.pad * 2, sh = sheet.h - this.pad * 2;
    let best = null;
    for (let c = 2; c <= 6; c++) {
      const r = Math.ceil(n / c);
      const cellW = sw / c, cellH = sh / r;
      const radius = Math.min(cellW, cellH) * 0.405;
      if (!best || radius > best.radius + 0.5) best = { cols: c, rows: r, cellW, cellH, radius };
    }
    const { cols, rows, cellW, cellH, radius } = best;
    const base = Math.floor(n / rows), extra = n % rows;
    const positions = [];
    let idx = 0;
    for (let row = 0; row < rows; row++) {
      const count = base + (row < extra ? 1 : 0);
      const rowW = count * cellW;
      const startX = sheet.x + this.pad + (sw - rowW) / 2;
      for (let col = 0; col < count; col++) {
        positions.push({ x: startX + (col + 0.5) * cellW, y: sheet.y + this.pad + (row + 0.5) * cellH });
      }
      idx += count;
    }
    if (reset || this.bubbles.length !== n) {
      this.bubbles = positions.map((p, i) => ({ id: i, x: p.x, y: p.y, r: radius, popped: false }));
      if (reset) this.popped = 0;
    } else {
      // preserve which bubbles were popped by index
      const flags = this.bubbles.map((b) => b.popped);
      this.bubbles = positions.map((p, i) => ({ id: i, x: p.x, y: p.y, r: radius, popped: flags[i] || false }));
    }
  }

  onResize() { if (this.bubbles) { const old = this.popped; this.layout(false); this.popped = old; } }
  getProgressLabel() { return `${this.popped}/${this.targetCount} popped`; }

  popBubble(b) {
    b.popped = true;
    this.popped++;
    this.sound.pop();
    this.fx.ring(b.x, b.y, { color: C.cream, r0: b.r * 0.5, r1: b.r * 1.45, life: 0.3, lw: 5 });
    this.fx.burst(b.x, b.y, { count: 9, colors: ['#C9EBFF', C.cream, C.blue, C.yellow, C.pink], speed: [90, 280], size: [4, 10], gravity: 520, life: [0.35, 0.6], angle: null });
    this.fx.float(pick(['POP!', 'POP!', 'POW!', 'BOP!']), b.x, b.y - b.r * 0.25, {
      color: pick([C.ink, C.blue, C.orange]), size: clamp(b.r * 0.52, 16, 28), life: 0.5,
      stroke: C.cream, lw: 5, rot: rand(-0.18, 0.18)
    });
    if (this.popped >= this.targetCount) this.end(true);
  }

  update(dt) { this.time += dt; this.fx.update(dt); }

  draw(ctx) {
    const { w, h, sheet } = this;
    ctx.fillStyle = C.orange;
    ctx.fillRect(0, 0, w, h);
    bgStripes(ctx, w, h, 'rgba(255,246,229,0.09)', 26, 78, -0.62);
    ctx.fillStyle = '#FF8350';
    ctx.beginPath(); ctx.arc(w * 0.92, h * 0.12, Math.min(w, h) * 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ED5A24';
    ctx.beginPath(); ctx.arc(w * 0.04, h * 0.95, Math.min(w, h) * 0.22, 0, TAU); ctx.fill();
    bgDots(ctx, w, h, 'rgba(255,246,229,0.18)', 34, 2.2);

    // Sheet
    panel(ctx, sheet.x, sheet.y, sheet.w, sheet.h, 18, '#FFF1D8', { shadow: 10, lw: 5 });
    ctx.save();
    ctx.strokeStyle = 'rgba(23,21,31,0.22)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 8]); ctx.lineCap = 'round';
    roundRect(ctx, sheet.x + 10, sheet.y + 10, sheet.w - 20, sheet.h - 20, 11); ctx.stroke();
    ctx.restore();
    // corner tapes
    const tape = (x, y, rot) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      fillRound(ctx, -32, -12, 64, 24, 3, withAlpha(C.yellow, 0.95), C.ink, 2.5);
      ctx.strokeStyle = 'rgba(23,21,31,0.25)'; ctx.lineWidth = 3;
      for (let i = -22; i <= 22; i += 11) { ctx.beginPath(); ctx.moveTo(i, -8); ctx.lineTo(i, 8); ctx.stroke(); }
      ctx.restore();
    };
    tape(sheet.x + 22, sheet.y + 16, -0.72);
    tape(sheet.x + sheet.w - 22, sheet.y + sheet.h - 16, -0.72);
    tape(sheet.x + sheet.w - 22, sheet.y + 16, 0.72);
    tape(sheet.x + 22, sheet.y + sheet.h - 16, 0.72);

    // Tiny sheet print
    if (sheet.w > 420) {
      drawText(ctx, 'AIR-CELL 3000 · GENUINE BUBBLE WRAP', sheet.x + 34, sheet.y + 28, { size: 9.5, weight: 500, family: 'mono', color: C.ink, alpha: 0.38 });
    }

    // Bubbles
    for (const b of this.bubbles) {
      if (b.popped) {
        ctx.save();
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.94, 0, TAU);
        ctx.fillStyle = '#EEDFC6'; ctx.fill();
        ctx.strokeStyle = 'rgba(23,21,31,0.32)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(23,21,31,0.17)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(b.x - b.r * 0.08, b.y + b.r * 0.06, b.r * 0.5, 0.2, 1.25); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.x + b.r * 0.15, b.y - b.r * 0.1, b.r * 0.28, 2.4, 3.5); ctx.stroke();
        ctx.restore();
      } else {
        const r = b.r;
        const g = ctx.createRadialGradient(b.x - r * 0.35, b.y - r * 0.4, r * 0.08, b.x, b.y, r * 1.05);
        g.addColorStop(0, '#F5FCFF'); g.addColorStop(0.55, '#B8E5FF'); g.addColorStop(1, '#77C2F2');
        ctx.save();
        ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = C.ink; ctx.lineWidth = 3.6; ctx.stroke();
        // glossy highlight
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.beginPath(); ctx.ellipse(b.x - r * 0.32, b.y - r * 0.38, r * 0.26, r * 0.16, -0.6, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(b.x - r * 0.5, b.y - r * 0.05, r * 0.07, 0, TAU); ctx.fill();
        // bottom rim
        ctx.strokeStyle = 'rgba(47,91,255,0.42)'; ctx.lineWidth = Math.max(3, r * 0.1); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.72, 0.35, 1.35); ctx.stroke();
        ctx.restore();
      }
    }

    this.fx.draw(ctx);
  }

  pointerDown(x, y) {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      if (b.popped) continue;
      if (Math.hypot(x - b.x, y - b.y) <= b.r * 1.1) { this.popBubble(b); break; }
    }
  }
}

/* ======================================================================
   03 — PERFECT STAMP
   ====================================================================== */
export class PerfectStamp extends Microgame {
  constructor(env) { super(env); this.cursor = 'pointer'; }

  start() {
    const d = this.difficulty;
    this.hitsNeeded = 2 + (d > 0.6 ? 1 : 0);
    this.hits = 0;
    this.pos = 0.12;
    this.dir = 1;
    this.speed = 0.82 + 0.44 * d;
    this.targetW = 0.28 - 0.11 * d;
    this.targetPos = 0.5;
    this.marks = [];
    this.fx = new FX();
    this.pressT = 1;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = C.green;
    this.time = 0;
    this.layout();
    this.targetPos = this.pickTarget(0.12);
  }

  layout() {
    const sidePad = this.w < 560 ? 14 : Math.max(28, this.w * 0.06);
    this.formW = Math.min(this.w - sidePad * 2, 760);
    this.formX = (this.w - this.formW) / 2;
    this.formY = 76;
    this.formH = this.h - this.formY - Math.max(20, this.h * 0.045);
    this.trackH = clamp(this.formH * 0.062, 26, 36);
    this.track = { x: this.formX + this.formW * 0.10, w: this.formW * 0.80, y: this.formY + this.formH * 0.69, h: this.trackH };
    this.marksY = this.formY + this.formH * 0.46;
    const half = this.targetW / 2 + 0.015;
    this.targetPos = clamp(this.targetPos, half, 1 - half);
  }

  onResize() { this.layout(); }
  getProgressLabel() { return `${this.hits}/${this.hitsNeeded} stamped`; }
  markX(pos) { return this.track.x + pos * this.track.w; }

  pickTarget(avoid = null) {
    const half = this.targetW / 2 + 0.015;
    for (let i = 0; i < 20; i++) {
      const p = rand(half, 1 - half);
      if (avoid === null || Math.abs(p - avoid) > this.targetW * 0.95 + 0.08) return p;
    }
    return rand(half, 1 - half);
  }

  attempt() {
    if (this.finished) return;
    this.pressT = 0;
    this.sound.stamp();
    const hit = Math.abs(this.pos - this.targetPos) <= this.targetW / 2 + 0.004;
    const mx = this.markX(this.targetPos);
    if (hit) {
      this.hits++;
      this.marks.push({ pos: this.targetPos, age: 0, rot: rand(-0.15, 0.12) });
      this.flash = 1; this.flashColor = C.green;
      this.sound.good();
      this.fx.burst(mx, this.marksY + 8, { count: 14, colors: [C.green, C.lime, C.yellow, C.cream], speed: [130, 330], gravity: 540, life: [0.4, 0.7] });
      this.fx.ring(mx, this.marksY, { color: C.green, r0: 12, r1: this.formW * 0.18, life: 0.36, lw: 6 });
      this.fx.float(this.hits >= this.hitsNeeded ? 'STAMPED!' : 'NICE!', mx, this.marksY - 28, {
        color: C.green, size: clamp(this.formW * 0.055, 20, 30), life: 0.55
      });
      if (this.hits >= this.hitsNeeded) { this.end(true); return; }
      this.targetPos = this.pickTarget(this.pos);
    } else {
      this.flash = 1; this.flashColor = C.red; this.shake = 1;
      this.sound.badSoft();
      this.fx.float('MISS!', this.markX(this.pos), this.track.y - 34, {
        color: C.red, size: clamp(this.formW * 0.045, 18, 25), life: 0.45
      });
    }
  }

  update(dt) {
    this.time += dt;
    this.pressT = Math.min(1, this.pressT + dt * 4.2);
    this.shake = Math.max(0, this.shake - dt * 4.2);
    this.flash = Math.max(0, this.flash - dt * 4.5);
    for (const m of this.marks) m.age += dt;
    this.pos += this.dir * this.speed * dt;
    if (this.pos > 1) { this.pos = 2 - this.pos; this.dir = -1; }
    if (this.pos < 0) { this.pos = -this.pos; this.dir = 1; }
    this.fx.update(dt);
  }

  drawTool(ctx, cx, cy) {
    const tw = clamp(this.formW * 0.105, 58, 86);
    const r = tw * 0.23;
    ctx.save();
    // neck
    fillRound(ctx, cx - 6, cy - 37, 12, 24, 4, '#D9CBB4', C.ink, 4);
    // handle
    ctx.beginPath(); ctx.arc(cx, cy - 47, r, 0, TAU); ctx.fillStyle = C.blue; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx - r * 0.28, cy - 47 - r * 0.28, r * 0.26, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
    // base
    fillRound(ctx, cx - tw / 2 - 4, cy + 1, tw + 8, 14, 5, '#3A3548', C.ink, 4);
    fillRound(ctx, cx - tw / 2, cy - 19, tw, 25, 7, C.ink, C.ink, 4);
    fillRound(ctx, cx - tw / 2 + 8, cy - 10, tw - 16, 5, 2.5, C.yellow);
    ctx.restore();
  }

  draw(ctx) {
    const { w, h, formX, formY, formW, formH, track, marksY } = this;
    ctx.fillStyle = C.yellow;
    ctx.fillRect(0, 0, w, h);
    bgRays(ctx, w * 0.5, h * 0.52, Math.hypot(w, h) * 0.7, '#FFC81F', 18, this.time * 0.025);
    bgDots(ctx, w, h, 'rgba(23,21,31,0.11)', 32, 2);
    drawSparkle(ctx, w * 0.06, h * 0.26, 14, C.cream, 0.2, C.ink, 2.5);
    drawSparkle(ctx, w * 0.94, h * 0.78, 12, C.cream, 0.4, C.ink, 2.5);

    const sx = Math.sin(this.time * 65) * 7 * this.shake;
    const sy = Math.cos(this.time * 51) * 3 * this.shake;
    ctx.save();
    ctx.translate(sx, sy);

    // Form sheet
    panel(ctx, formX, formY, formW, formH, 18, C.cream, { shadow: 10, lw: 5 });
    const hh = clamp(formH * 0.09, 38, 54);
    const padX = formW * 0.075;
    ctx.save();
    roundRect(ctx, formX, formY, formW, formH, 18); ctx.clip();
    ctx.fillStyle = C.blue; ctx.fillRect(formX, formY, formW, hh);
    drawText(ctx, 'MISC. CORP · FORM 27-B', formX + padX, formY + hh / 2 + 1, {
      size: clamp(formW * 0.024, 10.5, 13.5), family: 'display', color: C.cream
    });
    if (formW > 360) {
      drawText(ctx, 'DEPT. OF APPROVALS', formX + formW - padX, formY + hh / 2 + 1, {
        size: 10, weight: 500, family: 'mono', color: C.cream, align: 'right', alpha: 0.85
      });
    }

    // Title
    const titleSize = clamp(formW * 0.048, 20, 33);
    const t1 = formY + hh + clamp(formH * 0.088, 28, 54);
    drawText(ctx, 'MISCELLANEOUS', formX + padX, t1, { size: titleSize, family: 'display', color: C.ink });
    drawText(ctx, 'APPROVAL REQUEST', formX + padX, t1 + titleSize * 1.04, { size: titleSize, family: 'display', color: C.ink });

    // Form lines + checkboxes
    const l1 = formY + formH * 0.335, l2 = formY + formH * 0.39;
    const line = (yy, a, b) => {
      const bs = clamp(formW * 0.022, 12, 16);
      fillRound(ctx, formX + padX, yy - bs / 2, bs, bs, 3, '#fff', C.ink, 2.5);
      fillRound(ctx, formX + padX + bs + 9, yy - 4, formW * a, 8, 4, 'rgba(23,21,31,0.13)');
      if (b) fillRound(ctx, formX + padX + bs + 9 + formW * a + 12, yy - 4, formW * b, 8, 4, 'rgba(23,21,31,0.09)');
    };
    line(l1, 0.30, 0.18);
    line(l2, 0.40, 0.10);

    // Stamp marks
    const mw = clamp(formW * 0.25, 96, 158), mh = mw * 0.37;
    for (const m of this.marks) {
      const x = this.markX(m.pos), y = marksY;
      const sc = lerp(0.55, 1, easeOutBack(clamp01(m.age / 0.2)));
      ctx.save();
      ctx.translate(x, y); ctx.rotate(m.rot); ctx.scale(sc, sc);
      ctx.globalAlpha = 0.93;
      ctx.strokeStyle = C.red; ctx.fillStyle = C.red; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      roundRect(ctx, -mw / 2, -mh / 2, mw, mh, 8); ctx.stroke();
      ctx.lineWidth = 2;
      roundRect(ctx, -mw / 2 + 5, -mh / 2 + 5, mw - 10, mh - 10, 5); ctx.stroke();
      drawText(ctx, 'APPROVED', 0, -2, { size: mh * 0.40, family: 'display', color: C.red, align: 'center' });
      drawText(ctx, 'MISC. CORP · OFFICIAL', 0, mh * 0.30, { size: mh * 0.14, weight: 500, family: 'mono', color: C.red, align: 'center' });
      ctx.restore();
    }
    // small "OFFICIAL USE" caption
    drawText(ctx, 'FOR OFFICIAL USE ONLY — STAMP INSIDE THE GREEN ZONE', formX + padX, marksY + mh * 0.78, {
      size: clamp(formW * 0.018, 8.5, 10.5), weight: 500, family: 'mono', color: C.ink, alpha: 0.45
    });
    ctx.restore();

    // Track
    fillRound(ctx, track.x, track.y, track.w, track.h, 10, '#EADFCB', C.ink, 4.5);
    const zx = track.x + (this.targetPos - this.targetW / 2) * track.w;
    const zw = this.targetW * track.w;
    const inZone = Math.abs(this.pos - this.targetPos) <= this.targetW / 2;
    ctx.save();
    roundRect(ctx, track.x + 2, track.y + 2, track.w - 4, track.h - 4, 8); ctx.clip();
    fillRound(ctx, zx, track.y, zw, track.h, 0, inZone ? '#D2FF66' : C.lime);
    ctx.strokeStyle = 'rgba(23,21,31,0.16)'; ctx.lineWidth = 5;
    for (let x = zx - track.h; x < zx + zw + track.h; x += 14) {
      ctx.beginPath(); ctx.moveTo(x, track.y + track.h); ctx.lineTo(x + track.h, track.y); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(zx, track.y + 2); ctx.lineTo(zx, track.y + track.h - 2);
    ctx.moveTo(zx + zw, track.y + 2); ctx.lineTo(zx + zw, track.y + track.h - 2); ctx.stroke();
    if (zw > 84) {
      drawText(ctx, 'STAMP HERE', zx + zw / 2, track.y + track.h / 2 + 1, {
        size: clamp(zw * 0.085, 10, 13), family: 'display', color: C.ink, align: 'center'
      });
    }
    if (inZone) {
      ctx.save();
      ctx.strokeStyle = withAlpha(C.green, 0.55 + 0.25 * Math.sin(this.time * 18));
      ctx.lineWidth = 5;
      roundRect(ctx, zx - 4, track.y - 4, zw + 8, track.h + 8, 13); ctx.stroke();
      ctx.restore();
    }

    // Marker + tool
    const mx = this.markX(this.pos);
    const slam = this.pressT < 0.3 ? easeOutCubic(this.pressT / 0.3) : 1 - easeOutCubic((this.pressT - 0.3) / 0.7);
    const toolY = track.y - 86 + slam * 62;
    ctx.save();
    ctx.strokeStyle = inZone ? C.green : C.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.setLineDash([3, 7]);
    ctx.beginPath(); ctx.moveTo(mx, toolY + 18); ctx.lineTo(mx, track.y + track.h + 12); ctx.stroke();
    ctx.setLineDash([]);
    // marker pin
    drawStar(ctx, mx, track.y + track.h + 12, 10, { fill: inZone ? C.green : C.cream, stroke: C.ink, lw: 3, points: 4, inner: 0.42, rot: 0 });
    ctx.beginPath(); ctx.moveTo(mx - 9, track.y - 6); ctx.lineTo(mx + 9, track.y - 6); ctx.lineTo(mx, track.y + track.h + 2); ctx.closePath();
    ctx.fillStyle = inZone ? C.green : C.cream; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    this.drawTool(ctx, mx, toolY);

    // Feedback tint
    if (this.flash > 0.01) {
      ctx.save();
      roundRect(ctx, formX, formY, formW, formH, 18); ctx.clip();
      ctx.fillStyle = withAlpha(this.flashColor, 0.18 * this.flash);
      ctx.fillRect(formX, formY, formW, formH);
      ctx.restore();
    }
    ctx.restore();

    this.fx.draw(ctx);
  }

  pointerDown() { this.attempt(); }
  keyDown(code, e) {
    if ((code === 'Space' || code === 'Enter') && !(e && e.repeat)) this.attempt();
  }
}

/* ======================================================================
   04 — PHONE FRENZY
   ====================================================================== */
export class PhoneFrenzy extends Microgame {
  constructor(env) { super(env); this.cursor = 'pointer'; }

  start() {
    const d = this.difficulty;
    this.callsNeeded = 4 + (d > 0.4 ? 1 : 0) + (d > 0.78 ? 1 : 0);
    this.answered = 0;
    this.missed = 0;
    this.active = -1;
    this.prevActive = -1;
    this.nextCallIn = 0.35;
    this.ringT = 0;
    this.ringWindow = 1.9 - 0.55 * d;
    this.lastBlip = 0;
    this.time = 0;
    this.answeredT = [0, 0, 0];
    this.wrongT = [0, 0, 0];
    this.fx = new FX();
    this.phoneColors = [C.orange, C.yellow, '#22C7A9'];
    this.phones = [];
    this.layout(true);
  }

  layout(init = false) {
    const wide = this.w >= 620 && this.w / this.h > 1.04;
    let size, centers;
    if (wide) {
      size = clamp(Math.min(this.w * 0.19, this.h * 0.30), 118, 170);
      const cy = this.h * 0.55;
      centers = [{ x: this.w * 0.19, y: cy }, { x: this.w * 0.5, y: cy }, { x: this.w * 0.81, y: cy }];
    } else {
      size = clamp(Math.min(this.w * 0.34, this.h * 0.16), 96, 134);
      centers = [
        { x: this.w * 0.31, y: this.h * 0.285 },
        { x: this.w * 0.69, y: this.h * 0.515 },
        { x: this.w * 0.34, y: this.h * 0.745 }
      ];
    }
    this.wide = wide;
    if (init || this.phones.length !== 3) {
      this.phones = centers.map((c, i) => ({ x: c.x, y: c.y, size, color: this.phoneColors[i], idx: i }));
    } else {
      this.phones.forEach((p, i) => { p.x = centers[i].x; p.y = centers[i].y; p.size = size; });
    }
  }

  onResize() { this.layout(false); }
  getProgressLabel() { return `${this.answered}/${this.callsNeeded} calls`; }

  startCall() {
    const options = [0, 1, 2].filter((i) => i !== this.prevActive);
    const idx = pick(options);
    this.active = idx;
    this.prevActive = idx;
    this.ringT = 0;
    this.lastBlip = 0.62;
    this.sound.ring();
  }

  update(dt) {
    this.time += dt;
    for (let i = 0; i < 3; i++) {
      this.answeredT[i] = Math.max(0, this.answeredT[i] - dt);
      this.wrongT[i] = Math.max(0, this.wrongT[i] - dt);
    }
    if (this.active >= 0) {
      this.ringT += dt;
      this.lastBlip -= dt;
      if (this.lastBlip <= 0) { this.sound.ring(); this.lastBlip += 0.62; }
      if (this.ringT >= this.ringWindow) {
        const p = this.phones[this.active];
        this.missed++;
        this.fx.float('MISSED!', p.x, p.y - p.size * 0.58, { color: C.red, size: clamp(p.size * 0.21, 17, 24), life: 0.6, rot: -0.06 });
        this.sound.badSoft();
        this.active = -1;
        this.nextCallIn = 0.24;
      }
    } else {
      this.nextCallIn -= dt;
      if (this.nextCallIn <= 0 && this.answered < this.callsNeeded) this.startCall();
    }
    this.fx.update(dt);
  }

  answer(i) {
    const p = this.phones[i];
    this.answered++;
    this.answeredT[i] = 0.45;
    this.active = -1;
    this.sound.good();
    this.fx.burst(p.x, p.y - p.size * 0.35, { count: 12, colors: [C.yellow, C.lime, C.cream, C.pink], speed: [100, 280], gravity: 480, life: [0.35, 0.65] });
    this.fx.ring(p.x, p.y - p.size * 0.3, { color: C.cream, r0: p.size * 0.3, r1: p.size * 0.95, life: 0.32, lw: 6 });
    this.fx.float(pick(['HELLO?', 'CLICK!', 'GOT IT!']), p.x, p.y - p.size * 0.72, {
      color: C.ink, size: clamp(p.size * 0.22, 18, 26), life: 0.55, stroke: C.cream, lw: 5, rot: rand(-0.08, 0.08)
    });
    if (this.answered >= this.callsNeeded) { this.end(true); return; }
    this.nextCallIn = 0.24;
  }

  drawPhone(ctx, p) {
    const i = p.idx, s = p.size, x = p.x, y = p.y;
    const ringing = i === this.active;
    const ans = this.answeredT[i], wr = this.wrongT[i];
    const t = this.time;
    const dr = s * 0.68;

    // wall plate / tap area
    ctx.save();
    ctx.translate(x, y);
    const plateScale = 1 + (ringing ? 0.035 * Math.sin(t * 11) : 0) + (ans > 0 ? 0.06 * Math.sin((ans / 0.45) * Math.PI) : 0);
    ctx.scale(plateScale, plateScale);
    ctx.fillStyle = 'rgba(23,21,31,0.2)';
    ctx.beginPath(); ctx.arc(3, 6, dr, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, dr, 0, TAU);
    if (ringing) {
      ctx.fillStyle = C.cream; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4.5; ctx.stroke();
    } else if (ans > 0) {
      ctx.fillStyle = withAlpha(C.lime, 0.85); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4.5; ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,246,229,0.3)'; ctx.fill();
      ctx.strokeStyle = 'rgba(23,21,31,0.32)'; ctx.lineWidth = 3.5; ctx.setLineDash([7, 8]); ctx.stroke();
    }
    ctx.restore();

    // phone
    ctx.save();
    const wob = ringing ? Math.sin(t * 36) * 0.028 : wr > 0 ? Math.sin(t * 55) * 0.075 * (wr / 0.35) : 0;
    ctx.translate(x + (wr > 0 ? Math.sin(t * 62) * 5 * (wr / 0.35) : 0), y);
    ctx.rotate(wob);
    const bounce = ans > 0 ? 1 + 0.09 * Math.sin((ans / 0.45) * Math.PI) : 1;
    ctx.scale(bounce, bounce);
    ctx.translate(0, s * 0.06);

    // cord squiggle
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(3, s * 0.032); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.3);
    ctx.bezierCurveTo(-s * 0.52, s * 0.34, -s * 0.48, s * 0.18, -s * 0.6, s * 0.22);
    ctx.bezierCurveTo(-s * 0.72, s * 0.26, -s * 0.56, s * 0.4, -s * 0.66, s * 0.42);
    ctx.stroke();

    // base body
    ctx.beginPath();
    ctx.moveTo(-0.26 * s, 0);
    ctx.quadraticCurveTo(-0.31 * s, 0, -0.32 * s, 0.06 * s);
    ctx.lineTo(-0.38 * s, 0.29 * s);
    ctx.quadraticCurveTo(-0.395 * s, 0.38 * s, -0.30 * s, 0.38 * s);
    ctx.lineTo(0.30 * s, 0.38 * s);
    ctx.quadraticCurveTo(0.395 * s, 0.38 * s, 0.38 * s, 0.29 * s);
    ctx.lineTo(0.32 * s, 0.06 * s);
    ctx.quadraticCurveTo(0.31 * s, 0, 0.26 * s, 0);
    ctx.closePath();
    ctx.fillStyle = p.color; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    // body shine
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath(); ctx.ellipse(-0.24 * s, 0.1 * s, 0.08 * s, 0.2 * s, 0.2, 0, TAU); ctx.fill();
    ctx.restore();
    // label plate
    fillRound(ctx, -0.27 * s, 0.14 * s, 0.17 * s, 0.115 * s, 0.025 * s, C.cream, C.ink, 3);
    ctx.strokeStyle = 'rgba(23,21,31,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-0.24 * s, 0.18 * s); ctx.lineTo(-0.13 * s, 0.18 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.24 * s, 0.22 * s); ctx.lineTo(-0.17 * s, 0.22 * s); ctx.stroke();
    // dial
    ctx.beginPath(); ctx.arc(0.08 * s, 0.205 * s, 0.15 * s, 0, TAU); ctx.fillStyle = C.cream; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = C.ink;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.3;
      ctx.beginPath(); ctx.arc(0.08 * s + Math.cos(a) * 0.085 * s, 0.205 * s + Math.sin(a) * 0.085 * s, 0.019 * s, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0.08 * s, 0.205 * s, 0.034 * s, 0, TAU); ctx.fillStyle = p.color; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();

    // handset
    const lift = ringing ? Math.abs(Math.sin(t * 31)) * 0.045 : ans > 0 ? Math.sin((ans / 0.45) * Math.PI) * 0.12 : 0;
    ctx.save();
    ctx.translate(0, -0.10 * s - lift * s);
    ctx.rotate(ringing ? Math.sin(t * 38) * 0.055 : ans > 0 ? -Math.sin((ans / 0.45) * Math.PI) * 0.22 : 0);
    const handset = () => {
      ctx.beginPath();
      ctx.moveTo(-0.38 * s, -0.12 * s);
      ctx.bezierCurveTo(-0.39 * s, -0.24 * s, -0.31 * s, -0.27 * s, -0.23 * s, -0.27 * s);
      ctx.lineTo(0.23 * s, -0.27 * s);
      ctx.bezierCurveTo(0.31 * s, -0.27 * s, 0.39 * s, -0.24 * s, 0.38 * s, -0.12 * s);
      ctx.lineTo(0.38 * s, 0.02 * s);
      ctx.bezierCurveTo(0.38 * s, 0.10 * s, 0.32 * s, 0.12 * s, 0.26 * s, 0.12 * s);
      ctx.bezierCurveTo(0.18 * s, 0.12 * s, 0.13 * s, 0.07 * s, 0.13 * s, 0);
      ctx.lineTo(0.13 * s, -0.05 * s);
      ctx.quadraticCurveTo(0.13 * s, -0.11 * s, 0.06 * s, -0.11 * s);
      ctx.lineTo(-0.06 * s, -0.11 * s);
      ctx.quadraticCurveTo(-0.13 * s, -0.11 * s, -0.13 * s, -0.05 * s);
      ctx.lineTo(-0.13 * s, 0);
      ctx.bezierCurveTo(-0.13 * s, 0.07 * s, -0.18 * s, 0.12 * s, -0.26 * s, 0.12 * s);
      ctx.bezierCurveTo(-0.32 * s, 0.12 * s, -0.38 * s, 0.10 * s, -0.38 * s, 0.02 * s);
      ctx.closePath();
    };
    handset(); ctx.fillStyle = p.color; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.19 * s, -0.215 * s); ctx.lineTo(0.17 * s, -0.215 * s); ctx.stroke();
    // little speaker dots
    ctx.fillStyle = 'rgba(23,21,31,0.5)';
    ctx.beginPath(); ctx.arc(-0.265 * s, 0.02 * s, 0.024 * s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0.265 * s, 0.02 * s, 0.024 * s, 0, TAU); ctx.fill();
    ctx.restore();

    // ring arcs
    if (ringing) {
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const ph = (t * 2.1 + k * 0.33) % 1;
        const rad = s * (0.48 + ph * 0.22);
        ctx.strokeStyle = withAlpha(C.ink, (1 - ph) * 0.85);
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(-0.3 * s, -0.02 * s, rad, Math.PI * 0.86, Math.PI * 1.24); ctx.stroke();
        ctx.beginPath(); ctx.arc(0.3 * s, -0.02 * s, rad, -Math.PI * 0.24, Math.PI * 0.14); ctx.stroke();
      }
    }
    ctx.restore();

    // RRRING speech bubble
    if (ringing) {
      const label = 'RRRING!';
      const fs = clamp(s * 0.175, 15, 24);
      ctx.save();
      ctx.font = `400 ${fs}px ${'Bungee, "Arial Black", sans-serif'}`;
      const bw = ctx.measureText(label).width + 24, bh = fs + 16;
      const bxc = x, byc = y - s * 0.68 - bh * 0.45 - Math.abs(Math.sin(t * 13)) * 5;
      fillRound(ctx, bxc - bw / 2 + 4, byc - bh / 2 + 4, bw, bh, 10, C.ink);
      fillRound(ctx, bxc - bw / 2, byc - bh / 2, bw, bh, 10, C.cream, C.ink, 4);
      ctx.beginPath(); ctx.moveTo(bxc - 10, byc + bh / 2 - 2); ctx.lineTo(bxc + 2, byc + bh / 2 + 12); ctx.lineTo(bxc + 11, byc + bh / 2 - 2); ctx.closePath();
      ctx.fillStyle = C.cream; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = C.cream; ctx.fillRect(bxc - 10, byc + bh / 2 - 4, 21, 5);
      drawText(ctx, label, bxc, byc + 1, { size: fs, family: 'display', color: C.ink, align: 'center' });
      ctx.restore();
    }
  }

  draw(ctx) {
    const { w, h } = this;
    ctx.fillStyle = '#B9A9FF';
    ctx.fillRect(0, 0, w, h);
    // wall shapes
    ctx.fillStyle = '#C6B8FF';
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.48, 0, TAU); ctx.fill();
    ctx.fillStyle = '#A998F5';
    ctx.beginPath(); ctx.arc(w * 0.98, h * 0.12, Math.min(w, h) * 0.28, 0, TAU); ctx.fill();
    ctx.fillStyle = '#A998F5';
    ctx.beginPath(); ctx.arc(w * 0.02, h * 0.48, Math.min(w, h) * 0.2, 0, TAU); ctx.fill();
    bgDots(ctx, w, h, 'rgba(255,246,229,0.32)', 36, 2.4);
    // desk strip
    const deskY = h * 0.875;
    ctx.fillStyle = '#6C5BD6'; ctx.fillRect(0, deskY, w, h - deskY);
    ctx.fillStyle = '#8271E2'; ctx.fillRect(0, deskY, w, 10);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, deskY); ctx.lineTo(w, deskY); ctx.stroke();
    bgStripes(ctx, w, h - deskY, 'rgba(23,21,31,0.12)', 10, 48, -0.55);
    // phone cord doodle across wall
    ctx.save();
    ctx.globalAlpha = 0.16; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.2);
    for (let x = 0; x <= w; x += 42) ctx.quadraticCurveTo(x + 21, h * 0.2 + (x % 84 === 0 ? 22 : -22), x + 42, h * 0.2);
    ctx.stroke();
    ctx.restore();
    drawSparkle(ctx, w * 0.5, h * 0.16, 13, C.cream, 0.3, C.ink, 2.5);
    drawSparkle(ctx, w * 0.9, h * 0.78, 11, C.yellow, 0.1, C.ink, 2.5);

    for (const p of this.phones) this.drawPhone(ctx, p);

    // objective stamp on desk
    drawText(ctx, `ANSWER ${this.callsNeeded} CALLS · SWITCHBOARD 3`, w / 2, deskY + (h - deskY) * 0.6, {
      size: clamp(w * 0.016, 9, 11), weight: 500, family: 'mono', color: C.cream, align: 'center', alpha: 0.75
    });
    this.fx.draw(ctx);
  }

  pointerDown(x, y) {
    let best = -1, bestD = Infinity;
    for (let i = 0; i < this.phones.length; i++) {
      const p = this.phones[i];
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= p.size * 0.74 && d < bestD) { bestD = d; best = i; }
    }
    if (best < 0) return;
    if (best === this.active) {
      this.answer(best);
    } else if (this.active >= 0) {
      this.wrongT[best] = 0.35;
      this.sound.badSoft();
    }
  }
}
