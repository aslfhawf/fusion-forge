// All canvas drawing for Fusion Forge: forge backdrop, parchment cards, molten
// letter tiles, HUD, overlays, sparks and the menu / victory / defeat screens.
import {
  COLOR,
  HEIGHT,
  LAYOUT,
  MAX_LIVES,
  PUZZLE_TIME,
  WIDTH,
  monoFont,
  serifFont,
  uiFont,
} from './config.js';

export const PAUSE_RECT = { x: 1126, y: 22, w: 46, h: 44 };
export const MUTE_RECT = { x: 1184, y: 22, w: 46, h: 44 };
const SPARK_COLORS = ['#ffd08a', '#ff8a2b', '#ffb35c', '#ff6b2b'];

const EMBERS = Array.from({ length: 36 }, (_, index) => ({
  seed: index * 0.618,
  x: (index * 149.7) % WIDTH,
  speed: 10 + ((index * 37) % 29),
  drift: 10 + ((index * 53) % 34),
  size: 1 + (index % 3) * 0.8,
}));

// ---------- small helpers ----------

function roundedPath(ctx, x, y, w, h, radius = 0) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function label(ctx, text, x, y, options = {}) {
  const {
    font = uiFont(12, 700),
    color = COLOR.muted,
    align = 'left',
    base = 'alphabetic',
    spacing = 0,
  } = options;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (spacing) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDiamond(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.restore();
}

function drawRule(ctx, cx, y, width) {
  const gradient = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
  gradient.addColorStop(0, 'rgba(255, 138, 43, 0)');
  gradient.addColorStop(0.5, 'rgba(255, 170, 90, 0.6)');
  gradient.addColorStop(1, 'rgba(255, 138, 43, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - width / 2, y, width, 1.5);
  drawDiamond(ctx, cx, y + 0.75, 5, COLOR.emberHot);
}

function drawKicker(ctx, text, x, y, color = 'rgba(255, 190, 120, 0.7)') {
  label(ctx, text, x, y, { font: uiFont(11, 700), color, align: 'center', spacing: 3 });
}

function drawMetalTitle(ctx, text, x, y, size, stops = ['#fff3d8', '#ffc979', '#ff9138', '#cf4e0d']) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = serifFont(size, 800);
  const gradient = ctx.createLinearGradient(0, y - size * 0.62, 0, y + size * 0.38);
  stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color));
  ctx.shadowColor = 'rgba(255, 120, 24, 0.4)';
  ctx.shadowBlur = 38;
  ctx.fillStyle = gradient;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(56, 22, 4, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeText(text, x, y);
  ctx.restore();
}

