/**
 * 單字擂台：雲端詞表（Google 試算表版）
 *
 * 用法：在 Google 試算表選「擴充功能 → Apps Script」，把這整個檔案貼進去，
 * 再「部署 → 新增部署作業 → 網頁應用程式」，執行身分選「我」，存取權選「所有人」。
 * 詳細步驟見 使用說明.md 的「不用金鑰的雲端同步（Google 試算表）」。
 *
 * 詞表會存在這份試算表的「詞表」和「已刪除」兩個工作表，請不要手動修改內容。
 */

var LISTS_SHEET = '詞表';
var DELETED_SHEET = '已刪除';
var LIST_HEADER = ['id', '名稱', '年級', '單元', '詞數', '最後修改', '單字資料（請勿手動修改）', 'createdAt', 'updatedAt'];
var DELETED_HEADER = ['id', '刪除時間'];
var GRADES = ['國小', '國中', '其他'];
var MAX_LISTS = 500;
var MAX_WORDS = 2000;

function getSheet_(name, header) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function str_(v, max) {
  return String(v == null ? '' : v).slice(0, max);
}

function num_(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

/** 只留下格式正確的資料，避免壞掉或惡意的內容寫進試算表。 */
function clean_(raw) {
  var lists = [];
  var deleted = {};
  if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.lists)) {
      for (var i = 0; i < raw.lists.length && lists.length < MAX_LISTS; i++) {
        var l = raw.lists[i];
        if (!l || typeof l.id !== 'string' || typeof l.name !== 'string' || !Array.isArray(l.words)) continue;
        if (l.id.indexOf('builtin-') === 0) continue;
        var words = [];
        for (var j = 0; j < l.words.length && words.length < MAX_WORDS; j++) {
          var w = l.words[j];
          if (w && typeof w.en === 'string' && typeof w.zh === 'string') words.push(w);
        }
        lists.push({
          id: str_(l.id, 80),
          name: str_(l.name, 100),
          grade: GRADES.indexOf(l.grade) >= 0 ? l.grade : '其他',
          unit: str_(l.unit, 100),
          words: words,
          createdAt: num_(l.createdAt),
          updatedAt: num_(l.updatedAt),
        });
      }
    }
    if (raw.deleted && typeof raw.deleted === 'object') {
      for (var k in raw.deleted) if (typeof raw.deleted[k] === 'number') deleted[str_(k, 80)] = raw.deleted[k];
    }
  }
  return { lists: lists, deleted: deleted };
}

/** 讀出試算表裡的詞表。 */
function load_() {
  var lists = [];
  var rows = getSheet_(LISTS_SHEET, LIST_HEADER).getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0]) continue;
    var words;
    try {
      words = JSON.parse(String(r[6]));
    } catch (e) {
      continue;
    }
    lists.push({
      id: String(r[0]),
      name: String(r[1]),
      grade: String(r[2]),
      unit: String(r[3]),
      words: words,
      createdAt: num_(r[7]),
      updatedAt: num_(r[8]),
    });
  }
  var deleted = {};
  var drows = getSheet_(DELETED_SHEET, DELETED_HEADER).getDataRange().getValues();
  for (var d = 1; d < drows.length; d++) {
    if (drows[d][0]) deleted[String(drows[d][0])] = num_(drows[d][1]);
  }
  return clean_({ lists: lists, deleted: deleted });
}

/** 整份寫回試算表。文字欄位設成純文字，避免「1-2」之類被當成日期。 */
function save_(data) {
  var sh = getSheet_(LISTS_SHEET, LIST_HEADER);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, LIST_HEADER.length).clearContent();
  if (data.lists.length) {
    var rows = data.lists.map(function (l) {
      return [l.id, l.name, l.grade, l.unit, l.words.length, new Date(l.updatedAt || Date.now()), JSON.stringify(l.words), l.createdAt, l.updatedAt];
    });
    var range = sh.getRange(2, 1, rows.length, LIST_HEADER.length);
    sh.getRange(2, 1, rows.length, 4).setNumberFormat('@');
    sh.getRange(2, 7, rows.length, 1).setNumberFormat('@');
    sh.getRange(2, 8, rows.length, 2).setNumberFormat('0');
    range.setValues(rows);
  }
  var dh = getSheet_(DELETED_SHEET, DELETED_HEADER);
  if (dh.getLastRow() > 1) dh.getRange(2, 1, dh.getLastRow() - 1, 2).clearContent();
  var keys = Object.keys(data.deleted);
  if (keys.length) {
    dh.getRange(2, 1, keys.length, 1).setNumberFormat('@');
    dh.getRange(2, 2, keys.length, 1).setNumberFormat('0');
    dh.getRange(2, 1, keys.length, 2).setValues(keys.map(function (k) {
      return [k, data.deleted[k]];
    }));
  }
}

/** 合併兩邊：同一份詞表取較新的；刪除時間比最後修改晚的就刪掉（和遊戲裡的規則一樣）。 */
function merge_(a, b) {
  var deleted = {};
  [a.deleted, b.deleted].forEach(function (d) {
    for (var k in d) if (!(k in deleted) || d[k] > deleted[k]) deleted[k] = d[k];
  });
  var byId = {};
  var order = [];
  a.lists.concat(b.lists).forEach(function (l) {
    var cur = byId[l.id];
    if (!cur) {
      byId[l.id] = l;
      order.push(l.id);
    } else if (l.updatedAt > cur.updatedAt) {
      byId[l.id] = l;
    }
  });
  var lists = [];
  order.forEach(function (id) {
    var l = byId[id];
    if (id in deleted && deleted[id] >= l.updatedAt) return;
    lists.push(l);
  });
  return { lists: lists, deleted: deleted };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** 遊戲下載詞表。 */
function doGet() {
  var data = load_();
  return json_({ app: 'word-arena', version: 1, lists: data.lists, deleted: data.deleted });
}

/** 遊戲上傳詞表：和試算表裡的合併後存起來，再把合併結果傳回去。 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var incoming;
    try {
      incoming = clean_(JSON.parse(e.postData.contents));
    } catch (err) {
      return json_({ error: 'bad json' });
    }
    var merged = merge_(load_(), incoming);
    save_(merged);
    return json_({ app: 'word-arena', version: 1, lists: merged.lists, deleted: merged.deleted });
  } finally {
    lock.releaseLock();
  }
}
