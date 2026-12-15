// Vesper Lane — painter. Two near-identical procedural paintings side by
// side; Mara's copy (right) has exactly the lies from data.js painted in.
import { CASES, RULES, TOTAL_LIES } from './data.js';
import { bankValue, bankedList, gradeFor, remainCount, streakMultiplier } from './world.js';

export const W = 1280, H = 720;
export const PANEL = { y: 112, h: 428, w: 604, leftX: 24, rightX: 652 };
export const MARK_BTN = { x: 452, y: 482, w: 176, h: 48 };
export const BANK_BTN = { x: 652, y: 482, w: 176, h: 48 };

const INK = '#14100d', PAPER = '#f7ecd7', GOLD = '#ffd166', VIOLET = '#c77dff', RED = '#ef476f';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, colour, align = 'left', weight = 800) {
  c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle';
  c.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  c.fillText(s, x, y);
}
function seeded(n) { let s = n * 2654435761 % 4294967296; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

// Merge a case's base look with one lie's alteration (right panel only).
function lookFor(caseData, isCopy) {
  const look = {
    sun: '#ffd166', sunScale: 1, birds: 3, bunting: '#ef476f', smoke: true,
    sign: caseData.sign, board: caseData.board, lantern: '#ffb703',
    windowLit: true, awning: '#c1443c', awningPlain: false, tree: '#3f7d44',
    treeScale: 1, door: '#2a6f5e', prop: true, propScale: 1,
    propColour: '#8a5a3b', cat: '#3b2f2f', catShift: 0, postFlip: false,
  };
  if (caseData.name === 'Night Market') look.sun = '#e8e6ff';
  if (caseData.name === 'Glasshouse Rain') look.sun = '#f7e8b0';
  if (isCopy) for (const lie of caseData.lies) Object.assign(look, lie.alt);
  return look;
}

function paintScene(c, px, caseData, isCopy, caseIndex) {
  const { y: py, w: pw, h: ph } = PANEL;
  const pal = caseData.palette, look = lookFor(caseData, isCopy);
  const X = (u) => px + u * pw, Y = (v) => py + v * ph;
  const rnd = seeded(caseIndex * 7 + 3);
  c.save(); rr(c, px, py, pw, ph, 10); c.clip();

  // Sky, sun/moon, clouds, birds
  const sky = c.createLinearGradient(0, py, 0, Y(0.72));
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(1, pal.skyBot);
  c.fillStyle = sky; c.fillRect(px, py, pw, ph);
  const sunR = 30 * look.sunScale;
  const glow = c.createRadialGradient(X(0.845), Y(0.15), 4, X(0.845), Y(0.15), sunR * 2.6);
  glow.addColorStop(0, look.sun); glow.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = glow; c.fillRect(X(0.845) - sunR * 3, Y(0.15) - sunR * 3, sunR * 6, sunR * 6);
  c.fillStyle = look.sun; c.beginPath(); c.arc(X(0.845), Y(0.15), sunR, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[0.16, 0.10, 1], [0.44, 0.07, 0.8], [0.66, 0.20, 0.65]]) {
    for (const [dx, dy, r] of [[0, 0, 22], [24, 4, 17], [-24, 5, 16], [6, -9, 15]]) {
      c.beginPath(); c.ellipse(X(cx) + dx * s, Y(cy) + dy * s, r * s, r * 0.55 * s, 0, 0, 7); c.fill();
    }
  }
  c.strokeStyle = INK; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < look.birds; i++) {
    const bx = X(0.145 + i * 0.055), by = Y(0.135 + (i % 2) * 0.045), s = 11 - i;
    c.beginPath(); c.moveTo(bx - s, by); c.quadraticCurveTo(bx - s / 2, by - s * 0.8, bx, by);
    c.quadraticCurveTo(bx + s / 2, by - s * 0.8, bx + s, by); c.stroke();
  }

  // Far skyline + roofs + chimney smoke
  c.fillStyle = pal.far;
  const farH = [0.30, 0.22, 0.34, 0.26, 0.31, 0.23, 0.29];
  farH.forEach((hh, i) => c.fillRect(X(i / 7), Y(0.52 - hh), pw / 7 + 2, ph * hh));
  c.fillStyle = pal.roof;
  c.fillRect(X(0.135), Y(0.245), 34, 52); // chimney stack
  c.fillRect(X(0.128), Y(0.235), 42, 12);
  if (look.smoke) {
    c.fillStyle = 'rgba(245,245,250,0.85)';
    const puffs = look.smoke === 'double' ? 7 : 4;
    for (let i = 0; i < puffs; i++) {
      c.beginPath();
      c.ellipse(X(0.165) + i * 13, Y(0.215) - i * 17, 13 + i * 4, 9 + i * 3, 0, 0, 7); c.fill();
    }
  }

  // Main buildings: three walls, roofs, many windows
  const walls = [[0.02, 0.36, 0.30, pal.wallA], [0.33, 0.30, 0.36, pal.wallB], [0.70, 0.34, 0.28, pal.wallC]];
  for (const [wx, wy, ww, col] of walls) {
    c.fillStyle = col; c.fillRect(X(wx), Y(wy), pw * ww, Y(0.86) - Y(wy));
    c.fillStyle = pal.roof;
    c.beginPath(); c.moveTo(X(wx) - 8, Y(wy)); c.lineTo(X(wx + ww / 2), Y(wy - 0.075));
    c.lineTo(X(wx + ww) + 8, Y(wy)); c.closePath(); c.fill();
    for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 3; cI++) {
      const vx = X(wx + 0.035 + cI * (ww - 0.07) / 2), vy = Y(wy + 0.07 + rI * 0.13);
      const lit = rnd() > 0.42;
      c.fillStyle = lit ? '#ffe29a' : '#33404f';
      rr(c, vx - 13, vy - 17, 26, 34, 4); c.fill();
      c.strokeStyle = 'rgba(20,16,13,0.65)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.moveTo(vx, vy - 17); c.lineTo(vx, vy + 17); c.stroke();
    }
  }
  // The one special window (a lie can flip its light)
  c.fillStyle = look.windowLit ? '#fff3b0' : '#232c38';
  rr(c, X(0.665) - 19, Y(0.455) - 25, 38, 50, 6); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(X(0.665), Y(0.455) - 25); c.lineTo(X(0.665), Y(0.455) + 25);
  c.moveTo(X(0.665) - 19, Y(0.455)); c.lineTo(X(0.665) + 19, Y(0.455)); c.stroke();
  if (look.windowLit) { c.fillStyle = 'rgba(255,240,170,0.35)'; c.beginPath(); c.arc(X(0.665), Y(0.455), 44, 0, 7); c.fill(); }

  // Bunting across the lane
  c.strokeStyle = 'rgba(20,16,13,0.8)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(X(0.06), Y(0.20)); c.quadraticCurveTo(X(0.5), Y(0.30), X(0.94), Y(0.20)); c.stroke();
  const flagCols = [look.bunting, '#ffd166', '#2ec4b6', '#f7ecd7'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10, fx = X(0.08 + t * 0.84);
    const fy = Y(0.20) + Math.sin(t * Math.PI) * ph * 0.045 + 4;
    c.fillStyle = flagCols[i % 4];
    c.beginPath(); c.moveTo(fx - 13, fy); c.lineTo(fx + 13, fy); c.lineTo(fx, fy + 26); c.closePath(); c.fill();
  }

  // Big painted sign + number board
  c.fillStyle = '#2b2118'; rr(c, X(0.5) - 148, Y(0.345) - 30, 296, 60, 8); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
  text(c, look.sign, X(0.5), Y(0.345) + 1, look.sign.length > 14 ? 27 : 32, GOLD, 'center');
  c.fillStyle = '#f7ecd7'; c.beginPath(); c.arc(X(0.865), Y(0.385), 34, 0, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  text(c, look.board, X(0.865), Y(0.385) + 1, 25, INK, 'center');

  // Awning over the stall
  const awY = Y(0.545);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = look.awningPlain ? look.awning : (i % 2 ? '#f7ecd7' : look.awning);
    c.beginPath();
    c.moveTo(X(0.155) + i * 24, awY - 26); c.lineTo(X(0.155) + (i + 1) * 24, awY - 26);
    c.lineTo(X(0.145) + (i + 1) * 25, awY + 16); c.lineTo(X(0.145) + i * 25, awY + 16);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#5d4030'; c.fillRect(X(0.16), awY + 16, 128, 54);
  c.fillStyle = pal.accent;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(X(0.185) + i * 26, awY + 40, 10, 0, 7); c.fill(); }

  // Door
  if (look.door) {
    c.fillStyle = look.door; rr(c, X(0.725) - 27, Y(0.690) - 52, 54, 104, 8); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(X(0.725) + 16, Y(0.690), 5, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)'; rr(c, X(0.725) - 18, Y(0.690) - 42, 36, 34, 5); c.fill();
  } else {
    c.fillStyle = pal.wallC; c.fillRect(X(0.725) - 27, Y(0.690) - 52, 54, 104);
  }

  // Ground-floor shopfronts, bushes, crates — lane density
  for (const sx of [0.06, 0.40, 0.76]) {
    c.fillStyle = 'rgba(255,226,154,0.92)'; rr(c, X(sx), Y(0.72), 92, 58, 6); c.fill();
    c.strokeStyle = 'rgba(20,16,13,0.7)'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.moveTo(X(sx) + 46, Y(0.72)); c.lineTo(X(sx) + 46, Y(0.72) + 58); c.stroke();
    c.fillStyle = pal.accent; c.fillRect(X(sx) - 4, Y(0.72) - 10, 100, 10);
  }
  c.fillStyle = '#2f6b3a';
  for (const bx of [0.20, 0.50, 0.66, 0.94]) {
    for (const [dx, r] of [[-22, 20], [0, 26], [22, 20]]) {
      c.beginPath(); c.arc(X(bx) + dx, Y(0.855), r, 0, 7); c.fill();
    }
  }
  for (const [kx, ky] of [[0.135, 0.825], [0.165, 0.825], [0.15, 0.775]]) {
    c.fillStyle = '#9a6b42'; c.fillRect(X(kx) - 17, Y(ky) - 17, 34, 34);
    c.strokeStyle = 'rgba(20,16,13,0.6)'; c.lineWidth = 2.5; c.strokeRect(X(kx) - 17, Y(ky) - 17, 34, 34);
    c.beginPath(); c.moveTo(X(kx) - 17, Y(ky) - 17); c.lineTo(X(kx) + 17, Y(ky) + 17); c.stroke();
  }
  c.strokeStyle = 'rgba(20,16,13,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(X(0.03), Y(0.60)); c.quadraticCurveTo(X(0.5), Y(0.68), X(0.97), Y(0.60)); c.stroke();
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    c.fillStyle = i % 2 ? '#ffd166' : '#ff9e6d';
    c.beginPath(); c.arc(X(0.05 + t * 0.9), Y(0.60) + Math.sin(t * Math.PI) * ph * 0.038 + 6, 5, 0, 7); c.fill();
  }

  // Street, cobbles, puddle shine
  c.fillStyle = pal.ground; c.fillRect(px, Y(0.86), pw, ph * 0.14);
  c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 2;
  for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(X(0.05 + i * 0.082), Y(0.925), 26, 8, 0, 0, 7); c.stroke(); }
  c.fillStyle = pal.water; c.beginPath(); c.ellipse(X(0.62), Y(0.945), 64, 10, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(X(0.60), Y(0.942), 30, 4, 0, 0, 7); c.fill();

  // Tree (size / colour can be a lie)
  const ts = look.treeScale;
  c.fillStyle = '#5d4030'; c.fillRect(X(0.085) - 7, Y(0.66) + 26 * ts, 14, 74);
  c.fillStyle = look.tree;
  for (const [dx, dy, r] of [[0, 0, 44], [-34, 18, 32], [34, 18, 32], [0, -34, 34]]) {
    c.beginPath(); c.arc(X(0.085) + dx * ts, Y(0.66) + dy * ts, r * ts, 0, 7); c.fill();
  }
  c.fillStyle = '#ef476f';
  for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(X(0.085) + (rnd() - 0.5) * 90 * ts, Y(0.66) + (rnd() - 0.5) * 80 * ts, 5, 0, 7); c.fill(); }

  // Lantern on its post (colour / missing can be a lie)
  c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.moveTo(X(0.095), Y(0.86)); c.lineTo(X(0.095), Y(0.425) - 26); c.stroke();
  if (look.lantern) {
    const lg = c.createRadialGradient(X(0.095), Y(0.425), 2, X(0.095), Y(0.425), 52);
    lg.addColorStop(0, look.lantern); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg; c.fillRect(X(0.095) - 54, Y(0.425) - 54, 108, 108);
    c.fillStyle = look.lantern; rr(c, X(0.095) - 15, Y(0.425) - 21, 30, 42, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  }

  // Theme prop: boat / cart / clock / palm / locomotive (drawn as a proud
  // centrepiece; a lie can remove, shrink, grow or recolour it)
  if (look.prop) {
    const cx = X(0.555), cy = Y(0.815), s = look.propScale;
    c.save(); c.translate(cx, cy); c.scale(s, s);
    const kind = caseData.prop;
    c.fillStyle = look.propColour;
    if (kind.includes('boat')) {
      c.beginPath(); c.moveTo(-78, 18); c.lineTo(78, 18); c.lineTo(56, 48); c.lineTo(-56, 48); c.closePath(); c.fill();
      c.fillStyle = '#f7ecd7'; c.beginPath(); c.moveTo(0, -72); c.lineTo(0, 14); c.lineTo(52, 14); c.closePath(); c.fill();
      c.fillStyle = pal.accent; c.beginPath(); c.moveTo(-4, -58); c.lineTo(-4, 14); c.lineTo(-42, 14); c.closePath(); c.fill();
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -78); c.lineTo(0, 20); c.stroke();
      c.fillStyle = RED; c.beginPath(); c.moveTo(0, -78); c.lineTo(30, -68); c.lineTo(0, -58); c.closePath(); c.fill();
    } else if (kind.includes('clock')) {
      rr(c, -34, -78, 68, 126, 8); c.fill();
      c.fillStyle = '#f7ecd7'; c.beginPath(); c.arc(0, -46, 26, 0, 7); c.fill();
      c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -64); c.moveTo(0, -46); c.lineTo(14, -38); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.arc(0, 18, 13, 0, 7); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 18); c.stroke();
    } else if (kind.includes('palm')) {
      c.beginPath(); c.moveTo(-42, 6); c.lineTo(42, 6); c.lineTo(30, 48); c.lineTo(-30, 48); c.closePath(); c.fill();
      c.strokeStyle = '#5d4030'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(6, -34, 0, -58); c.stroke();
      c.strokeStyle = '#2f8f4e'; c.lineWidth = 7;
      for (const a of [-2.6, -2.0, -1.4, -0.8, -0.2]) {
        c.beginPath(); c.moveTo(0, -58);
        c.quadraticCurveTo(Math.cos(a) * 44, -58 + Math.sin(a) * 34, Math.cos(a) * 72, -58 + Math.sin(a) * 34 + 26);
        c.stroke();
      }
    } else if (kind.includes('locomotive')) {
      rr(c, -78, -18, 104, 42, 10); c.fill();
      rr(c, 30, -52, 48, 76, 6); c.fill();
      c.fillStyle = '#f7ecd7'; rr(c, 40, -42, 28, 28, 4); c.fill();
      c.fillStyle = INK; c.fillRect(-70, -48, 18, 32); c.fillRect(-76, -56, 30, 10);
      c.fillStyle = GOLD; c.beginPath(); c.arc(-80, 2, 9, 0, 7); c.fill();
      c.fillStyle = INK;
      for (const wx of [-52, -8, 44]) { c.beginPath(); c.arc(wx, 36, 16, 0, 7); c.fill(); }
      c.fillStyle = '#f7ecd7';
      for (const wx of [-52, -8, 44]) { c.beginPath(); c.arc(wx, 36, 6, 0, 7); c.fill(); }
    } else { // carts: noodle cart, bread cart
      c.beginPath(); c.moveTo(-72, 14); c.lineTo(72, 14); c.lineTo(56, 44); c.lineTo(-56, 44); c.closePath(); c.fill();
      c.fillStyle = pal.accent;
      c.beginPath(); c.arc(0, -6, 62, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = '#f7ecd7';
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 26, -8, 13, Math.PI, 0); c.closePath(); c.fill(); }
      c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-58, 14); c.lineTo(-58, -34); c.moveTo(58, 14); c.lineTo(58, -34); c.stroke();
      c.fillStyle = '#e9c46a';
      for (const bx of [-36, 0, 36]) { c.beginPath(); c.ellipse(bx, 4, 16, 10, 0, 0, 7); c.fill(); }
      c.fillStyle = INK;
      for (const wx of [-44, 44]) { c.beginPath(); c.arc(wx, 50, 12, 0, 7); c.fill(); }
    }
    c.restore();
    const labelCx = cx + (px < 400 ? -118 : 118);
    c.fillStyle = 'rgba(20,16,13,0.85)'; rr(c, labelCx - 86, cy + 56, 172, 24, 6); c.fill();
    text(c, caseData.prop.toUpperCase(), labelCx, cy + 69, 15, PAPER, 'center');
  }

  // Cat (colour / missing / moved can be a lie)
  if (look.cat) {
    const cx = X(0.345 + look.catShift), cy = Y(0.86);
    c.fillStyle = look.cat;
    c.beginPath(); c.ellipse(cx, cy, 30, 17, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(cx + 28, cy - 16, 15, 0, 7); c.fill();
    for (const e of [-9, 9]) { c.beginPath(); c.moveTo(cx + 28 + e - 6, cy - 26); c.lineTo(cx + 28 + e, cy - 40); c.lineTo(cx + 28 + e + 6, cy - 26); c.closePath(); c.fill(); }
    c.strokeStyle = look.cat; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - 28, cy - 4); c.quadraticCurveTo(cx - 52, cy - 26, cx - 44, cy - 44); c.stroke();
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(cx + 33, cy - 18, 3, 0, 7); c.fill();
  }

  // Signpost (arrow direction can be a lie)
  const dir = look.postFlip ? -1 : 1;
  c.fillStyle = '#5d4030'; c.fillRect(X(0.885) - 5, Y(0.845) - 46, 10, 92);
  c.fillStyle = '#f7ecd7';
  c.beginPath();
  c.moveTo(X(0.885) - 44 * dir, Y(0.845) - 46); c.lineTo(X(0.885) + 34 * dir, Y(0.845) - 46);
  c.lineTo(X(0.885) + 52 * dir, Y(0.845) - 32); c.lineTo(X(0.885) + 34 * dir, Y(0.845) - 18);
  c.lineTo(X(0.885) - 44 * dir, Y(0.845) - 18); c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  text(c, 'LANE →', X(0.885), Y(0.845) - 31, 17, INK, 'center');

  // Two lane folk for life
  for (const [fx, coat, hat] of [[0.46, '#4361ee', '#ffd166'], [0.80, '#c1443c', '#2b2118']]) {
    c.fillStyle = coat; rr(c, X(fx) - 13, Y(0.86) - 58, 26, 58, 9); c.fill();
    c.fillStyle = '#f2c49b'; c.beginPath(); c.arc(X(fx), Y(0.86) - 70, 13, 0, 7); c.fill();
    c.fillStyle = hat; c.fillRect(X(fx) - 18, Y(0.86) - 84, 36, 7);
    c.fillRect(X(fx) - 11, Y(0.86) - 98, 22, 15);
  }
  c.restore();
}

