// Boot for Fusion Forge: canvas setup, the requestAnimationFrame loop,
// the MENU / PLAY / FORGED / WON / LOST state machine, and keyboard + mouse input.
import { HEIGHT, OVERLAY_TIME, WIDTH } from './config.js';
import { Forge } from './forge.js';
import * as sound from './sound.js';
import * as ui from './ui.js';

const SCREEN = { MENU: 'MENU', PLAY: 'PLAY', FORGED: 'FORGED', WON: 'WON', LOST: 'LOST' };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let screen = SCREEN.MENU;
let forge = new Forge();
let paused = false;
let hoverTile = -1;
let hoverControls = { pause: false, mute: false };
let forgedElapsed = 0;
let lastResult = null;
let sparks = [];
let shake = 0;
let flash = 0;
let clock = 0;
let lastFrame = performance.now();

// ---------- canvas fit and coordinate mapping ----------

function fitCanvas() {
  const scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  canvas.style.width = `${Math.max(320, Math.round(WIDTH * scale))}px`;
  canvas.style.height = `${Math.max(180, Math.round(HEIGHT * scale))}px`;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * WIDTH) / rect.width,
    y: ((event.clientY - rect.top) * HEIGHT) / rect.height,
  };
}

// ---------- accessible status (the canvas itself cannot expose its text) ----------

function announce(message) {
  if (statusEl) statusEl.textContent = message;
}

function announcePuzzle() {
  const { a, b } = forge.entry;
  announce(
    `Fusion ${forge.puzzle + 1} of ${forge.total}: ${a.toUpperCase()} plus ${b.toUpperCase()}. `
    + `Fill ${forge.answer.length} letter slots.`,
  );
}

// ---------- screen flow ----------

function startGame() {
  forge = new Forge();
  screen = SCREEN.PLAY;
  paused = false;
  hoverTile = -1;
  hoverControls = { pause: false, mute: false };
  lastResult = null;
  forgedElapsed = 0;
  sparks = [];
  shake = 0;
  flash = 0;
  announcePuzzle();
}

function backToMenu() {
  screen = SCREEN.MENU;
  paused = false;
  hoverTile = -1;
  lastResult = null;
  sparks = [];
  announce('Fusion Forge. Press Enter to start.');
}

function handleResult(result) {
  if (!result) return;
  if (result.type === 'letter') {
    sound.playClick();
    return;
  }
  if (result.type === 'correct') {
    lastResult = result;
    screen = SCREEN.FORGED;
    forgedElapsed = 0;
    hoverTile = -1;
    shake = 0;
    sound.playCorrect();
    sparks.push(...ui.spawnSparks(WIDTH / 2, 338, 30));
    announce(`Forged! ${result.entry.word.toUpperCase()}. ${result.entry.def} +${result.points} points.`);
    return;
  }
  shake = 1;
  flash = 1;
  sound.playWrong();
  sparks.push(...ui.spawnSparks(WIDTH / 2, 338, 10, ['#ff6b4a', '#ff9a55'], 0.6));
  if (result.type === 'lost') {
    screen = SCREEN.LOST;
    announce(
      `The forge cooled at fusion ${forge.puzzle + 1}. Final score ${forge.score}. Press Enter to return.`,
    );
  } else if (result.reason === 'timeout') {
    announce(`The forge heat ran out. ${forge.lives} lives left.`);
  } else {
    announce(`Not this fusion. ${forge.lives} lives left.`);
  }
}

function finishForged() {
  if (lastResult && lastResult.finished) {
    screen = SCREEN.WON;
    sound.playWin();
    sparks.push(...ui.spawnSparks(WIDTH / 2, 300, 60, undefined, 1.35));
    announce(
      `Master wordsmith! All ${forge.total} fusions forged. Final score ${forge.score}. Press Enter to return.`,
    );
    return;
  }
  forge.next();
  screen = SCREEN.PLAY;
  hoverTile = -1;
  announcePuzzle();
}

// ---------- simulation ----------

