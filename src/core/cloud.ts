// 雲端同步：把使用者詞表存在 GitHub repo 裡的 data/wordlists.json。
// - 讀取不需要任何設定，所有裝置打開網頁就會自動拉最新詞表。
// - 上傳需要在該裝置輸入一次 GitHub 金鑰（只開這個 repo 的 Contents 讀寫權限）。
import {
  canonicalSync,
  getLocalSyncData,
  mergeSyncData,
  normalizeSyncData,
  onListsChanged,
  replaceLocalSyncData,
  sameSyncData,
  type SyncData,
} from './storage';
import { SHEET_SYNC_URL } from './cloud-config';

const KEY_TOKEN = 'wordarena.cloud.token';
const KEY_LAST = 'wordarena.cloud.last';
const FILE_PATH = 'data/wordlists.json';
const BRANCH = 'main';
// 不是從 GitHub Pages 打開（例如雙擊單檔 HTML）時，用這個 repo
const DEFAULT_OWNER = 'realkawaii';
const DEFAULT_REPO = 'word-arena-tw';

export type CloudStatus =
  | { kind: 'idle' }
  | { kind: 'syncing' }
  | { kind: 'ok'; at: number; pushed: boolean }
  | { kind: 'error'; message: string };

export interface RepoInfo {
  owner: string;
  repo: string;
}

export function repoInfo(): RepoInfo {
  try {
    const host = window.location.hostname;
    const m = /^([a-z0-9-]+)\.github\.io$/i.exec(host);
    if (m) {
      const seg = window.location.pathname.split('/').filter(Boolean)[0];
      if (seg && seg.indexOf('.') < 0) return { owner: m[1], repo: seg };
    }
  } catch {
    // ignore
  }
  return { owner: DEFAULT_OWNER, repo: DEFAULT_REPO };
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, v: string | null): void {
  try {
    if (v === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, v);
  } catch {
    // ignore
  }
}

export function getToken(): string {
  return (safeGet(KEY_TOKEN) || '').trim();
}
export function setToken(token: string): void {
  safeSet(KEY_TOKEN, token.trim() ? token.trim() : null);
}
/** 是否使用 Google 試算表同步（不需要金鑰，每台裝置都能上傳）。 */
export function sheetMode(): boolean {
  return !!SHEET_SYNC_URL;
}
export function canUpload(): boolean {
  return sheetMode() || !!getToken();
}
export function lastSyncAt(): number {
  const v = Number(safeGet(KEY_LAST) || 0);
  return isFinite(v) ? v : 0;
}

// ---------- base64 <-> UTF-8 ----------
function b64ToUtf8(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}
function utf8ToB64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 0x8000));
  }
  return btoa(bin);
}

// ---------- GitHub API ----------
interface Remote {
  data: SyncData;
  sha: string | null;
}

function apiUrl(): string {
  const r = repoInfo();
  return 'https://api.github.com/repos/' + r.owner + '/' + r.repo + '/contents/' + FILE_PATH;
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json' };
  const t = getToken();
  if (t) h.Authorization = 'Bearer ' + t;
  return h;
}

function httpError(status: number, action: string): Error {
  if (status === 401) return new Error('金鑰無效或已過期，請到「雲端設定」重新輸入');
  if (status === 403) return new Error(getToken() ? '金鑰沒有寫入權限，或 GitHub 暫時限制存取' : 'GitHub 暫時限制讀取次數，請稍後再試');
  if (status === 404) return new Error('找不到雲端儲存庫，請確認 repo 名稱');
  return new Error(action + '失敗（HTTP ' + status + '）');
}

function rawUrl(): string {
  const r = repoInfo();
  return 'https://raw.githubusercontent.com/' + r.owner + '/' + r.repo + '/' + BRANCH + '/' + FILE_PATH;
}

/** 沒有金鑰的裝置共用同一個網路時（例如整間教室），GitHub API 每小時讀取次數有限；
 * 被限制時改從 raw.githubusercontent.com 下載（可能慢幾分鐘才看到最新內容）。 */
