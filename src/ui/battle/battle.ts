import type { MountFn } from '../../app';
import { createBattle } from '../../core/engine';
import { mulberry32 } from '../../core/rng';
import { loadLists } from '../../core/storage';
import { DEFAULT_CONFIG, isMathList, type BattleConfig, type BattleEvent, type BattleParams, type HitTier, type IBattleEngine, type PlayerId, type Question, type WordEntry } from '../../core/types';
import { CHARACTERS, type CharacterDef } from '../../characters';
import { h, onTap, setMathText } from '../common/dom';
import { figureSvg } from '../../core/geometry';
import arenaUrl from '../../assets/arena.svg';

const PLAYERS: PlayerId[] = ['p1', 'p2'];
const KEYS: Record<PlayerId, string[]> = { p1: ['A', 'S', 'D', 'F'], p2: ['J', 'K', 'L', ';'] };
const DEMO_WORDS: WordEntry[] = [
  { en: 'always', zh: '總是' }, { en: 'sometimes', zh: '有時' }, { en: 'never', zh: '從不' }, { en: 'often', zh: '常常' },
  { en: 'homework', zh: '家庭作業' }, { en: 'weekday', zh: '工作日' }, { en: 'practice', zh: '練習' }, { en: 'together', zh: '一起' },
];

interface PlayerUi {
  id: PlayerId; panel: HTMLElement; prompt: HTMLElement; options: HTMLButtonElement[];
  timer: HTMLElement; timerSeconds: HTMLElement; timerFill: HTMLElement;
  combo: HTMLElement; hpFill: HTMLElement; hpTrail: HTMLElement; hpText: HTMLElement;
  shields: HTMLElement; charge: HTMLElement; actor: HTMLElement;
  superButton: HTMLButtonElement; feedback: HTMLElement; locked: boolean; lastTick: number;
  progress: HTMLElement; asked: number;
}

function copyConfig(config: BattleConfig): BattleConfig { return { ...config, damageLadder: config.damageLadder.slice() }; }
function getDemoParams(): BattleParams {
  const list = loadLists()[0];
  return {
    listId: list ? list.id : 'demo', listName: list ? list.name : '課堂熱身',
    words: list && list.words.length >= 4 ? list.words : DEMO_WORDS,
    config: copyConfig(DEFAULT_CONFIG), chars: { p1: 'pupig', p2: 'yuanzai' }, names: { p1: '', p2: '' },
  };
}
function modeText(config: BattleConfig, words?: WordEntry[]): string { if (words && isMathList({ words })) return '數學'; return config.mode === 'zh2en' ? '中 → 英' : config.mode === 'mixed' ? '混合題型' : '英 → 中'; }
function replay(el: HTMLElement, className: string): void { el.classList.remove(className); void el.offsetWidth; el.classList.add(className); }
function questionSize(q: Question): string {
  // 中文題目（數學的文字題）字數多，用可以換行的版面
  if (q.mode === 'en2zh' && /[\u4e00-\u9fff]/.test(q.prompt)) return q.prompt.length > 15 ? 'bt-prompt-cjk bt-prompt-cjk-long' : 'bt-prompt-cjk';
  if (q.mode === 'en2zh') return q.prompt.length > 22 ? 'bt-prompt-xs' : q.prompt.length > 14 ? 'bt-prompt-sm' : 'bt-prompt-en';
  return q.prompt.length > 14 ? 'bt-prompt-xs' : q.prompt.length > 9 ? 'bt-prompt-sm' : 'bt-prompt-zh';
}
function textSize(text: string): string { return text.length > 18 ? 'bt-option-xs' : text.length > 11 ? 'bt-option-sm' : ''; }

