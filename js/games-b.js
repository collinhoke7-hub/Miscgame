// Microgames 05–06: Plant Patrol and Memory Fax.

import {
  C, TAU, clamp, clamp01, lerp, rand, pick, easeOutCubic, easeOutBack, roundRect, fillRound, panel,
  text as drawText, drawStar, drawSparkle, bgDots, bgStripes, drawSymbol, FX, withAlpha, shade, shuffle
} from './draw.js';
import { Microgame } from './microgame.js';

const SYMBOL_COLORS = { clip: '#FFD23F', mug: '#FF7A59', phone: '#22C7A9', star: '#FF8FAB' };
const SYMBOL_LABELS = { clip: 'CLIP', mug: 'MUG', phone: 'PHONE', star: 'STAR' };
const SYMBOL_IDS = ['clip', 'mug', 'phone', 'star'];

/* ======================================================================
   05 — PLANT PATROL
   ====================================================================== */
export class PlantPatrol extends Microgame {
  constructor(env) { super(env); this.cursor = 'pointer'; }

  start() {
    const d = this.difficulty;
    this.bandW = 0.25 - 0.10 * d;
    this.bandLo = rand(0.48, 0.86 - this.bandW);
    this.bandHi = this.bandLo + this.bandW;
    this.riseRate = 0.52 + 0.20 * d;
    this.drainRate = 0.10;
    this.level = 0;
    this.pointerHeld = false;
    this.keyHeld = false;
    this.holding = false;
    this.holdingPointer = null;
    this.lock = 0;
    this.success = false;
    this.pourT = 0;
    this.canBob = 0;
    this.time = 0;
    this.dropTimer = 0;
    this.dripTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.drops = [];
    this.fx = new FX();
    this.layout();
  }

  layout() {
    this.baseY = this.h * 0.84;
    this.gaugeX = this.w * 0.80;
    this.gaugeW = clamp(this.w * 0.09, 46, 68);
    this.gaugeTop = this.h * 0.25;
    this.gaugeBottom = this.baseY;
    this.gaugeH = this.gaugeBottom - this.gaugeTop;
    this.plantCX = this.w * 0.36;
    this.size = clamp(Math.min(this.w * 0.56, this.h * 0.58), 170, 420);
    this.potW = this.size * 0.44;
    this.potH = this.size * 0.28;
    this.potTop = this.baseY - this.potH;
    this.canCS = this.size * 0.30;
    this.canX = this.plantCX + this.size * 0.43;
    this.canY = this.potTop - this.size * 0.60;
  }

  onResize() { this.layout(); }
  getProgressLabel() {
    if (this.success) return 'PERFECT!';
    if (this.lock > 0) return 'HOLD ON...';
    if (this.level >= this.bandLo && this.level <= this.bandHi) return 'RELEASE!';
    if (this.holding) return this.level > this.bandHi ? 'TOO MUCH!' : 'HOLDING...';
    return 'HOLD TO WATER';
  }
  getAlert() { return this.level >= this.bandLo && this.level <= this.bandHi && !this.finished; }

  updateHolding() {
    if (this.finished || this.success) return;
    const want = this.pointerHeld || this.keyHeld;
    if (want === this.holding) return;
    if (want) {
      if (this.lock > 0) return;
      this.holding = true;
    } else {
      this.holding = false;
      this.evaluate();
    }
  }

  evaluate() {
    if (this.finished) return;
    if (this.level >= this.bandLo && this.level <= this.bandHi) {
      this.success = true;
      this.holding = false;
      const bx = this.plantCX, by = this.potTop - this.size * 0.62;
      this.flash = 1;
      this.sound.good();
      this.fx.burst(bx, by, { count: 22, colors: [C.yellow, C.pink, C.cream, C.lime, C.sky], speed: [130, 360], gravity: 500, life: [0.45, 0.8] });
      this.fx.ring(bx, by, { color: C.cream, r0: 20, r1: this.size * 0.65, life: 0.42, lw: 7 });
      this.fx.float('PERFECT!', bx, by - this.size * 0.22, {
        color: C.yellow, size: clamp(this.size * 0.115, 24, 42), life: 0.7, stroke: C.ink, lw: 7, rot: -0.05
      });
      this.end(true);
    } else if (this.level > this.bandHi) {
      this.overflow('TOO MUCH!');
    } else {
      this.level = Math.max(0, this.level - 0.02);
      this.sound.badSoft();
      this.fx.float('TOO LITTLE', this.gaugeX, this.gaugeTop + 34, {
        color: C.red, size: clamp(this.gaugeW * 0.34, 16, 22), life: 0.6, stroke: C.cream, lw: 5
      });
    }
  }

  overflow(msg) {
    this.level = 0;
    this.lock = 0.45;
    this.holding = false;
    this.pourT = 0;
    this.shake = 1;
    this.flash = 0.7;
    this.sound.badSoft();
    this.fx.burst(this.gaugeX, this.gaugeTop + 14, {
      count: 16, colors: ['#7FD0FF', '#BDEBFF', C.cream, C.sky], speed: [150, 340], gravity: 820,
      angle: -Math.PI / 2, spread: Math.PI * 1.25, life: [0.4, 0.7], size: [4, 10]
    });
    this.fx.float(msg, this.gaugeX, this.gaugeTop + 54, {
      color: C.red, size: clamp(this.gaugeW * 0.34, 16, 22), life: 0.7, stroke: C.cream, lw: 5
    });
  }

  tipWorld() {
    const cs = this.canCS, tilt = -0.30 * this.pourT;
    const lx = -0.95 * cs, ly = -0.28 * cs;
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    return { x: this.canX + lx * cos - ly * sin, y: this.canY + this.canBob + lx * sin + ly * cos };
  }

