import type { MountFn } from '../../app';
import { isMathList, type Grade, type WordEntry, type WordList } from '../../core/types';
import {
  deleteList,
  exportListsJson,
  getList,
  importListsJson,
  loadLists,
  saveList,
} from '../../core/storage';
import { parseWordText, serializeWords, validateForBattle, type ParseError } from '../../core/wordlist';
import { h, onTap, uid } from '../common/dom';
import { canUpload, getStatus, localOnlyCount, sheetMode, getToken, onRemoteData, onStatus, repoInfo, setToken, syncNow, type CloudStatus } from '../../core/cloud';

type FilterKey = '全部' | '國小' | '國中' | '數學' | '我的';

interface ParseResult {
  words: WordEntry[];
  errors: ParseError[];
  duplicates: string[];
}

interface Editor {
  mode: 'new' | 'edit';
  id: string;
  name: string;
  grade: Grade;
  unit: string;
  text: string;
  builtin: boolean;
  createdAt: number;
  snapName: string;
  snapGrade: Grade;
  snapUnit: string;
  snapText: string;
}

const FILTERS: FilterKey[] = ['全部', '國小', '國中', '數學', '我的'];
const GRADES: Grade[] = ['國小', '國中', '高中', '其他'];
const PLACEHOLDER =
  'hurt 傷害\n' + 'often,常常；時常\n' + 'hardly ever\t幾乎從不';

function hashQuery(): URLSearchParams {
  const raw = location.hash.charAt(0) === '#' ? location.hash.slice(1) : location.hash;
  const i = raw.indexOf('?');
  return new URLSearchParams(i >= 0 ? raw.slice(i + 1) : '');
}

function setHash(query: string) {
  const next = query ? '#lists?' + query : '#lists';
  if (location.hash === next) return;
  try {
    history.replaceState(null, '', next);
  } catch {
    location.hash = next;
  }
}

function ymd(d = new Date()): string {
  const p = (n: number) => (n < 10 ? '0' : '') + n;
  return String(d.getFullYear()) + p(d.getMonth() + 1) + p(d.getDate());
}

function emptyParse(): ParseResult {
  return { words: [], errors: [], duplicates: [] };
}

function findList(id: string): WordList | null {
  const direct = getList(id);
  if (direct) return direct;
  const all = loadLists();
  for (let i = 0; i < all.length; i++) {
    if (all[i].id === id) return all[i];
  }
  return null;
}

function matchesFilter(list: WordList, filter: FilterKey): boolean {
  if (filter === '全部') return true;
  if (filter === '我的') return !list.builtin;
  if (filter === '數學') return isMathList(list);
  return list.grade === filter && !isMathList(list);
}

