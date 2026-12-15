// Vesper Lane — shell: loop, mouse + keyboard input, tiny WebAudio sounds,
// deterministic screenshot staging (?shot=1..4&seed=1), test handle.
import { CASES } from './data.js';
import { decide, newGame, probe, retryCase, startCase, tick, useHint } from './world.js';
import { BANK_BTN, MARK_BTN, PANEL, draw } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);

const state = startCase(newGame(), 0);
let audio = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.05) {
  if (shot) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is decoration, never a blocker */ }
}
const SOUNDS = {
  found: () => { beep(880); setTimeout(() => beep(1320), 70); },
  mark: () => beep(660, 0.12, 'triangle'),
  bank: () => { beep(520); setTimeout(() => beep(780), 80); setTimeout(() => beep(1040), 160); },
  wrong: () => beep(160, 0.18, 'sawtooth', 0.04),
  hint: () => beep(990, 0.12),
  'repaint-stole': () => { beep(300, 0.2, 'square', 0.04); setTimeout(() => beep(210, 0.25, 'square', 0.04), 120); },
  'repaint-empty': () => beep(300, 0.15, 'square', 0.03),
  lost: () => beep(196, 0.5, 'triangle'),
  won: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle'), i * 110)),
};
function play(event) { if (SOUNDS[event]) SOUNDS[event](); }

// --- deterministic mid-game staging for screenshots -----------------------
function stageShot(n) {
  const plan = {
    1: { caseIndex: 0, marked: [0, 2, 4], banked: [[3, 15], [6, 30]], pending: 1, score: 620, mara: 340, timeLeft: 58, repaintIn: 17, streak: 4 },
    2: { caseIndex: 1, marked: [0, 4], banked: [[1, 20], [5, 10]], pending: -1, score: 980, mara: 512, timeLeft: 64, repaintIn: 9, streak: 3 },
    3: { caseIndex: 2, marked: [0, 3, 5], banked: [[4, 25]], pending: -1, score: 1240, mara: 760, timeLeft: 41, repaintIn: 25, streak: 2, repaint: true },
    4: { caseIndex: 3, marked: [3, 4], banked: [[0, 35], [5, 15]], pending: -1, score: 1510, mara: 890, timeLeft: 72, repaintIn: 14, streak: 5 },
  }[n];
  if (!plan) return;
  startCase(state, plan.caseIndex);
  state.score = plan.score; state.maraScore = plan.mara;
  state.timeLeft = plan.timeLeft; state.repaintIn = plan.repaintIn;
  state.streak = plan.streak; state.caseElapsed = 42; state.elapsed = 42;
  state.hintsLeft = 2;
  for (const i of plan.marked) { state.lies[i].status = 'marked'; state.lies[i].value = 100; }
  for (const [i, age] of plan.banked) {
    state.lies[i].status = 'banked';
    state.lies[i].bankedAt = state.caseElapsed - age;
    state.bankedOrder.push(i);
  }
  if (plan.pending >= 0) { state.lies[plan.pending].status = 'pending'; state.pending = plan.pending; }
  const lies = CASES[plan.caseIndex].lies;
  state.log = [
    { text: `banked: ${lies[plan.banked[0][0]].label}`, points: 0 },
    { text: `marked: ${lies[plan.marked[0]].label}`, points: 100 },
    { text: `marked: ${lies[plan.marked[1]].label}`, points: 100 },
  ];
  state.crosshair = { x: 0.62, y: 0.58 };
  if (plan.repaint) {
    state.repaintFlash = 2.2;
    state.lastStolen = lies[1].label;
    state.log.unshift({ text: `Mara stole: ${lies[1].label}`, points: -200 });
    state.log = state.log.slice(0, 3);
    state.message = 'MARA REPAINTED! Oldest banked lie stolen — find it again.';
  } else if (plan.pending >= 0) {
    state.message = `Lie found: ${lies[plan.pending].label}. MARK +100, or BANK it?`;
  } else {
    state.message = 'Banked lies are growing. Mara repaints soon…';
  }
}
if (shot >= 1 && shot <= 4) stageShot(shot);

// --- input ------------------------------------------------------------------
function panelPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (canvas.width / rect.width);
  const y = (clientY - rect.top) * (canvas.height / rect.height);
  return { x, y };
}
function inBtn(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

canvas.addEventListener('pointerdown', (ev) => {
  const p = panelPoint(ev.clientX, ev.clientY);
  if (state.pending >= 0) {
    if (inBtn(p, MARK_BTN)) { play(decide(state, 'mark')); afterDecide(); }
    else if (inBtn(p, BANK_BTN)) { play(decide(state, 'bank')); afterDecide(); }
    return;
  }
  for (const px of [PANEL.leftX, PANEL.rightX]) {
    if (p.x >= px && p.x <= px + PANEL.w && p.y >= PANEL.y && p.y <= PANEL.y + PANEL.h) {
      const u = (p.x - px) / PANEL.w, v = (p.y - PANEL.y) / PANEL.h;
      state.crosshair = { x: u, y: v };
      play(probe(state, u, v));
      return;
    }
  }
});
function afterDecide() {
  if (state.phase === 'caseWon' || state.phase === 'finished') play('won');
}

const KEYS = {
  ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05],
  a: [-0.04, 0], d: [0.04, 0], w: [0, -0.05], s: [0, 0.05],
};
window.addEventListener('keydown', (ev) => {
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (KEYS[key] && state.phase === 'playing') {
    state.crosshair.x = Math.min(0.98, Math.max(0.02, state.crosshair.x + KEYS[key][0]));
    state.crosshair.y = Math.min(0.97, Math.max(0.03, state.crosshair.y + KEYS[key][1]));
    ev.preventDefault(); return;
  }
  if (key === 'Enter' || key === ' ') {
    if (state.phase === 'playing' && state.pending < 0) play(probe(state, state.crosshair.x, state.crosshair.y));
    ev.preventDefault(); return;
  }
  if (key === 'm' && state.pending >= 0) { play(decide(state, 'mark')); afterDecide(); }
  else if (key === 'b' && state.pending >= 0) { play(decide(state, 'bank')); afterDecide(); }
  else if (key === 'h') play(useHint(state));
  else if (key === 'p') {
    if (state.phase === 'playing') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'playing';
  } else if (key === 'r') {
    if (state.phase === 'finished') { Object.assign(state, newGame()); startCase(state, 0); }
    else retryCase(state);
  } else if (key === 'n' && state.phase === 'caseWon') {
    startCase(state, state.caseIndex + 1);
  }
});

// --- loop ---------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) for (const event of tick(state, dt)) play(event);
  draw(ctx, state, shot ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test / screenshot handle: live state plus geometry helpers for clicking
// exact lie positions (no game logic is exposed for cheating the rules).
window.__vesper = {
  state,
  layout: { PANEL, MARK_BTN, BANK_BTN },
  liePoint(index, side = 'right') {
    const lie = CASES[state.caseIndex].lies[index];
    const px = side === 'left' ? PANEL.leftX : PANEL.rightX;
    return { x: px + lie.x * PANEL.w, y: PANEL.y + lie.y * PANEL.h, u: lie.x, v: lie.y };
  },
  cases: CASES.map((c) => ({ name: c.name, lies: c.lies.length })),
};
