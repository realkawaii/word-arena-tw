import { describe, expect, it } from 'vitest';
import { parseWordText, serializeWords, validateForBattle } from '../src/core/wordlist';
import { SAMPLE_LISTS } from '../src/data/samples';
import { isMathList } from '../src/core/types';

describe('parseWordText', () => {
  it('parses space / comma / colon / phrase / tab / chinese-first / T-shirt', () => {
    const text = [
      'hurt 傷害',
      'hurt,傷害',
      'hurt：傷害',
      'hardly ever 幾乎從不',
      'look after 照顧；照看',
      'hurt\t傷害',
      '傷害 hurt',
      'T-shirt T恤衫',
    ].join('\n');
    const r = parseWordText(text);
    expect(r.errors).toEqual([]);
    expect(r.words.map((w) => w.en)).toEqual([
      'hurt',
      'hardly ever',
      'look after',
      'T-shirt',
    ]);
    expect(r.words[0].zh).toBe('傷害');
    expect(r.words[1]).toEqual({ en: 'hardly ever', zh: '幾乎從不' });
    expect(r.words[2]).toEqual({ en: 'look after', zh: '照顧；照看' });
    expect(r.words[3]).toEqual({ en: 'T-shirt', zh: 'T恤衫' });
    expect(r.duplicates).toEqual(['hurt', 'hurt', 'hurt', 'hurt']);
  });

  it('parses each format alone', () => {
    expect(parseWordText('hurt 傷害').words).toEqual([{ en: 'hurt', zh: '傷害' }]);
    expect(parseWordText('hurt,傷害').words).toEqual([{ en: 'hurt', zh: '傷害' }]);
    expect(parseWordText('hurt：傷害').words).toEqual([{ en: 'hurt', zh: '傷害' }]);
    expect(parseWordText('hardly ever 幾乎從不').words).toEqual([
      { en: 'hardly ever', zh: '幾乎從不' },
    ]);
    expect(parseWordText('look after 照顧；照看').words).toEqual([
      { en: 'look after', zh: '照顧；照看' },
    ]);
    expect(parseWordText('hurt\t傷害').words).toEqual([{ en: 'hurt', zh: '傷害' }]);
    expect(parseWordText('傷害 hurt').words).toEqual([{ en: 'hurt', zh: '傷害' }]);
    expect(parseWordText('T-shirt T恤衫').words).toEqual([{ en: 'T-shirt', zh: 'T恤衫' }]);
  });

  it('skips empty lines and # comments', () => {
    const text = ['', '# 註釋', '  # 也是註釋', 'cat 貓', '   ', 'dog 狗'].join('\n');
    const r = parseWordText(text);
    expect(r.words).toEqual([
      { en: 'cat', zh: '貓' },
      { en: 'dog', zh: '狗' },
    ]);
    expect(r.errors).toEqual([]);
  });

  it('reports missing english / chinese', () => {
    const r = parseWordText('傷害\ncat\n   ：  \n');
    expect(r.words).toEqual([]);
    expect(r.errors.map((e) => e.reason)).toEqual(['缺英文', '缺中文', '缺英文']);
    expect(r.errors[0].line).toBe(1);
    expect(r.errors[1].line).toBe(2);
  });

  it('keeps first duplicate and records later originals', () => {
    const r = parseWordText('Cat 貓\ncat 貓咪\nCAT 小貓');
    expect(r.words).toEqual([{ en: 'Cat', zh: '貓' }]);
    expect(r.duplicates).toEqual(['cat', 'CAT']);
  });

  it('serializes as en tab zh', () => {
    expect(serializeWords([{ en: 'cat', zh: '貓' }, { en: 'dog', zh: '狗' }])).toBe(
      'cat\t貓\ndog\t狗',
    );
  });
});

describe('validateForBattle', () => {
  it('requires 4 unique english and 4 unique chinese', () => {
    const four = [
      { en: 'a', zh: '一' },
      { en: 'b', zh: '二' },
      { en: 'c', zh: '三' },
      { en: 'd', zh: '四' },
    ];
    expect(validateForBattle(four)).toBeNull();
    expect(validateForBattle(four.slice(0, 3))).toBe('至少要 4 個不同的詞才能出 4 選 1');
    expect(
      validateForBattle([
        { en: 'a', zh: '一' },
        { en: 'b', zh: '一' },
        { en: 'c', zh: '三' },
        { en: 'd', zh: '四' },
      ]),
    ).toBe('至少要 4 個不同的詞才能出 4 選 1');
  });
});

describe('SAMPLE_LISTS', () => {
  it('has 8 builtin English lists with 14-20 unique words each', () => {
    const english = SAMPLE_LISTS.filter((l) => !isMathList(l));
    expect(english).toHaveLength(8);
    for (const list of english) {
      expect(list.id.slice(0, 8)).toBe('builtin-');
      expect(list.builtin).toBe(true);
      expect(list.unit).toBe('示例詞表');
      expect(list.createdAt).toBe(0);
      expect(list.words.length).toBeGreaterThanOrEqual(14);
      expect(list.words.length).toBeLessThanOrEqual(20);
      expect(validateForBattle(list.words)).toBeNull();
    }
    expect(english.map((l) => l.name)).toEqual([
      '動物',
      '顏色和數字',
      '水果和食物',
      '學校和文具',
      '身體和家人',
      '頻率副詞和日常',
      '常用動詞短語',
      '常用形容詞',
    ]);
    const adv = SAMPLE_LISTS.find((l) => l.name === '頻率副詞和日常')!;
    const ens = adv.words.map((w) => w.en);
    for (const need of [
      'always',
      'usually',
      'often',
      'sometimes',
      'hardly ever',
      'never',
      'exercise',
      'homework',
      'weekday',
    ]) {
      expect(ens).toContain(need);
    }
  });
});
