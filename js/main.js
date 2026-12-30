// MISC. — The Odd-Jobs Arcade. Game flow, HUD, input and persistence.

import { GAMES } from './games.js';
import { Sound } from './audio.js';
import { shuffle } from './draw.js';

const $ = (sel) => document.querySelector(sel);
const pad2 = (n) => String(n).padStart(2, '0');
const format = (n) => Number(n || 0).toLocaleString('en-US');

const el = {
  stage: $('#stage'), canvas: $('#gameCanvas'),
  title: $('#titleScreen'), startBtn: $('#startBtn'), titleHelpBtn: $('#titleHelpBtn'), titleBest: $('#titleBest'),
  introVeil: $('#introVeil'), introCard: $('#introCard'), introKicker: $('#introKicker'), introNew: $('#introNew'),
  introIcon: $('#introIcon'), introTitle: $('#introTitle'), introPrompt: $('#introPrompt'), introHow: $('#introHow'),
  introProgress: $('#introProgressFill'),
  resultFlash: $('#resultFlash'), resultTitle: $('#resultTitle'), resultSub: $('#resultSub'), resultNote: $('#resultNote'), confetti: $('#confetti'),
  playLayer: $('#playLayer'), timerFill: $('#timerFill'), objectiveChip: $('#objectiveChip'), hudJobNo: $('#hudJobNo'), hudJobTitle: $('#hudJobTitle'),
  pauseScreen: $('#pauseScreen'), resumeBtn: $('#resumeBtn'), quitBtn: $('#quitBtn'),
  gameOver: $('#gameOverScreen'), againBtn: $('#againBtn'), menuBtn: $('#menuBtn'), goScore: $('#goScore'), goJobs: $('#goJobs'),
  goStreak: $('#goStreak'), goBest: $('#goBest'), goCups: $('#goCups'), goRank: $('#goRank'), goBlurb: $('#goBlurb'),
  goTicketNo: $('#goTicketNo'), newBestStamp: $('#newBestStamp'),
  hud: $('#hud'), hudLives: $('#hudLives'), hudScore: $('#hudScore'), hudBest: $('#hudBest'),
  pauseBtn: $('#pauseBtn'), soundBtn: $('#soundBtn'), soundIcon: $('#soundIcon'), helpBtn: $('#helpBtn'),
  helpModal: $('#helpModal'), helpRoster: $('#helpRoster'), helpCloseX: $('#helpCloseX'), helpCloseBtn: $('#helpCloseBtn')
};

const RANKS = [
  { at: 0, name: 'Unpaid Intern' },
  { at: 3, name: 'Office Temp' },
  { at: 6, name: 'Junior Clerk' },
  { at: 10, name: 'Senior Paper Pusher' },
  { at: 15, name: 'Director of Misc.' },
  { at: 22, name: 'VP of Everything' },
  { at: 30, name: 'Legend of the Supply Closet' }
];
const BASE_TIMES = { clip: 7.0, bubble: 6.7, stamp: 7.0, phone: 7.9, plant: 6.5, memory: 7.8 };
const WIN_WORDS = ['HIRED!', 'HIRED!', 'HIRED!', 'NAILED IT!', 'HIRED!'];
const WIN_NOTES = ['That’s the spirit.', 'Model employee behavior.', 'The boss is watching. (Impressed.)', 'Clock it. Next job!', 'Suspiciously competent.'];

