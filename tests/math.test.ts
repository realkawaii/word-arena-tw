import { describe, expect, it } from 'vitest';
import { QuestionDeck } from '../src/core/questions';
import { factorItem, linearItem, SAMPLE_LISTS } from '../src/data/samples';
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

  it('因式分解題：(ax + b)(cx + d) = 0，x 前面沒有負號，兩個根代回去都等於 0', () => {
    expect(factorItem(2, -5, 3, 2)).toEqual({
      en: '(2x \u2212 5)(3x + 2) = 0',
      zh: 'x = 5/2 或 \u22122/3',
      wrong: ['x = \u22125/2 或 2/3', 'x = 2/5 或 \u22123/2', 'x = 5 或 \u22122'],
    });
    const list = SAMPLE_LISTS.find((l) => l.id === 'builtin-math-factor')!;
    expect(isMathList(list)).toBe(true);
    expect(list.words.length).toBeGreaterThanOrEqual(20);
    const num = (t: string) => {
      const neg = t.startsWith('\u2212');
      const [n, d] = t.replace('\u2212', '').split('/');
      return (neg ? -1 : 1) * Number(n) / Number(d || 1);
    };
    const roots = (ans: string) => ans.replace('x = ', '').split(' 或 ').map(num);
    for (const w of list.words) {
      expect(w.en).not.toMatch(/\(\u2212/);
      const m = /^\((\d+)x ([+\u2212]) (\d+)\)\((\d+)x ([+\u2212]) (\d+)\) = 0$/.exec(w.en)!;
      expect(m).not.toBeNull();
      const a = Number(m[1]), b = (m[2] === '+' ? 1 : -1) * Number(m[3]);
      const c = Number(m[4]), d = (m[5] === '+' ? 1 : -1) * Number(m[6]);
      const [r1, r2] = roots(w.zh);
      expect(Math.abs(a * r1 + b)).toBeLessThan(1e-9);
      expect(Math.abs(c * r2 + d)).toBeLessThan(1e-9);
      // 4 個選項當成「兩個根的集合」也都不同（換順序不算不同）
      const sets = [w.zh, ...w.wrong!].map((x) => roots(x).sort((p, q) => p - q).join(','));
      expect(new Set(sets).size).toBe(4);
    }
  });
});

describe('找一半的平方', () => {
  it('整數、負數、分數的答案和錯誤選項', async () => {
    const { halfSquareItem } = await import('../src/data/samples');
    const a = halfSquareItem(5);
    expect(a.en).toBe('5 的一半的平方');
    expect(a.zh).toBe('25/4');
    expect(a.wrong).toEqual(['5/2', '25', '25/2']);
    const b = halfSquareItem(-3);
    expect(b.en).toBe('−3 的一半的平方');
    expect(b.zh).toBe('9/4');
    expect(b.wrong).toEqual(['−9/4', '−3/2', '9/2']);
    const c = halfSquareItem(2, 3);
    expect(c.en).toBe('2/3 的一半的平方');
    expect(c.zh).toBe('1/9');
    expect(c.wrong).toEqual(['1/3', '4/9', '2/9']);
    expect(halfSquareItem(6).zh).toBe('9');
  });

  it('每題 4 個選項都不重複', () => {
    const l = SAMPLE_LISTS.find((x) => x.id === 'builtin-math-half-square')!;
    expect(l.words.length).toBe(24);
    for (const w of l.words) {
      expect(w.wrong!.length).toBe(3);
      expect(new Set([w.zh, ...w.wrong!]).size).toBe(4);
    }
  });
});
