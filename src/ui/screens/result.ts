import type { MountFn } from '../../app';
import { CHARACTERS } from '../../characters';
import { DEFAULT_CONFIG, isMathList, type BattleParams, type PlayerId, type ResultParams } from '../../core/types';
import { h, onTap, setMathText } from '../common/dom';

const DEMO: ResultParams = {
  battle: {
    listId: 'demo',
    listName: '演示詞表',
    words: [
      { en: 'always', zh: '總是' },
      { en: 'usually', zh: '通常' },
      { en: 'often', zh: '經常' },
      { en: 'sometimes', zh: '有時' },
    ],
    config: { ...DEFAULT_CONFIG },
    chars: { p1: 'pupig', p2: 'yuanzai' },
    names: { p1: '小明', p2: '小紅' },
  },
  summary: {
    winner: 'p2',
    durationMs: 98000,
    players: {
      p1: {
        correct: 8,
        wrong: 3,
        timeouts: 1,
        answered: 12,
        accuracy: 8 / 12,
        maxCombo: 4,
        damageDealt: 980,
        hpLeft: 0,
        missedWords: [
          { en: 'always', zh: '總是' },
          { en: 'hardly ever', zh: '幾乎從不' },
          { en: 'hurt', zh: '傷害' },
          { en: 'look after', zh: '照顧；照看' },
        ],
      },
      p2: {
        correct: 11,
        wrong: 2,
        timeouts: 0,
        answered: 13,
        accuracy: 11 / 13,
        maxCombo: 6,
        damageDealt: 1500,
        hpLeft: 420,
        missedWords: [
          { en: 'seldom', zh: '很少' },
          { en: 'once', zh: '曾經；一次' },
        ],
      },
    },
  },
};

function playerLabel(id: PlayerId, battle: BattleParams): string {
  const n = (battle.names[id] || '').replace(/^\s+|\s+$/g, '');
  if (n) return n;
  return CHARACTERS[battle.chars[id]].nameZh;
}

function pct(n: number): string {
  return Math.round(n * 100) + '%';
}

function scoreCard(id: PlayerId, data: ResultParams, isWinner: boolean, isDraw: boolean): HTMLElement {
  const battle = data.battle;
  const sum = data.summary.players[id];
  const ch = CHARACTERS[battle.chars[id]];
  const pose = isWinner && !isDraw ? ch.attack : ch.idle;
  const name = playerLabel(id, battle);
  const missed = sum.missedWords || [];
  const shown = missed.slice(0, 12);
  const extra = missed.length - shown.length;

  const img = h('img', { src: pose, alt: ch.nameZh, draggable: 'false', class: 'sc-score-img' });
  img.style.filter = 'drop-shadow(0 0 18px ' + ch.glow + ')';

  const accFill = h('div', { class: 'sc-acc-fill' });
  accFill.style.width = Math.round(sum.accuracy * 100) + '%';
  accFill.style.background = ch.color;

  const hpFill = h('div', { class: 'sc-hp-fill' });
  const hpMax = battle.config.maxHp || 1;
  hpFill.style.width = Math.round((sum.hpLeft / hpMax) * 100) + '%';
  hpFill.style.background = ch.color;

  const missBody: HTMLElement[] = [];
  if (!missed.length) {
    missBody.push(h('div', { class: 'sc-miss-empty' }, '全對，太強了！'));
  } else {
    const list = h('div', { class: 'sc-miss-grid' });
    for (let i = 0; i < shown.length; i++) {
      list.appendChild(
        h('div', { class: 'sc-miss-item' },
          h('span', { class: 'sc-miss-en' }, shown[i].en),
          h('span', { class: 'sc-miss-dash' }, ' — '),
          mathSpan('sc-miss-zh', shown[i].zh),
        ),
      );
    }
    missBody.push(list);
    if (extra > 0) missBody.push(h('div', { class: 'sc-miss-more dim' }, '還有 ' + extra + ' 個'));
  }

  const card = h('div', { class: 'panel sc-score-card' + (isWinner && !isDraw ? ' sc-score-win' : '') + (!isDraw && !isWinner ? ' sc-score-lose' : '') },
    isWinner && !isDraw ? h('div', { class: 'sc-win-badge display' }, 'WIN') : null,
    h('div', { class: 'sc-score-top' },
      h('div', { class: 'sc-score-pose' }, img),
      h('div', { class: 'sc-score-meta' },
        h('div', { class: 'sc-score-who' },
          h('span', { class: 'sc-score-zh cn-strong' }, ch.nameZh),
          h('span', { class: 'sc-score-en display' }, ch.nameEn),
        ),
        h('div', { class: 'sc-score-name' }, (battle.names[id] || '').trim() ? name : id.toUpperCase()),
        h('div', { class: 'sc-acc-num display' }, pct(sum.accuracy)),
        h('div', { class: 'sc-acc-bar' }, accFill),
        h('div', { class: 'sc-score-stats' },
          h('div', { class: 'sc-stat' }, h('span', { class: 'sc-stat-k' }, '答對'), h('span', { class: 'sc-stat-v' }, sum.correct + ' / ' + sum.answered)),
          h('div', { class: 'sc-stat' }, h('span', { class: 'sc-stat-k' }, '連擊'), h('span', { class: 'sc-stat-v' }, String(sum.maxCombo))),
          h('div', { class: 'sc-stat' }, h('span', { class: 'sc-stat-k' }, '傷害'), h('span', { class: 'sc-stat-v' }, String(sum.damageDealt))),
          h('div', { class: 'sc-stat' }, h('span', { class: 'sc-stat-k' }, '剩餘'), h('span', { class: 'sc-stat-v' }, String(sum.hpLeft))),
        ),
        h('div', { class: 'sc-hp-bar' }, hpFill),
      ),
    ),
    h('div', { class: 'sc-miss' },
      h('div', { class: 'sc-miss-title' }, isMathList({ words: data.battle.words }) ? '要再練的題' : '要再練的詞'),
      missBody,
    ),
  );
  card.style.boxShadow = isWinner && !isDraw
    ? 'inset 0 0 0 3px ' + ch.color + ', 0 0 28px ' + ch.glow
    : 'inset 0 0 0 2px var(--line)';
  return card;
}