function healthHud(player: PlayerId, char: CharacterDef, params: BattleParams) {
  const fill = h('div', { class: 'bt-hp-fill' });
  const trail = h('div', { class: 'bt-hp-trail' });
  const hpText = h('span', { class: 'bt-hp-text' }, `${params.config.maxHp} / ${params.config.maxHp}`);
  const health = h('div', { class: 'bt-health' }, trail, fill, h('div', { class: 'bt-hp-stripes' }), hpText);
  const identity = h('div', { class: 'bt-identity' },
    h('strong', { class: 'bt-char-zh' + (char.nameZh.length >= 5 ? ' bt-char-zh-long' : '') }, char.nameZh),
    h('div', { class: 'bt-char-copy' }, h('span', { class: 'bt-char-en display' }, char.nameEn), h('small', null, params.names[player] || (player === 'p1' ? '玩家一' : '玩家二'))),
  );
  const shields = h('div', { class: 'bt-shields' });
  for (let i = 0; i < params.config.shields; i += 1) shields.appendChild(h('i', { class: 'bt-shield' }, '◆'));
  const charge = h('div', { class: 'bt-charge' });
  for (let i = 0; i < params.config.superCharge; i += 1) charge.appendChild(h('i', { class: 'bt-charge-cell' }));
  const combo = h('div', { class: 'bt-combo display' }, 'COMBO ×0');
  const resources = h('div', { class: `bt-resources${params.config.noSuper ? ' bt-hidden' : ''}` }, h('span', { class: 'bt-resource-label' }, '護盾'), shields, h('span', { class: 'bt-resource-label bt-charge-label' }, '能量'), charge);
  const hud = h('div', { class: `bt-hud bt-hud-${player}` }, h('div', { class: 'bt-player-tag display' }, player.toUpperCase()), health, h('div', { class: 'bt-hud-meta' }, identity, resources, combo));
  return { hud, fill, trail, hpText, combo, shields, charge };
}

function makeActor(player: PlayerId, char: CharacterDef) {
  const idle = h('img', { class: 'bt-character-image bt-idle-image', src: char.idle, alt: '' });
  const attack = h('img', { class: 'bt-character-image bt-attack-image', src: char.attack, alt: '' });
  const actor = h('div', { class: `bt-actor bt-${player}` }, h('div', { class: 'bt-actor-inner' }, h('div', { class: 'bt-actor-aura' }), idle, attack));
  return { actor, idle, attack };
}

function makePanel(player: PlayerId, char: CharacterDef, params: BattleParams) {
  const secs = h('strong', { class: 'bt-timer-seconds' }, String(params.config.timePerQuestion));
  const timerFill = h('i', { class: 'bt-timer-fill' });
  const timer = h('div', { class: `bt-timer${params.config.timePerQuestion === 0 ? ' bt-hidden' : ''}` }, secs, h('div', { class: 'bt-timer-track' }, timerFill));
  const progress = h('span', { class: `bt-progress${params.config.questionLimit > 0 ? '' : ' bt-hidden'}` }, `0 / ${params.config.questionLimit}`);
  const label = h('div', { class: 'bt-panel-player' }, h('span', { class: 'bt-panel-badge display' }, player.toUpperCase()), h('strong', null, params.names[player] || char.nameZh), progress);
  const prompt = h('div', { class: 'bt-prompt bt-prompt-ready' }, '準備迎戰');
  const options: HTMLButtonElement[] = [];
  const grid = h('div', { class: 'bt-options' });
  for (let i = 0; i < 4; i += 1) {
    const button = h('button', { class: 'bt-option', type: 'button', disabled: true }, h('span', { class: 'bt-key' }, KEYS[player][i]), h('span', { class: 'bt-option-copy' }, '—'), h('span', { class: 'bt-mark' }));
    options.push(button); grid.appendChild(button);
  }
  const feedback = h('div', { class: 'bt-feedback' });
  const panel = h('section', { class: `bt-question-panel panel bt-panel-${player}` }, h('div', { class: 'bt-panel-glow' }), h('div', { class: 'bt-panel-head' }, label, timer), prompt, grid, feedback);
  const superButton = h('button', { class: `bt-super-button bt-super-${player}`, type: 'button', disabled: true }, h('span', { class: 'bt-super-main' }, '大招'), h('small', null, char.superZh));
  return { panel, prompt, options, timer, secs, timerFill, feedback, superButton, progress };
}

