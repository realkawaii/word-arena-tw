import { describe, expect, it } from 'vitest';
import { mergeSyncData, normalizeSyncData, sameSyncData, type SyncData } from '../src/core/storage';
import type { WordList } from '../src/core/types';

function list(id: string, updatedAt: number, name = id): WordList {
  return { id, name, grade: '國小', unit: '', words: [{ en: 'cat', zh: '貓' }], builtin: false, createdAt: 1, updatedAt };
}

describe('雲端詞表合併', () => {
  it('兩邊各自新增的詞表都會保留', () => {
    const a: SyncData = { lists: [list('a', 10)], deleted: {} };
    const b: SyncData = { lists: [list('b', 20)], deleted: {} };
    const m = mergeSyncData(a, b);
    expect(m.lists.map((l) => l.id).sort()).toEqual(['a', 'b']);
  });

  it('同一份詞表取最後修改的版本', () => {
    const a: SyncData = { lists: [list('x', 10, '舊名')], deleted: {} };
    const b: SyncData = { lists: [list('x', 30, '新名')], deleted: {} };
    expect(mergeSyncData(a, b).lists[0].name).toBe('新名');
    expect(mergeSyncData(b, a).lists[0].name).toBe('新名');
  });

  it('在一台裝置刪除後，其他裝置同步也會刪掉', () => {
    const local: SyncData = { lists: [list('x', 10)], deleted: {} };
    const remote: SyncData = { lists: [], deleted: { x: 50 } };
    const m = mergeSyncData(local, remote);
    expect(m.lists).toEqual([]);
    expect(m.deleted.x).toBe(50);
  });

  it('刪除之後又在別台修改過，修改版本會留下來', () => {
    const local: SyncData = { lists: [list('x', 90)], deleted: {} };
    const remote: SyncData = { lists: [], deleted: { x: 50 } };
    expect(mergeSyncData(local, remote).lists.map((l) => l.id)).toEqual(['x']);
  });

  it('壞掉的雲端資料不會讓程式出錯，內建詞表 id 會被忽略', () => {
    expect(normalizeSyncData(null)).toEqual({ lists: [], deleted: {} });
    const d = normalizeSyncData({ lists: [{ id: 'builtin-animals', name: 'x', words: [] }, { id: 1 }, list('ok', 5)], deleted: { a: 'x', b: 3 } });
    expect(d.lists.map((l) => l.id)).toEqual(['ok']);
    expect(d.deleted).toEqual({ b: 3 });
  });

  it('內容一樣時判斷為相同（不必重複上傳）', () => {
    const a: SyncData = { lists: [list('a', 1), list('b', 2)], deleted: { z: 1 } };
    const b: SyncData = { lists: [list('b', 2), list('a', 1)], deleted: { z: 1 } };
    expect(sameSyncData(a, b)).toBe(true);
    expect(sameSyncData(a, { lists: [list('a', 1)], deleted: { z: 1 } })).toBe(false);
  });
});
