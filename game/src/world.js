// Vesper Lane — pure game state and rules. No DOM, no canvas here, so the
// whole decision loop (mark / bank / repaint) can be reasoned about alone.
import { CASES, RULES } from './data.js';

export function bankValue(ageSeconds) {
  const steps = Math.floor(Math.max(0, ageSeconds) / RULES.bankStepSeconds);
  return Math.min(RULES.bankCap, RULES.bankStart + steps * RULES.bankStep);
}
export function streakMultiplier(streak) {
  return 1 + Math.min(2, Math.floor(Math.max(0, streak) / 3));
}
export function gradeFor(score) {
  if (score >= 5200) return 'S — Master Archivist';
  if (score >= 4200) return 'A — Sharp Eye';
  if (score >= 3200) return 'B — Steady Detective';
  if (score >= 2200) return 'C — Lane Walker';
  return 'D — Mara Smiles';
}

export function newGame() {
  return {
    caseIndex: 0, score: 0, maraScore: 0, streak: 0,
    phase: 'playing', // playing | paused | caseWon | caseLost | finished
    elapsed: 0, caseElapsed: 0, scoreAtCaseStart: 0, maraAtCaseStart: 0,
    timeLeft: RULES.caseSeconds, repaintIn: RULES.repaintEvery,
    hintsLeft: RULES.hintsPerCase, pending: -1, hintIndex: -1, hintAge: 99,
    wrongFlash: null, repaintFlash: 0, lastStolen: '',
    log: [], crosshair: { x: 0.5, y: 0.5 }, message: '',
    lies: [], bankedOrder: [], rivalTick: 0, casesWon: 0,
  };
}

export function startCase(state, index) {
  state.caseIndex = index;
  state.phase = 'playing';
  state.caseElapsed = 0;
  state.timeLeft = RULES.caseSeconds;
  state.repaintIn = RULES.repaintEvery;
  state.hintsLeft = RULES.hintsPerCase;
  state.pending = -1;
  state.hintIndex = -1;
  state.hintAge = 99;
  state.wrongFlash = null;
  state.repaintFlash = 0;
  state.lastStolen = '';
  state.scoreAtCaseStart = state.score;
  state.maraAtCaseStart = state.maraScore;
  state.bankedOrder = [];
  state.lies = CASES[index].lies.map(() => ({ status: 'hidden', bankedAt: 0, value: 0 }));
  state.message = 'Find a lie. Then decide: MARK +100 safe, or BANK it to grow.';
  return state;
}

export function remainCount(state) {
  return state.lies.filter((l) => l.status === 'hidden' || l.status === 'pending').length;
}
export function bankedList(state) {
  return state.bankedOrder
    .filter((i) => state.lies[i].status === 'banked')
    .map((i) => ({ index: i, value: bankValue(state.caseElapsed - state.lies[i].bankedAt) }));
}

function pushLog(state, text, points) {
  state.log.unshift({ text, points });
  state.log = state.log.slice(0, 3);
}

function checkWin(state) {
  if (remainCount(state) > 0 || state.pending >= 0) return;
  // Cash the vault at today's grown values, plus the streak bonus.
  let cashed = 0;
  for (const b of bankedList(state)) {
    cashed += b.value;
    state.lies[b.index].status = 'cashed';
    state.lies[b.index].value = b.value;
  }
  const bonus = (streakMultiplier(state.streak) - 1) * 100 + state.streak * 10;
  state.score += cashed + bonus;
  state.casesWon += 1;
  state.phase = state.caseIndex >= CASES.length - 1 ? 'finished' : 'caseWon';
  state.message = `Case closed. Vault cashed +${cashed}, streak bonus +${bonus}.`;
  pushLog(state, `vault cashed +${cashed} · streak bonus +${bonus}`, cashed + bonus);
}