function load(key) { try { return localStorage.getItem(key); } catch { return null; } }
function save(key, value) { try { localStorage.setItem(key, value); } catch {} }
function rankIndexFor(jobs) { let idx = 0; RANKS.forEach((r, i) => { if (jobs >= r.at) idx = i; }); return idx; }
function rankFor(jobs) { return RANKS[rankIndexFor(jobs)].name; }
function blurbFor(jobs) {
  if (jobs === 0) return 'A tough first day. The copier has seen worse. Probably.';
  if (jobs < 4) return 'Short shift. The coffee machine barely got to know you.';
  if (jobs < 9) return 'Solid temp work. The filing cabinet will remember you fondly.';
  if (jobs < 15) return 'Misc. Corp would be lost without you. Truly.';
  if (jobs < 24) return 'The supply closet is being renamed in your honor.';
  return 'They will tell stories about this shift for years.';
}
function iconSvg(name, cls = 'icon') {
  return `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

const canvas = el.canvas;
const ctx = canvas.getContext('2d');
const sound = new Sound();
let muted = load('misc.muted') === '1';
sound.setMuted(muted);

const state = {
  phase: 'title', paused: false,
  score: 0, lives: 3, jobsDone: 0, attempts: 0, streak: 0, bestStreak: 0,
  best: Math.max(0, parseInt(load('misc.best') || '0', 10) || 0),
  muted, seen: new Set(), bag: [], lastId: null, roundNo: 0, roundPts: 0
};

let current = null, currentMeta = null;
let stageW = 1, stageH = 1, dpr = 1;
let introDuration = 1.5, introElapsed = 0, introToken = 0;
let playDuration = 7, playRemaining = 0, roundResolved = false;
let resultDuration = 1, resultElapsed = 0;
let forceNext = null;
let helpOpen = false, helpAutoPaused = false;
let lastFrame = performance.now();

/* ---------- canvas sizing ---------- */
function resizeCanvas() {
  const rect = el.stage.getBoundingClientRect();
  const nw = Math.max(1, Math.round(rect.width)), nh = Math.max(1, Math.round(rect.height));
  const nd = Math.min(window.devicePixelRatio || 1, 2);
  if (nw === stageW && nh === stageH && nd === dpr && canvas.width === Math.round(nw * nd)) return;
  stageW = nw; stageH = nh; dpr = nd;
  canvas.width = Math.round(nw * dpr); canvas.height = Math.round(nh * dpr);
  if (current) current.resize(stageW, stageH);
}
new ResizeObserver(resizeCanvas).observe(el.stage);
window.addEventListener('resize', resizeCanvas);

/* ---------- HUD ---------- */
function renderHud(bumpScore = false, justLostIndex = null) {
  el.hudScore.textContent = format(state.score);
  el.hudBest.textContent = format(state.best);
  el.hudLives.setAttribute('aria-label', `${state.lives} of 3 coffee cups remaining`);
  let cups = '';
  for (let i = 0; i < 3; i++) {
    const cls = i < state.lives ? 'cup-icon' : `cup-icon lost${justLostIndex === i ? ' just-lost' : ''}`;
    cups += `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#i-mug"></use></svg>`;
  }
  el.hudLives.innerHTML = cups;
  if (bumpScore) {
    el.hudScore.classList.remove('bump'); void el.hudScore.offsetWidth; el.hudScore.classList.add('bump');
  }
}
function updateTitleBest() {
  el.titleBest.textContent = state.best > 0 ? `${format(state.best)} pts` : '—';
}

/* ---------- sound ---------- */
function applySoundUi() {
  el.soundIcon.setAttribute('href', muted ? '#i-muted' : '#i-sound');
  el.soundBtn.classList.toggle('is-muted', muted);
  el.soundBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  el.soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
}
function toggleSound() {
  muted = !muted;
  sound.ensure();
  sound.setMuted(muted);
  save('misc.muted', muted ? '1' : '0');
  applySoundUi();
  if (!muted) sound.ui();
}