function buildUi(root: HTMLElement, params: BattleParams) {
  const chars: Record<PlayerId, CharacterDef> = { p1: CHARACTERS[params.chars.p1], p2: CHARACTERS[params.chars.p2] };
  root.className = 'screen screen-battle bt-root';
  root.style.setProperty('--p1', chars.p1.color); root.style.setProperty('--p1-glow', chars.p1.glow);
  root.style.setProperty('--p2', chars.p2.color); root.style.setProperty('--p2-glow', chars.p2.glow);
  const background = h('div', { class: 'bt-background', style: { backgroundImage: `url(${arenaUrl})` } });
  const arena = h('div', { class: 'bt-arena' });
  const effects = h('div', { class: 'bt-effects' });
  const overlay = h('div', { class: 'bt-overlay' });
  const a1 = makeActor('p1', chars.p1); const a2 = makeActor('p2', chars.p2);
  arena.appendChild(h('div', { class: 'bt-floor-glow bt-floor-p1' })); arena.appendChild(h('div', { class: 'bt-floor-glow bt-floor-p2' }));
  arena.appendChild(a1.actor); arena.appendChild(a2.actor); arena.appendChild(effects);
  const h1 = healthHud('p1', chars.p1, params); const h2 = healthHud('p2', chars.p2, params);
  const pauseButton = h('button', { class: 'icon-btn bt-pause', type: 'button', title: '暫停' }, 'Ⅱ');
  const center = h('div', { class: 'bt-center-hud' }, h('div', { class: 'bt-vs' }, h('span', { class: 'display' }, 'VS')), h('div', { class: 'bt-mode' }, modeText(params.config, params.words)), pauseButton);
  const p1 = makePanel('p1', chars.p1, params); const p2 = makePanel('p2', chars.p2, params);
  const c = params.config;
  const ruleText = c.noSuper && c.questionLimit > 0
    ? (c.scoreByCorrect
      ? `每答對一題扣對手 ${c.damageLadder[0]} 血 · 不限時：雙方都答完 ${c.questionLimit} 題，比答對題數`
      : `每答對一題扣對手 ${c.damageLadder[0]} 血 · 全對 ${c.questionLimit} 題就把對手打倒，出手越快越先贏`)
    : `連對傷害 ${c.damageLadder.join(' → ')} · 答錯給對方回血 ${c.wrongHeal} · 連對 ${c.superCharge} 題攢滿大招`;
  const footer = h('div', { class: 'bt-rule' }, ruleText);
  root.appendChild(background); root.appendChild(h('div', { class: 'bt-vignette' })); root.appendChild(arena);
  root.appendChild(h1.hud); root.appendChild(h2.hud); root.appendChild(center);
  root.appendChild(p1.panel); root.appendChild(p2.panel); root.appendChild(p1.superButton); root.appendChild(p2.superButton); root.appendChild(footer); root.appendChild(overlay);
  const makePlayer = (id: PlayerId, panel: ReturnType<typeof makePanel>, hud: ReturnType<typeof healthHud>, actor: ReturnType<typeof makeActor>): PlayerUi => ({
    id, panel: panel.panel, progress: panel.progress, asked: 0, prompt: panel.prompt, options: panel.options, timer: panel.timer, timerSeconds: panel.secs, timerFill: panel.timerFill,
    combo: hud.combo, hpFill: hud.fill, hpTrail: hud.trail, hpText: hud.hpText, shields: hud.shields, charge: hud.charge, actor: actor.actor,
    superButton: panel.superButton, feedback: panel.feedback, locked: true, lastTick: -1,
  });
  return { root, arena, effects, overlay, pauseButton, players: { p1: makePlayer('p1', p1, h1, a1), p2: makePlayer('p2', p2, h2, a2) } as Record<PlayerId, PlayerUi> };
}

