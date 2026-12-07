import type { WordEntry } from './types';

export interface ParseError {
  line: number;
  text: string;
  reason: string;
}

const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff]/;
const SEP_CHARS = ',，:：-—=、/';

function isSepChar(ch: string): boolean {
  return SEP_CHARS.indexOf(ch) >= 0 || /\s/.test(ch);
}

function stripTrailSeps(s: string): string {
  let i = s.length;
  while (i > 0 && isSepChar(s.charAt(i - 1))) i -= 1;
  return s.slice(0, i);
}

function stripLeadSeps(s: string): string {
  let i = 0;
  while (i < s.length && isSepChar(s.charAt(i))) i += 1;
  return s.slice(i);
}

function isCjk(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return (c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf);
}

function isLatin(ch: string): boolean {
  return (ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z');
}

function firstNonSpace(s: string): number {
  for (let i = 0; i < s.length; i++) {
    if (!/\s/.test(s.charAt(i))) return i;
  }
  return -1;
}

function firstCjk(s: string): number {
  for (let i = 0; i < s.length; i++) {
    if (isCjk(s.charAt(i))) return i;
  }
  return -1;
}

function firstLatin(s: string): number {
  for (let i = 0; i < s.length; i++) {
    if (isLatin(s.charAt(i))) return i;
  }
  return -1;
}

function cleanEn(raw: string): string {
  return stripTrailSeps(raw).replace(/\s+/g, ' ').trim();
}

function cleanZh(raw: string): string {
  return stripLeadSeps(raw).trim();
}

function splitNoTab(line: string): { en: string; zh: string } {
  const start = firstNonSpace(line);
  if (start < 0) return { en: '', zh: '' };

  if (isCjk(line.charAt(start))) {
    const latin = firstLatin(line);
    if (latin < 0) return { en: '', zh: cleanZh(line) };
    return { en: line.slice(latin), zh: line.slice(0, latin) };
  }

  let cjk = firstCjk(line);
  if (cjk < 0) return { en: line, zh: '' };

  let split = cjk;
  let k = cjk;
  while (k > 0 && isLatin(line.charAt(k - 1))) k--;
  if (k < cjk) {
    const enLeft = line.slice(0, k);
    if (cleanEn(enLeft) !== '') split = k;
  }
  return { en: line.slice(0, split), zh: line.slice(split) };
}

function parseLine(line: string): { en: string; zh: string } {
  const tab = line.indexOf('\t');
  if (tab >= 0) {
    return { en: line.slice(0, tab), zh: line.slice(tab + 1) };
  }
  return splitNoTab(line);
}

export function parseWordText(
  text: string,
): { words: WordEntry[]; errors: ParseError[]; duplicates: string[] } {
  const words: WordEntry[] = [];
  const errors: ParseError[] = [];
  const duplicates: string[] = [];
  const seen = new Set<string>();
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = src.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed.charAt(0) === '#') continue;

    // 數學題格式：題目 | 正確答案 | 錯誤選項1 | 錯誤選項2 | 錯誤選項3
    if (raw.indexOf('|') >= 0 || raw.indexOf('｜') >= 0) {
      const parts = raw.split(/[|｜]/).map(function (x) {
        return x.trim();
      });
      const q = parts[0] || '';
      const ans = parts[1] || '';
      const wrong = parts.slice(2).filter(function (x) {
        return x !== '';
      });
      if (q === '') {
        errors.push({ line: i + 1, text: raw, reason: '缺題目' });
        continue;
      }
      if (ans === '') {
        errors.push({ line: i + 1, text: raw, reason: '缺正確答案' });
        continue;
      }
      if (wrong.length !== 3) {
        errors.push({ line: i + 1, text: raw, reason: '錯誤選項要剛好 3 個' });
        continue;
      }
      if (wrong.indexOf(ans) >= 0 || wrong[0] === wrong[1] || wrong[0] === wrong[2] || wrong[1] === wrong[2]) {
        errors.push({ line: i + 1, text: raw, reason: '4 個選項不能重複' });
        continue;
      }
      const qKey = q.toLowerCase();
      if (seen.has(qKey)) {
        duplicates.push(q);
        continue;
      }
      seen.add(qKey);
      words.push({ en: q, zh: ans, wrong });
      continue;
    }

    const split = parseLine(raw);
    const en = cleanEn(split.en);
    const zh = cleanZh(split.zh);

    if (en === '') {
      errors.push({ line: i + 1, text: raw, reason: '缺英文' });
      continue;
    }
    if (zh === '') {
      errors.push({ line: i + 1, text: raw, reason: '缺中文' });
      continue;
    }
    if (CJK_RE.test(en)) {
      errors.push({ line: i + 1, text: raw, reason: '英文裡有中文' });
      continue;
    }

    const key = en.toLowerCase();
    if (seen.has(key)) {
      duplicates.push(en);
      continue;
    }
    seen.add(key);
    words.push({ en, zh });
  }

  return { words, errors, duplicates };
}

export function serializeWords(words: WordEntry[]): string {
  const lines: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.wrong && w.wrong.length) lines.push([w.en, w.zh].concat(w.wrong).join(' | '));
    else lines.push(w.en + '\t' + w.zh);
  }
  return lines.join('\n');
}

export function validateForBattle(words: WordEntry[]): string | null {
  const ens = new Set<string>();
  const zhs = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    ens.add(words[i].en.toLowerCase());
    zhs.add(words[i].zh);
  }
  let designed = 0;
  for (let i = 0; i < words.length; i++) if (words[i].wrong && words[i].wrong!.length >= 3) designed++;
  // 每題都有自訂錯誤選項時，只要有題目就能出 4 選 1
  if (designed > 0 && designed === words.length) return ens.size >= 1 ? null : '至少要 1 題';
  if (ens.size < 4 || zhs.size < 4) {
    return '至少要 4 個不同的詞才能出 4 選 1';
  }
  return null;
}