/* ---------- help modal ---------- */
function renderHelpRoster() {
  el.helpRoster.innerHTML = GAMES.map((g) => (
    `<div class="roster-item"><span class="roster-icon" style="--accent:${g.accent}">${iconSvg(g.icon)}</span>` +
    `<div class="roster-text"><strong>${g.name}</strong><span>${g.help}</span></div></div>`
  )).join('');
}
function openHelp() {
  if (helpOpen) return;
  sound.ensure(); sound.ui();
  helpAutoPaused = false;
  if ((state.phase === 'intro' || state.phase === 'playing') && !state.paused) {
    pauseGame(false);
    helpAutoPaused = true;
  }
  helpOpen = true;
  el.helpModal.hidden = false;
  el.helpModal.scrollTop = 0;
  requestAnimationFrame(() => el.helpCloseX.focus({ preventScroll: true }));
}
function closeHelp(silent = false) {
  if (!helpOpen) return;
  helpOpen = false;
  el.helpModal.hidden = true;
  if (silent) return;
  if (helpAutoPaused) {
    helpAutoPaused = false;
    if (state.paused) resumeGame();
  } else if (state.phase === 'title') {
    el.startBtn.focus({ preventScroll: true });
  } else if (state.phase === 'gameover') {
    el.againBtn.focus({ preventScroll: true });
  } else if (state.phase === 'intro' || state.phase === 'playing') {
    if (state.paused) el.resumeBtn.focus({ preventScroll: true });
    else canvas.focus({ preventScroll: true });
  }
}

/* ---------- pause ---------- */
function pauseGame(withFocus = true) {
  if (state.paused) return;
  if (!(state.phase === 'intro' || state.phase === 'playing')) return;
  state.paused = true;
  if (current) current.onPause?.();
  el.pauseScreen.hidden = false;
  el.pauseBtn.setAttribute('aria-label', 'Resume game');
  sound.ui();
  if (withFocus) requestAnimationFrame(() => el.resumeBtn.focus({ preventScroll: true }));
}
function resumeGame() {
  if (!state.paused) return;
  state.paused = false;
  el.pauseScreen.hidden = true;
  el.pauseBtn.setAttribute('aria-label', 'Pause game');
  lastFrame = performance.now();
  sound.ui();
  canvas.focus({ preventScroll: true });
}
function togglePause() {
  if (state.paused) resumeGame(); else pauseGame();
}

/* ---------- round flow ---------- */
function nextGameMeta() {
  if (forceNext) {
    const meta = GAMES.find((g) => g.id === forceNext) || GAMES[0];
    forceNext = null; state.lastId = meta.id;
    return meta;
  }
  if (!state.bag.length) {
    state.bag = shuffle(GAMES);
    if (state.bag.length > 1 && state.bag[0].id === state.lastId) {
      const j = state.bag.findIndex((g) => g.id !== state.lastId);
      [state.bag[0], state.bag[j]] = [state.bag[j], state.bag[0]];
    }
  }
  const meta = state.bag.shift();
  state.lastId = meta.id;
  return meta;
}

function startRun() {
  sound.ensure(); sound.ui();
  closeHelp(true);
  resizeCanvas();
  state.phase = 'intro';
  state.paused = false;
  state.score = 0; state.lives = 3; state.jobsDone = 0; state.attempts = 0;
  state.streak = 0; state.bestStreak = 0; state.bag = []; state.lastId = null; state.roundNo = 0; state.roundPts = 0;
  state.seen = new Set();
  el.title.hidden = true; el.gameOver.hidden = true; el.pauseScreen.hidden = true; el.helpModal.hidden = true;
  el.introCard.classList.remove('leaving');
  document.body.dataset.mode = 'play';
  el.pauseBtn.hidden = false;
  renderHud(false);
  sound.start();
  startRound();
}