export const mountBattle: MountFn = (root, ctx, incoming: BattleParams | undefined) => {
  const params = incoming && incoming.words && incoming.words.length >= 4 ? incoming : getDemoParams();
  const ui = buildUi(root, params);
  const chars: Record<PlayerId, CharacterDef> = { p1: CHARACTERS[params.chars.p1], p2: CHARACTERS[params.chars.p2] };
  const timers = new Set<number>(); const unbinds: Array<() => void> = [];
  let raf = 0; let disposed = false; let paused = false; let koStarted = false; let koDelay = 0;
  let engine: IBattleEngine;
  const later = (fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms); timers.add(id); return id;
  };
  try { engine = createBattle(params.words, params.config); }
  catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    ui.overlay.appendChild(h('div', { class: 'bt-engine-wait panel' }, h('strong', null, '對戰引擎載入中'), h('span', null, message)));
    return () => { disposed = true; ctx.audio.stopBgm(); };
  }

  const lock = (player: PlayerId, value: boolean): void => { ui.players[player].locked = value; ui.players[player].options.forEach((b) => { b.disabled = value; }); };
  const hp = (player: PlayerId, value: number, delay = true): void => {
    const view = ui.players[player]; const max = engine.state.players[player].maxHp || params.config.maxHp;
    const width = Math.max(0, Math.min(100, value / max * 100)); view.hpFill.style.width = `${width}%`; view.hpText.textContent = `${Math.max(0, value)} / ${max}`;
    const settle = () => { view.hpTrail.style.width = `${width}%`; }; if (delay) later(settle, 350); else settle();
  };
  const combo = (player: PlayerId, value: number): void => {
    const el = ui.players[player].combo; el.textContent = `COMBO ×${value}`; el.classList.toggle('bt-visible', value >= 2); if (value >= 2) replay(el, 'bt-combo-pop');
  };
  const charge = (player: PlayerId, value: number, ready: boolean): void => {
    const view = ui.players[player];
    Array.prototype.slice.call(view.charge.children).forEach((cell: HTMLElement, i: number) => cell.classList.toggle('bt-on', i < value));
    view.charge.classList.toggle('bt-ready', ready); view.superButton.disabled = !ready; view.superButton.classList.toggle('bt-ready', ready);
  };
  const shieldCount = (player: PlayerId, count: number, shattered: boolean): void => {
    const wrap = ui.players[player].shields;
    if (shattered && wrap.lastElementChild) {
      const last = wrap.lastElementChild as HTMLElement; replay(last, 'bt-shatter');
      later(() => { last.remove(); while (wrap.children.length > count && wrap.lastElementChild) wrap.lastElementChild.remove(); }, 420); return;
    }
    wrap.innerHTML = ''; for (let i = 0; i < count; i += 1) wrap.appendChild(h('i', { class: 'bt-shield' }, '◆'));
  };
  const feedback = (player: PlayerId, text: string, type: string): void => {
    const el = ui.players[player].feedback; el.textContent = text; el.className = `bt-feedback bt-feedback-${type}`; replay(el, 'bt-feedback-show');
  };
  const question = (player: PlayerId, q: Question): void => {
    const view = ui.players[player]; view.panel.classList.remove('bt-feedback-hold');
    view.asked += 1; if (params.config.questionLimit > 0) view.progress.textContent = `第 ${view.asked} / ${params.config.questionLimit} 題`;
    if (q.word.fig) {
      // 看圖題：左邊畫圖，右邊放題目；選項排成一排
      view.panel.classList.add('bt-has-fig');
      view.prompt.innerHTML = '';
      const pic = h('div', { class: 'bt-fig' }); pic.innerHTML = figureSvg(q.word.fig);
      const txt = h('div', { class: 'bt-fig-text' }); setMathText(txt, q.prompt.replace(/（圖 \d+）$/, ''));
      view.prompt.appendChild(pic); view.prompt.appendChild(txt); view.prompt.className = 'bt-prompt bt-prompt-fig';
    } else {
      view.panel.classList.remove('bt-has-fig');
      setMathText(view.prompt, q.prompt); view.prompt.className = `bt-prompt ${questionSize(q)}`;
    }
    replay(view.prompt, 'bt-question-in');
    view.feedback.className = 'bt-feedback'; view.feedback.textContent = ''; view.lastTick = -1;
    view.options.forEach((b, i) => {
      b.className = `bt-option ${textSize(q.options[i])}`; setMathText(b.querySelector('.bt-option-copy') as HTMLElement, q.options[i]);
      (b.querySelector('.bt-mark') as HTMLElement).textContent = ''; b.style.animationDelay = `${i * 40}ms`; replay(b, 'bt-option-in');
    }); lock(player, false);
  };
  const correct = (player: PlayerId, chosen: number, streak: number, tier: HitTier): void => {
    const view = ui.players[player]; view.panel.classList.add('bt-feedback-hold');
    view.options[chosen].classList.add('bt-correct'); (view.options[chosen].querySelector('.bt-mark') as HTMLElement).textContent = '✓';
    ctx.audio.play('correct'); combo(player, streak);
    const text = streak >= 4 ? `${streak} COMBO!` : tier === 3 ? 'TRIPLE!!' : tier === 2 ? 'DOUBLE!' : 'HIT!';
    const call = h('div', { class: `bt-hit-call bt-tier-${tier} bt-from-${player}` }, text); ui.effects.appendChild(call); later(() => call.remove(), 900);
  };
  const wrong = (player: PlayerId, chosen: number, answerIndex: number): void => {
    const view = ui.players[player]; view.panel.classList.add('bt-feedback-hold');
    view.options[chosen].classList.add('bt-wrong'); view.options[answerIndex].classList.add('bt-answer');
    (view.options[answerIndex].querySelector('.bt-mark') as HTMLElement).textContent = '✓'; replay(view.options[chosen], 'bt-wrong-shake');
    combo(player, 0); feedback(player, params.config.wrongHeal > 0 ? '答錯！對手回血' : '答錯！', 'wrong'); ctx.audio.play('wrong');
  };
  const timeout = (player: PlayerId, answerIndex: number): void => {
    const view = ui.players[player]; view.panel.classList.add('bt-feedback-hold');
    view.options[answerIndex].classList.add('bt-answer'); (view.options[answerIndex].querySelector('.bt-mark') as HTMLElement).textContent = '✓';
    combo(player, 0); feedback(player, '超時！', 'timeout'); ctx.audio.play('timeout');
  };
  const projectile = (from: PlayerId): void => {
    const element = chars[from].element; const count = element === 'ice' || element === 'grass' ? 3 : 1;
    for (let i = 0; i < count; i += 1) {
      const fx = h('div', { class: `bt-projectile bt-${element} bt-projectile-${from}` }); if (count === 3) fx.style.marginTop = `${(i - 1) * 28}px`;
      ui.effects.appendChild(fx); later(() => fx.remove(), 430);
    }
  };
  const impact = (player: PlayerId, amount: number, tier: HitTier, hpAfter: number, isSuper = false): void => {
    const view = ui.players[player]; hp(player, hpAfter); replay(view.actor, isSuper ? 'bt-super-hit' : 'bt-hit');
    const spark = h('div', { class: `bt-impact bt-impact-${player} bt-impact-tier-${tier}` });
    const number = h('div', { class: `bt-damage bt-damage-${player} bt-tier-${tier}${isSuper ? ' bt-super-damage' : ''}` }, `-${amount}`);
    ui.effects.appendChild(spark); ui.effects.appendChild(number); later(() => spark.remove(), 520); later(() => number.remove(), 1050);
    if (tier === 3 || isSuper) replay(ui.root, isSuper ? 'bt-screen-shake-heavy' : 'bt-screen-shake');
    ctx.audio.play(isSuper ? 'superHit' : tier === 3 ? 'hit3' : tier === 2 ? 'hit2' : 'hit1');
  };
  const attack = (from: PlayerId, to: PlayerId, amount: number, tier: HitTier, hpAfter: number): void => {
    replay(ui.players[from].actor, 'bt-attacking'); projectile(from); koDelay = Math.max(koDelay, 280);
    later(() => impact(to, amount, tier, hpAfter), 250); later(() => ui.players[from].actor.classList.remove('bt-attacking'), 430);
  };
  const guard = (player: PlayerId, left: number, hpAfter: number): void => {
    const fx = h('div', { class: `bt-guard-burst bt-guard-${player}` }, h('span', { class: 'display' }, 'GUARD!'));
    ui.effects.appendChild(fx); hp(player, hpAfter, false); shieldCount(player, left, true); ctx.audio.play('guard'); later(() => fx.remove(), 850);
  };
  const heal = (player: PlayerId, amount: number, hpAfter: number): void => {
    const view = ui.players[player]; hp(player, hpAfter, false); replay(view.hpFill, 'bt-hp-heal');
    const fx = h('div', { class: `bt-heal bt-heal-${player}` }, `+${amount}`);
    for (let i = 0; i < 8; i += 1) fx.appendChild(h('i', { style: { left: `${12 + i * 11}%`, animationDelay: `${i * 45}ms` } }));
    ui.effects.appendChild(fx); ctx.audio.play('heal'); later(() => fx.remove(), 1000);
  };
  const superMove = (from: PlayerId, to: PlayerId, amount: number, hpAfter: number): void => {
    const c = chars[from]; const cutin = h('div', { class: `bt-super-cutin bt-super-cutin-${from}` },
      h('div', { class: 'bt-super-speedlines' }), h('div', { class: 'bt-super-portrait' }, h('img', { src: c.attack, alt: '' })),
      h('div', { class: 'bt-super-copy' }, h('strong', null, c.superZh), h('b', { class: 'display' }, c.superEn), h('span', null, c.superLine)));
    ui.root.classList.add('bt-super-active'); ui.overlay.appendChild(cutin); ctx.audio.play('superStart'); koDelay = Math.max(koDelay, 1360); replay(ui.root, 'bt-super-flash');
    later(() => { impact(to, amount, 3, hpAfter, true); const flash = h('div', { class: 'bt-white-flash' }); ui.overlay.appendChild(flash); later(() => flash.remove(), 100); }, 1300);
    later(() => { cutin.remove(); if (!ui.overlay.querySelector('.bt-super-cutin')) ui.root.classList.remove('bt-super-active'); }, 1360);
  };
  const finished = (player: PlayerId): void => {
    const view = ui.players[player]; lock(player, true); view.panel.classList.add('bt-done'); view.panel.classList.remove('bt-has-fig');
    view.prompt.textContent = '完成！等對手…'; view.prompt.className = 'bt-prompt bt-prompt-sm'; replay(view.prompt, 'bt-question-in');
    view.timer.classList.add('bt-hidden');
  };
  const endByLimit = (winner: PlayerId | null): void => {
    if (winner) { ko(winner, winner === 'p1' ? 'p2' : 'p1', '完賽！'); return; }
    if (koStarted) return; koStarted = true; hideSupers(); ctx.audio.stopBgm(); ctx.audio.play('ko'); lock('p1', true); lock('p2', true);
    ui.overlay.appendChild(h('div', { class: 'bt-ko bt-ko-text' }, '平手！'));
    later(() => ctx.go('result', { battle: params, summary: engine.summary() }), 2400);
  };
  const hideSupers = (): void => {
    for (const pid of ['p1', 'p2'] as PlayerId[]) { const sb = ui.players[pid].superButton; sb.disabled = true; sb.classList.remove('bt-ready'); sb.style.visibility = 'hidden'; }
  };
  const ko = (winner: PlayerId, loser: PlayerId, label = 'K.O.'): void => {
    if (koStarted) return; koStarted = true; hideSupers(); ctx.audio.stopBgm(); ctx.audio.play('ko'); lock('p1', true); lock('p2', true);
    ui.players[winner].actor.classList.remove('bt-attacking', 'bt-hit', 'bt-super-hit');
    ui.players[loser].actor.classList.remove('bt-attacking', 'bt-hit', 'bt-super-hit');
    ui.players[winner].actor.classList.add('bt-winner'); ui.players[loser].actor.classList.add('bt-loser');
    later(() => {
      ui.players[winner].actor.classList.add('bt-ko-pose'); ui.players[loser].actor.classList.add('bt-ko-pose');
      const winnerInner = ui.players[winner].actor.firstElementChild as HTMLElement;
      const loserInner = ui.players[loser].actor.firstElementChild as HTMLElement;
      winnerInner.style.transition = 'transform .6s ease-out, filter .6s ease-out';
      winnerInner.style.animation = 'none'; winnerInner.style.transform = 'translateY(-8px) scale(1.035)'; winnerInner.style.filter = 'brightness(1.35)';
      loserInner.style.transition = 'transform .6s cubic-bezier(.45,.05,.8,.45), filter .6s ease, opacity .6s ease';
      loserInner.style.animation = 'none'; loserInner.style.transform = 'translateY(92px) rotate(-70deg)'; loserInner.style.filter = 'brightness(.45)'; loserInner.style.opacity = '.48';
    }, 20);
    ui.overlay.appendChild(h('div', { class: label === 'K.O.' ? 'bt-ko display' : 'bt-ko bt-ko-text' }, label));
    later(() => ctx.go('result', { battle: params, summary: engine.summary() }), 2400);
  };
  const event = (e: BattleEvent): void => {
    switch (e.type) {
      case 'start': break;
      case 'question': question(e.player, e.question); break;
      case 'correct': correct(e.player, e.chosen, e.combo, e.tier); break;
      case 'wrong': wrong(e.player, e.chosen, e.answerIndex); break;
      case 'timeout': timeout(e.player, e.answerIndex); break;
      case 'attack': attack(e.from, e.to, e.damage, e.tier, e.hpAfter); break;
      case 'guard': guard(e.player, e.shieldsLeft, e.hpAfter); break;
      case 'heal': heal(e.player, e.amount, e.hpAfter); break;
      case 'charge': charge(e.player, e.charge, e.ready); if (e.ready) ctx.audio.play('chargeReady'); break;
      case 'super': charge(e.from, 0, false); superMove(e.from, e.to, e.damage, e.hpAfter); break;
      case 'pause': paused = true; ctx.audio.stopBgm(); break;
      case 'resume': paused = false; ctx.audio.startBgm(); break;
      case 'finished': finished(e.player); break;
      case 'end': { const wait = koDelay; koDelay = 0; if (wait) later(() => endByLimit(e.winner), wait); else endByLimit(e.winner); break; }
      case 'ko': { const wait = koDelay; koDelay = 0; if (wait) later(() => ko(e.winner, e.loser), wait); else ko(e.winner, e.loser); break; }
    }
  };
  const events = (list: BattleEvent[]): void => { list.forEach(event); };
  const answer = (player: PlayerId, index: number): void => {
    if (ui.players[player].locked || paused || koStarted || engine.state.status !== 'fighting') return;
    lock(player, true); ctx.audio.play('select'); events(engine.answer(player, index, performance.now()));
  };
  const release = (player: PlayerId): void => {
    if (paused || koStarted || engine.state.status !== 'fighting' || !engine.state.players[player].superReady) return;
    events(engine.releaseSuper(player, performance.now()));
  };
  const clearModal = (): void => { const modal = ui.root.querySelector('.bt-pause-mask'); if (modal) modal.remove(); };
  const resume = (): void => { if (paused) { clearModal(); events(engine.resume(performance.now())); } };
  const pause = (): void => {
    if (engine.state.status !== 'fighting' || paused || koStarted) return; events(engine.pause(performance.now()));
    const goOn = h('button', { class: 'btn btn-primary', type: 'button' }, '繼續');
    const again = h('button', { class: 'btn btn-ghost', type: 'button' }, '重新開始');
    const home = h('button', { class: 'btn btn-ghost', type: 'button' }, '返回主頁');
    const mask = h('div', { class: 'modal-mask bt-pause-mask' }, h('div', { class: 'modal bt-pause-modal' }, h('div', { class: 'bt-pause-kicker display' }, 'BATTLE PAUSED'), h('h2', null, '對戰暫停'), h('p', null, '喘口氣，準備好就繼續。'), h('div', { class: 'actions' }, goOn, again, home)));
    ui.root.appendChild(mask); unbinds.push(onTap(goOn, resume)); unbinds.push(onTap(again, () => ctx.go('battle', params))); unbinds.push(onTap(home, () => ctx.go('home')));
  };
  PLAYERS.forEach((p) => { ui.players[p].options.forEach((b, i) => unbinds.push(onTap(b, () => answer(p, i)))); unbinds.push(onTap(ui.players[p].superButton, () => release(p))); });
  if (params.config.noSuper) hideSupers();
  unbinds.push(onTap(ui.pauseButton, pause));
  const keydown = (e: KeyboardEvent): void => {
    if (e.repeat) return; const key = e.key.toLowerCase();
    if (key === ' ' || key === 'escape') { e.preventDefault(); if (paused) resume(); else pause(); return; }
    const i1 = ['a', 's', 'd', 'f'].indexOf(key); const i2 = ['j', 'k', 'l', ';'].indexOf(key);
    if (i1 >= 0) answer('p1', i1); else if (i2 >= 0) answer('p2', i2); else if (key === 'w') release('p1'); else if (key === 'p') release('p2');
  };
  window.addEventListener('keydown', keydown);
  const updateTimer = (now: number): void => {
    if (paused || params.config.timePerQuestion === 0) return;
    PLAYERS.forEach((p) => {
      const state = engine.state.players[p]; const view = ui.players[p]; if (!state.question || state.phase !== 'answering') return;
      const total = params.config.timePerQuestion * 1000; const remain = Math.max(0, total - (now - state.questionStartedAt)); const secs = Math.max(0, Math.ceil(remain / 1000));
      view.timerSeconds.textContent = String(secs); view.timerFill.style.width = `${Math.max(0, Math.min(100, remain / total * 100))}%`;
      view.timer.classList.toggle('bt-danger', remain <= 3000);
      if (remain <= 3000 && secs > 0 && secs !== view.lastTick) { view.lastTick = secs; replay(view.timerSeconds, 'bt-tick'); ctx.audio.play('tick'); }
    });
  };
  const frame = (now: number): void => { if (disposed) return; events(engine.update(now)); updateTimer(now); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);

  const countdown = h('div', { class: 'bt-countdown display' }); ui.overlay.appendChild(countdown); ui.root.classList.add('bt-opening');
  const showCount = (text: string, sound: 'countdown' | 'fight'): void => { countdown.textContent = text; countdown.className = `bt-countdown display${text === 'FIGHT!' ? ' bt-fight' : ''}`; replay(countdown, 'bt-count-pop'); ctx.audio.play(sound); };
  later(() => showCount('3', 'countdown'), 1200); later(() => showCount('2', 'countdown'), 1900); later(() => showCount('1', 'countdown'), 2600); later(() => showCount('FIGHT!', 'fight'), 3300);
  later(() => { countdown.remove(); ui.root.classList.remove('bt-opening'); ctx.audio.startBgm(); events(engine.start(performance.now())); }, 3900);

  const auto = /(^|&)demo=auto(?:&|$)/.test(location.hash.split('?')[1] || '');
  if (auto) {
    let turn = 0;
    const step = (): void => {
      if (disposed || koStarted) return;
      if (!paused && engine.state.status === 'fighting') PLAYERS.forEach((p) => {
        const state = engine.state.players[p];
        if (state.superReady) release(p);
        else if (state.phase === 'answering' && state.question && !ui.players[p].locked) {
          const index = p === 'p2' && turn % 4 === 2 ? (state.question.answerIndex + 1) % 4 : state.question.answerIndex; answer(p, index);
        }
      });
      turn += 1; later(step, 140);
    };
    later(step, 4050);
  }
  // 宣傳片用（從 #home?demo=show 進來）：模擬兩個真人的節奏——1.3～2.9 秒答一題，基礎正確率約 78%，
  // 血量落後 300 以上的一方手感變好、領先 500 以上的一方容易失誤，讓比分咬住；大招滿了 0.7～1.1 秒後放
  const show = /(^|&)demo=show(?:&|$)/.test(location.hash.split('?')[1] || '');
  if (show) {
    const seedMatch = /(?:^|&)seed=(\d+)/.exec(location.hash.split('?')[1] || '');
    const rnd = mulberry32(seedMatch ? Number(seedMatch[1]) : 20261202);
    const span: Record<PlayerId, [number, number]> = { p1: [1300, 2800], p2: [1350, 2900] };
    const hitRate = (p: PlayerId): number => {
      const gap = engine.state.players[p === 'p1' ? 'p2' : 'p1'].hp - engine.state.players[p].hp;
      return 0.78 + (gap > 300 ? 0.14 : 0) - (gap < -500 ? 0.18 : 0);
    };
    const plan: Record<PlayerId, { qid: number; at: number }> = { p1: { qid: -1, at: 0 }, p2: { qid: -1, at: 0 } };
    const superAt: Record<PlayerId, number> = { p1: 0, p2: 0 };
    const tick = (): void => {
      if (disposed || koStarted) return;
      const now = performance.now();
      if (!paused && engine.state.status === 'fighting') PLAYERS.forEach((p) => {
        const st = engine.state.players[p];
        if (st.superReady) {
          if (!superAt[p]) superAt[p] = now + 700 + rnd() * 400;
          else if (now >= superAt[p]) { superAt[p] = 0; release(p); }
          return;
        }
        if (st.phase !== 'answering' || !st.question || ui.players[p].locked) return;
        if (plan[p].qid !== st.question.id) { plan[p] = { qid: st.question.id, at: now + span[p][0] + rnd() * (span[p][1] - span[p][0]) }; return; }
        if (now < plan[p].at) return;
        const q = st.question;
        answer(p, rnd() < hitRate(p) ? q.answerIndex : (q.answerIndex + 1 + Math.floor(rnd() * 3)) % 4);
      });
      later(tick, 50);
    };
    later(tick, 3950);
  }
  hp('p1', engine.state.players.p1.hp, false); hp('p2', engine.state.players.p2.hp, false);
  charge('p1', engine.state.players.p1.charge, engine.state.players.p1.superReady); charge('p2', engine.state.players.p2.charge, engine.state.players.p2.superReady);
  return () => {
    disposed = true; cancelAnimationFrame(raf); timers.forEach((id) => window.clearTimeout(id)); timers.clear();
    unbinds.forEach((fn) => fn()); window.removeEventListener('keydown', keydown); ctx.audio.stopBgm();
  };
};
