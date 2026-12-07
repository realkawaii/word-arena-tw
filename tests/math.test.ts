import { describe, expect, it } from 'vitest';
import { QuestionDeck } from '../src/core/questions';
import { linearItem, SAMPLE_LISTS } from '../src/data/samples';
import { isMathList } from '../src/core/types';
import { parseWordText, serializeWords, validateForBattle } from '../src/core/wordlist';

function rng(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

describe('數學題', () => {
  it('ax + b = 0 的答案和三個常見錯誤', () => {
    const w = linearItem(2, -3);
    expect(w.en).toBe('2x − 3 = 0');
    expect(w.zh).toBe('x = 3/2');
    expect(w.wrong).toEqual(['x = −3/2', 'x = 2/3', 'x = −2/3']);
    expect(linearItem(-9, -8).zh).toBe('x = −8/9');
    expect(linearItem(3, -6).zh).toBe('x = 2');
  });

  it('內建數學題庫每題 4 個選項都不同，且答案代回去等於 0', () => {
    const list = SAMPLE_LISTS.find((l) => l.id === 'builtin-math-linear')!;
    expect(isMathList(list)).toBe(true);
    expect(list.words.length).toBeGreaterThanOrEqual(20);
    for (const w of list.words) {
      expect(new Set([w.zh, ...w.wrong!]).size).toBe(4);
      const m = /^(−?\d*)x ([+−]) (\d+) = 0$/.exec(w.en)!;
      const a = m[1] === '' ? 1 : m[1] === '−' ? -1 : Number(m[1].replace('−', '-'));
      const b = (m[2] === '+' ? 1 : -1) * Number(m[3]);
      const ans = /x = (−?)(\d+)(?:\/(\d+))?/.exec(w.zh)!;
      const x = (ans[1] ? -1 : 1) * Number(ans[2]) / Number(ans[3] || 1);
      expect(Math.abs(a * x + b)).toBeLessThan(1e-9);
    }
  });

  it('出題時用老師設計的錯誤選項，而且一律看題目選答案', () => {
    const list = SAMPLE_LISTS.find((l) => l.id === 'builtin-math-linear')!;
    const deck = new QuestionDeck(list.words, 'zh2en', rng(7));
    for (let i = 0; i < 40; i++) {
      const q = deck.next(undefined, i);
      expect(q.mode).toBe('en2zh');
      expect(q.options[q.answerIndex]).toBe(q.word.zh);
      expect(q.options.slice().sort()).toEqual([q.word.zh, ...q.word.wrong!].sort());
    }
  });

  it('編輯器可以用「題目 | 答案 | 錯1 | 錯2 | 錯3」自己出題', () => {
    const r = parseWordText('2x-3=0 | x=3/2 | x=-3/2 | x=2/3 | x=-2/3\n5x=0 | x=0 | x=5 | x=1');
    expect(r.words).toEqual([{ en: '2x-3=0', zh: 'x=3/2', wrong: ['x=-3/2', 'x=2/3', 'x=-2/3'] }]);
    expect(r.errors[0].reason).toBe('錯誤選項要剛好 3 個');
    expect(validateForBattle(r.words)).toBeNull();
    expect(parseWordText(serializeWords(r.words)).words).toEqual(r.words);
  });
});