function startRound() {
  state.paused = false; el.pauseScreen.hidden = true;
  const meta = nextGameMeta();
  currentMeta = meta;
  state.roundNo = state.attempts + 1;
  const d = Math.min(1, state.attempts / 14);
  state.attempts++;
  playDuration = BASE_TIMES[meta.id] * (1 - 0.22 * d);
  playRemaining = playDuration;
  roundResolved = false;

  current = new meta.cls({
    ctx, w: stageW, h: stageH, sound, difficulty: d,
    finish: (success, reason) => finishRound(success, reason)
  });
  current.start();
  el.hudJobNo.textContent = `JOB ${pad2(state.roundNo)}`;
  el.hudJobTitle.textContent = meta.name;
  el.objectiveChip.textContent = current.getProgressLabel?.() || '';
  el.objectiveChip.classList.remove('alert');
  el.timerFill.style.transform = 'scaleX(1)';
  el.timerFill.classList.remove('low');

  const isNew = !state.seen.has(meta.id);
  state.seen.add(meta.id);
  introDuration = isNew ? Math.max(1.85, 2.15 - 0.2 * d) : Math.max(1.1, 1.62 - 0.38 * d);
  introElapsed = 0;

  state.phase = 'intro';
  document.body.dataset.mode = 'play';
  el.pauseBtn.hidden = false;
  el.title.hidden = true; el.gameOver.hidden = true; el.resultFlash.hidden = true;
  el.playLayer.classList.remove('visible');
  el.playLayer.hidden = false;
  el.introVeil.hidden = false;
  el.introCard.hidden = false;
  el.introCard.classList.remove('leaving');
  el.introCard.style.setProperty('--accent', meta.accent);
  el.introKicker.textContent = `JOB ${pad2(state.roundNo)}`;
  el.introNew.textContent = isNew ? 'NEW JOB' : 'CLOCKED IN';
  el.introNew.classList.toggle('seen', !isNew);
  el.introIcon.innerHTML = iconSvg(meta.icon);
  el.introTitle.textContent = meta.name;
  el.introPrompt.textContent = meta.prompt;
  el.introHow.textContent = meta.how;
  el.introProgress.style.animation = 'none';
  void el.introProgress.offsetWidth;
  el.introProgress.style.animation = `introTimer ${introDuration}s linear forwards`;
  // restart the card pop animation
  el.introCard.style.animation = 'none'; void el.introCard.offsetWidth; el.introCard.style.animation = '';
  canvas.style.cursor = 'default';
  renderHud(false);
  sound.intro();
}

function beginPlay() {
  if (state.phase !== 'intro') return;
  state.phase = 'playing';
  introElapsed = 0;
  el.introVeil.hidden = true;
  const token = ++introToken;
  el.introCard.classList.add('leaving');
  setTimeout(() => { if (token === introToken) { el.introCard.hidden = true; el.introCard.classList.remove('leaving'); } }, 190);
  el.playLayer.hidden = false;
  el.playLayer.classList.add('visible');
  el.timerFill.style.transform = 'scaleX(1)';
  playRemaining = playDuration;
  canvas.style.cursor = currentMeta?.cursor || 'default';
  current?.onPlayStart?.();
  sound.go();
}

function skipIntro() {
  if (state.phase === 'intro' && !state.paused && !helpOpen && introElapsed > 0.1) beginPlay();
}

function updatePlaying(dt) {
  playRemaining = Math.max(0, playRemaining - dt);
  const ratio = playDuration > 0 ? playRemaining / playDuration : 0;
  el.timerFill.style.transform = `scaleX(${ratio})`;
  el.timerFill.classList.toggle('low', playRemaining <= 2.2 && playRemaining > 0);
  if (current && !roundResolved) current.update(dt);
  if (!roundResolved && current) {
    const label = current.getProgressLabel?.() || '';
    if (el.objectiveChip.textContent !== label) el.objectiveChip.textContent = label;
    el.objectiveChip.classList.toggle('alert', !!current.getAlert?.());
    if (playRemaining <= 0) finishRound(false, "Time's up!");
  }
}