function mathSpan(cls: string, text: string): HTMLElement {
  const el = h('span', { class: cls });
  setMathText(el, text);
  return el;
}

export const mountResult: MountFn = (root, ctx, params) => {
  root.classList.add('bg-stripes', 'sc-result');
  const data: ResultParams = params && params.summary && params.battle ? params : DEMO;
  const winner = data.summary.winner;
  const isDraw = winner === null;

  ctx.audio.play('victory');

  const headline = isDraw
    ? h('div', { class: 'sc-result-big cn-strong sc-result-draw' }, '平局')
    : h('div', { class: 'sc-result-big display sc-result-victory' }, 'VICTORY');
  const sub = isDraw
    ? '勢均力敵，再來一局！'
    : playerLabel(winner, data.battle) + ' 獲勝！';

  const again = h('button', { class: 'btn btn-primary sc-result-again', type: 'button' }, '再來一局');
  const setup = h('button', { class: 'btn btn-ghost', type: 'button' }, '換詞表 / 改規則');
  const home = h('button', { class: 'btn btn-ghost', type: 'button' }, '回主頁');
  onTap(again, () => {
    ctx.audio.play('tap');
    // 再來一局：同一個詞表和規則，直接回到選角色畫面（上一局選的角色會先幫你選好）
    const { listId, listName, words, config } = data.battle;
    ctx.go('charselect', { listId, listName, words, config });
  });
  onTap(setup, () => {
    ctx.audio.play('tap');
    ctx.go('setup');
  });
  onTap(home, () => {
    ctx.audio.play('tap');
    ctx.go('home');
  });

  root.appendChild(h('div', { class: 'sc-win-burst' }));
  root.appendChild(
    h('div', { class: 'sc-result-head' },
      headline,
      h('div', { class: 'sc-result-sub cn-strong' }, sub),
    ),
  );
  root.appendChild(
    h('div', { class: 'sc-result-cols' },
      scoreCard('p1', data, winner === 'p1', isDraw),
      scoreCard('p2', data, winner === 'p2', isDraw),
    ),
  );
  root.appendChild(
    h('div', { class: 'sc-result-foot' }, again, setup, home),
  );
};
