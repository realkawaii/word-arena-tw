import { describe, expect, it } from 'vitest';
import { createBattle, mathConfig } from '../src/core/engine';
import { mulberry32 } from '../src/core/rng';
import { DEFAULT_CONFIG, type BattleConfig, type BattleEvent, type WordEntry } from '../src/core/types';

const WORDS: WordEntry[] = [
  { en: 'cat', zh: '貓' },
  { en: 'dog', zh: '狗' },
  { en: 'bird', zh: '鳥' },
  { en: 'fish', zh: '魚' },
  { en: 'horse', zh: '馬' },
  { en: 'sheep', zh: '羊' },
  { en: 'cow', zh: '牛' },
  { en: 'pig', zh: '豬' },
];

function cfg(patch: Partial<BattleConfig> = {}): BattleConfig {
  return {
    maxHp: 1500, // 測試固定 1500，不跟隨預設值變化
    timePerQuestion: DEFAULT_CONFIG.timePerQuestion,
    damageLadder: (patch.damageLadder || DEFAULT_CONFIG.damageLadder).slice(),
    wrongHeal: DEFAULT_CONFIG.wrongHeal,
    superCharge: DEFAULT_CONFIG.superCharge,
    superDamage: DEFAULT_CONFIG.superDamage,
    shields: DEFAULT_CONFIG.shields,
    feedbackMs: DEFAULT_CONFIG.feedbackMs,
    mode: DEFAULT_CONFIG.mode,
    questionLimit: DEFAULT_CONFIG.questionLimit,
    ...patch,
  };
}

function battle(patch: Partial<BattleConfig> = {}, seed = 1) {
  return createBattle(WORDS, cfg(patch), mulberry32(seed));
}

function correct(engine: ReturnType<typeof createBattle>, player: 'p1' | 'p2', now: number) {
  const q = engine.state.players[player].question;
  if (!q) throw new Error('no question');
  return engine.answer(player, q.answerIndex, now);
}

function wrong(engine: ReturnType<typeof createBattle>, player: 'p1' | 'p2', now: number) {
  const q = engine.state.players[player].question;
  if (!q) throw new Error('no question');
  const i = (q.answerIndex + 1) % 4;
  return engine.answer(player, i, now);
}

function typesOf(events: BattleEvent[]): string[] {
  return events.map((e) => e.type);
}