function addConfetti() {
  el.confetti.innerHTML = '';
  const palette = ['#FFD23F', '#FF6B35', '#B9F24B', '#2F5BFF', '#FF8FAB', '#FFF6E5', '#B7A6FF'];
  for (let i = 0; i < 22; i++) {
    const bit = document.createElement('i');
    const dx = (Math.random() * 2 - 1) * stageW * 0.48;
    const dy = stageH * 0.18 + Math.random() * stageH * 0.62;
    bit.style.setProperty('--dx', `${dx}px`);
    bit.style.setProperty('--dy', `${dy}px`);
    bit.style.setProperty('--rot', `${Math.round((Math.random() * 2 - 1) * 720)}deg`);
    bit.style.setProperty('--c', palette[i % palette.length]);
    bit.style.setProperty('--s', `${Math.round(7 + Math.random() * 9)}px`);
    bit.style.setProperty('--delay', `${(Math.random() * 0.1).toFixed(2)}s`);
    el.confetti.appendChild(bit);
  }
}

function showResult(success, pts, reason, promoted, prevStreak) {
  el.resultFlash.hidden = true;
  void el.resultFlash.offsetWidth;
  el.resultFlash.hidden = false;
  el.resultFlash.classList.toggle('fail', !success);
  if (success) {
    el.resultTitle.textContent = promoted ? 'PROMOTED!' : (state.streak >= 3 ? 'ON FIRE!' : 'HIRED!');
    el.resultSub.textContent = `+${format(pts)} PTS`;
    let note = '';
    if (promoted) note = `PROMOTED TO <em>${promoted.name}</em>`;
    else if (state.streak >= 3) note = `${state.streak} IN A ROW! <em>+50 streak bonus</em>`;
    else if (state.streak === 2) note = '2 in a row — keep it rolling!';
    else note = WIN_NOTES[Math.floor(Math.random() * WIN_NOTES.length)];
    el.resultNote.innerHTML = note;
    addConfetti();
  } else {
    el.resultTitle.textContent = 'WRITE-UP';
    el.resultSub.textContent = '−1 COFFEE';
    el.resultNote.textContent = reason || "Time's up!";
    el.confetti.innerHTML = '';
  }
}

function finishRound(success, reason = '') {
  if (roundResolved || (state.phase !== 'playing' && state.phase !== 'intro')) return;
  roundResolved = true;
  state.phase = 'result';
  let pts = 0, promoted = null;
  if (success) {
    const prevRankIdx = rankIndexFor(state.jobsDone);
    const prevStreak = state.streak;
    const ratio = Math.max(0, Math.min(1, playRemaining / playDuration));
    pts = 100 + Math.round(ratio * 50) + Math.min(prevStreak, 10) * 10 + (prevStreak >= 2 ? 50 : 0);
    state.jobsDone++;
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.score += pts;
    state.roundPts = pts;
    const newRankIdx = rankIndexFor(state.jobsDone);
    if (newRankIdx > prevRankIdx) promoted = RANKS[newRankIdx];
    resultDuration = promoted ? 1.35 : 0.88;
    sound.success();
    if (promoted) setTimeout(() => { if (state.phase === 'result') sound.promote(); }, 240);
    renderHud(true, null);
  } else {
    state.streak = 0;
    state.lives = Math.max(0, state.lives - 1);
    resultDuration = 1.08;
    sound.fail();
    renderHud(false, state.lives);
  }
  resultElapsed = 0;
  el.playLayer.classList.remove('visible');
  el.timerFill.classList.remove('low');
  el.objectiveChip.classList.remove('alert');
  canvas.style.cursor = 'default';
  showResult(success, pts, reason, promoted, 0);
}

function afterResult() {
  if (state.lives <= 0) showGameOver();
  else startRound();
}