function drawFlame(ctx, x, baseY, scale, lit) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  const gradient = ctx.createLinearGradient(0, -28, 0, 0);
  gradient.addColorStop(0, lit ? '#fff0c4' : 'rgba(255, 208, 138, 0.25)');
  gradient.addColorStop(0.55, lit ? COLOR.ember : 'rgba(255, 138, 43, 0.18)');
  gradient.addColorStop(1, lit ? COLOR.emberDeep : 'rgba(200, 74, 12, 0.12)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.bezierCurveTo(13, -14, 15, -3, 0, 0);
  ctx.bezierCurveTo(-15, -3, -13, -14, 0, -28);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = 'rgba(255, 240, 200, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(5, -8, 5, -3, 0, -1);
    ctx.bezierCurveTo(-5, -3, -5, -8, 0, -14);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- forge backdrop ----------

function drawEmbers(ctx, time) {
  const cycle = HEIGHT + 90;
  ctx.save();
  for (const ember of EMBERS) {
    const travel = (time * ember.speed + ember.seed * cycle) % cycle;
    const x = ember.x + Math.sin(time * 0.5 + ember.seed * 9) * ember.drift;
    const fade = Math.sin((travel / cycle) * Math.PI);
    ctx.globalAlpha = 0.12 + fade * 0.5;
    ctx.fillStyle = ember.size > 1.6 ? COLOR.emberHot : COLOR.ember;
    ctx.beginPath();
    ctx.arc(x, HEIGHT - travel + 60, ember.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, COLOR.bgTop);
  sky.addColorStop(0.62, '#110d0a');
  sky.addColorStop(1, COLOR.bgBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(WIDTH / 2, HEIGHT + 150, 60, WIDTH / 2, HEIGHT + 150, 760);
  glow.addColorStop(0, 'rgba(255, 122, 30, 0.26)');
  glow.addColorStop(0.4, 'rgba(226, 92, 18, 0.1)');
  glow.addColorStop(1, 'rgba(226, 92, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawEmbers(ctx, time);

  const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 280, WIDTH / 2, HEIGHT / 2, 800);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

// ---------- shared props ----------

function drawAnvil(ctx, cx, cy, scale, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const halo = ctx.createRadialGradient(0, 6, 4, 0, 6, 96);
  halo.addColorStop(0, 'rgba(255, 128, 34, 0.32)');
  halo.addColorStop(1, 'rgba(255, 128, 34, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 6, 96, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createLinearGradient(0, -38, 0, 48);
  body.addColorStop(0, '#4a372a');
  body.addColorStop(0.5, '#2b201a');
  body.addColorStop(1, '#16110d');
  ctx.fillStyle = body;
  ctx.strokeStyle = 'rgba(255, 146, 55, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-116, -18);
  ctx.quadraticCurveTo(-98, -34, -72, -34);
  ctx.lineTo(66, -34);
  ctx.quadraticCurveTo(84, -34, 92, -20);
  ctx.lineTo(68, -12);
  ctx.lineTo(52, -12);
  ctx.lineTo(42, 2);
  ctx.lineTo(28, 6);
  ctx.lineTo(38, 26);
  ctx.lineTo(72, 38);
  ctx.quadraticCurveTo(82, 42, 72, 46);
  ctx.lineTo(-72, 46);
  ctx.quadraticCurveTo(-82, 42, -72, 38);
  ctx.lineTo(-38, 26);
  ctx.lineTo(-30, 6);
  ctx.lineTo(-42, 2);
  ctx.lineTo(-52, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 204, 132, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-70, -31);
  ctx.lineTo(64, -31);
  ctx.stroke();

  for (let i = 0; i < 3; i += 1) {
    const phase = (time * 0.45 + i / 3) % 1;
    ctx.globalAlpha = (1 - phase) * 0.8;
    ctx.fillStyle = COLOR.emberHot;
    ctx.beginPath();
    ctx.arc(-42 + i * 42 + Math.sin(time + i) * 5, -34 - phase * 36, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWordCard(ctx, { x, y, w, h, word, caption, tilt = 0, fused = false, fontSize = 46 }) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  const left = -w / 2;
  const top = -h / 2;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  roundedPath(ctx, left, top, w, h, 12);
  const paper = ctx.createLinearGradient(0, top, 0, top + h);
  if (fused) {
    paper.addColorStop(0, '#3e2b1b');
    paper.addColorStop(1, '#24170f');
  } else {
    paper.addColorStop(0, '#f8ecd2');
    paper.addColorStop(0.55, '#f1e0bd');
    paper.addColorStop(1, '#e1c79d');
  }
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = fused ? 'rgba(255, 166, 82, 0.85)' : 'rgba(122, 91, 52, 0.9)';
  ctx.stroke();

  roundedPath(ctx, left + 8, top + 8, w - 16, h - 16, 7);
  ctx.lineWidth = 1;
  ctx.strokeStyle = fused ? 'rgba(255, 166, 82, 0.25)' : 'rgba(122, 91, 52, 0.3)';
  ctx.setLineDash([3, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  roundedPath(ctx, left, top, w, h, 12);
  ctx.clip();
  ctx.strokeStyle = fused ? 'rgba(255, 166, 82, 0.05)' : 'rgba(122, 91, 52, 0.07)';
  ctx.lineWidth = 1;
  for (let lineY = top + 18; lineY < top + h; lineY += 18) {
    ctx.beginPath();
    ctx.moveTo(left, lineY);
    ctx.lineTo(left + w, lineY);
    ctx.stroke();
  }
  ctx.restore();

  ctx.font = uiFont(h < 100 ? 8 : 10, 700);
  ctx.fillStyle = fused ? 'rgba(255, 190, 120, 0.8)' : COLOR.inkSoft;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${h < 100 ? 1.5 : 2}px`;
  ctx.fillText(caption, left + 22, top + Math.min(28, h * 0.26));
  ctx.letterSpacing = '0px';

  const upper = word.toUpperCase();
  const maxWidth = w - 56;
  let size = fontSize;
  ctx.font = serifFont(size, 700);
  while (size > 16 && ctx.measureText(upper).width > maxWidth) {
    size -= 2;
    ctx.font = serifFont(size, 700);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (fused) {
    const ink = ctx.createLinearGradient(0, top + h * 0.4, 0, top + h * 0.75);
    ink.addColorStop(0, '#fff0cc');
    ink.addColorStop(1, '#ffa94a');
    ctx.fillStyle = ink;
    ctx.shadowColor = 'rgba(255, 140, 50, 0.5)';
    ctx.shadowBlur = 14;
  } else {
    ctx.fillStyle = COLOR.ink;
  }
  ctx.fillText(upper, 0, top + h * 0.63);
  ctx.restore();
}

function drawPlusBadge(ctx, cx, cy, radius) {
  ctx.save();
  ctx.shadowColor = 'rgba(255, 130, 30, 0.45)';
  ctx.shadowBlur = 24;
  const fill = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy, radius);
  fill.addColorStop(0, '#3d2818');
  fill.addColorStop(1, '#1c120c');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 160, 70, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLOR.emberHot;
  ctx.font = serifFont(radius * 1.05, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', cx, cy + 2);
  ctx.restore();
}

function drawEnterPrompt(ctx, time, text, y) {
  const blink = 0.55 + 0.45 * Math.sin(time * 3.2);
  ctx.save();
  ctx.globalAlpha = blink;
  label(ctx, text, WIDTH / 2, y, {
    font: uiFont(15, 700),
    color: COLOR.parchment,
    align: 'center',
    base: 'middle',
    spacing: 3,
  });
  const width = ctx.measureText(text).width;
  drawDiamond(ctx, WIDTH / 2 - width / 2 - 30, y, 5, COLOR.ember);
  drawDiamond(ctx, WIDTH / 2 + width / 2 + 30, y, 5, COLOR.ember);
  ctx.restore();
}

// ---------- menu ----------

function drawStartPrompt(ctx, time) {
  const blink = 0.55 + 0.45 * Math.sin(time * 3.2);
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.textBaseline = 'middle';
  ctx.font = uiFont(16, 700);
  ctx.letterSpacing = '2px';
  const before = 'PRESS ';
  const after = ' TO START';
  const beforeWidth = ctx.measureText(before).width;
  const afterWidth = ctx.measureText(after).width;
  const keyWidth = 62;
  const gap = 12;
  let x = WIDTH / 2 - (beforeWidth + afterWidth + keyWidth + gap * 2) / 2;
  ctx.fillStyle = COLOR.parchment;
  ctx.textAlign = 'left';
  ctx.fillText(before, x, 612);

  x += beforeWidth + gap;
  roundedPath(ctx, x, 594, keyWidth, 36, 7);
  ctx.fillStyle = 'rgba(45, 34, 26, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 170, 90, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = uiFont(12, 700);
  ctx.fillStyle = COLOR.emberHot;
  ctx.textAlign = 'center';
  ctx.fillText('ENTER', x + keyWidth / 2, 612);

  x += keyWidth + gap;
  ctx.font = uiFont(16, 700);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOR.parchment;
  ctx.fillText(after, x, 612);
  ctx.restore();
}

export function drawMenu(ctx, time, { muted }) {
  drawAnvil(ctx, WIDTH / 2, 78, 0.72, time);
  drawKicker(ctx, 'A WORD FORGING GAME', WIDTH / 2, 142);
  drawMetalTitle(ctx, 'FUSION FORGE', WIDTH / 2, 212, 92);
  label(ctx, 'Two words enter. One word leaves.', WIDTH / 2, 274, {
    font: serifFont(25, 400, true),
    color: COLOR.parchment,
    align: 'center',
  });
  drawRule(ctx, WIDTH / 2, 304, 420);

  const cardY = 340;
  drawWordCard(ctx, { x: 317, y: cardY, w: 216, h: 84, word: 'breakfast', caption: 'SOURCE', tilt: -0.012, fontSize: 28 });
  drawPlusBadge(ctx, 559, cardY + 42, 22);
  drawWordCard(ctx, { x: 585, y: cardY, w: 150, h: 84, word: 'lunch', caption: 'SOURCE', tilt: 0.012, fontSize: 28 });
  label(ctx, '=', 761, cardY + 42, { font: serifFont(36, 700), color: COLOR.ember, align: 'center', base: 'middle' });
  drawWordCard(ctx, { x: 787, y: cardY, w: 176, h: 84, word: 'brunch', caption: 'FUSION', tilt: 0.02, fused: true, fontSize: 30 });

  label(ctx, 'TYPE LETTERS OR CLICK THE TILES', WIDTH / 2, 488, {
    font: uiFont(13, 700), color: COLOR.muted, align: 'center', spacing: 2.5,
  });
  label(ctx, 'BACKSPACE UNDO   ·   P PAUSE   ·   M MUTE', WIDTH / 2, 518, {
    font: uiFont(13, 600), color: COLOR.muted, align: 'center', spacing: 2,
  });
  label(ctx, '3 LIVES   ·   25 SECONDS PER FUSION   ·   35 FUSIONS', WIDTH / 2, 548, {
    font: uiFont(12, 600), color: 'rgba(165, 140, 118, 0.75)', align: 'center', spacing: 2,
  });

  drawStartPrompt(ctx, time);
  label(ctx, `SOUND ${muted ? 'OFF' : 'ON'}   ·   M TOGGLES`, WIDTH / 2, 680, {
    font: uiFont(11, 600), color: 'rgba(165, 140, 118, 0.6)', align: 'center', spacing: 2,
  });
}

// ---------- play screen ----------

function drawSourceCards(ctx, forge) {
  const y = LAYOUT.cardY;
  drawWordCard(ctx, {
    x: WIDTH / 2 - 70 - LAYOUT.cardW, y, w: LAYOUT.cardW, h: LAYOUT.cardH,
    word: forge.entry.a, caption: 'SOURCE WORD', tilt: -0.012, fontSize: 46,
  });
  drawWordCard(ctx, {
    x: WIDTH / 2 + 70, y, w: LAYOUT.cardW, h: LAYOUT.cardH,
    word: forge.entry.b, caption: 'SOURCE WORD', tilt: 0.012, fontSize: 46,
  });
  drawPlusBadge(ctx, WIDTH / 2, y + LAYOUT.cardH / 2, 34);
}

export function slotRects(count) {
  const gap = 10;
  const width = Math.min(80, (980 - (count - 1) * gap) / count);
  const total = count * width + (count - 1) * gap;
  const start = (WIDTH - total) / 2;
  return Array.from({ length: count }, (_, index) => ({
    x: start + index * (width + gap),
    y: LAYOUT.slotY,
    w: width,
    h: LAYOUT.slotH,
  }));
}

function drawSlots(ctx, forge, time, active) {
  const rects = slotRects(forge.answer.length);
  label(ctx, 'ASSEMBLE THE FUSION', WIDTH / 2, LAYOUT.slotY - 14, {
    font: uiFont(11, 700), color: 'rgba(255, 194, 120, 0.55)', align: 'center', spacing: 3,
  });
  rects.forEach((rect, index) => {
    const filled = index < forge.slots.length;
    const letter = filled ? forge.pool[forge.slots[index]] : '';
    roundedPath(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    const fill = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
    fill.addColorStop(0, filled ? 'rgba(74, 46, 26, 0.95)' : 'rgba(32, 25, 20, 0.92)');
    fill.addColorStop(1, filled ? 'rgba(38, 25, 17, 0.95)' : 'rgba(20, 16, 13, 0.92)');
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = filled ? 'rgba(255, 164, 78, 0.85)' : 'rgba(255, 138, 43, 0.22)';
    ctx.stroke();

    if (filled) {
      ctx.save();
      ctx.font = serifFont(38, 700);
      const ink = ctx.createLinearGradient(0, rect.y + 22, 0, rect.y + 62);
      ink.addColorStop(0, '#fff0cc');
      ink.addColorStop(1, '#ffa94a');
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255, 140, 40, 0.55)';
      ctx.shadowBlur = 14;
      ctx.fillText(letter, rect.x + rect.w / 2, rect.y + rect.h * 0.55);
      ctx.restore();
    } else {
      const isCursor = active && index === forge.slots.length;
      const alpha = isCursor ? 0.4 + 0.3 * (0.5 + 0.5 * Math.sin(time * 5)) : 0.22;
      ctx.strokeStyle = `rgba(243, 226, 192, ${alpha})`;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      const half = rect.w * 0.2;
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w / 2 - half, rect.y + rect.h * 0.66);
      ctx.lineTo(rect.x + rect.w / 2 + half, rect.y + rect.h * 0.66);
      ctx.stroke();
    }
  });
}

function drawTimer(ctx, forge, time) {
  const x = 250;
  const w = 780;
  const y = LAYOUT.timerY;
  const h = 12;
  const ratio = Math.max(0, Math.min(1, forge.timeLeft / PUZZLE_TIME));
  const low = forge.timeLeft <= 5;
  label(ctx, 'FORGE HEAT', x, y - 12, {
    font: uiFont(11, 700), color: low ? COLOR.red : COLOR.muted, spacing: 2,
  });
  label(ctx, `${Math.ceil(forge.timeLeft)}s`, x + w, y - 12, {
    font: monoFont(13, 700), color: low ? COLOR.red : COLOR.emberHot, align: 'right',
  });
  roundedPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fill();
  ctx.lineWidth = low ? 1.5 : 1;
  ctx.strokeStyle = low
    ? `rgba(255, 70, 50, ${0.5 + 0.4 * Math.sin(time * 10)})`
    : 'rgba(255, 138, 43, 0.22)';
  ctx.stroke();
  if (ratio > 0) {
    const fillWidth = Math.max(h, w * ratio);
    const fill = ctx.createLinearGradient(x, 0, x + w, 0);
    if (low) {
      fill.addColorStop(0, '#b51f12');
      fill.addColorStop(1, COLOR.red);
    } else {
      fill.addColorStop(0, COLOR.emberDeep);
      fill.addColorStop(0.55, COLOR.ember);
      fill.addColorStop(1, COLOR.emberHot);
    }
    ctx.save();
    if (low) {
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 10);
      ctx.shadowColor = COLOR.red;
      ctx.shadowBlur = 16 + 8 * Math.sin(time * 10);
    }
    roundedPath(ctx, x, y, fillWidth, h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }
}

export function poolRects(count) {
  const { poolTileW: w, poolTileH: h, poolGap: gap, poolY: y } = LAYOUT;
  const total = count * w + (count - 1) * gap;
  const start = (WIDTH - total) / 2;
  return Array.from({ length: count }, (_, index) => ({
    x: start + index * (w + gap),
    y,
    w,
    h,
  }));
}

export function hitPool(x, y, count) {
  return poolRects(count).findIndex(
    (rect) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y - 4 && y <= rect.y + rect.h,
  );
}

function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function hitControl(x, y) {
  if (inRect(x, y, PAUSE_RECT)) return 'pause';
  if (inRect(x, y, MUTE_RECT)) return 'mute';
  return null;
}

function drawPool(ctx, forge, hover) {
  const rects = poolRects(forge.pool.length);
  label(ctx, 'LETTER POOL', WIDTH / 2, LAYOUT.poolY - 16, {
    font: uiFont(11, 700), color: 'rgba(255, 194, 120, 0.55)', align: 'center', spacing: 3,
  });
  rects.forEach((rect, index) => {
    const used = forge.slots.includes(index);
    const isHover = index === hover && !used;
    const lift = isHover ? -4 : 0;
    const x = rect.x;
    const y = rect.y + lift;
    if (used) {
      roundedPath(ctx, x, y, rect.w, rect.h, 8);
      ctx.fillStyle = 'rgba(18, 14, 11, 0.62)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.stroke();
      return;
    }
    ctx.save();
    if (isHover) {
      ctx.shadowColor = 'rgba(255, 150, 60, 0.4)';
      ctx.shadowBlur = 18;
    }
    roundedPath(ctx, x, y, rect.w, rect.h, 8);
    const tile = ctx.createLinearGradient(0, y, 0, y + rect.h);
    tile.addColorStop(0, isHover ? '#4a382c' : '#33271f');
    tile.addColorStop(1, '#1b1410');
    ctx.fillStyle = tile;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isHover ? 'rgba(255, 190, 120, 0.9)' : 'rgba(255, 145, 55, 0.35)';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 220, 170, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 4);
    ctx.lineTo(x + rect.w - 8, y + 4);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = serifFont(34, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ink = ctx.createLinearGradient(0, y + 20, 0, y + 66);
    ink.addColorStop(0, '#fff2d4');
    ink.addColorStop(1, '#e8c18a');
    ctx.fillStyle = ink;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillText(forge.pool[index], x + rect.w / 2, y + rect.h / 2 + 1);
    ctx.restore();
  });
}

function drawControlButton(ctx, rect, icon, active, hovered) {
  roundedPath(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fillStyle = hovered ? 'rgba(255, 138, 43, 0.14)' : 'rgba(255, 255, 255, 0.04)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = active ? 'rgba(255, 170, 90, 0.6)' : 'rgba(255, 255, 255, 0.08)';
  ctx.stroke();
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  ctx.save();
  const color = active ? COLOR.emberHot : hovered ? COLOR.cream : COLOR.muted;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  if (icon === 'pause') {
    if (active) {
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 8);
      ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx - 6, cy + 8);
      ctx.closePath();
      ctx.fill();
    } else {
      roundedPath(ctx, cx - 8, cy - 8, 5, 16, 2);
      ctx.fill();
      roundedPath(ctx, cx + 3, cy - 8, 5, 16, 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 4);
    ctx.lineTo(cx - 5, cy - 4);
    ctx.lineTo(cx + 1, cy - 10);
    ctx.lineTo(cx + 1, cy + 10);
    ctx.lineTo(cx - 5, cy + 4);
    ctx.lineTo(cx - 10, cy + 4);
    ctx.closePath();
    ctx.fill();
    if (active) {
      ctx.strokeStyle = COLOR.red;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy + 8);
      ctx.lineTo(cx + 12, cy - 8);
      ctx.stroke();
    } else {
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx + 3, cy, 6, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 3, cy, 11, -0.9, 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, forge, { paused, muted, controls }) {
  const strip = ctx.createLinearGradient(0, 0, 0, LAYOUT.hudHeight);
  strip.addColorStop(0, 'rgba(9, 7, 6, 0.95)');
  strip.addColorStop(1, 'rgba(9, 7, 6, 0.55)');
  ctx.fillStyle = strip;
  ctx.fillRect(0, 0, WIDTH, LAYOUT.hudHeight);
  const line = ctx.createLinearGradient(120, 0, WIDTH - 120, 0);
  line.addColorStop(0, 'rgba(255, 138, 43, 0)');
  line.addColorStop(0.5, 'rgba(255, 138, 43, 0.5)');
  line.addColorStop(1, 'rgba(255, 138, 43, 0)');
  ctx.fillStyle = line;
  ctx.fillRect(0, LAYOUT.hudHeight - 1, WIDTH, 1.5);

  label(ctx, 'FORGED', 48, 28, { font: uiFont(10, 700), color: COLOR.muted, spacing: 2.5 });
  const scoreText = forge.score.toLocaleString('en-US');
  ctx.save();
  ctx.font = monoFont(30, 700);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(24, 13, 6, 0.9)';
  ctx.strokeText(scoreText, 48, 66);
  ctx.fillStyle = COLOR.cream;
  ctx.fillText(scoreText, 48, 66);
  ctx.restore();

  label(ctx, 'LIVES', 326, 28, { font: uiFont(10, 700), color: COLOR.muted, spacing: 2.5 });
  for (let index = 0; index < MAX_LIVES; index += 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(336 + index * 26, 56, 7.5, 0, Math.PI * 2);
    if (index < forge.lives) {
      const dot = ctx.createRadialGradient(334 + index * 26, 53, 1, 336 + index * 26, 56, 9);
      dot.addColorStop(0, '#fff0c0');
      dot.addColorStop(0.5, COLOR.ember);
      dot.addColorStop(1, COLOR.emberDeep);
      ctx.fillStyle = dot;
      ctx.shadowColor = 'rgba(255, 140, 40, 0.6)';
      ctx.shadowBlur = 12;
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    }
    ctx.fill();
    ctx.restore();
  }

  label(ctx, 'COMBO', 560, 28, { font: uiFont(10, 700), color: COLOR.muted, spacing: 2.5 });
  drawFlame(ctx, 570, 64, 0.9, forge.combo >= 2);
  label(ctx, `x${Math.max(1, forge.combo)}`, 590, 66, {
    font: monoFont(28, 700),
    color: forge.combo >= 2 ? COLOR.emberHot : COLOR.cream,
  });

  label(ctx, 'FUSION', 1000, 28, { font: uiFont(10, 700), color: COLOR.muted, spacing: 2.5 });
  label(ctx, `${forge.puzzle + 1} / ${forge.total}`, 1000, 64, { font: monoFont(20, 700), color: COLOR.cream });

  drawControlButton(ctx, PAUSE_RECT, 'pause', paused, controls.pause);
  drawControlButton(ctx, MUTE_RECT, 'mute', muted, controls.mute);
}

function drawHint(ctx) {
  label(
    ctx,
    'TYPE OR CLICK LETTERS   ·   BACKSPACE UNDO   ·   P PAUSE   ·   M MUTE',
    WIDTH / 2,
    654,
    { font: uiFont(12, 600), color: 'rgba(165, 140, 118, 0.8)', align: 'center', spacing: 2 },
  );
}

export function drawPlay(ctx, { forge, time, hover, paused, muted, controls, shake, flash, active }) {
  ctx.save();
  if (shake > 0) ctx.translate(Math.sin(time * 91) * 9 * shake, Math.cos(time * 73) * 4 * shake);
  drawSourceCards(ctx, forge);
  drawSlots(ctx, forge, time, active);
  drawTimer(ctx, forge, time);
  drawPool(ctx, forge, hover);
  ctx.restore();

  drawHud(ctx, forge, { paused, muted, controls });
  drawHint(ctx);

  if (flash > 0) {
    ctx.fillStyle = `rgba(206, 44, 26, ${flash * 0.26})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  drawFooterHint(ctx);
}

// ---------- overlays and end screens ----------

function drawStamp(ctx, x, y, progress) {
  ctx.save();
  ctx.globalAlpha = progress;
  ctx.translate(x, y);
  ctx.rotate(-0.13);
  const scale = 1.14 - 0.14 * progress;
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(95, 224, 138, 0.5)';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = COLOR.green;
  ctx.lineWidth = 3;
  roundedPath(ctx, -86, -30, 172, 60, 8);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1;
  roundedPath(ctx, -78, -22, 156, 44, 5);
  ctx.stroke();
  ctx.font = uiFont(28, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOR.green;
  ctx.letterSpacing = '2px';
  ctx.fillText('FORGED!', 0, 1);
  ctx.restore();
}

export function drawForged(ctx, result, elapsed, duration) {
  if (!result) return;
  const appear = Math.min(1, elapsed / 0.18);
  const ease = 1 - Math.pow(1 - appear, 3);
  const cx = WIDTH / 2;
  const cy = 360;
  const w = 900;
  const h = 340;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const word = result.entry.word.toUpperCase();

  ctx.save();
  ctx.fillStyle = `rgba(7, 6, 5, ${0.58 * appear})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.globalAlpha = appear;
  const scale = 0.92 + 0.08 * ease;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 540);
  glow.addColorStop(0, 'rgba(255, 140, 50, 0.2)');
  glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 170, y - 130, w + 340, h + 260);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundedPath(ctx, x, y, w, h, 18);
  const plate = ctx.createLinearGradient(0, y, 0, y + h);
  plate.addColorStop(0, '#261d17');
  plate.addColorStop(1, '#120d0a');
  ctx.fillStyle = plate;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 166, 82, 0.7)';
  ctx.stroke();
  roundedPath(ctx, x + 7, y + 7, w - 14, h - 14, 13);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 166, 82, 0.18)';
  ctx.stroke();
  [[x + 24, y + 24], [x + w - 24, y + 24], [x + 24, y + h - 24], [x + w - 24, y + h - 24]].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 180, 100, 0.45)';
    ctx.fill();
  });

  label(ctx, `${result.entry.a.toUpperCase()}  +  ${result.entry.b.toUpperCase()}`, cx, y + 52, {
    font: uiFont(12, 700), color: 'rgba(255, 190, 120, 0.6)', align: 'center', spacing: 3,
  });

  drawMetalTitle(ctx, word, cx, y + 118, 62);

  ctx.save();
  ctx.font = serifFont(62, 800);
  const underline = Math.min(460, ctx.measureText(word).width * 0.62);
  const rule = ctx.createLinearGradient(cx - underline / 2, 0, cx + underline / 2, 0);
  rule.addColorStop(0, 'rgba(255, 166, 82, 0)');
  rule.addColorStop(0.5, 'rgba(255, 196, 120, 0.8)');
  rule.addColorStop(1, 'rgba(255, 166, 82, 0)');
  ctx.strokeStyle = rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - underline / 2, y + 152);
  ctx.lineTo(cx + underline / 2, y + 152);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = serifFont(20, 400, true);
  ctx.fillStyle = 'rgba(243, 226, 192, 0.88)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  wrapLines(ctx, result.entry.def, 720).slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, cx, y + 188 + index * 29);
  });
  ctx.restore();

  const comboNote = result.combo > 1
    ? `COMBO x${result.combo} (+${result.comboBonus})`
    : 'COMBO x1';
  label(ctx, `+${result.points} FORGED   ·   TIME +${result.timeBonus}   ·   ${comboNote}`, cx, y + h - 46, {
    font: monoFont(14, 700), color: COLOR.emberHot, align: 'center',
  });

  const remain = Math.max(0, 1 - elapsed / duration);
  roundedPath(ctx, x + 40, y + h - 24, w - 80, 4, 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fill();
  roundedPath(ctx, x + 40, y + h - 24, (w - 80) * remain, 4, 2);
  ctx.fillStyle = 'rgba(255, 166, 82, 0.65)';
  ctx.fill();

  const stamp = Math.max(0, Math.min(1, (elapsed - 0.25) / 0.16));
  if (stamp > 0) drawStamp(ctx, x + w - 80, y + 56, stamp);
  ctx.restore();
}

export function drawPaused(ctx, time) {
  ctx.fillStyle = 'rgba(6, 5, 4, 0.72)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawMetalTitle(ctx, 'PAUSED', WIDTH / 2, 328, 64);
  drawKicker(ctx, 'THE FORGE HOLDS ITS BREATH', WIDTH / 2, 382);
  drawEnterPrompt(ctx, time, 'PRESS P TO RESUME', 500);
}

export function drawWon(ctx, forge, time) {
  const glow = ctx.createRadialGradient(WIDTH / 2, 340, 40, WIDTH / 2, 340, 640);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.18)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawAnvil(ctx, WIDTH / 2, 102, 0.68, time);
  drawKicker(ctx, `ALL ${forge.total} FUSIONS FORGED`, WIDTH / 2, 172);
  drawMetalTitle(ctx, 'MASTER WORDSMITH', WIDTH / 2, 248, 64);
  drawRule(ctx, WIDTH / 2, 294, 480);

  drawKicker(ctx, 'FINAL FORGED SCORE', WIDTH / 2, 356, COLOR.muted);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(72, 700);
  const score = ctx.createLinearGradient(0, 388, 0, 460);
  score.addColorStop(0, '#ffe8bd');
  score.addColorStop(0.5, '#ffc46b');
  score.addColorStop(1, '#ff8a2b');
  ctx.fillStyle = score;
  ctx.shadowColor = 'rgba(255, 140, 40, 0.4)';
  ctx.shadowBlur = 30;
  ctx.fillText(forge.score.toLocaleString('en-US'), WIDTH / 2, 424);
  ctx.restore();

  label(
    ctx,
    `BEST COMBO x${forge.bestCombo}   ·   ${forge.lives} ${forge.lives === 1 ? 'LIFE' : 'LIVES'} REMAINING`,
    WIDTH / 2,
    486,
    { font: uiFont(13, 700), color: COLOR.muted, align: 'center', spacing: 2 },
  );
  drawEnterPrompt(ctx, time, 'PRESS ENTER TO RETURN', 600);
}

export function drawLost(ctx, forge, time) {
  const glow = ctx.createRadialGradient(WIDTH / 2, 340, 40, WIDTH / 2, 340, 640);
  glow.addColorStop(0, 'rgba(200, 50, 20, 0.16)');
  glow.addColorStop(1, 'rgba(200, 50, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawKicker(ctx, `THE EMBERS DIED AT FUSION ${forge.puzzle + 1} OF ${forge.total}`, WIDTH / 2, 218, 'rgba(255, 150, 110, 0.65)');
  drawMetalTitle(ctx, 'FORGE COOLED', WIDTH / 2, 296, 72, ['#ffd9b8', '#ff9a63', '#e44322', '#8f1c0b']);
  drawRule(ctx, WIDTH / 2, 344, 460);

  drawKicker(ctx, 'FINAL FORGED SCORE', WIDTH / 2, 406, COLOR.muted);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(72, 700);
  const score = ctx.createLinearGradient(0, 438, 0, 510);
  score.addColorStop(0, '#ffe8bd');
  score.addColorStop(0.5, '#ffb46b');
  score.addColorStop(1, '#c84a0c');
  ctx.fillStyle = score;
  ctx.shadowColor = 'rgba(255, 110, 40, 0.35)';
  ctx.shadowBlur = 26;
  ctx.fillText(forge.score.toLocaleString('en-US'), WIDTH / 2, 474);
  ctx.restore();

  label(
    ctx,
    `${forge.puzzle} / ${forge.total} FUSIONS FORGED   ·   BEST COMBO x${forge.bestCombo}`,
    WIDTH / 2,
    532,
    { font: uiFont(13, 700), color: COLOR.muted, align: 'center', spacing: 2 },
  );
  drawEnterPrompt(ctx, time, 'PRESS ENTER TO RETURN', 620);
}

// ---------- sparks ----------

export function spawnSparks(x, y, count, palette = SPARK_COLORS, power = 1) {
  return Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = (70 + Math.random() * 240) * power;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      size: 1.5 + Math.random() * 2.6,
      life: 0.5 + Math.random() * 0.8,
      age: 0,
      color: palette[Math.floor(Math.random() * palette.length)],
    };
  });
}

export function stepSparks(sparks, dt) {
  for (const spark of sparks) {
    spark.age += dt;
    spark.vy += 480 * dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.985;
  }
  return sparks.filter((spark) => spark.age < spark.life);
}

export function drawSparks(ctx, sparks) {
  ctx.save();
  for (const spark of sparks) {
    const fade = 1 - spark.age / spark.life;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size * (0.6 + fade * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFooterHint(ctx) {
  label(ctx, 'BACKSPACE to undo  ·  M mute  ·  P pause', WIDTH / 2, 692, {
    font: uiFont(11, 600),
    color: 'rgba(165, 140, 118, 0.5)',
    align: 'center',
    spacing: 1.5,
  });
}