async function fetchRaw(): Promise<Remote> {
  const res = await fetch(rawUrl() + '?t=' + Date.now(), { cache: 'no-store' });
  if (res.status === 404) return { data: { lists: [], deleted: {} }, sha: null };
  if (!res.ok) throw httpError(res.status, '讀取雲端詞表');
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(await res.text());
  } catch {
    parsed = null;
  }
  return { data: normalizeSyncData(parsed), sha: null };
}

async function fetchRemote(): Promise<Remote> {
  let res: Response;
  try {
    res = await fetch(apiUrl() + '?ref=' + BRANCH + '&t=' + Date.now(), { headers: headers(), cache: 'no-store' });
  } catch (e) {
    if (!getToken()) return fetchRaw();
    throw e;
  }
  if (!getToken() && (res.status === 403 || res.status === 429)) return fetchRaw();
  if (res.status === 404) {
    // 檔案還沒建立：repo 存在但沒有詞表
    return { data: { lists: [], deleted: {} }, sha: null };
  }
  if (!res.ok) throw httpError(res.status, '讀取雲端詞表');
  const body = await res.json();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(b64ToUtf8(String(body.content || '')));
  } catch {
    parsed = null;
  }
  return { data: normalizeSyncData(parsed), sha: typeof body.sha === 'string' ? body.sha : null };
}

async function putRemote(data: SyncData, sha: string | null): Promise<'ok' | 'conflict'> {
  const content = JSON.stringify(
    { app: 'word-arena', version: 1, updatedAt: Date.now(), lists: JSON.parse(canonicalSync(data)).lists, deleted: data.deleted },
    null,
    1,
  );
  const body: Record<string, unknown> = {
    message: '同步詞表（共 ' + data.lists.length + ' 份）',
    content: utf8ToB64(content),
    branch: BRANCH,
  };
  if (sha) body.sha = sha;
  const h = headers();
  h['Content-Type'] = 'application/json';
  const res = await fetch(apiUrl(), { method: 'PUT', headers: h, body: JSON.stringify(body) });
  if (res.status === 409 || res.status === 422) return 'conflict';
  if (!res.ok) throw httpError(res.status, '上傳詞表');
  return 'ok';
}

// ---------- Google 試算表 ----------
function sheetError(): Error {
  return new Error('雲端試算表暫時連不上，詞表先存在這台裝置');
}

async function fetchSheet(): Promise<SyncData> {
  const res = await fetch(SHEET_SYNC_URL + (SHEET_SYNC_URL.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' });
  if (!res.ok) throw sheetError();
  const body = await res.json();
  if (!body || body.error) throw sheetError();
  return normalizeSyncData(body);
}

/** 上傳到試算表：那邊會和現有內容合併，再把合併結果傳回來。 */
async function postSheet(data: SyncData): Promise<SyncData> {
  const res = await fetch(SHEET_SYNC_URL, {
    method: 'POST',
    // 用 text/plain 避免瀏覽器先送預檢請求（Apps Script 不支援）
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ lists: JSON.parse(canonicalSync(data)).lists, deleted: data.deleted }),
  });
  if (!res.ok) throw sheetError();
  const body = await res.json();
  if (!body || body.error) throw sheetError();
  return normalizeSyncData(body);
}

function emitData(): void {
  for (let i = 0; i < dataListeners.length; i++) dataListeners[i]();
}

async function syncSheetOnce(): Promise<boolean> {
  let remote = await fetchSheet();
  if (remote.lists.length === 0 && Object.keys(remote.deleted).length === 0) {
    // 試算表剛建好還是空的：先把原本放在 GitHub 的詞表搬進去
    try {
      remote = mergeSyncData(remote, (await fetchRaw()).data);
    } catch {
      // 搬不到就算了，至少會上傳這台裝置的詞表
    }
  }
  lastRemote = remote;
  let merged = mergeSyncData(getLocalSyncData(), remote);
  let pushed = false;
  if (!sameSyncData(merged, remote)) {
    const saved = await postSheet(merged);
    lastRemote = saved;
    pushed = true;
    // 上傳期間這台如果又改了，再合併一次
    merged = mergeSyncData(getLocalSyncData(), saved);
  }
  if (!sameSyncData(merged, getLocalSyncData())) {
    replaceLocalSyncData(merged);
    emitData();
  }
  return pushed;
}