function showGameOver() {
  state.phase = 'gameover';
  state.paused = false;
  current = null; currentMeta = null;
  el.introVeil.hidden = true; el.introCard.hidden = true; el.resultFlash.hidden = true;
  el.playLayer.classList.remove('visible');
  el.pauseScreen.hidden = true; el.title.hidden = true; el.helpModal.hidden = true;
  el.gameOver.hidden = false;
  document.body.dataset.mode = 'gameover';
  el.pauseBtn.hidden = true;
  const isNew = state.score > state.best && state.score > 0;
  if (isNew) { state.best = state.score; save('misc.best', String(state.best)); }
  el.goScore.textContent = format(state.score);
  el.goJobs.textContent = String(state.jobsDone);
  el.goStreak.textContent = String(state.bestStreak);
  el.goBest.textContent = format(state.best);
  el.goCups.textContent = String(state.lives);
  el.goRank.textContent = rankFor(state.jobsDone);
  el.goBlurb.textContent = blurbFor(state.jobsDone);
  el.goTicketNo.textContent = `NO. ${String(1000 + Math.floor(Math.random() * 9000))}`;
  el.newBestStamp.hidden = !isNew;
  el.gameOver.scrollTop = 0;
  updateTitleBest();
  renderHud(false);
  canvas.style.cursor = 'default';
  sound.gameover();
  requestAnimationFrame(() => el.againBtn.focus({ preventScroll: true }));
}

function goTitle() {
  state.phase = 'title';
  state.paused = false;
  current = null; currentMeta = null;
  closeHelp(true);
  el.title.hidden = false; el.gameOver.hidden = true; el.pauseScreen.hidden = true;
  el.introVeil.hidden = true; el.introCard.hidden = true; el.resultFlash.hidden = true; el.helpModal.hidden = true;
  el.playLayer.classList.remove('visible'); el.playLayer.hidden = true;
  document.body.dataset.mode = 'title';
  el.pauseBtn.hidden = true;
  el.pauseBtn.setAttribute('aria-label', 'Pause game');
  canvas.style.cursor = 'default';
  updateTitleBest();
  renderHud(false);
  el.title.scrollTop = 0;
  el.startBtn.focus({ preventScroll: true });
}

/* ---------- keyboard ---------- */
function isButtonFocused() {
  const a = document.activeElement;
  return !!a && (a.tagName === 'BUTTON' || a.getAttribute('role') === 'button');
}

window.addEventListener('keydown', (e) => {
  const code = e.code || e.key;
  if (helpOpen) {
    if (e.key === 'Escape') { e.preventDefault(); closeHelp(); return; }
    if (e.key === 'Tab') {
      const focusables = [...el.helpModal.querySelectorAll('button')].filter((b) => !b.hidden);
      if (focusables.length) {
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !el.helpModal.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !el.helpModal.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
    }
    return;
  }
  if (code === 'KeyM' && !e.repeat) { toggleSound(); return; }
  if (code === 'KeyH' && state.phase === 'title' && !e.repeat) { e.preventDefault(); openHelp(); return; }

  if (state.phase === 'title') {
    if ((code === 'Enter' || code === 'Space' || e.key === 'Enter') && !isButtonFocused() && !e.repeat) { e.preventDefault(); startRun(); }
    return;
  }
  if (state.phase === 'gameover') {
    if (code === 'Escape') { e.preventDefault(); goTitle(); return; }
    if ((code === 'Enter' || code === 'Space' || e.key === 'Enter') && !isButtonFocused() && !e.repeat) { e.preventDefault(); startRun(); }
    return;
  }
  if (state.phase === 'result') return;
  if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); if (!e.repeat) togglePause(); return; }
  if (state.paused) return;
  if (state.phase === 'intro') {
    if ((code === 'Space' || code === 'Enter') && !e.repeat) { e.preventDefault(); if (introElapsed > 0.1) beginPlay(); }
    return;
  }
  if (state.phase === 'playing' && current) {
    if (code === 'Space' || code.startsWith('Arrow') || code === 'Enter') e.preventDefault();
    current.keyDown(code, e);
  }
});

window.addEventListener('keyup', (e) => {
  if (state.phase === 'playing' && !state.paused && !helpOpen && current) {
    current.keyUp(e.code || e.key, e);
  }
});

