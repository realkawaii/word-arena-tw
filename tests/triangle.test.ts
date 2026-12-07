import { describe, expect, it } from 'vitest';
import { SAMPLE_LISTS } from '../src/data/samples';
import { centerOf, circumcenter, figureSvg, incenter, vertices } from '../src/core/geometry';
import { isMathList } from '../src/core/types';

const list = SAMPLE_LISTS.find((l) => l.id === 'builtin-math-triangle-centers')!;
const NAME = { circum: '外心', in: '內心', centroid: '重心' } as const;

describe('三角形三心題庫', () => {
  it('是數學題庫，每題 1 個答案 + 3 個不重複的錯誤選項', () => {
    expect(list).toBeTruthy();
    expect(isMathList(list)).toBe(true);
    for (const w of list.words) {
      expect(w.wrong!.length).toBe(3);
      expect(new Set([w.zh, ...w.wrong!]).size).toBe(4);
    }
  });

  it('看圖題的答案和圖上畫的心一致', () => {
    const figs = list.words.filter((w) => w.fig);
    expect(figs.length).toBeGreaterThanOrEqual(9);
    const kinds = new Set(figs.map((w) => w.fig!.center));
    expect(kinds.size).toBe(3);
    for (const w of figs) {
      expect(w.zh).toBe(NAME[w.fig!.center]);
      expect(w.fig!.lines[0]).not.toBe(w.fig!.lines[1]);
      expect(figureSvg(w.fig!)).toMatch(/^<svg[\s\S]*<\/svg>$/);
    }
  });

  it('外心到三頂點等距、內心到三邊等距', () => {
    for (const w of list.words.filter((x) => x.fig)) {
      const v = vertices(w.fig!);
      const o = circumcenter(v);
      const d = v.map((p) => Math.hypot(p[0] - o[0], p[1] - o[1]));
      expect(Math.abs(d[0] - d[1])).toBeLessThan(1e-6);
      expect(Math.abs(d[1] - d[2])).toBeLessThan(1e-6);
      const i = incenter(v);
      const dist = (a: number[], b: number[]) =>
        Math.abs((b[0] - a[0]) * (a[1] - i[1]) - (a[0] - i[0]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      const r = [dist(v[0], v[1]), dist(v[1], v[2]), dist(v[2], v[0])];
      expect(Math.abs(r[0] - r[1])).toBeLessThan(1e-6);
      expect(Math.abs(r[1] - r[2])).toBeLessThan(1e-6);
      expect(centerOf(w.fig!)).toBeTruthy();
    }
  });
});