export const mountLists: MountFn = (root, ctx, params) => {
  let alive = true;
  let view: 'browse' | 'editor' = 'browse';
  let filter: FilterKey = '全部';
  let editor: Editor | null = null;
  let parsed: ParseResult = emptyParse();
  let battleWarn: string | null = null;
  let parseTimer: number | undefined;
  let toastTimer: number | undefined;
  let pageOff: Array<() => void> = [];
  let toastEl: HTMLElement | null = null;
  let modalEl: HTMLElement | null = null;

  const shell = h('div', { class: 'ls-root bg-stripes' });
  const page = h('div', { class: 'ls-page' });
  const fileInput = h('input', {
    class: 'ls-file',
    type: 'file',
    accept: '.json,application/json',
  }) as HTMLInputElement;

  shell.appendChild(page);
  shell.appendChild(fileInput);
  root.appendChild(shell);

  function tap(el: HTMLElement, fn: (e: PointerEvent) => void) {
    pageOff.push(onTap(el, fn));
  }

  function clearPage() {
    for (let i = 0; i < pageOff.length; i++) pageOff[i]();
    pageOff = [];
    page.innerHTML = '';
  }

  function showToast(msg: string) {
    if (!alive) return;
    if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    if (toastTimer !== undefined) window.clearTimeout(toastTimer);
    toastEl = h('div', { class: 'toast' }, msg);
    shell.appendChild(toastEl);
    toastTimer = window.setTimeout(() => {
      if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
      toastEl = null;
      toastTimer = undefined;
    }, 2400);
  }

  function closeModal() {
    if (modalEl && modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
    modalEl = null;
  }

  function showModal(opts: { title: string; body: string; ok: string; okClass: string; onOk: () => void }) {
    closeModal();
    const okBtn = h('button', { type: 'button', class: 'btn ' + opts.okClass }, opts.ok);
    const cancelBtn = h('button', { type: 'button', class: 'btn btn-ghost' }, '取消');
    const mask = h(
      'div',
      { class: 'modal-mask' },
      h('div', { class: 'modal' }, h('h2', null, opts.title), h('p', null, opts.body), h('div', { class: 'actions' }, cancelBtn, okBtn)),
    );
    modalEl = mask;
    const offOk = onTap(okBtn, () => {
      offOk();
      offCancel();
      offMask();
      closeModal();
      opts.onOk();
    });
    const offCancel = onTap(cancelBtn, () => {
      offOk();
      offCancel();
      offMask();
      closeModal();
    });
    const offMask = onTap(mask, (e) => {
      if (e.target !== mask) return;
      offOk();
      offCancel();
      offMask();
      closeModal();
    });
    shell.appendChild(mask);
  }

  function isDirty(): boolean {
    if (!editor) return false;
    return (
      editor.name !== editor.snapName ||
      editor.grade !== editor.snapGrade ||
      editor.unit !== editor.snapUnit ||
      editor.text !== editor.snapText
    );
  }

  function canSave(): boolean {
    if (!editor || editor.builtin) return false;
    return editor.name.trim().length > 0 && parsed.words.length > 0;
  }

  function runParse() {
    if (!alive || !editor) return;
    try {
      parsed = parseWordText(editor.text);
    } catch {
      parsed = {
        words: [],
        errors: [{ line: 1, text: '', reason: '解析失敗' }],
        duplicates: [],
      };
    }
    try {
      battleWarn = validateForBattle(parsed.words);
    } catch {
      battleWarn = '這份詞表還不能用來對戰';
    }
  }

  function parseNow() {
    if (parseTimer !== undefined) {
      window.clearTimeout(parseTimer);
      parseTimer = undefined;
    }
    runParse();
  }

  function scheduleParse(update: () => void) {
    if (parseTimer !== undefined) window.clearTimeout(parseTimer);
    parseTimer = window.setTimeout(() => {
      parseTimer = undefined;
      runParse();
      update();
    }, 200);
  }

  function snapshot(ed: Editor) {
    ed.snapName = ed.name;
    ed.snapGrade = ed.grade;
    ed.snapUnit = ed.unit;
    ed.snapText = ed.text;
  }

  function goBrowse() {
    view = 'browse';
    editor = null;
    parsed = emptyParse();
    battleWarn = null;
    if (parseTimer !== undefined) {
      window.clearTimeout(parseTimer);
      parseTimer = undefined;
    }
    setHash('');
    paintBrowse();
  }

  function leaveEditor() {
    if (isDirty()) {
      showModal({
        title: '放棄修改？',
        body: '還沒儲存，離開後改動會丟掉。',
        ok: '放棄',
        okClass: 'btn-danger',
        onOk: goBrowse,
      });
      return;
    }
    goBrowse();
  }

  function openNew() {
    const ed: Editor = {
      mode: 'new',
      id: uid('list-'),
      name: '',
      grade: '國小',
      unit: '',
      text: '',
      builtin: false,
      createdAt: Date.now(),
      snapName: '',
      snapGrade: '國小',
      snapUnit: '',
      snapText: '',
    };
    snapshot(ed);
    editor = ed;
    view = 'editor';
    parsed = emptyParse();
    try {
      battleWarn = validateForBattle([]);
    } catch {
      battleWarn = '這份詞表還不能用來對戰';
    }
    setHash('new=1');
    paintEditor();
  }

  function openExisting(id: string) {
    const list = findList(id);
    if (!list) {
      showToast('找不到這份詞表');
      goBrowse();
      return;
    }
    let text = '';
    try {
      text = serializeWords(list.words);
    } catch {
      text = list.words
        .map((w) => w.en + '\t' + w.zh)
        .join('\n');
    }
    const ed: Editor = {
      mode: 'edit',
      id: list.id,
      name: list.name,
      grade: list.grade,
      unit: list.unit || '',
      text,
      builtin: list.builtin,
      createdAt: list.createdAt,
      snapName: list.name,
      snapGrade: list.grade,
      snapUnit: list.unit || '',
      snapText: text,
    };
    editor = ed;
    view = 'editor';
    setHash('edit=' + encodeURIComponent(list.id));
    parseNow();
    paintEditor();
  }

  function doSave() {
    if (!editor || editor.builtin) return;
    parseNow();
    if (!canSave()) return;
    const now = Date.now();
    const list: WordList = {
      id: editor.id,
      name: editor.name.trim(),
      grade: editor.grade,
      unit: editor.unit.trim(),
      words: parsed.words.slice(),
      builtin: false,
      createdAt: editor.mode === 'new' ? now : editor.createdAt,
      updatedAt: now,
    };
    saveList(list);
    goBrowse();
    if (canUpload()) showToast('已儲存，正在上傳到雲端');
    else warnNoKey('『' + list.name + '』已存在這台裝置。');
  }

  function doDelete() {
    if (!editor || editor.builtin || editor.mode !== 'edit') return;
    const id = editor.id;
    const name = editor.name.trim() || '這份詞表';
    showModal({
      title: '刪除『' + name + '』？',
      body: '刪除後找不回來',
      ok: '刪除',
      okClass: 'btn-danger',
      onOk: () => {
        deleteList(id);
        goBrowse();
        if (canUpload()) showToast('已刪除');
        else warnNoKey('已在這台裝置刪除。');
      },
    });
  }

  function copyBuiltin() {
    if (!editor || !editor.builtin) return;
    editor.mode = 'new';
    editor.id = uid('list-');
    editor.builtin = false;
    editor.name = editor.name + '（副本）';
    editor.createdAt = Date.now();
    snapshot(editor);
    setHash('new=1');
    parseNow();
    paintEditor();
  }

  function doExport() {
    const userLists = loadLists().filter((l) => !l.builtin);
    if (!userLists.length) {
      showToast('沒有可匯出的使用者詞表');
      return;
    }
    let json = '';
    try {
      json = exportListsJson(userLists);
    } catch {
      showToast('匯出失敗');
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', {
      href: url,
      download: '單字擂台詞表-' + ymd() + '.json',
      style: { display: 'none' },
    }) as HTMLAnchorElement;
    document.body.appendChild(a);
    a.click();
    if (a.parentNode) a.parentNode.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('已匯出 ' + userLists.length + ' 份');
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (!alive) return;
      const text = String(reader.result || '');
      let result: { added: number; skipped: number; error: string | null };
      try {
        result = importListsJson(text);
      } catch {
        showToast('匯入失敗');
        return;
      }
      if (result.error) {
        showToast(result.error);
        return;
      }
      if (view === 'browse') paintBrowse();
      if (canUpload() || result.added === 0) showToast('匯入 ' + result.added + ' 份，跳過 ' + result.skipped + ' 份');
      else warnNoKey('匯入了 ' + result.added + ' 份詞表，存在這台裝置。');
    };
    reader.onerror = () => showToast('讀取檔案失敗');
    reader.readAsText(file, 'utf-8');
  });

  // ---------- 雲端同步 ----------
  let cloudText: HTMLElement | null = null;

  /** 沒有金鑰的裝置存了詞表：講清楚其他電腦看不到，並可直接去設定金鑰。 */
  function warnNoKey(what: string) {
    showModal({
      title: '其他電腦還看不到',
      body: what + '這台裝置還沒設定 GitHub 金鑰，所以只存在這台，不會上傳到雲端。設定金鑰後，這台的詞表會自動上傳，其他電腦打開遊戲就看得到。',
      ok: '現在設定金鑰',
      okClass: 'btn-primary',
      onOk: () => showCloudSettings(),
    });
  }

  function cloudLabel(st: CloudStatus): string {
    const pending = localOnlyCount();
    const mode = canUpload() ? '' : pending > 0 ? '（有 ' + pending + ' 份只存在這台，其他電腦看不到）' : '（這台只下載）';
    if (st.kind === 'syncing') return '同步中…';
    if (st.kind === 'error') return st.message;
    if (st.kind === 'ok') {
      const d = new Date(st.at);
      const p = (n: number) => (n < 10 ? '0' : '') + n;
      return '已同步 ' + p(d.getHours()) + ':' + p(d.getMinutes()) + mode;
    }
    return '雲端詞表' + mode;
  }

  function paintCloud() {
    if (!cloudText) return;
    const st = getStatus();
    cloudText.textContent = cloudLabel(st);
    cloudText.className = 'ls-cloud-text' + (st.kind === 'error' || (!canUpload() && localOnlyCount() > 0) ? ' err' : '');
  }

  function showCloudSettings() {
    closeModal();
    if (sheetMode()) {
      showModal({
        title: '雲端詞表',
        body: '詞表存在老師的 Google 試算表裡，不用金鑰：每台裝置新增、修改、刪除詞表都會自動上傳，其他裝置打開遊戲（或切回遊戲畫面）就會看到。',
        ok: '立即同步',
        okClass: 'btn-primary',
        onOk: () => {
          showToast('正在同步…');
          void syncNow();
        },
      });
      return;
    }
    const r = repoInfo();
    const input = h('input', {
      class: 'ls-input ls-token-input',
      type: 'password',
      placeholder: '貼上 GitHub 金鑰（github_pat_ 開頭）',
      autocomplete: 'off',
    }) as HTMLInputElement;
    input.value = getToken();
    const saveBtn = h('button', { type: 'button', class: 'btn btn-primary' }, '儲存並同步');
    const clearBtn = h('button', { type: 'button', class: 'btn btn-danger' }, '移除金鑰');
    const cancelBtn = h('button', { type: 'button', class: 'btn btn-ghost' }, '關閉');
    const mask = h(
      'div',
      { class: 'modal-mask' },
      h(
        'div',
        { class: 'modal ls-cloud-modal' },
        h('h2', null, '雲端詞表設定'),
        h(
          'p',
          null,
          '詞表存放在 GitHub：' + r.owner + '/' + r.repo + '。每台裝置打開網頁都會自動下載最新詞表。',
        ),
        h(
          'p',
          { class: 'ls-cloud-help' },
          canUpload()
            ? '這台裝置已設定金鑰：新增、修改、刪除詞表都會自動上傳。'
            : '這台裝置目前只會下載。要讓它也能上傳，請輸入 GitHub 金鑰（只需輸入一次，只存在這台裝置）。',
        ),
        input,
        h('div', { class: 'actions' }, cancelBtn, getToken() ? clearBtn : null, saveBtn),
      ),
    );
    modalEl = mask;
    shell.appendChild(mask);
    const offs: Array<() => void> = [];
    const done = () => {
      for (let i = 0; i < offs.length; i++) offs[i]();
      closeModal();
    };
    offs.push(onTap(saveBtn, () => {
      const v = input.value.trim();
      if (!v) {
        showToast('請先貼上金鑰');
        return;
      }
      setToken(v);
      done();
      paintCloud();
      showToast('已儲存金鑰，正在同步…');
      void syncNow();
    }));
    offs.push(onTap(clearBtn, () => {
      setToken('');
      done();
      paintCloud();
      showToast('已移除金鑰，這台裝置改成只下載');
    }));
    offs.push(onTap(cancelBtn, done));
  }

  pageOff.push(onStatus((st) => {
    if (!alive) return;
    paintCloud();
    if (st.kind === 'error') showToast(st.message);
  }));
  const offRemote = onRemoteData(() => {
    if (alive && view === 'browse') paintBrowse();
  });

  function paintBrowse() {
    clearPage();
    const lists = loadLists().filter((l) => matchesFilter(l, filter));

    const back = h('button', { type: 'button', class: 'btn btn-ghost ls-back' }, '← 返回');
    tap(back, () => ctx.go('home'));

    const chips = FILTERS.map((key) => {
      const chip = h('div', { class: 'chip' + (filter === key ? ' on' : ''), dataset: { filter: key } }, key);
      tap(chip, () => {
        if (filter === key) return;
        filter = key;
        paintBrowse();
      });
      return chip;
    });

    const cards = lists.map((list) => {
      const card = h(
        'div',
        { class: 'panel ls-card', dataset: { id: list.id } },
        list.builtin ? h('div', { class: 'ls-badge' }, '內建') : null,
        h('div', { class: 'ls-card-name' }, list.name),
        h(
          'div',
          { class: 'ls-card-meta' },
          h('span', { class: 'ls-tag' }, list.grade),
          list.unit ? h('span', { class: 'ls-unit' }, list.unit) : null,
        ),
        h('div', { class: 'ls-count' }, String(list.words.length) + (isMathList(list) ? ' 題' : ' 詞')),
      );
      tap(card, () => openExisting(list.id));
      return card;
    });

    const empty = h(
      'div',
      { class: 'ls-empty' },
      loadLists().length === 0 ? '還沒有詞表，點下面「＋ 新建詞表」開始。' : '這個分類還沒有詞表',
    );

    const btnNew = h('button', { type: 'button', class: 'btn btn-primary' }, '＋ 新建詞表');
    const btnExport = h('button', { type: 'button', class: 'btn btn-ghost' }, '匯出全部');
    const btnImport = h('button', { type: 'button', class: 'btn btn-ghost' }, '匯入');
    tap(btnNew, openNew);
    tap(btnExport, doExport);
    tap(btnImport, () => fileInput.click());

    cloudText = h('span', { class: 'ls-cloud-text' });
    const btnSync = h('button', { type: 'button', class: 'btn btn-ghost ls-cloud-btn' }, '立即同步');
    const btnCloud = h('button', { type: 'button', class: 'btn btn-ghost ls-cloud-btn' }, '雲端設定');
    tap(btnSync, () => void syncNow());
    tap(btnCloud, showCloudSettings);
    const cloudBox = h('div', { class: 'ls-cloud' }, cloudText, btnSync, btnCloud);
    paintCloud();

    page.appendChild(
      h(
        'div',
        { class: 'ls-col' },
        h('div', { class: 'ls-head' }, back, h('div', { class: 'ls-title' }, '詞表管理'), cloudBox),
        h('div', { class: 'ls-filters' }, chips),
        h('div', { class: 'ls-grid-wrap ls-scroll' }, h('div', { class: 'ls-grid' }, cards.length ? cards : empty)),
        h('div', { class: 'ls-foot' }, btnNew, btnExport, btnImport),
      ),
    );
  }

  function paintEditor() {
    clearPage();
    const ed = editor;
    if (!ed) return;

    const locked = ed.builtin;
    const titleText = ed.builtin ? '內建詞表' : ed.mode === 'new' ? '新建詞表' : '編輯詞表';

    const nameInput = h('input', {
      class: 'ls-input ls-name',
      type: 'text',
      placeholder: '給這份詞表起個名',
      maxlength: '48',
    }) as HTMLInputElement;
    nameInput.value = ed.name;
    nameInput.readOnly = locked;

    const unitInput = h('input', {
      class: 'ls-input ls-unit-input',
      type: 'text',
      placeholder: '例：三上 Unit 2',
      maxlength: '40',
    }) as HTMLInputElement;
    unitInput.value = ed.unit;
    unitInput.readOnly = locked;

    const gradeChips: HTMLElement[] = [];
    for (let gi = 0; gi < GRADES.length; gi++) {
      const g = GRADES[gi];
      const chip = h(
        'div',
        { class: 'chip' + (ed.grade === g ? ' on' : '') + (locked ? ' ls-chip-lock' : ''), dataset: { grade: g } },
        g,
      );
      if (!locked) {
        tap(chip, () => {
          if (!editor) return;
          editor.grade = g;
          for (let i = 0; i < gradeChips.length; i++) {
            if (gradeChips[i].getAttribute('data-grade') === g) gradeChips[i].classList.add('on');
            else gradeChips[i].classList.remove('on');
          }
        });
      }
      gradeChips.push(chip);
    }

    const textarea = h('textarea', {
      class: 'ls-textarea' + (locked ? ' ls-textarea-ro' : ''),
      placeholder: PLACEHOLDER,
      spellcheck: false,
    }) as HTMLTextAreaElement;
    textarea.value = ed.text;
    textarea.readOnly = locked;

    const statOk = h('div', { class: 'ls-stat ls-stat-ok' }, '');
    const statBad = h('div', { class: 'ls-stat ls-stat-bad' }, '');
    const statDup = h('div', { class: 'ls-stat ls-stat-dup' }, '');
    const wordBox = h('div', { class: 'ls-preview-list ls-scroll' });
    const errBox = h('div', { class: 'ls-err-list ls-scroll' });
    const battleBox = h('div', { class: 'ls-battle-warn' });

    const saveBtn = h('button', { type: 'button', class: 'btn btn-primary' }, '儲存') as HTMLButtonElement;
    const cancelBtn = h('button', { type: 'button', class: 'btn btn-ghost' }, '取消');
    const delBtn = h('button', { type: 'button', class: 'btn btn-danger' }, '刪除');
    const copyBtn = h('button', { type: 'button', class: 'btn btn-primary' }, '複製一份來改');

    function syncSave() {
      const ok = canSave();
      saveBtn.disabled = !ok;
      if (ok) saveBtn.classList.remove('disabled');
      else saveBtn.classList.add('disabled');
    }

    function paintPreview() {
      statOk.textContent = '識別 ' + parsed.words.length + ' 個詞';
      if (parsed.errors.length) {
        statBad.style.display = '';
        statBad.textContent = parsed.errors.length + ' 行有問題';
      } else {
        statBad.style.display = 'none';
      }
      if (parsed.duplicates.length) {
        statDup.style.display = '';
        statDup.textContent = parsed.duplicates.length + ' 個重複已合併';
      } else {
        statDup.style.display = 'none';
      }

      wordBox.innerHTML = '';
      if (!parsed.words.length) {
        wordBox.appendChild(h('div', { class: 'ls-preview-empty' }, '左邊寫詞，這裡會立刻出現。'));
      } else {
        for (let i = 0; i < parsed.words.length; i++) {
          const w = parsed.words[i];
          wordBox.appendChild(
            h('div', { class: 'ls-word-row' }, h('span', { class: 'ls-en' }, w.en), h('span', { class: 'ls-zh' }, w.zh)),
          );
        }
      }

      errBox.innerHTML = '';
      if (parsed.errors.length) {
        errBox.style.display = '';
        errBox.appendChild(h('div', { class: 'ls-preview-label' }, '問題行'));
        for (let i = 0; i < parsed.errors.length; i++) {
          const err = parsed.errors[i];
          errBox.appendChild(
            h('div', { class: 'ls-err-item' }, '第 ' + err.line + ' 行：' + err.text + ' —— ' + err.reason),
          );
        }
      } else {
        errBox.style.display = 'none';
      }

      if (battleWarn) {
        battleBox.style.display = '';
        battleBox.textContent = battleWarn;
      } else {
        battleBox.style.display = 'none';
      }
      syncSave();
    }

    nameInput.addEventListener('input', () => {
      if (!editor) return;
      editor.name = nameInput.value;
      syncSave();
    });
    unitInput.addEventListener('input', () => {
      if (!editor) return;
      editor.unit = unitInput.value;
    });
    textarea.addEventListener('input', () => {
      if (!editor) return;
      editor.text = textarea.value;
      scheduleParse(paintPreview);
    });

    tap(saveBtn, doSave);
    tap(cancelBtn, leaveEditor);
    tap(delBtn, doDelete);
    tap(copyBtn, copyBuiltin);

    const footBtns = locked
      ? [copyBtn, cancelBtn]
      : ed.mode === 'edit'
        ? [saveBtn, cancelBtn, delBtn]
        : [saveBtn, cancelBtn];

    page.appendChild(
      h(
        'div',
        { class: 'ls-col' },
        h('div', { class: 'ls-head' }, h('div', { class: 'ls-title' }, titleText)),
        locked ? h('div', { class: 'ls-banner' }, '內建詞表不能直接改') : null,
        h(
          'div',
          { class: 'ls-fields' },
          h('div', { class: 'ls-field' }, h('div', { class: 'ls-label' }, '名稱'), nameInput),
          h('div', { class: 'ls-field ls-field-grades' }, h('div', { class: 'ls-label' }, '學段'), h('div', { class: 'ls-grades' }, gradeChips)),
          h('div', { class: 'ls-field' }, h('div', { class: 'ls-label' }, '單元'), unitInput),
        ),
        h('div', { class: 'ls-hint' }, '每行一個：英文 + 中文，中間空格、逗號、Tab 都行。可以從 Excel 兩列直接複製貼上。'),
        h(
          'div',
          { class: 'ls-body' },
          h('div', { class: 'ls-editor-col panel' }, textarea),
          h(
            'div',
            { class: 'panel ls-preview' },
            h('div', { class: 'ls-preview-stats' }, statOk, statBad, statDup),
            h('div', { class: 'ls-preview-label' }, '識別結果'),
            wordBox,
            errBox,
            battleBox,
          ),
        ),
        h('div', { class: 'ls-foot' }, footBtns),
      ),
    );

    paintPreview();
    if (!locked) {
      window.setTimeout(() => {
        if (!alive) return;
        if (!ed.name) nameInput.focus();
        else textarea.focus();
      }, 40);
    }
  }

  const fromParams = params && typeof params === 'object' ? (params as Record<string, unknown>) : {};
  const q = hashQuery();
  const editId = q.get('edit') || (typeof fromParams.edit === 'string' ? fromParams.edit : '');
  const isNew = q.get('new') === '1' || q.get('new') === 'true' || fromParams.new === 1 || fromParams.new === true;

  if (isNew) openNew();
  else if (editId) openExisting(editId);
  else paintBrowse();

  return () => {
    alive = false;
    if (parseTimer !== undefined) window.clearTimeout(parseTimer);
    if (toastTimer !== undefined) window.clearTimeout(toastTimer);
    for (let i = 0; i < pageOff.length; i++) pageOff[i]();
    pageOff = [];
    closeModal();
    offRemote();
  };
};
