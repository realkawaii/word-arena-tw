import { SAMPLE_LISTS } from '../data/samples';
import { CHARACTER_ID_LIST, DEFAULT_CONFIG, type CharacterId, type Settings, type TriangleFigure, type WordEntry, type WordList } from './types';

const KEY_LISTS = 'wordarena.lists.v1';
const KEY_SETTINGS = 'wordarena.settings.v1';
const KEY_DELETED = 'wordarena.deleted.v1';

// 詞表有改動時通知（雲端同步用來自動上傳）
const changeListeners: Array<() => void> = [];
export function onListsChanged(fn: () => void): () => void {
  changeListeners.push(fn);
  return function () {
    const i = changeListeners.indexOf(fn);
    if (i >= 0) changeListeners.splice(i, 1);
  };
}
function emitChanged(): void {
  for (let i = 0; i < changeListeners.length; i++) {
    try {
      changeListeners[i]();
    } catch {
      // ignore
    }
  }
}

/** 刪除紀錄：詞表 id → 刪除時間。同步時用來讓其他裝置也刪掉。 */
export type DeletedMap = Record<string, number>;

function loadDeleted(): DeletedMap {
  try {
    const raw = readKey(KEY_DELETED);
    const v = raw ? JSON.parse(raw) : null;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: DeletedMap = {};
    for (const k in v) if (typeof v[k] === 'number') out[k] = v[k];
    return out;
  } catch {
    return {};
  }
}

function persistDeleted(d: DeletedMap): void {
  writeKey(KEY_DELETED, JSON.stringify(d));
}

const memStore: Record<string, string> = {};

function isCharId(v: unknown): v is CharacterId {
  return typeof v === 'string' && (CHARACTER_ID_LIST as readonly string[]).indexOf(v) >= 0;
}

function readKey(key: string): string | null {
  try {
    const ls = (globalThis as any).localStorage;
    if (ls && typeof ls.getItem === 'function') {
      return ls.getItem(key);
    }
  } catch {
    return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
  }
  return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
}

function writeKey(key: string, value: string): void {
  memStore[key] = value;
  try {
    const ls = (globalThis as any).localStorage;
    if (ls && typeof ls.setItem === 'function') {
      ls.setItem(key, value);
    }
  } catch {
    // 隱私模式 / file:// 寫失敗時退回記憶體
  }
}

function defaultSettings(): Settings {
  return {
    config: {
      maxHp: DEFAULT_CONFIG.maxHp,
      timePerQuestion: DEFAULT_CONFIG.timePerQuestion,
      damageLadder: DEFAULT_CONFIG.damageLadder.slice(),
      wrongHeal: DEFAULT_CONFIG.wrongHeal,
      superCharge: DEFAULT_CONFIG.superCharge,
      superDamage: DEFAULT_CONFIG.superDamage,
      shields: DEFAULT_CONFIG.shields,
      feedbackMs: DEFAULT_CONFIG.feedbackMs,
      mode: DEFAULT_CONFIG.mode,
      questionLimit: DEFAULT_CONFIG.questionLimit,
    },
    lastListId: null,
    chars: { p1: 'torchbun', p2: 'bubblefin' },
    names: { p1: '', p2: '' },
    muted: false,
    bgm: true,
  };
}

function isBuiltinId(id: string): boolean {
  return id.indexOf('builtin-') === 0;
}

function copyWord(w: any): WordEntry {
  const out: WordEntry = { en: w.en, zh: w.zh };
  if (Array.isArray(w.wrong)) {
    const wrong = w.wrong.filter(function (x: unknown) {
      return typeof x === 'string' && x.trim() !== '';
    }).slice(0, 3);
    if (wrong.length) out.wrong = wrong;
  }
  const fg = w.fig;
  if (
    fg && Array.isArray(fg.tri) && fg.tri.length === 6 && fg.tri.every((n: unknown) => typeof n === 'number' && isFinite(n as number)) &&
    (fg.center === 'circum' || fg.center === 'in' || fg.center === 'centroid') &&
    Array.isArray(fg.lines) && fg.lines.length === 2 && fg.lines.every((n: unknown) => n === 0 || n === 1 || n === 2) && fg.lines[0] !== fg.lines[1]
  ) {
    out.fig = { tri: fg.tri.slice() as TriangleFigure['tri'], center: fg.center, lines: [fg.lines[0], fg.lines[1]] };
  }
  return out;
}

