// Base class for the six microgames.

export class Microgame {
  constructor(env) {
    this.ctx = env.ctx;
    this.w = env.w;
    this.h = env.h;
    this.sound = env.sound;
    this.difficulty = env.difficulty ?? 0;
    this.finished = false;
    this.cursor = 'default';
    this._finish = env.finish;
  }

  end(success, reason = '') {
    if (this.finished) return;
    this.finished = true;
    this._finish(success, reason);
  }

  resize(w, h) {
    const ow = this.w, oh = this.h;
    this.w = w; this.h = h;
    this.onResize?.(w, h, ow, oh);
  }

  getProgressLabel() { return ''; }
  pointerDown() {}
  pointerMove() {}
  pointerUp() {}
  pointerCancel() {}
  keyDown() {}
  keyUp() {}
  onPause() {}
  onPlayStart() {}
}