// A click (or crosshair confirm) at relative panel coordinates.
// Returns an event string so the shell can play the right sound.
export function probe(state, x, y) {
  if (state.phase !== 'playing' || state.pending >= 0) return 'ignored';
  const lies = CASES[state.caseIndex].lies;
  for (let i = 0; i < lies.length; i++) {
    const d = Math.hypot(x - lies[i].x, (y - lies[i].y) * 1.35);
    if (d <= lies[i].r) {
      if (state.lies[i].status !== 'hidden') return 'already';
      state.lies[i].status = 'pending';
      state.pending = i;
      state.message = `Lie found: ${lies[i].label}. MARK +100 now, or BANK it and let it grow?`;
      return 'found';
    }
  }
  state.timeLeft = Math.max(0, state.timeLeft - RULES.wrongSeconds);
  state.score = Math.max(0, state.score - RULES.wrongPoints);
  state.streak = 0;
  state.wrongFlash = { x, y, age: 0 };
  state.message = `Not a lie. −${RULES.wrongSeconds}s and −${RULES.wrongPoints} points. Streak broken.`;
  pushLog(state, 'wrong mark — the lane laughs', -RULES.wrongPoints);
  if (state.timeLeft <= 0) loseCase(state);
  return 'wrong';
}

export function decide(state, choice) {
  if (state.phase !== 'playing' || state.pending < 0) return 'ignored';
  const i = state.pending;
  const lie = CASES[state.caseIndex].lies[i];
  state.pending = -1;
  state.streak += 1;
  if (choice === 'mark') {
    state.lies[i].status = 'marked';
    state.lies[i].value = RULES.markPoints;
    state.score += RULES.markPoints;
    state.message = `Marked. +${RULES.markPoints} safe from Mara.`;
    pushLog(state, `marked: ${lie.label}`, RULES.markPoints);
  } else {
    state.lies[i].status = 'banked';
    state.lies[i].bankedAt = state.caseElapsed;
    state.bankedOrder.push(i);
    state.message = 'Banked. It grows +25 every 5s — if Mara does not repaint it.';
    pushLog(state, `banked: ${lie.label}`, 0);
  }
  checkWin(state);
  return choice;
}

export function useHint(state) {
  if (state.phase !== 'playing' || state.hintsLeft <= 0 || state.pending >= 0) return 'ignored';
  const hidden = state.lies.map((l, i) => (l.status === 'hidden' ? i : -1)).filter((i) => i >= 0);
  if (!hidden.length) return 'ignored';
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - RULES.hintCost);
  state.hintIndex = hidden[0];
  state.hintAge = 0;
  state.message = `Hint (−${RULES.hintCost}): watch the pulsing ring.`;
  pushLog(state, 'hint bought from the archive', -RULES.hintCost);
  return 'hint';
}

function repaint(state) {
  const banked = bankedList(state);
  state.repaintFlash = 2.2;
  if (!banked.length) {
    state.lastStolen = '';
    state.message = 'Mara repainted — but your vault was empty. Nothing stolen.';
    pushLog(state, 'Mara repainted, vault empty', 0);
    return 'repaint-empty';
  }
  const oldest = banked[0];
  const lie = CASES[state.caseIndex].lies[oldest.index];
  state.lies[oldest.index].status = 'hidden';
  state.lies[oldest.index].value = 0;
  state.bankedOrder = state.bankedOrder.filter((i) => i !== oldest.index);
  state.maraScore += Math.round(oldest.value / 2);
  state.lastStolen = lie.label;
  state.message = `MARA REPAINTED! She stole your oldest banked lie (${oldest.value} pts): ${lie.label}. Find it again.`;
  pushLog(state, `Mara stole: ${lie.label}`, -oldest.value);
  return 'repaint-stole';
}

function loseCase(state) {
  state.phase = 'caseLost';
  state.pending = -1;
  state.message = 'Time. Mara keeps this painting. Press R to retry the case.';
}

export function tick(state, dt) {
  if (state.phase !== 'playing') return [];
  const events = [];
  state.elapsed += dt;
  state.caseElapsed += dt;
  state.hintAge += dt;
  if (state.wrongFlash) state.wrongFlash.age += dt;
  if (state.repaintFlash > 0) state.repaintFlash -= dt;
  // Rival creeps upward while you hesitate.
  state.rivalTick += dt;
  while (state.rivalTick >= 5) { state.rivalTick -= 5; state.maraScore += 7; }
  if (state.caseElapsed <= RULES.graceSeconds) return events; // study grace
  state.timeLeft -= dt;
  state.repaintIn -= dt;
  if (state.repaintIn <= 0) {
    state.repaintIn += RULES.repaintEvery;
    events.push(repaint(state));
  }
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    loseCase(state);
    events.push('lost');
  }
  return events;
}

export function retryCase(state) {
  state.score = state.scoreAtCaseStart;
  state.maraScore = state.maraAtCaseStart;
  state.streak = 0;
  return startCase(state, state.caseIndex);
}