  update(dt) {
    this.time += dt;
    this.lock = Math.max(0, this.lock - dt);
    this.shake = Math.max(0, this.shake - dt * 4);
    this.flash = Math.max(0, this.flash - dt * 4);
    this.canBob = Math.sin(this.time * 1.6) * this.size * 0.006;
    this.pourT += ((this.holding ? 1 : 0) - this.pourT) * Math.min(1, dt * 11);

    if (this.holding) {
      this.level += this.riseRate * dt;
      this.dropTimer -= dt;
      this.dripTimer -= dt;
      if (this.dropTimer <= 0) {
        const tip = this.tipWorld();
        this.drops.push({ x: tip.x + rand(-6, 6), y: tip.y + rand(-4, 4), vx: rand(-28, 12), vy: rand(150, 230), life: 1.6, size: rand(4.5, 8) });
        this.dropTimer += 0.028;
      }
      if (this.dripTimer <= 0) { this.sound.drip(); this.dripTimer += 0.17; }
      if (this.level >= 1) { this.level = 1; this.overflow('OVERFLOW!'); }
    } else if (this.level > 0) {
      this.level = Math.max(0, this.level - this.drainRate * dt);
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt; d.vy += 920 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.life <= 0 || d.y > this.baseY + 8) {
        if (d.y > this.baseY + 8) {
          this.fx.burst(clamp(d.x, 12, this.w - 12), this.baseY - 2, { count: 2, colors: ['#BDEBFF', C.cream], speed: [30, 80], size: [2, 4], gravity: 300, angle: -Math.PI / 2, spread: Math.PI, life: [0.15, 0.25] });
        }
        this.drops.splice(i, 1);
      }
    }
    if (this.drops.length > 120) this.drops.splice(0, this.drops.length - 120);
    this.fx.update(dt);
  }

  drawLeaf(ctx, x, y, side, angDeg, len, wid, color) {
    const L = len, W = wid;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    ctx.rotate((angDeg * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(L * 0.22, -W * 0.95, L * 0.72, -W * 0.85, L, 0);
    ctx.bezierCurveTo(L * 0.72, W * 0.85, L * 0.22, W * 0.95, 0, 0);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(3.5, L * 0.045); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(23,21,31,0.32)'; ctx.lineWidth = Math.max(2, L * 0.024); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(L * 0.08, 0); ctx.quadraticCurveTo(L * 0.45, -W * 0.1, L * 0.84, 0); ctx.stroke();
    ctx.restore();
  }

  drawPlant(ctx) {
    const { plantCX: cx, potTop, baseY, size: s, potW, potH, time } = this;
    const perk = clamp01(this.level / Math.max(0.2, this.bandLo));
    const droop = 1 - perk;
    const stemH = s * 0.50;
    const topX = cx + Math.sin(time * 1.4) * s * 0.014 - droop * s * 0.02;
    const topY = potTop - stemH * (0.80 + 0.20 * perk);

    // ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(8,45,40,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, baseY + 5, potW * 0.95, Math.max(9, s * 0.03), 0, 0, TAU); ctx.fill();
    ctx.restore();

    // stem
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const stem = () => {
      ctx.beginPath();
      ctx.moveTo(cx, potTop - 6);
      ctx.quadraticCurveTo(cx - s * 0.025, potTop - stemH * 0.5, topX, topY);
    };
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(9, s * 0.042); stem(); ctx.stroke();
    ctx.strokeStyle = '#2F9E54'; ctx.lineWidth = Math.max(5, s * 0.024); stem(); ctx.stroke();
    ctx.restore();

    const at = (t) => ({
      x: lerp(cx, topX, t) + Math.sin((1 - t) * Math.PI) * (-s * 0.012),
      y: lerp(potTop - 6, topY, t)
    });
    const leaves = [
      { t: 0.34, side: -1, ang: -60, len: 0.31, wid: 0.145, col: '#4FCB71' },
      { t: 0.42, side: 1, ang: -54, len: 0.33, wid: 0.15, col: '#6FE084' },
      { t: 0.60, side: -1, ang: -48, len: 0.27, wid: 0.13, col: '#6FE084' },
      { t: 0.68, side: 1, ang: -44, len: 0.25, wid: 0.12, col: '#4FCB71' },
      { t: 0.86, side: -1, ang: -68, len: 0.21, wid: 0.105, col: '#86EA8E' },
      { t: 0.86, side: 1, ang: -68, len: 0.21, wid: 0.105, col: '#86EA8E' }
    ];
    for (const lf of leaves) {
      const p = at(lf.t);
      this.drawLeaf(ctx, p.x, p.y, lf.side, lf.ang + droop * 62, lf.len * s, lf.wid * s, lf.col);
    }

    // flower blooms as the plant perks up
    if (perk > 0.7) {
      const ft = clamp01((perk - 0.7) / 0.3);
      const fr = s * 0.052 * easeOutBack(ft);
      ctx.save();
      ctx.translate(topX, topY);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * TAU + time * 0.15);
        ctx.beginPath(); ctx.ellipse(fr * 1.35, 0, fr * 0.86, fr * 0.47, 0, 0, TAU);
        ctx.fillStyle = '#FFE066'; ctx.fill();
        ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2.5, fr * 0.18); ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, fr * 0.7, 0, TAU);
      ctx.fillStyle = C.orange; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2.5, fr * 0.2); ctx.stroke();
      ctx.restore();
    }

    // pot body
    const potPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - potW * 0.48, potTop);
      ctx.lineTo(cx + potW * 0.48, potTop);
      ctx.lineTo(cx + potW * 0.35, baseY - Math.max(8, s * 0.025));
      ctx.quadraticCurveTo(cx + potW * 0.33, baseY, cx + potW * 0.25, baseY);
      ctx.lineTo(cx - potW * 0.25, baseY);
      ctx.quadraticCurveTo(cx - potW * 0.33, baseY, cx - potW * 0.35, baseY - Math.max(8, s * 0.025));
      ctx.closePath();
    };
    potPath(); ctx.fillStyle = '#FF6B4F'; ctx.fill();
    ctx.save(); potPath(); ctx.clip();
    ctx.fillStyle = 'rgba(23,21,31,0.12)'; ctx.fillRect(cx + potW * 0.22, potTop, potW * 0.4, potH + 4);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(cx - potW * 0.4, potTop, potW * 0.09, potH + 4);
    ctx.restore();
    potPath(); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(4.5, s * 0.018); ctx.lineJoin = 'round'; ctx.stroke();

    // rim + soil
    const rimH = Math.max(18, s * 0.064);
    fillRound(ctx, cx - potW * 0.55, potTop - rimH * 0.45, potW * 1.1, rimH, rimH * 0.32, '#FF8A6E', C.ink, Math.max(4, s * 0.017));
    ctx.save();
    ctx.fillStyle = '#5B3B26';
    ctx.beginPath(); ctx.ellipse(cx, potTop - rimH * 0.05, potW * 0.4, Math.max(5, s * 0.022), 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2.5, s * 0.01); ctx.stroke();
    ctx.restore();

    // pot face
    const fy = potTop + potH * 0.5;
    const eyeR = Math.max(3.2, s * 0.016);
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(cx - potW * 0.13, fy - eyeR * 0.6, eyeR, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + potW * 0.13, fy - eyeR * 0.6, eyeR, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,143,171,0.65)';
    ctx.beginPath(); ctx.arc(cx - potW * 0.22, fy + eyeR * 0.9, eyeR * 0.95, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + potW * 0.22, fy + eyeR * 0.9, eyeR * 0.95, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2.8, s * 0.013); ctx.lineCap = 'round';
    ctx.beginPath();
    if (droop > 0.55) ctx.arc(cx, fy + eyeR * 2.2, potW * 0.09, Math.PI * 1.16, Math.PI * 1.84);
    else ctx.arc(cx, fy + eyeR * 0.5, potW * 0.11, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  drawCan(ctx) {
    const cs = this.canCS;
    const tilt = -0.30 * this.pourT;
    ctx.save();
    ctx.translate(this.canX, this.canY + this.canBob);
    ctx.rotate(tilt);
    const ink = (lw) => { ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };

    // back handle
    ctx.beginPath();
    ctx.moveTo(0.34 * cs, -0.2 * cs);
    ctx.bezierCurveTo(0.92 * cs, -0.34 * cs, 0.92 * cs, 0.36 * cs, 0.32 * cs, 0.18 * cs);
    ink(cs * 0.2);
    ctx.strokeStyle = C.yellow; ctx.lineWidth = cs * 0.085; ctx.stroke();

    // top handle
    ctx.beginPath();
    ctx.moveTo(-0.24 * cs, -0.32 * cs);
    ctx.quadraticCurveTo(0, -0.68 * cs, 0.24 * cs, -0.32 * cs);
    ink(cs * 0.16);
    ctx.strokeStyle = C.yellow; ctx.lineWidth = cs * 0.07; ctx.stroke();

    // spout
    ctx.beginPath();
    ctx.moveTo(-0.28 * cs, 0.1 * cs);
    ctx.lineTo(-0.96 * cs, -0.28 * cs);
    ink(cs * 0.27);
    ctx.strokeStyle = C.yellow; ctx.lineWidth = cs * 0.145; ctx.stroke();
    // rose head
    ctx.beginPath(); ctx.arc(-0.98 * cs, -0.29 * cs, cs * 0.15, 0, TAU);
    ctx.fillStyle = C.blue; ctx.fill(); ink(Math.max(3.5, cs * 0.065));
    ctx.fillStyle = C.cream;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(-1.03 * cs - i * 0.02 * cs, (-0.35 + i * 0.06) * cs, cs * 0.02, 0, TAU); ctx.fill();
    }

    // body
    roundRect(ctx, -0.42 * cs, -0.34 * cs, 0.84 * cs, 0.68 * cs, 0.14 * cs);
    ctx.fillStyle = C.yellow; ctx.fill();
    ctx.save();
    roundRect(ctx, -0.42 * cs, -0.34 * cs, 0.84 * cs, 0.68 * cs, 0.14 * cs); ctx.clip();
    ctx.fillStyle = C.blue; ctx.fillRect(-0.46 * cs, -0.06 * cs, 0.92 * cs, 0.14 * cs);
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-0.36 * cs, -0.3 * cs, 0.08 * cs, 0.22 * cs);
    ctx.restore();
    roundRect(ctx, -0.42 * cs, -0.34 * cs, 0.84 * cs, 0.68 * cs, 0.14 * cs);
    ink(Math.max(4, cs * 0.075));
    // sticker star
    drawStar(ctx, 0.08 * cs, 0.16 * cs, cs * 0.11, { fill: C.cream, stroke: C.ink, lw: Math.max(2, cs * 0.035), inner: 0.46 });
    ctx.restore();
  }

  drawGauge(ctx) {
    const { gaugeX: x, gaugeW: gw, gaugeTop: top, gaugeBottom: bot, gaugeH: H } = this;
    const r = gw / 2;
    const yBandTop = bot - this.bandHi * H, yBandBot = bot - this.bandLo * H;
    const inZone = this.level >= this.bandLo && this.level <= this.bandHi && !this.finished;

    // header
    drawText(ctx, 'WATER', x, top - 15, { size: clamp(gw * 0.3, 11.5, 15), family: 'display', color: C.cream, align: 'center', alpha: 0.92 });
    ctx.save();
    const dy = top - 38;
    ctx.beginPath();
    ctx.moveTo(x, dy - 11);
    ctx.bezierCurveTo(x + 4, dy - 3, x + 10, dy + 2, x + 10, dy + 6);
    ctx.arc(x, dy + 6, 10, 0, Math.PI);
    ctx.bezierCurveTo(x - 10, dy + 2, x - 4, dy - 3, x, dy - 11);
    ctx.closePath();
    ctx.fillStyle = C.sky; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();

    // soft glow when ready
    if (inZone) {
      ctx.save();
      ctx.strokeStyle = withAlpha(C.lime, 0.4 + 0.28 * Math.sin(this.time * 16));
      ctx.lineWidth = 9; ctx.lineCap = 'round';
      roundRect(ctx, x - gw / 2 - 6, top - 6, gw + 12, H + 12, r + 6); ctx.stroke();
      ctx.restore();
    }

    // shadow
    fillRound(ctx, x - gw / 2 + 5, top + 7, gw, H, r, 'rgba(8,45,40,0.3)');
    // tube
    const tube = () => roundRect(ctx, x - gw / 2, top, gw, H, r);
    tube(); ctx.fillStyle = C.cream; ctx.fill();

    ctx.save();
    tube(); ctx.clip();
    // green zone
    ctx.fillStyle = C.lime; ctx.fillRect(x - gw / 2, yBandTop, gw, yBandBot - yBandTop);
    ctx.strokeStyle = 'rgba(23,21,31,0.15)'; ctx.lineWidth = 5;
    for (let k = yBandTop - gw; k < yBandBot + gw; k += 14) {
      ctx.beginPath(); ctx.moveTo(x - gw / 2, k + gw); ctx.lineTo(x + gw / 2, k); ctx.stroke();
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - gw / 2, yBandTop); ctx.lineTo(x + gw / 2, yBandTop);
    ctx.moveTo(x - gw / 2, yBandBot); ctx.lineTo(x + gw / 2, yBandBot); ctx.stroke();
    // water
    if (this.level > 0.004) {
      const wy = bot - this.level * H;
      ctx.fillStyle = 'rgba(70,168,255,0.80)'; ctx.fillRect(x - gw / 2, wy, gw, H + 4);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x - gw / 2 + 5, wy + 4, max0(gw * 0.16), Math.max(0, bot - wy - 8));
      ctx.strokeStyle = '#D6F2FF'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - gw / 2, wy + 1);
      ctx.quadraticCurveTo(x - gw / 4, wy - 5, x, wy + 1);
      ctx.quadraticCurveTo(x + gw / 4, wy + 7, x + gw / 2, wy + 1);
      ctx.stroke();
    }
    // band label (over water)
    drawText(ctx, 'GOAL', x, (yBandTop + yBandBot) / 2 + 1, {
      size: clamp(gw * 0.22, 9.5, 11.5), family: 'display', color: C.ink, align: 'center', alpha: 0.92
    });
    // glossy tube highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x - gw / 2 + 6, top + r * 0.6, Math.max(3, gw * 0.07), H - r * 1.2);
    ctx.restore();

    tube(); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();

    // level marker on the right
    if (this.level > 0.004) {
      const wy = bot - this.level * H;
      ctx.save();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + gw / 2, wy); ctx.lineTo(x + gw / 2 + 7, wy); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + gw / 2 + 12, wy, 7, 0, TAU);
      ctx.fillStyle = inZone ? C.lime : C.cream; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.restore();
    }
    // ticks
    ctx.save();
    ctx.strokeStyle = 'rgba(23,21,31,0.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i <= 4; i++) {
      const ty = top + (H * i) / 4;
      ctx.beginPath(); ctx.moveTo(x - gw / 2 - 11, ty); ctx.lineTo(x - gw / 2 - 4, ty); ctx.stroke();
    }
    ctx.restore();
  }

  draw(ctx) {
    const { w, h, baseY, plantCX, size, time, gaugeX } = this;
    ctx.fillStyle = '#1BAE9B';
    ctx.fillRect(0, 0, w, h);
    // backdrop blobs
    ctx.fillStyle = '#26BBA8';
    ctx.beginPath(); ctx.arc(plantCX, this.potTop - size * 0.28, size * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(8,80,72,0.35)';
    ctx.beginPath(); ctx.arc(w * 0.98, h * 0.1, Math.min(w, h) * 0.27, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(8,80,72,0.25)';
    ctx.beginPath(); ctx.arc(w * 0.02, h * 0.38, Math.min(w, h) * 0.2, 0, TAU); ctx.fill();
    bgDots(ctx, w, h, 'rgba(255,246,229,0.13)', 34, 2.2);
    drawSparkle(ctx, w * 0.7, h * 0.19, 12, 'rgba(255,246,229,0.55)', 0.2);
    drawSparkle(ctx, w * 0.11, h * 0.3, 9, 'rgba(255,246,229,0.5)', 0.5);
    drawSparkle(ctx, w * 0.92, h * 0.7, 8, 'rgba(255,246,229,0.45)', 0.1);

    // table
    ctx.fillStyle = '#0D8C7D';
    ctx.fillRect(0, baseY, w, h - baseY);
    ctx.fillStyle = '#16A493';
    ctx.fillRect(0, baseY, w, 11);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, baseY); ctx.lineTo(w, baseY); ctx.stroke();
    bgStripes(ctx, w, h - baseY - 10, 'rgba(23,21,31,0.13)', 10, 52, -0.55);
    drawText(ctx, 'HYDRATION STATION · PLEASE DO NOT OVERWATER', w / 2, baseY + (h - baseY) * 0.62, {
      size: clamp(w * 0.014, 8.5, 10.5), weight: 500, family: 'mono', color: C.cream, align: 'center', alpha: 0.65
    });

    this.drawGauge(ctx);

    // shake whole plant on mistake
    ctx.save();
    const sx = Math.sin(time * 62) * 5 * this.shake;
    ctx.translate(sx, 0);
    this.drawPlant(ctx);
    ctx.restore();
    this.drawCan(ctx);

    // water drops
    for (const d of this.drops) {
      ctx.save();
      ctx.globalAlpha = clamp01(d.life * 4);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.size, 0, TAU);
      ctx.fillStyle = '#7FD0FF'; ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(d.x - d.size * 0.28, d.y - d.size * 0.28, d.size * 0.26, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
      ctx.restore();
    }

    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${0.12 * this.flash})`;
      ctx.fillRect(0, 0, w, h);
    }
    this.fx.draw(ctx);
  }

  pointerDown(x, y, e) {
    if (e && e.pointerId != null) this.holdingPointer = e.pointerId;
    this.pointerHeld = true;
    this.updateHolding();
  }
  pointerUp(x, y, e) {
    if (e && this.holdingPointer !== null && e.pointerId !== this.holdingPointer) return;
    this.pointerHeld = false; this.holdingPointer = null;
    this.updateHolding();
  }
  pointerCancel() { this.pointerHeld = false; this.holdingPointer = null; this.updateHolding(); }
  keyDown(code) {
    if (code === 'Space' || code === 'ArrowUp') { this.keyHeld = true; this.updateHolding(); }
  }
  keyUp(code) {
    if (code === 'Space' || code === 'ArrowUp') { this.keyHeld = false; this.updateHolding(); }
  }
  onPause() { this.pointerHeld = false; this.keyHeld = false; this.holding = false; this.holdingPointer = null; }
}

function max0(v) { return Math.max(0, v); }

/* ======================================================================
   06 — MEMORY FAX
   ====================================================================== */
export class MemoryFax extends Microgame {
  constructor(env) { super(env); this.cursor = 'pointer'; }

  start() {
    const d = this.difficulty;
    this.seqLen = d > 0.58 ? 4 : 3;
    this.seq = shuffle(SYMBOL_IDS).slice(0, this.seqLen);
    this.ids = [...SYMBOL_IDS];
    this.stepDur = 0.62 - 0.16 * d;
    this.state = 'preview';
    this.showT = 0;
    this.lastShown = -1;
    this.inputIdx = 0;
    this.chosen = [];
    this.wrongT = 0;
    this.shake = 0;
    this.flash = 0;
    this.doneT = 0;
    this.time = 0;
    this.keyPress = [0, 0, 0, 0];
    this.keyWrong = [0, 0, 0, 0];
    this.fx = new FX();
    this.layout();
  }

  onPlayStart() {
    if (this.state === 'preview') {
      this.state = 'show'; this.showT = 0; this.lastShown = -1;
    }
  }

  layout() {
    const w = this.w, h = this.h;
    const bottomGap = Math.max(12, h * 0.03);
    const compact = h - Math.max(50, h * 0.08) - bottomGap < 500;
    this.bodyX = Math.max(12, (w - Math.min(w - 24, 760)) / 2);
    this.bodyW = Math.min(w - 24, 760);
    this.bodyY = compact ? Math.max(50, h * 0.08) : Math.max(64, h * 0.09);
    this.bodyH = h - this.bodyY - (compact ? bottomGap : Math.max(18, h * 0.045));
    const narrow = this.bodyW < 430;
    this.narrow = narrow; this.compact = compact;
    this.pad = narrow ? 14 : 22;
    const headerH = compact ? 32 : narrow ? 42 : 48;
    const labelRow = compact ? 19 : narrow ? 26 : 30;
    const keyGap = narrow ? 8 : 14;
    const screenW = this.bodyW - this.pad * 2;
    const keyW = (screenW - keyGap * 3) / 4;
    const desiredKeyH = clamp(keyW * 1.05, compact ? 44 : 76, compact ? 104 : 142);
    const gap = compact ? 6 : narrow ? 10 : 12;
    const footerH = compact ? 12 : narrow ? 44 : 42;
    const bottomPad = compact ? 6 : 12;
    const availForKeys = this.bodyH - headerH - labelRow - gap - 100 - footerH - bottomPad;
    const keyH = clamp(Math.min(desiredKeyH, availForKeys), compact ? 36 : 48, desiredKeyH);
    const screenH = Math.max(80, this.bodyH - headerH - labelRow - gap - keyH - footerH - bottomPad);
    this.headerH = headerH;
    this.screen = { x: this.bodyX + this.pad, y: this.bodyY + headerH, w: screenW, h: screenH };
    this.labelRow = labelRow;
    this.labelY = this.screen.y + screenH + labelRow / 2;
    this.keyGap = keyGap;
    const keysTop = this.screen.y + screenH + labelRow + gap;
    this.keys = this.ids.map((id, i) => ({
      id, x: this.screen.x + i * (keyW + keyGap), y: keysTop, w: keyW, h: keyH
    }));
    this.footerY = keysTop + keyH;
    this.footerH = footerH;
  }

  onResize() { this.layout(); }
  getProgressLabel() {
    if (this.state === 'preview' || this.state === 'show') return 'WATCH...';
    if (this.state === 'wrong') return 'TRY AGAIN';
    if (this.state === 'done') return 'NICE!';
    return `${this.chosen.length}/${this.seqLen} in order`;
  }

  pressKey(i) {
    if (i < 0 || i > 3) return;
    this.keyPress[i] = 1;
    if (this.state !== 'input' || this.finished) return;
    const id = this.ids[i];
    if (id === this.seq[this.inputIdx]) {
      this.chosen.push(id);
      this.inputIdx++;
      this.sound.keyOk(this.inputIdx - 1);
      this.fx.ring(this.keys[i].x + this.keys[i].w / 2, this.keys[i].y + this.keys[i].h / 2, { color: C.lime, r0: 10, r1: this.keys[i].w * 0.8, life: 0.3, lw: 5 });
      if (this.inputIdx >= this.seqLen) {
        this.state = 'done';
        this.sound.good();
        this.fx.burst(this.screen.x + this.screen.w / 2, this.screen.y + this.screen.h * 0.5, { count: 18, colors: [C.lime, C.cream, C.yellow, C.pink, C.sky], speed: [120, 360], gravity: 500, life: [0.4, 0.75] });
        this.end(true);
      }
    } else {
      this.keyWrong[i] = 1;
      this.state = 'wrong';
      this.wrongT = 0;
      this.shake = 1;
      this.sound.badSoft();
    }
  }

  update(dt) {
    this.time += dt;
    for (let i = 0; i < 4; i++) {
      this.keyPress[i] = Math.max(0, this.keyPress[i] - dt * 5.5);
      this.keyWrong[i] = Math.max(0, this.keyWrong[i] - dt * 2.6);
    }
    this.shake = Math.max(0, this.shake - dt * 4);
    this.flash = Math.max(0, this.flash - dt * 4);
    if (this.state === 'show') {
      const idx = Math.min(this.seqLen - 1, Math.floor(this.showT / this.stepDur));
      if (idx !== this.lastShown) { this.lastShown = idx; this.sound.memoryNote(idx); }
      this.showT += dt;
      if (this.showT >= this.seqLen * this.stepDur + 0.22) {
        this.state = 'input';
        this.flash = 1;
        this.sound.go();
      }
    } else if (this.state === 'wrong') {
      this.wrongT += dt;
      if (this.wrongT >= 0.5) {
        this.state = 'input';
        this.inputIdx = 0;
        this.chosen = [];
      }
    }
    this.fx.update(dt);
  }

  drawScreenContent(ctx) {
    const sc = this.screen, cx = sc.x + sc.w / 2;
    const tiny = this.compact && sc.h < 140;
    const top = sc.y + (tiny ? 22 : this.compact ? 26 : 34);
    const bottom = sc.y + sc.h - (this.compact ? 8 : 14);
    const cy = tiny ? sc.y + 58 : sc.y + sc.h * 0.53;
    const st = this.state;

    // scanlines + dot grid (subtle)
    ctx.save();
    roundRect(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.clip();
    ctx.fillStyle = 'rgba(255,246,229,0.035)';
    for (let y = sc.y; y < sc.y + sc.h; y += 6) ctx.fillRect(sc.x, y, sc.w, 2);
    ctx.restore();

    if (st === 'preview') {
      if (tiny) {
        const pw = clamp(sc.h * 0.44, 36, 46), ph = pw * 1.2;
        const px = cx - pw / 2, py = sc.y + 14;
        fillRound(ctx, px + 4, py + 5, pw, ph, 7, 'rgba(0,0,0,0.35)');
        fillRound(ctx, px, py, pw, ph, 7, C.cream, C.ink, 3.5);
        ctx.fillStyle = 'rgba(23,21,31,0.22)';
        for (let i = 0; i < 4; i++) fillRound(ctx, px + pw * 0.16, py + ph * (0.24 + i * 0.14), pw * (i === 3 ? 0.4 : 0.66), Math.max(3, ph * 0.05), 2, 'rgba(23,21,31,0.22)');
        drawText(ctx, 'INCOMING FAX', cx, sc.y + sc.h - 18, { size: clamp(sc.w * 0.024, 10, 13), family: 'display', color: C.cream, align: 'center' });
        return;
      }
      const pw = clamp(sc.w * 0.15, 60, 100), ph = pw * 1.24;
      const px = cx - pw / 2, py = cy - ph * 0.7;
      fillRound(ctx, px + 5, py + 6, pw, ph, 8, 'rgba(0,0,0,0.35)');
      fillRound(ctx, px, py, pw, ph, 8, C.cream, C.ink, 4);
      ctx.save();
      ctx.fillStyle = 'rgba(23,21,31,0.25)';
      for (let i = 0; i < 4; i++) fillRound(ctx, px + pw * 0.16, py + ph * (0.25 + i * 0.14), pw * (i === 3 ? 0.4 : 0.66), Math.max(4, ph * 0.05), 2, 'rgba(23,21,31,0.22)');
      ctx.restore();
      drawText(ctx, 'INCOMING FAX', cx, cy + ph * 0.56, { size: clamp(sc.w * 0.052, 16, 25), family: 'display', color: C.cream, align: 'center' });
      drawText(ctx, 'STANDBY · TRANSMISSION PENDING', cx, cy + ph * 0.56 + clamp(sc.w * 0.045, 18, 26), { size: clamp(sc.w * 0.025, 9, 11), weight: 500, family: 'mono', color: C.cream, align: 'center', alpha: 0.55 });
      return;
    }

    if (st === 'show') {
      const idx = clamp(Math.floor(this.showT / this.stepDur), 0, this.seqLen - 1);
      const within = this.showT - idx * this.stepDur;
      const appear = clamp01(within / 0.13);
      const id = this.seq[idx];
      const titleSize = tiny ? clamp(sc.w * 0.022, 11, 14) : clamp(sc.w * 0.044, 13, 22);
      const titleY = tiny ? sc.y + 33 : top + (this.compact ? 6 : 10);
      drawText(ctx, 'MEMORIZE THE ORDER', cx, titleY, { size: titleSize, family: 'display', color: C.lime, align: 'center' });

      const ws = tiny ? clamp(sc.h * 0.36, 34, 46) : clamp(Math.min(sc.w * 0.34, sc.h * 0.40), 78, 148);
      const wy = tiny ? sc.y + 40 : cy - ws / 2 - (this.compact ? 4 : 2);
      const wr = tiny ? 10 : 20;
      // scan window
      fillRound(ctx, cx - ws / 2, wy, ws, ws, wr, 'rgba(255,246,229,0.05)', 'rgba(255,246,229,0.2)', 2.5);
      if (!tiny) {
        ctx.save();
        ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255,246,229,0.22)'; ctx.lineWidth = 2.5;
        roundRect(ctx, cx - ws / 2 + 7, wy + 7, ws - 14, ws - 14, 15); ctx.stroke();
        ctx.restore();
      }
      // corner brackets
      ctx.save();
      ctx.strokeStyle = C.lime; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const bl = Math.max(8, ws * 0.14);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        const px = cx + sx * ws / 2, py = wy + ws / 2 + sy * ws / 2;
        ctx.beginPath(); ctx.moveTo(px + sx * -bl, py + sy * 3); ctx.lineTo(px + sx * -3, py + sy * 3); ctx.lineTo(px + sx * -3, py + sy * -bl); ctx.stroke();
      });
      ctx.restore();
      // scan line
      ctx.save();
      roundRect(ctx, cx - ws / 2, wy, ws, ws, wr); ctx.clip();
      const lineY = wy + ((this.showT * 0.9) % 1) * ws;
      const grad = ctx.createLinearGradient(0, lineY - 18, 0, lineY + 4);
      grad.addColorStop(0, 'rgba(185,242,75,0)'); grad.addColorStop(1, 'rgba(185,242,75,0.32)');
      ctx.fillStyle = grad; ctx.fillRect(cx - ws / 2, lineY - 18, ws, 22);
      ctx.fillStyle = 'rgba(185,242,75,0.7)'; ctx.fillRect(cx - ws / 2, lineY, ws, 2.5);
      ctx.restore();
      // icon
      const col = SYMBOL_COLORS[id];
      const sc2 = lerp(0.6, 1, easeOutBack(appear));
      ctx.save();
      ctx.translate(cx, wy + ws / 2);
      ctx.globalAlpha = clamp01(appear * 1.5);
      ctx.scale(sc2, sc2);
      ctx.beginPath(); ctx.arc(0, 0, ws * 0.35, 0, TAU); ctx.fillStyle = withAlpha(col, 0.16); ctx.fill();
      drawSymbol(ctx, id, 0, 0, ws * 0.60, { fill: col, stroke: '#0E102F', lw: 4.8 });
      ctx.restore();

      // pips + step counter
      const pipGap = tiny ? 16 : 22;
      const pipsW = (this.seqLen - 1) * pipGap;
      const pipY = bottom - (tiny ? 6 : 10);
      for (let i = 0; i < this.seqLen; i++) {
        const px = cx - pipsW / 2 + i * pipGap;
        ctx.beginPath(); ctx.arc(px, pipY, tiny ? 4 : 6, 0, TAU);
        if (i <= idx) { ctx.fillStyle = i === idx ? C.lime : 'rgba(185,242,75,0.45)'; ctx.fill(); }
        else { ctx.strokeStyle = 'rgba(255,246,229,0.35)'; ctx.lineWidth = 2.5; ctx.stroke(); }
      }
      drawText(ctx, `${idx + 1}/${this.seqLen}`, sc.x + sc.w - 16, tiny ? sc.y + 33 : top + 12, {
        size: tiny ? clamp(sc.w * 0.024, 10, 12) : clamp(sc.w * 0.032, 10, 13), weight: 500, family: 'mono', color: C.cream, align: 'right', alpha: 0.6
      });
      return;
    }

    // input / wrong / done
    const wrong = st === 'wrong';
    const titleSize = tiny ? clamp(sc.w * 0.024, 12, 14) : clamp(sc.w * 0.058, 18, 30);
    const title = wrong ? (this.shake > 0.5 ? 'NOT QUITE!' : 'TRY AGAIN!') : 'YOUR TURN!';
    drawText(ctx, title, cx, tiny ? sc.y + 33 : top + (this.compact ? 6 : 10), { size: titleSize, family: 'display', color: wrong ? C.pink : C.lime, align: 'center' });

    const slot = tiny ? clamp(sc.h * 0.36, 30, 42) : clamp(Math.min(sc.w * 0.135, sc.h * 0.21), 40, 72);
    const sg = clamp(slot * 0.2, 6, 14);
    const totalW = this.seqLen * slot + (this.seqLen - 1) * sg;
    const startX = cx - totalW / 2;
    const shX = Math.sin(this.time * 62) * 7 * this.shake;
    const sy = (tiny ? sc.y + 58 : cy) - slot / 2 - (tiny ? 0 : this.compact ? 2 : 6) + shX;
    for (let i = 0; i < this.seqLen; i++) {
      const sx = startX + i * (slot + sg);
      const filled = i < this.chosen.length;
      if (filled) {
        const id = this.chosen[i];
        const pop = i === this.chosen.length - 1 ? 1 + 0.08 * Math.sin(clamp01((this.state === 'done' ? 1 : 0.25)) * Math.PI) : 1;
        ctx.save();
        ctx.translate(sx + slot / 2, sy + slot / 2); ctx.scale(pop, pop);
        fillRound(ctx, -slot / 2 + 3, -slot / 2 + 4, slot, slot, slot * 0.24, 'rgba(0,0,0,0.35)');
        fillRound(ctx, -slot / 2, -slot / 2, slot, slot, slot * 0.24, SYMBOL_COLORS[id], C.ink, tiny ? 3 : 4);
        drawSymbol(ctx, id, 0, -slot * 0.04, slot * 0.62, { fill: C.cream, stroke: C.ink, lw: 4.2 });
        drawText(ctx, SYMBOL_LABELS[id], 0, slot * 0.31, { size: tiny ? Math.max(6.5, slot * 0.19) : clamp(slot * 0.16, 8, 11), family: 'display', color: C.ink, align: 'center' });
        ctx.restore();
      } else {
        ctx.save();
        roundRect(ctx, sx, sy, slot, slot, slot * 0.24);
        ctx.fillStyle = 'rgba(255,246,229,0.045)'; ctx.fill();
        ctx.setLineDash([7, 7]); ctx.strokeStyle = wrong ? 'rgba(255,143,171,0.65)' : 'rgba(255,246,229,0.34)'; ctx.lineWidth = tiny ? 2.5 : 3; ctx.lineCap = 'round'; ctx.stroke();
        ctx.setLineDash([]);
        drawText(ctx, String(i + 1), sx + slot / 2, sy + slot / 2 + 1, { size: slot * 0.32, family: 'display', color: C.cream, align: 'center', alpha: 0.3 });
        ctx.restore();
      }
    }
    const help = wrong ? 'WATCH THE ORDER AND TRY AGAIN' : (this.compact ? 'REPEAT THE ORDER' : 'TAP THE SAME ICONS BELOW, IN ORDER');
    drawText(ctx, help, cx, tiny ? sc.y + sc.h - 9 : cy + slot / 2 + clamp(slot * 0.42, 20, 32), {
      size: tiny ? clamp(sc.w * 0.019, 8, 10) : clamp(sc.w * 0.026, 9.5, 12.5), weight: 500, family: 'mono', color: C.cream, align: 'center', alpha: 0.58
    });
  }

  draw(ctx) {
    const { w, h } = this;
    ctx.fillStyle = '#22246B';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2B2E82';
    ctx.beginPath(); ctx.arc(w * 0.8, h * 0.16, Math.min(w, h) * 0.35, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1B1D59';
    ctx.beginPath(); ctx.arc(w * 0.08, h * 0.9, Math.min(w, h) * 0.3, 0, TAU); ctx.fill();
    bgDots(ctx, w, h, 'rgba(255,246,229,0.12)', 34, 2.2);
    drawSparkle(ctx, w * 0.08, h * 0.25, 13, withAlpha(C.yellow, 0.8), 0.2, C.ink, 2.5);
    drawSparkle(ctx, w * 0.93, h * 0.72, 11, withAlpha(C.pink, 0.8), 0.4, C.ink, 2.5);

    const { bodyX: bx, bodyY: by, bodyW: bw, bodyH: bh, pad, screen: sc } = this;
    // machine body
    fillRound(ctx, bx + 9, by + 10, bw, bh, 26, 'rgba(8,8,30,0.6)');
    fillRound(ctx, bx, by, bw, bh, 26, '#F1E6D2', C.ink, 5);
    // faint panel texture
    ctx.save();
    roundRect(ctx, bx, by, bw, bh, 26); ctx.clip();
    ctx.fillStyle = 'rgba(23,21,31,0.035)';
    for (let x = bx; x < bx + bw; x += 12) ctx.fillRect(x, by, 2, bh);
    ctx.restore();

    // header
    const hy = by + this.headerH * 0.56;
    drawText(ctx, 'FAX-O-MATIC 3000', bx + pad + 4, hy, { size: clamp(bw * 0.036, 14, 24), family: 'display', color: C.ink });
    if (bw > 430) {
      drawText(ctx, 'MODEL 6 · ODD JOBS DIVISION', bx + pad + 4 + Math.min(330, bw * 0.44), hy + 1, { size: 9.5, weight: 500, family: 'mono', color: C.ink, alpha: 0.45 });
    }
    // LEDs
    const ledR = clamp(bw * 0.012, 4.5, 6.5);
    const ledCols = [C.orange, C.yellow, C.lime];
    for (let i = 0; i < 3; i++) {
      const lx = bx + bw - pad - 10 - (2 - i) * (ledR * 3.2);
      ctx.beginPath(); ctx.arc(lx, hy, ledR, 0, TAU);
      ctx.fillStyle = ledCols[i]; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke();
    }
    // screws
    [[bx + 17, by + 17], [bx + bw - 17, by + 17], [bx + 17, by + bh - 17], [bx + bw - 17, by + bh - 17]].forEach(([sx, sy]) => {
      ctx.beginPath(); ctx.arc(sx, sy, 5, 0, TAU); ctx.fillStyle = '#D5C7AC'; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx - 3, sy + 2); ctx.lineTo(sx + 3, sy - 2); ctx.stroke();
    });

    // screen
    fillRound(ctx, sc.x + 3, sc.y + 5, sc.w, sc.h, 16, 'rgba(23,21,31,0.5)');
    fillRound(ctx, sc.x, sc.y, sc.w, sc.h, 16, '#13163F', C.ink, 4.5);
    ctx.save();
    roundRect(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.clip();
    // soft glow
    const gl = ctx.createRadialGradient(sc.x + sc.w / 2, sc.y + sc.h * 0.45, 10, sc.x + sc.w / 2, sc.y + sc.h * 0.45, sc.w * 0.62);
    gl.addColorStop(0, 'rgba(83,110,255,0.18)'); gl.addColorStop(1, 'rgba(83,110,255,0)');
    ctx.fillStyle = gl; ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
    ctx.restore();
    // screen header
    drawText(ctx, 'MISC. CORP FAX NETWORK', sc.x + 16, sc.y + (this.compact ? 14 : 18), { size: this.compact ? 8 : 9.5, weight: 500, family: 'mono', color: C.cream, alpha: 0.5 });
    const blink = 0.55 + 0.45 * Math.sin(this.time * 5);
    ctx.beginPath(); ctx.arc(sc.x + sc.w - 52, sc.y + (this.compact ? 14 : 18), 3.5, 0, TAU); ctx.fillStyle = withAlpha(C.lime, blink); ctx.fill();
    drawText(ctx, this.state === 'show' ? 'RECEIVING' : 'READY', sc.x + sc.w - 16, sc.y + (this.compact ? 14 : 18), { size: this.compact ? 8 : 9.5, weight: 500, family: 'mono', color: C.lime, align: 'right', alpha: 0.85 });

    this.drawScreenContent(ctx);

    // flash overlay inside screen
    if (this.flash > 0.01) {
      ctx.save();
      roundRect(ctx, sc.x, sc.y, sc.w, sc.h, 16); ctx.clip();
      ctx.fillStyle = `rgba(185,242,75,${0.10 * this.flash})`;
      ctx.fillRect(sc.x, sc.y, sc.w, sc.h);
      ctx.restore();
    }

    // label row
    const usable = this.state === 'input' || this.state === 'wrong' || this.state === 'done';
    drawText(ctx, 'REPEAT THE ORDER', sc.x + 2, this.labelY, { size: this.compact ? 9 : 11, family: 'display', color: C.ink, alpha: usable ? 1 : 0.45 });
    drawText(ctx, 'KEYS 1–4', sc.x + sc.w - 2, this.labelY, { size: 9, weight: 500, family: 'mono', color: C.ink, align: 'right', alpha: usable ? 0.6 : 0.25 });

    // keypad
    for (let i = 0; i < this.keys.length; i++) {
      const k = this.keys[i];
      const press = this.keyPress[i] > 0.35 ? clamp01(this.keyPress[i]) : 0;
      const offY = press * 5;
      const col = SYMBOL_COLORS[k.id];
      const dim = !usable && this.state !== 'wrong';
      ctx.save();
      ctx.globalAlpha = dim ? 0.5 : 1;
      const r = clamp(k.w * 0.17, 10, 22);
      // shadow
      fillRound(ctx, k.x, k.y + 6, k.w, k.h, r, C.ink);
      // key body
      const wrongFlash = this.keyWrong[i] > 0;
      fillRound(ctx, k.x, k.y + offY, k.w, k.h, r, wrongFlash ? '#FF7A7A' : col, C.ink, 4);
      // top highlight
      ctx.save();
      roundRect(ctx, k.x, k.y + offY, k.w, k.h, r); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(k.x, k.y + offY, k.w, k.h * 0.16);
      ctx.restore();
      // number
      drawText(ctx, String(i + 1), k.x + 9, k.y + offY + 13, { size: clamp(k.w * 0.15, 9, 12), weight: 500, family: 'mono', color: C.ink, alpha: 0.55 });
      // icon + label
      const iconSize = Math.min(k.w * 0.58, k.h * 0.52);
      const iconCy = k.y + offY + k.h * 0.43;
      drawSymbol(ctx, k.id, k.x + k.w / 2, iconCy, iconSize, { fill: C.cream, stroke: C.ink, lw: 4.4 });
      drawText(ctx, SYMBOL_LABELS[k.id], k.x + k.w / 2, k.y + offY + k.h * 0.82, { size: clamp(k.w * 0.135, 9.5, 15), family: 'display', color: C.ink, align: 'center' });
      ctx.restore();
    }

    // footer paper slot
    if (!this.compact && this.footerH >= 20) {
      const fy = this.footerY + this.footerH * 0.35;
      fillRound(ctx, bx + bw / 2 - Math.min(90, bw * 0.2), fy, Math.min(180, bw * 0.4), 8, 4, '#2B2D4F', C.ink, 2.5);
      if (this.footerH >= 34) {
        drawText(ctx, 'PROPERTY OF MISC. CORP · IF FOUND, PLEASE KEEP IT', bx + bw / 2, fy + 20, {
          size: clamp(bw * 0.013, 8, 9.5), weight: 500, family: 'mono', color: C.ink, align: 'center', alpha: 0.45
        });
      }
    }

    this.fx.draw(ctx);
  }

  pointerDown(x, y) {
    for (let i = 0; i < this.keys.length; i++) {
      const k = this.keys[i];
      if (x >= k.x && x <= k.x + k.w && y >= k.y - 6 && y <= k.y + k.h + 10) { this.pressKey(i); return; }
    }
  }

  keyDown(code, e) {
    if (e && e.repeat) return;
    const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
    if (code in map) this.pressKey(map[code]);
  }
}