/* ---------- pointer / touch ---------- */
function getPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (stageW / Math.max(1, r.width)), y: (e.clientY - r.top) * (stageH / Math.max(1, r.height)) };
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  sound.ensure();
  if (helpOpen || state.paused) return;
  if (state.phase === 'intro') {
    e.preventDefault();
    if (introElapsed > 0.1) beginPlay();
    return;
  }
  if (state.phase !== 'playing' || !current) return;
  e.preventDefault();
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  const p = getPoint(e);
  current.pointerDown(p.x, p.y, e);
}, { passive: false });

canvas.addEventListener('pointermove', (e) => {
  if (helpOpen || state.paused || state.phase !== 'playing' || !current) return;
  const p = getPoint(e);
  current.pointerMove(p.x, p.y, e);
});

canvas.addEventListener('pointerup', (e) => {
  if (helpOpen || state.paused || state.phase !== 'playing' || !current) return;
  const p = getPoint(e);
  current.pointerUp(p.x, p.y, e);
});

function cancelPointer(e) {
  if (current) current.pointerCancel?.(e);
}
canvas.addEventListener('pointercancel', cancelPointer);
canvas.addEventListener('lostpointercapture', (e) => {
  // Only matters for hold-style games; releasing is harmless for the others.
  if (state.phase === 'playing' && !state.paused && current) current.pointerCancel?.(e);
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- UI bindings ---------- */
el.startBtn.addEventListener('click', startRun);
el.titleHelpBtn.addEventListener('click', openHelp);
el.helpBtn.addEventListener('click', openHelp);
el.helpCloseX.addEventListener('click', () => closeHelp());
el.helpCloseBtn.addEventListener('click', () => closeHelp());
el.helpModal.addEventListener('pointerdown', (e) => { if (e.target === el.helpModal) closeHelp(); });
el.soundBtn.addEventListener('click', toggleSound);
el.pauseBtn.addEventListener('click', () => { if (state.paused) resumeGame(); else pauseGame(); });
el.resumeBtn.addEventListener('click', resumeGame);
el.quitBtn.addEventListener('click', goTitle);
el.againBtn.addEventListener('click', startRun);
el.menuBtn.addEventListener('click', goTitle);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !state.paused && (state.phase === 'intro' || state.phase === 'playing') && !helpOpen) pauseGame(false);
});

/* ---------- main loop ---------- */
function render() {
  if (!current || state.phase === 'title' || state.phase === 'gameover') return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, stageW, stageH);
  ctx.save();
  current.draw(ctx);
  ctx.restore();
}

function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.5, Math.max(0, (now - lastFrame) / 1000));
  const dt = Math.min(0.1, rawDt);
  lastFrame = now;
  if (!state.paused && !helpOpen) {
    if (state.phase === 'intro') {
      introElapsed += rawDt;
      if (introElapsed >= introDuration) beginPlay();
    } else if (state.phase === 'playing') {
      updatePlaying(dt);
    } else if (state.phase === 'result') {
      resultElapsed += rawDt;
      if (resultElapsed >= resultDuration && state.phase === 'result') afterResult();
    }
  }
  render();
}

/* ---------- boot ---------- */
applySoundUi();
renderHelpRoster();
renderHud(false);
updateTitleBest();
resizeCanvas();
el.pauseBtn.hidden = true;
requestAnimationFrame((now) => { lastFrame = now; frame(now); });

// Small public handle for QA / debugging.
window.__MISC__ = {
  get state() { return { ...state, phase: state.phase, paused: state.paused, currentId: currentMeta?.id || null, playRemaining, playDuration, introElapsed, introDuration }; },
  get current() { return current; },
  forceGame(id) { forceNext = id; },
  startRun, skipIntro, beginPlay, finishRound, startRound, pauseGame, resumeGame, goTitle,
  win() { if (state.phase === 'playing') finishRound(true); },
  lose() { if (state.phase === 'playing') finishRound(false, "Time's up!"); }
};
