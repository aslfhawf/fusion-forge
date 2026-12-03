// Pure game rules for Fusion Forge: shuffled puzzles, the letter pool, judging,
// scoring, combos and lives. No drawing or sound lives here.
import { DISTRACTOR_COUNT, MAX_COMBO, MAX_LIVES, PUZZLE_TIME } from './config.js';
import { WORDS } from './words.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function shuffle(values) {
  const out = values.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickDistractors(answer) {
  const unused = new Set(answer);
  const spare = ALPHABET.filter((letter) => !unused.has(letter));
  return shuffle(spare).slice(0, DISTRACTOR_COUNT);
}

export class Forge {
  constructor(words = WORDS) {
    this.words = words;
    this.reset();
  }

  reset() {
    this.order = shuffle(this.words.map((_, index) => index));
    this.puzzle = 0;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.combo = 0;
    this.bestCombo = 0;
    this.finished = false;
    this.loadPuzzle();
  }

  loadPuzzle() {
    const answer = this.entry.word.toUpperCase();
    this.pool = shuffle([...answer, ...pickDistractors(answer)]);
    this.slots = [];
    this.timeLeft = PUZZLE_TIME;
  }

  get entry() {
    return this.words[this.order[this.puzzle]];
  }

  get answer() {
    return this.entry.word.toUpperCase();
  }

  get total() {
    return this.words.length;
  }

  get cursor() {
    return this.slots.length;
  }

  isUsed(tile) {
    return this.slots.includes(tile);
  }

  pick(tile) {
    if (this.slots.length >= this.answer.length) return null;
    if (tile < 0 || tile >= this.pool.length || this.isUsed(tile)) return null;
    this.slots.push(tile);
    if (this.slots.length < this.answer.length) return { type: 'letter' };
    return this.judge();
  }

  pickLetter(letter) {
    const tile = this.pool.findIndex((ch, index) => ch === letter && !this.isUsed(index));
    return tile === -1 ? null : this.pick(tile);
  }

  undo() {
    if (this.slots.length === 0) return false;
    this.slots.pop();
    return true;
  }

  judge() {
    const guess = this.slots.map((tile) => this.pool[tile]).join('');
    return guess === this.answer ? this.reward() : this.penalise('wrong');
  }

  tick(dt) {
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    return this.timeLeft <= 0 ? this.penalise('timeout') : null;
  }

  reward() {
    const timeBonus = Math.round((this.timeLeft / PUZZLE_TIME) * 100);
    this.combo = Math.min(this.combo + 1, MAX_COMBO);
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const comboBonus = (this.combo - 1) * 25;
    const points = 100 + timeBonus + comboBonus;
    this.score += points;
    this.finished = this.puzzle === this.total - 1;
    return {
      type: 'correct',
      entry: this.entry,
      points,
      timeBonus,
      combo: this.combo,
      comboBonus,
      finished: this.finished,
    };
  }

  penalise(reason) {
    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    this.slots = [];
    this.timeLeft = PUZZLE_TIME;
    return { type: this.lives === 0 ? 'lost' : 'wrong', reason, lives: this.lives };
  }

  next() {
    if (this.finished) return false;
    this.puzzle += 1;
    this.loadPuzzle();
    return true;
  }
}