describe('createBattle engine', () => {
  it('starts with two questions and ignores a second start', () => {
    const e = battle({ timePerQuestion: 0 });
    const ev = e.start(100);
    expect(typesOf(ev)).toEqual(['start', 'question', 'question']);
    expect(e.state.status).toBe('fighting');
    expect(e.state.players.p1.hp).toBe(1500);
    expect(e.state.players.p1.shields).toBe(1);
    expect(e.state.players.p1.question!.word.en).not.toBe(e.state.players.p2.question!.word.en);
    expect(e.start(200)).toEqual([]);
  });

  it('scales correct damage 100 / 150 / 220', () => {
    const e = battle({ timePerQuestion: 0, feedbackMs: 10, shields: 0 });
    e.start(0);
    expect(typesOf(correct(e, 'p1', 0))).toContain('attack');
    expect(e.state.players.p2.hp).toBe(1400);
    expect(e.state.players.p1.combo).toBe(1);
    e.update(10);
    correct(e, 'p1', 10);
    expect(e.state.players.p2.hp).toBe(1250);
    expect(e.state.players.p1.combo).toBe(2);
    e.update(20);
    const ev = correct(e, 'p1', 20);
    expect(e.state.players.p2.hp).toBe(1030);
    expect(e.state.players.p1.combo).toBe(3);
    const attack = ev.find((x) => x.type === 'attack') as Extract<BattleEvent, { type: 'attack' }>;
    expect(attack.damage).toBe(220);
    expect(attack.tier).toBe(3);
  });

  it('resets combo on wrong, heals opponent, and does not exceed max hp', () => {
    const e = battle({ timePerQuestion: 0, feedbackMs: 10, shields: 0, wrongHeal: 100 });
    e.start(0);
    correct(e, 'p1', 0);
    expect(e.state.players.p2.hp).toBe(1400);
    e.update(10);
    const ev = wrong(e, 'p1', 10);
    expect(e.state.players.p1.combo).toBe(0);
    expect(e.state.players.p1.wrong).toBe(1);
    expect(e.state.players.p1.charge).toBe(1);
    expect(e.state.players.p2.hp).toBe(1500);
    expect(typesOf(ev)).toEqual(['wrong', 'heal']);
    e.update(20);
    const ev2 = wrong(e, 'p1', 20);
    expect(e.state.players.p2.hp).toBe(1500);
    expect(typesOf(ev2)).toEqual(['wrong']);
    expect(e.state.players.p1.missedWords.length).toBeGreaterThanOrEqual(1);
  });

  it('treats timeout like a wrong answer', () => {
    const e = battle({ timePerQuestion: 10, feedbackMs: 10, shields: 0 });
    e.start(0);
    correct(e, 'p1', 0);
    expect(e.state.players.p2.hp).toBe(1400);
    e.update(10);
    const ev = e.update(10 + 10000);
    expect(typesOf(ev)).toContain('timeout');
    expect(e.state.players.p1.combo).toBe(0);
    expect(e.state.players.p1.timeouts).toBe(1);
    expect(e.state.players.p1.wrong).toBe(0);
    expect(e.state.players.p2.hp).toBe(1500);
    expect(e.state.players.p1.phase).toBe('feedback');
  });

  it('fills super after 3 correct and super ignores shield', () => {
    const e = battle({
      maxHp: 50,
      damageLadder: [10, 10, 10],
      superCharge: 3,
      superDamage: 50,
      shields: 1,
      timePerQuestion: 0,
      feedbackMs: 5,
    });
    e.start(0);
    correct(e, 'p1', 0);
    e.update(5);
    correct(e, 'p1', 5);
    e.update(10);
    const ev = correct(e, 'p1', 10);
    const charge = ev.filter((x) => x.type === 'charge').pop() as Extract<BattleEvent, { type: 'charge' }>;
    expect(charge.ready).toBe(true);
    expect(e.state.players.p1.superReady).toBe(true);
    expect(e.state.players.p1.charge).toBe(3);
    expect(e.state.players.p2.hp).toBe(20);
    expect(e.state.players.p2.shields).toBe(1);
    const sup = e.releaseSuper('p1', 11);
    expect(typesOf(sup)).toEqual(['super', 'ko']);
    expect(e.state.players.p2.hp).toBe(0);
    expect(e.state.players.p2.shields).toBe(1);
    expect(e.state.winner).toBe('p1');
    expect(e.state.players.p1.charge).toBe(0);
    expect(e.state.players.p1.superReady).toBe(false);
  });

  it('lets shield block a lethal hit once, leaving 1 hp', () => {
    const e = battle({
      maxHp: 100,
      damageLadder: [100, 150, 220],
      shields: 1,
      timePerQuestion: 0,
      feedbackMs: 5,
    });
    e.start(0);
    const ev = correct(e, 'p1', 0);
    expect(typesOf(ev)).toEqual(['correct', 'attack', 'guard', 'charge']);
    expect(e.state.players.p2.hp).toBe(1);
    expect(e.state.players.p2.shields).toBe(0);
    const atk = ev.find((x) => x.type === 'attack') as Extract<BattleEvent, { type: 'attack' }>;
    expect(atk.damage).toBe(99);
    e.update(5);
    const ev2 = correct(e, 'p1', 5);
    expect(typesOf(ev2)).toContain('ko');
    expect(e.state.players.p2.hp).toBe(0);
    expect(e.state.status).toBe('ko');
  });

  it('returns [] from every method after KO', () => {
    const e = battle({
      maxHp: 100,
      damageLadder: [100, 150, 220],
      shields: 0,
      timePerQuestion: 0,
      feedbackMs: 5,
    });
    e.start(0);
    correct(e, 'p1', 0);
    expect(e.state.status).toBe('ko');
    expect(e.answer('p1', 0, 1)).toEqual([]);
    expect(e.update(1)).toEqual([]);
    expect(e.releaseSuper('p1', 1)).toEqual([]);
    expect(e.start(1)).toEqual([]);
    expect(e.pause(1)).toEqual([]);
    expect(e.resume(1)).toEqual([]);
  });

  it('deals the next question only after feedback ends', () => {
    const e = battle({ timePerQuestion: 0, feedbackMs: 650 });
    e.start(0);
    const id1 = e.state.players.p1.question!.id;
    correct(e, 'p1', 100);
    expect(e.state.players.p1.phase).toBe('feedback');
    expect(e.update(749)).toEqual([]);
    expect(e.state.players.p1.question!.id).toBe(id1);
    const ev = e.update(750);
    expect(typesOf(ev)).toEqual(['question']);
    expect(e.state.players.p1.phase).toBe('answering');
    expect(e.state.players.p1.question!.id).not.toBe(id1);
  });

  it('freezes timers while paused and shifts them on resume', () => {
    const e = battle({ timePerQuestion: 10, feedbackMs: 10 });
    e.start(0);
    expect(typesOf(e.pause(5000))).toEqual(['pause']);
    expect(e.state.status).toBe('paused');
    expect(e.update(20000)).toEqual([]);
    expect(e.state.players.p1.timeouts).toBe(0);
    expect(typesOf(e.resume(8000))).toEqual(['resume']);
    expect(e.state.status).toBe('fighting');
    expect(e.state.players.p1.questionStartedAt).toBe(3000);
    expect(e.update(12999)).toEqual([]);
    expect(e.state.players.p1.timeouts).toBe(0);
    const ev = e.update(13000);
    expect(typesOf(ev)).toContain('timeout');
    expect(e.state.players.p1.timeouts).toBe(1);
  });

  it('builds summary numbers excluding pause time', () => {
    const e = battle({
      maxHp: 500,
      damageLadder: [100, 150, 220],
      shields: 0,
      timePerQuestion: 0,
      feedbackMs: 10,
      wrongHeal: 100,
    });
    e.start(1000);
    correct(e, 'p1', 1000);
    e.update(1010);
    wrong(e, 'p1', 1010);
    e.pause(2000);
    e.resume(2500);
    const sum = e.summary();
    expect(sum.durationMs).toBe(2500 - 1000 - 500);
    expect(sum.players.p1.correct).toBe(1);
    expect(sum.players.p1.wrong).toBe(1);
    expect(sum.players.p1.answered).toBe(2);
    expect(sum.players.p1.accuracy).toBe(0.5);
    expect(sum.players.p1.damageDealt).toBe(100);
    expect(sum.players.p2.hpLeft).toBe(500);
    expect(sum.players.p1.missedWords.length).toBe(1);
    expect(sum.players.p1.missedWords).not.toBe(e.state.players.p1.missedWords);
  });

  it('emits charge before ko on a finishing hit', () => {
    const e = battle({
      maxHp: 100,
      damageLadder: [100, 150, 220],
      shields: 0,
      timePerQuestion: 0,
      feedbackMs: 5,
    });
    e.start(0);
    expect(typesOf(correct(e, 'p1', 0))).toEqual(['correct', 'attack', 'charge', 'ko']);
  });
});