// ---------- 同步流程 ----------
let status: CloudStatus = { kind: 'idle' };
const listeners: Array<(s: CloudStatus) => void> = [];
const dataListeners: Array<() => void> = [];
let running: Promise<void> | null = null;
let again = false;
let pushTimer: number | undefined;
let lastRemote: SyncData | null = null;

/** 這台裝置上有幾份詞表還沒出現在雲端（沒金鑰、或還沒上傳成功）。還沒連過雲端時回傳 -1。 */
export function localOnlyCount(): number {
  if (!lastRemote) return -1;
  const remote: Record<string, number> = {};
  for (let i = 0; i < lastRemote.lists.length; i++) remote[lastRemote.lists[i].id] = lastRemote.lists[i].updatedAt;
  const local = getLocalSyncData().lists;
  let n = 0;
  for (let i = 0; i < local.length; i++) {
    const r = remote[local[i].id];
    if (r === undefined || r < local[i].updatedAt) n++;
  }
  return n;
}

function setStatus(s: CloudStatus): void {
  status = s;
  for (let i = 0; i < listeners.length; i++) listeners[i](s);
}

export function getStatus(): CloudStatus {
  return status;
}

/** 訂閱同步狀態變化，回傳取消訂閱函式。 */
export function onStatus(fn: (s: CloudStatus) => void): () => void {
  listeners.push(fn);
  return function () {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
}

/** 雲端拉下來的資料讓這台裝置的詞表變了（介面要重畫）。 */
export function onRemoteData(fn: () => void): () => void {
  dataListeners.push(fn);
  return function () {
    const i = dataListeners.indexOf(fn);
    if (i >= 0) dataListeners.splice(i, 1);
  };
}

async function syncOnce(): Promise<void> {
  if (sheetMode()) {
    const p = await syncSheetOnce();
    safeSet(KEY_LAST, String(Date.now()));
    setStatus({ kind: 'ok', at: Date.now(), pushed: p });
    return;
  }
  let pushed = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const remote = await fetchRemote();
    const local = getLocalSyncData();
    const merged = mergeSyncData(local, remote.data);
    if (!sameSyncData(merged, local)) {
      replaceLocalSyncData(merged);
      for (let i = 0; i < dataListeners.length; i++) dataListeners[i]();
    }
    lastRemote = remote.data;
    if (!canUpload() || sameSyncData(merged, remote.data)) break;
    const r = await putRemote(merged, remote.sha);
    if (r === 'ok') {
      lastRemote = merged;
      pushed = true;
      break;
    }
    // 別台裝置剛好也在上傳：重新拉一次再合併
  }
  safeSet(KEY_LAST, String(Date.now()));
  setStatus({ kind: 'ok', at: Date.now(), pushed });
}

/** 立刻同步一次（下載、合併；有金鑰的話再上傳）。同時多次呼叫會排隊。 */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  setStatus({ kind: 'syncing' });
  running = (async () => {
    try {
      do {
        again = false;
        await syncOnce();
      } while (again);
    } catch (e) {
      const msg = e instanceof Error && e.message ? e.message : '同步失敗';
      setStatus({ kind: 'error', message: /fetch|network|Failed/i.test(msg) ? '連不上網路，詞表先存在這台裝置' : msg });
    } finally {
      running = null;
    }
  })();
  return running;
}

let started = false;
/** App 啟動時呼叫一次：先同步，之後詞表一改就自動上傳，回到網頁時再拉一次。 */
export function startCloudSync(): void {
  if (started) return;
  started = true;
  onListsChanged(function () {
    if (!canUpload()) return;
    if (pushTimer !== undefined) window.clearTimeout(pushTimer);
    pushTimer = window.setTimeout(function () {
      pushTimer = undefined;
      void syncNow();
    }, 800);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') void syncNow();
  });
  void syncNow();
}