function cloneList(list: WordList): WordList {
  return {
    id: list.id,
    name: list.name,
    grade: list.grade,
    unit: list.unit,
    builtin: list.builtin,
    createdAt: list.createdAt,
    updatedAt: list.updatedAt,
    words: list.words.map(function (w) {
      return copyWord(w);
    }),
  };
}

function loadUserLists(): WordList[] {
  const raw = readKey(KEY_LISTS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: WordList[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      if (!item || typeof item !== 'object') continue;
      if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
      if (!Array.isArray(item.words)) continue;
      out.push({
        id: item.id,
        name: item.name,
        grade: validGrade(item.grade),
        unit: typeof item.unit === 'string' ? item.unit : '',
        words: item.words
          .filter(function (w: any) {
            return w && typeof w.en === 'string' && typeof w.zh === 'string';
          })
          .map(function (w: any) {
            return copyWord(w);
          }),
        builtin: false,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : 0,
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : 0,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function persistUserLists(lists: WordList[]): void {
  writeKey(KEY_LISTS, JSON.stringify(lists));
}

function newListId(existing: Set<string>): string {
  let id = '';
  do {
    id = 'wl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  } while (existing.has(id));
  return id;
}

// 舊版（未改名）的年級值對應到新名稱，匯入舊詞表時不會變成「其他」。
const LEGACY_GRADES: Record<string, WordList['grade']> = {
  小學: '國小', 初中: '國中', 高中: '高中', 其他: '其他',
};

function validGrade(v: unknown): WordList['grade'] {
  if (v === '國小' || v === '國中' || v === '高中' || v === '其他') return v;
  if (typeof v === 'string' && LEGACY_GRADES[v]) return LEGACY_GRADES[v];
  return '其他';
}

function normalizeImported(item: any, existing: Set<string>, now: number): WordList | null {
  if (!item || typeof item !== 'object') return null;
  if (typeof item.name !== 'string' || item.name.trim() === '') return null;
  if (!Array.isArray(item.words)) return null;
  const words: WordList['words'] = [];
  for (let i = 0; i < item.words.length; i++) {
    const w = item.words[i];
    if (!w || typeof w.en !== 'string' || typeof w.zh !== 'string') return null;
    if (w.en.trim() === '' || w.zh.trim() === '') return null;
    words.push(copyWord(w));
  }
  let id = typeof item.id === 'string' && item.id.trim() !== '' ? item.id : newListId(existing);
  if (existing.has(id)) id = newListId(existing);
  return {
    id,
    name: item.name,
    grade: validGrade(item.grade),
    unit: typeof item.unit === 'string' ? item.unit : '',
    words,
    builtin: false,
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
  };
}

export function loadSettings(): Settings {
  const d = defaultSettings();
  const raw = readKey(KEY_SETTINGS);
  if (!raw) return d;
  try {
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return d;
    if (typeof p.muted === 'boolean') d.muted = p.muted;
    if (typeof p.bgm === 'boolean') d.bgm = p.bgm;
    if (p.lastListId === null || typeof p.lastListId === 'string') d.lastListId = p.lastListId;
    if (p.names && typeof p.names === 'object') {
      if (typeof p.names.p1 === 'string') d.names.p1 = p.names.p1;
      if (typeof p.names.p2 === 'string') d.names.p2 = p.names.p2;
    }
    if (p.chars && typeof p.chars === 'object') {
      d.chars.p1 = isCharId(p.chars.p1) ? p.chars.p1 : 'torchbun';
      d.chars.p2 = isCharId(p.chars.p2) ? p.chars.p2 : 'bubblefin';
    }
    if (p.config && typeof p.config === 'object') {
      const c = p.config;
      if (typeof c.maxHp === 'number') d.config.maxHp = c.maxHp;
      if (typeof c.timePerQuestion === 'number') d.config.timePerQuestion = c.timePerQuestion;
      if (Array.isArray(c.damageLadder) && c.damageLadder.length > 0) {
        const ladder: number[] = [];
        for (let i = 0; i < c.damageLadder.length; i++) {
          if (typeof c.damageLadder[i] === 'number') ladder.push(c.damageLadder[i]);
        }
        if (ladder.length > 0) d.config.damageLadder = ladder;
      }
      if (typeof c.wrongHeal === 'number') d.config.wrongHeal = c.wrongHeal;
      if (typeof c.superCharge === 'number') d.config.superCharge = c.superCharge;
      if (typeof c.superDamage === 'number') d.config.superDamage = c.superDamage;
      if (typeof c.shields === 'number') d.config.shields = c.shields;
      if (typeof c.feedbackMs === 'number') d.config.feedbackMs = c.feedbackMs;
      if (c.mode === 'en2zh' || c.mode === 'zh2en' || c.mode === 'mixed') d.config.mode = c.mode;
      if (typeof c.questionLimit === 'number' && c.questionLimit >= 0) d.config.questionLimit = Math.floor(c.questionLimit);
    }
    return d;
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    writeKey(KEY_SETTINGS, JSON.stringify(s));
  } catch {
    // ignore
  }
}

export function loadLists(): WordList[] {
  const builtin = SAMPLE_LISTS.map(cloneList);
  const users = loadUserLists().slice();
  users.sort(function (a, b) {
    return b.updatedAt - a.updatedAt;
  });
  return builtin.concat(users);
}

export function getList(id: string): WordList | null {
  const all = loadLists();
  for (let i = 0; i < all.length; i++) {
    if (all[i].id === id) return all[i];
  }
  return null;
}

export function saveList(list: WordList): void {
  if (list.builtin || isBuiltinId(list.id)) return;
  const users = loadUserLists();
  const now = Date.now();
  const saved = cloneList(list);
  saved.builtin = false;
  saved.updatedAt = now;
  if (!saved.id) {
    const ids = new Set(loadLists().map(function (l) { return l.id; }));
    saved.id = newListId(ids);
  }
  let found = false;
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === saved.id) {
      users[i] = saved;
      found = true;
      break;
    }
  }
  if (!found) users.push(saved);
  persistUserLists(users);
  emitChanged();
}

export function deleteList(id: string): void {
  if (isBuiltinId(id)) return;
  const users = loadUserLists().filter(function (l) {
    return l.id !== id;
  });
  persistUserLists(users);
  const deleted = loadDeleted();
  deleted[id] = Date.now();
  persistDeleted(deleted);
  emitChanged();
}

export function exportListsJson(lists: WordList[]): string {
  const exported = lists.map(function (l) {
    const c = cloneList(l);
    c.builtin = false;
    return c;
  });
  return JSON.stringify({
    app: 'word-arena',
    version: 1,
    exportedAt: Date.now(),
    lists: exported,
  });
}

export function importListsJson(
  json: string,
): { added: number; skipped: number; error: string | null } {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { added: 0, skipped: 0, error: '詞表資料不是有效的 JSON' };
  }
  let items: unknown[];
  if (Array.isArray(data)) {
    items = data;
  } else if (data && typeof data === 'object' && Array.isArray((data as any).lists)) {
    items = (data as any).lists;
  } else {
    return { added: 0, skipped: 0, error: '詞表資料格式不對' };
  }

  const existing = new Set(
    loadLists().map(function (l) {
      return l.id;
    }),
  );
  const users = loadUserLists();
  let added = 0;
  let skipped = 0;
  const now = Date.now();
  for (let i = 0; i < items.length; i++) {
    const list = normalizeImported(items[i], existing, now);
    if (!list) {
      skipped += 1;
      continue;
    }
    existing.add(list.id);
    users.push(list);
    added += 1;
  }
  persistUserLists(users);
  if (added > 0) emitChanged();
  return { added, skipped, error: null };
}

// ---------- 雲端同步用 ----------

export interface SyncData {
  lists: WordList[];
  deleted: DeletedMap;
}

/** 這台裝置上的使用者詞表與刪除紀錄。 */
export function getLocalSyncData(): SyncData {
  return { lists: loadUserLists(), deleted: loadDeleted() };
}

/** 把任意來源的資料整理成合法的 SyncData（壞掉的項目丟掉）。 */
export function normalizeSyncData(raw: any): SyncData {
  const lists: WordList[] = [];
  const deleted: DeletedMap = {};
  if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.lists)) {
      for (let i = 0; i < raw.lists.length; i++) {
        const item = raw.lists[i];
        if (!item || typeof item.id !== 'string' || typeof item.name !== 'string' || !Array.isArray(item.words)) continue;
        if (isBuiltinId(item.id)) continue;
        lists.push({
          id: item.id,
          name: item.name,
          grade: validGrade(item.grade),
          unit: typeof item.unit === 'string' ? item.unit : '',
          words: item.words
            .filter(function (w: any) {
              return w && typeof w.en === 'string' && typeof w.zh === 'string';
            })
            .map(function (w: any) {
              return copyWord(w);
            }),
          builtin: false,
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : 0,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : 0,
        });
      }
    }
    if (raw.deleted && typeof raw.deleted === 'object') {
      for (const k in raw.deleted) if (typeof raw.deleted[k] === 'number') deleted[k] = raw.deleted[k];
    }
  }
  return { lists, deleted };
}