function ring(c, px, lie, colour, pulse, label) {
  const x = px + lie.x * PANEL.w, y = PANEL.y + lie.y * PANEL.h;
  c.strokeStyle = colour; c.lineWidth = 5;
  c.beginPath(); c.arc(x, y, 34 + pulse, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(20,16,13,0.85)'; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, 40 + pulse, 0, 7); c.stroke();
  if (label) {
    const lx = Math.min(px + PANEL.w - 40, Math.max(px + 40, x));
    const ly = y - 66 < PANEL.y + 6 ? y + 46 : y - 66;
    c.fillStyle = colour; rr(c, lx - 38, ly, 76, 24, 6); c.fill();
    text(c, label, lx, ly + 13, 15, INK, 'center');
  }
}

function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function draw(c, state, nowMs) {
  const caseData = CASES[state.caseIndex];
  const pulse = Math.sin(nowMs / 220) * 3;
  c.fillStyle = '#191423'; c.fillRect(0, 0, W, H);

  // Header: title + the one rule + case timer
  text(c, 'VESPER LANE', 24, 30, 30, PAPER);
  text(c, 'spot the lies Mara painted', 24, 56, 15, '#cbb8e8', 'left', 600);
  c.fillStyle = '#2b2118'; rr(c, 254, 8, 772, 52, 10); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
  text(c, 'ONE RULE: MARK IT +100 · BANK IT ×4 — MARA REPAINTS EVERY 25s', 640, 34, 21, GOLD, 'center');
  text(c, fmtClock(state.timeLeft), 1256, 30, 38, state.timeLeft <= 15 ? RED : PAPER, 'right');
  text(c, state.caseElapsed <= RULES.graceSeconds && state.phase === 'playing' ? 'STUDY GRACE' : 'CASE TIME', 1256, 58, 14, '#cbb8e8', 'right', 700);

  // Sub-header: remain counter, repaint countdown, score formula
  const remain = remainCount(state);
  c.fillStyle = RED; rr(c, 24, 70, 250, 36, 8); c.fill();
  text(c, `${remain} LIES REMAIN`, 149, 88, 26, '#ffffff', 'center');
  const danger = state.repaintIn <= 6;
  c.fillStyle = danger ? RED : '#3a2a5e'; rr(c, 430, 70, 420, 36, 8); c.fill();
  text(c, `MARA REPAINTS IN ${fmtClock(state.repaintIn)}`, 640, 88, 26, '#ffffff', 'center');
  text(c, `CASE ${state.caseIndex + 1}/6 · ${caseData.name.toUpperCase()}`, 1256, 80, 20, PAPER, 'right');
  text(c, 'MARK +100 · BANK 100→400 · WRONG −5s/−25 · HINT −50', 1256, 100, 14, '#cbb8e8', 'right', 700);

  // Panels + labels
  paintScene(c, PANEL.leftX, caseData, false, state.caseIndex);
  paintScene(c, PANEL.rightX, caseData, true, state.caseIndex);
  for (const [px, label, col] of [[PANEL.leftX, 'THE ORIGINAL', '#2ec4b6'], [PANEL.rightX, "MARA'S COPY — 7 LIES", RED]]) {
    c.fillStyle = 'rgba(20,16,13,0.88)'; rr(c, px + 12, PANEL.y + 10, 262, 32, 7); c.fill();
    text(c, label, px + 26, PANEL.y + 27, 20, col);
    c.strokeStyle = col; c.lineWidth = 3; rr(c, px, PANEL.y, PANEL.w, PANEL.h, 10); c.stroke();
  }

  // Rings on BOTH panels for resolved / pending / hinted lies
  caseData.lies.forEach((lie, i) => {
    const st = state.lies[i].status;
    if (st === 'marked' || st === 'cashed') {
      ring(c, PANEL.leftX, lie, GOLD, 0, '✓ +100'); ring(c, PANEL.rightX, lie, GOLD, 0, '✓ +100');
    } else if (st === 'banked') {
      const v = bankValue(state.caseElapsed - state.lies[i].bankedAt);
      ring(c, PANEL.leftX, lie, VIOLET, pulse, `BANK ${v}`); ring(c, PANEL.rightX, lie, VIOLET, pulse, `BANK ${v}`);
    } else if (st === 'pending') {
      ring(c, PANEL.leftX, lie, '#ffffff', pulse, 'FOUND!'); ring(c, PANEL.rightX, lie, '#ffffff', pulse, 'FOUND!');
    }
  });
  if (state.hintIndex >= 0 && state.hintAge < 2.5 && state.lies[state.hintIndex].status === 'hidden') {
    const lie = caseData.lies[state.hintIndex];
    ring(c, PANEL.leftX, lie, '#2ec4b6', pulse * 2, 'HINT'); ring(c, PANEL.rightX, lie, '#2ec4b6', pulse * 2, 'HINT');
  }
  if (state.wrongFlash && state.wrongFlash.age < 0.9) {
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      const x = px + state.wrongFlash.x * PANEL.w, y = PANEL.y + state.wrongFlash.y * PANEL.h;
      c.strokeStyle = RED; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 18, y - 18); c.lineTo(x + 18, y + 18);
      c.moveTo(x + 18, y - 18); c.lineTo(x - 18, y + 18); c.stroke();
    }
  }
  // Keyboard magnifier crosshair, mirrored on both panels
  if (state.phase === 'playing') {
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      const x = px + state.crosshair.x * PANEL.w, y = PANEL.y + state.crosshair.y * PANEL.h;
      c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3;
      c.beginPath(); c.arc(x, y, 26, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(x - 38, y); c.lineTo(x - 14, y); c.moveTo(x + 14, y); c.lineTo(x + 38, y);
      c.moveTo(x, y - 38); c.lineTo(x, y - 14); c.moveTo(x, y + 14); c.lineTo(x, y + 38); c.stroke();
    }
  }

  // Repaint alarm banner
  if (state.repaintFlash > 0) {
    c.fillStyle = 'rgba(160,20,50,0.94)'; rr(c, 290, 150, 700, 58, 10); c.fill();
    text(c, state.lastStolen ? '⚠ MARA REPAINTED — BANKED LIE STOLEN!' : '⚠ MARA REPAINTED — VAULT WAS EMPTY', 640, 179, 27, '#ffffff', 'center');
  }

  // MARK or BANK choice panel
  if (state.pending >= 0) {
    const lie = caseData.lies[state.pending];
    c.fillStyle = 'rgba(20,16,13,0.95)'; rr(c, 372, 452, 536, 88, 12); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke();
    text(c, `LIE FOUND: ${lie.label}`, 640, 466, 19, PAPER, 'center');
    c.fillStyle = '#b8860b'; rr(c, MARK_BTN.x, MARK_BTN.y, MARK_BTN.w, MARK_BTN.h, 10); c.fill();
    text(c, 'MARK  +100', MARK_BTN.x + MARK_BTN.w / 2, MARK_BTN.y + 17, 24, '#ffffff', 'center');
    text(c, 'safe · key M', MARK_BTN.x + MARK_BTN.w / 2, MARK_BTN.y + 37, 14, '#ffe9b0', 'center', 700);
    c.fillStyle = '#6d28a8'; rr(c, BANK_BTN.x, BANK_BTN.y, BANK_BTN.w, BANK_BTN.h, 10); c.fill();
    text(c, 'BANK  → ×4', BANK_BTN.x + BANK_BTN.w / 2, BANK_BTN.y + 17, 24, '#ffffff', 'center');
    text(c, 'grows · may be stolen · key B', BANK_BTN.x + BANK_BTN.w / 2, BANK_BTN.y + 37, 14, '#e6ccff', 'center', 700);
  }

  // Bottom deck: vault | log | rival + carry
  const deckY = 552;
  c.fillStyle = '#241c33'; rr(c, 24, deckY, 400, 118, 10); c.fill();
  text(c, '🏦 YOUR VAULT (banked, growing)', 42, deckY + 20, 19, VIOLET);
  const banked = bankedList(state);
  if (!banked.length) text(c, 'empty — bank a lie to grow it', 42, deckY + 52, 18, '#cbb8e8', 'left', 600);
  banked.slice(0, 3).forEach((b, i) => {
    text(c, `• ${caseData.lies[b.index].label}`, 42, deckY + 50 + i * 24, 16, PAPER, 'left', 600);
    text(c, `${b.value}`, 406, deckY + 50 + i * 24, 19, VIOLET, 'right');
  });
  text(c, `hints left: ${'●'.repeat(state.hintsLeft)}${'○'.repeat(RULES.hintsPerCase - state.hintsLeft)}  (H = −50)`, 42, deckY + 104, 16, '#cbb8e8', 'left', 700);

  c.fillStyle = '#241c33'; rr(c, 440, deckY, 400, 118, 10); c.fill();
  text(c, '📜 ARCHIVE LOG', 458, deckY + 20, 19, GOLD);
  if (!state.log.length) text(c, state.message, 458, deckY + 54, 16, PAPER, 'left', 600);
  state.log.forEach((entry, i) => {
    text(c, entry.text.length > 44 ? entry.text.slice(0, 44) + '…' : entry.text, 458, deckY + 50 + i * 24, 16, PAPER, 'left', 600);
    if (entry.points) text(c, entry.points > 0 ? `+${entry.points}` : `${entry.points}`, 822, deckY + 50 + i * 24, 17, entry.points > 0 ? '#7bf1a8' : RED, 'right');
  });

  c.fillStyle = '#241c33'; rr(c, 856, deckY, 400, 118, 10); c.fill();
  text(c, `YOU ${state.score}`, 874, deckY + 20, 21, '#7bf1a8');
  text(c, `MARA VANE ${state.maraScore}`, 1238, deckY + 20, 21, RED, 'right');
  const total = Math.max(1, state.score + state.maraScore);
  c.fillStyle = '#3a2a5e'; rr(c, 874, deckY + 36, 364, 18, 6); c.fill();
  c.fillStyle = '#2ec4b6'; rr(c, 874, deckY + 36, Math.max(8, 364 * state.score / total), 18, 6); c.fill();
  text(c, state.message.length > 52 ? state.message.slice(0, 52) + '…' : state.message, 874, deckY + 72, 15, PAPER, 'left', 600);
  text(c, `NEXT CASE LEDGER: streak ×${streakMultiplier(state.streak)} carries over`, 874, deckY + 98, 17, GOLD, 'left', 700);

  // Census footer
  c.fillStyle = '#0f0b18'; c.fillRect(0, 678, W, 42);
  text(c, `6 CASES · ${TOTAL_LIES} LIES · 7 PER PICTURE · 3 HINTS · 1 FORGER`, 24, 699, 20, PAPER);
  text(c, 'click either painting · arrows+Enter · M mark · B bank · H hint · P pause · R restart', 1256, 699, 16, '#cbb8e8', 'right', 600);

  // Overlays
  if (state.phase === 'paused' || state.phase === 'caseWon' || state.phase === 'caseLost' || state.phase === 'finished') {
    c.fillStyle = 'rgba(15,11,24,0.82)'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#241c33'; rr(c, 340, 210, 600, 280, 16); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
    if (state.phase === 'paused') {
      text(c, 'PAUSED', 640, 290, 52, PAPER, 'center');
      text(c, 'Mara waits. Press P to keep hunting.', 640, 350, 24, '#cbb8e8', 'center', 600);
    } else if (state.phase === 'caseWon') {
      text(c, 'CASE CLOSED ✓', 640, 272, 48, '#7bf1a8', 'center');
      text(c, state.message, 640, 330, 21, PAPER, 'center', 600);
      text(c, `Score ${state.score} · Mara ${state.maraScore}`, 640, 372, 26, GOLD, 'center');
      text(c, 'Press N for the next painting', 640, 428, 24, PAPER, 'center');
    } else if (state.phase === 'caseLost') {
      text(c, "MARA KEEPS THIS ONE", 640, 272, 44, RED, 'center');
      text(c, `${remainCount(state)} lies were still hiding.`, 640, 330, 23, PAPER, 'center', 600);
      text(c, `Score ${state.score} · Mara ${state.maraScore}`, 640, 372, 26, GOLD, 'center');
      text(c, 'Press R to retry this case', 640, 428, 24, PAPER, 'center');
    } else {
      text(c, 'THE LANE IS YOURS 🏆', 640, 262, 46, GOLD, 'center');
      text(c, `Final score ${state.score} · Mara Vane ${state.maraScore}`, 640, 322, 27, PAPER, 'center');
      text(c, `Grade: ${gradeFor(state.score)}`, 640, 366, 30, '#7bf1a8', 'center');
      text(c, 'Press R to play all 6 cases again', 640, 428, 23, PAPER, 'center');
    }
  }
}