describe('題數模式（questionLimit）', () => {
  // 讓一位玩家答完一題並等回饋結束，回傳這段時間的事件
  function step(e: ReturnType<typeof createBattle>, p: 'p1' | 'p2', ok: boolean, now: number) {
    const ev = ok ? correct(e, p, now) : wrong(e, p, now);
    return ev.concat(e.update(now + 1000));
  }

  it('答完規定題數就停下來等對手，雙方答完後血多的贏', () => {
    const e = battle({ timePerQuestion: 0, questionLimit: 3, maxHp: 5000 });
    e.start(0);
    let t = 0;
    let all: BattleEvent[] = [];
    for (let i = 0; i < 3; i++) all = all.concat(step(e, 'p1', true, (t += 2000)));
    expect(all.some((x) => x.type === 'finished' && x.player === 'p1')).toBe(true);
    expect(e.state.players.p1.phase).toBe('done');
    expect(e.state.players.p1.question).toBeNull();
    expect(e.answer('p1', 0, (t += 10))).toEqual([]);
    expect(e.state.status).toBe('fighting');
    for (let i = 0; i < 3; i++) all = all.concat(step(e, 'p2', i === 0, (t += 2000)));
    const end = all.find((x) => x.type === 'end');
    expect(end).toEqual({ type: 'end', winner: 'p1' });
    expect(e.state.status).toBe('ko');
    expect(e.summary().players.p1.correct).toBe(3);
  });

  it('雙方血量和答對數都一樣就平手', () => {
    const e = battle({ timePerQuestion: 0, questionLimit: 2, maxHp: 5000 });
    e.start(0);
    let t = 0;
    let all: BattleEvent[] = [];
    for (let i = 0; i < 2; i++) {
      all = all.concat(step(e, 'p1', true, (t += 2000)));
      all = all.concat(step(e, 'p2', true, (t += 2000)));
    }
    expect(all.find((x) => x.type === 'end')).toEqual({ type: 'end', winner: null });
    expect(e.summary().winner).toBeNull();
  });

  it('題數還沒答完就把對方打倒，照樣 K.O. 結束', () => {
    const e = battle({ timePerQuestion: 0, questionLimit: 20, maxHp: 300 });
    e.start(0);
    let t = 0;
    let all: BattleEvent[] = [];
    for (let i = 0; i < 8 && e.state.status === 'fighting'; i++) all = all.concat(step(e, 'p1', true, (t += 2000)));
    expect(all.some((x) => x.type === 'ko')).toBe(true);
    expect(all.some((x) => x.type === 'end')).toBe(false);
  });

  it('不限題數（0）時不會因為題數結束', () => {
    const e = battle({ timePerQuestion: 0, questionLimit: 0, maxHp: 100000 });
    e.start(0);
    let t = 0;
    for (let i = 0; i < 30; i++) step(e, 'p1', false, (t += 2000));
    expect(e.state.players.p1.phase).not.toBe('done');
    expect(e.state.status).toBe('fighting');
  });
});