/** 合併兩邊：同一份詞表取較新的；刪除時間比最後修改晚的就刪掉。 */
export function mergeSyncData(a: SyncData, b: SyncData): SyncData {
  const deleted: DeletedMap = {};
  const addDel = function (d: DeletedMap) {
    for (const k in d) if (!(k in deleted) || d[k] > deleted[k]) deleted[k] = d[k];
  };
  addDel(a.deleted);
  addDel(b.deleted);
  const byId: Record<string, WordList> = {};
  const order: string[] = [];
  const addList = function (l: WordList) {
    const cur = byId[l.id];
    if (!cur) {
      byId[l.id] = l;
      order.push(l.id);
    } else if (l.updatedAt > cur.updatedAt) {
      byId[l.id] = l;
    }
  };
  a.lists.forEach(addList);
  b.lists.forEach(addList);
  const lists: WordList[] = [];
  for (let i = 0; i < order.length; i++) {
    const l = byId[order[i]];
    if (l.id in deleted && deleted[l.id] >= l.updatedAt) continue;
    lists.push(l);
  }
  return { lists, deleted };
}

/** 兩份資料內容是否相同（用來判斷要不要上傳／重畫）。 */
export function sameSyncData(a: SyncData, b: SyncData): boolean {
  return canonicalSync(a) === canonicalSync(b);
}

export function canonicalSync(d: SyncData): string {
  const lists = d.lists.slice().sort(function (x, y) {
    return x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
  }).map(function (l) {
    return { id: l.id, name: l.name, grade: l.grade, unit: l.unit, words: l.words, createdAt: l.createdAt, updatedAt: l.updatedAt };
  });
  const keys = Object.keys(d.deleted).sort();
  const deleted: DeletedMap = {};
  for (let i = 0; i < keys.length; i++) deleted[keys[i]] = d.deleted[keys[i]];
  return JSON.stringify({ lists, deleted });
}

/** 用同步結果覆蓋這台裝置的資料（不觸發 onListsChanged，避免來回上傳）。 */
export function replaceLocalSyncData(d: SyncData): void {
  persistUserLists(d.lists.map(cloneList));
  persistDeleted(d.deleted);
}