function update(dt) {
  clock += dt;
  shake = Math.max(0, shake - dt * 2.4);
  flash = Math.max(0, flash - dt * 2.2);
  sparks = ui.stepSparks(sparks, dt);

  if (screen === SCREEN.PLAY && !paused) {
    const result = forge.tick(dt);
    if (result) handleResult(result);
  }
  if (screen === SCREEN.FORGED) {
    forgedElapsed += dt;
    if (forgedElapsed >= OVERLAY_TIME) finishForged();
  }
}

// ---------- rendering ----------

function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ui.drawBackground(ctx, clock);
  if (screen === SCREEN.MENU) {
    ui.drawMenu(ctx, clock, { muted: sound.isMuted() });
  } else if (screen === SCREEN.WON) {
    ui.drawWon(ctx, forge, clock);
  } else if (screen === SCREEN.LOST) {
    ui.drawLost(ctx, forge, clock);
  } else {
    ui.drawPlay(ctx, {
      forge,
      time: clock,
      hover: hoverTile,
      paused,
      muted: sound.isMuted(),
      controls: hoverControls,
      shake,
      flash,
      active: screen === SCREEN.PLAY && !paused,
    });
    if (screen === SCREEN.FORGED) ui.drawForged(ctx, lastResult, forgedElapsed, OVERLAY_TIME);
    if (paused && screen === SCREEN.PLAY) ui.drawPaused(ctx, clock);
  }
  ui.drawSparks(ctx, sparks);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------- input ----------

function tryLetter(letter) {
  if (screen !== SCREEN.PLAY || paused) return false;
  const result = forge.pickLetter(letter);
  if (!result) return false;
  handleResult(result);
  return true;
}

function onKeyDown(event) {
  sound.ensureAudio();
  const key = event.key;

  if (key === 'm' || key === 'M') {
    event.preventDefault();
    // M is both a letter and the mute key: type it when the pool can use it,
    // otherwise toggle sound. The speaker button in the HUD always mutes.
    if (!tryLetter('M')) sound.toggleMute();
    return;
  }
  if (key === 'p' || key === 'P') {
    event.preventDefault();
    if (screen === SCREEN.PLAY) {
      if (!tryLetter('P')) paused = !paused;
    }
    return;
  }
  if (key === 'Enter') {
    event.preventDefault();
    if (screen === SCREEN.MENU) startGame();
    else if (screen === SCREEN.WON || screen === SCREEN.LOST) backToMenu();
    return;
  }
  if (key === 'Backspace') {
    event.preventDefault();
    if (screen === SCREEN.PLAY && !paused && forge.undo()) sound.playClick();
    return;
  }
  if (key.length === 1 && /[a-z]/i.test(key)) {
    event.preventDefault();
    tryLetter(key.toUpperCase());
  }
}

function onPointerMove(event) {
  const { x, y } = canvasPoint(event);
  const control = screen === SCREEN.PLAY ? ui.hitControl(x, y) : null;
  hoverControls = { pause: control === 'pause', mute: control === 'mute' };
  hoverTile = screen === SCREEN.PLAY && !paused ? ui.hitPool(x, y, forge.pool.length) : -1;
  canvas.style.cursor = hoverTile >= 0 || control ? 'pointer' : 'default';
}

function onPointerDown(event) {
  sound.ensureAudio();
  const { x, y } = canvasPoint(event);
  if (screen === SCREEN.MENU) {
    startGame();
    return;
  }
  if (screen === SCREEN.WON || screen === SCREEN.LOST) {
    backToMenu();
    return;
  }
  if (screen !== SCREEN.PLAY) return;

  const control = ui.hitControl(x, y);
  if (control === 'mute') {
    sound.toggleMute();
    return;
  }
  if (control === 'pause') {
    paused = !paused;
    if (!paused) announcePuzzle();
    return;
  }
  if (paused) return;
  const tile = ui.hitPool(x, y, forge.pool.length);
  if (tile >= 0) handleResult(forge.pick(tile));
}

function onPointerLeave() {
  hoverTile = -1;
  hoverControls = { pause: false, mute: false };
  canvas.style.cursor = 'default';
}

// ---------- boot ----------

fitCanvas();
window.addEventListener('resize', fitCanvas);
window.addEventListener('keydown', onKeyDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointerleave', onPointerLeave);
announce('Fusion Forge. Press Enter to start.');
requestAnimationFrame(frame);