describe('數學題數模式（mathConfig）', () => {
  function step(e: ReturnType<typeof createBattle>, p: 'p1' | 'p2', ok: boolean, now: number) {
    const ev = ok ? correct(e, p, now) : wrong(e, p, now);
    return ev.concat(e.update(now + 1000));
  }
  function mathBattle(patch: Partial<BattleConfig>) {
    return createBattle(WORDS, mathConfig(cfg(patch)), mulberry32(3));
  }

  it('每題傷害 = 滿血 ÷ 題數，沒有回血、護盾、大招', () => {
    const c = mathConfig(cfg({ maxHp: 2000, questionLimit: 6, timePerQuestion: 10 }));
    expect(c.damageLadder).toEqual([334]);
    expect(c.wrongHeal).toBe(0);
    expect(c.shields).toBe(0);
    expect(c.noSuper).toBe(true);
    expect(c.scoreByCorrect).toBe(false);
    expect(mathConfig(cfg({ questionLimit: 6, timePerQuestion: 0 })).scoreByCorrect).toBe(true);
    // 題數不限時維持一般規則
    expect(mathConfig(cfg({ questionLimit: 0 })).damageLadder).toEqual(DEFAULT_CONFIG.damageLadder);
  });

  it('有限時：先全對答完的一方把對手打倒', () => {
    const e = mathBattle({ maxHp: 2000, questionLimit: 5, timePerQuestion: 10 });
    e.start(0);
    let t = 0;
    let all: BattleEvent[] = [];
    for (let i = 0; i < 3; i++) all = all.concat(step(e, 'p2', true, (t += 1500)));
    for (let i = 0; i < 5 && e.state.status === 'fighting'; i++) all = all.concat(step(e, 'p1', true, (t += 1500)));
    expect(all.some((x) => x.type === 'charge')).toBe(false);
    expect(all.find((x) => x.type === 'ko')).toEqual({ type: 'ko', winner: 'p1', loser: 'p2' });
    expect(e.state.players.p2.hp).toBe(0);
    expect(e.state.players.p1.hp).toBe(2000 - 3 * 400);
  });

  it('不限時：血扣光也不會 K.O.，等雙方答完比答對題數', () => {
    const e = mathBattle({ maxHp: 2000, questionLimit: 4, timePerQuestion: 0 });
    e.start(0);
    let t = 0;
    let all: BattleEvent[] = [];
    for (let i = 0; i < 4; i++) all = all.concat(step(e, 'p1', true, (t += 1500)));
    expect(e.state.players.p2.hp).toBe(0);
    expect(e.state.status).toBe('fighting');
    for (let i = 0; i < 4; i++) all = all.concat(step(e, 'p2', i < 3, (t += 1500)));
    expect(all.some((x) => x.type === 'ko')).toBe(false);
    expect(all.find((x) => x.type === 'end')).toEqual({ type: 'end', winner: 'p1' });
  });

  it('不限時：答對題數一樣就平手', () => {
    const e = mathBattle({ maxHp: 2000, questionLimit: 3, timePerQuestion: 0 });
    e.start(0);
    let t = 0;
    let all: BattleEvent[] = [];
    for (let i = 0; i < 3; i++) all = all.concat(step(e, 'p1', i !== 1, (t += 1500)));
    for (let i = 0; i < 3; i++) all = all.concat(step(e, 'p2', i !== 0, (t += 1500)));
    expect(all.find((x) => x.type === 'end')).toEqual({ type: 'end', winner: null });
  });
});
