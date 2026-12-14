import type { TriangleFigure, WordEntry, WordList } from '../core/types';

// ---------- 數學：一元一次方程式 ax + b = 0 ----------
const MINUS = '\u2212';

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

/** 分數 n/d 化成最簡的數值寫法，例如 −3/2、4 */
function fracValue(n: number, d: number): string {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1;
  n /= g;
  d /= g;
  const sign = n < 0 ? MINUS : '';
  return sign + (d === 1 ? String(Math.abs(n)) : Math.abs(n) + '/' + d);
}

/** 分數 n/d 化成最簡，回傳「x = …」的寫法 */
function frac(n: number, d: number): string {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1;
  n /= g;
  d /= g;
  const sign = n < 0 ? MINUS : '';
  const body = d === 1 ? String(Math.abs(n)) : Math.abs(n) + '/' + d;
  return 'x = ' + sign + body;
}

function equation(a: number, b: number): string {
  const ax = a === 1 ? 'x' : a === -1 ? MINUS + 'x' : (a < 0 ? MINUS + -a : String(a)) + 'x';
  const bb = b < 0 ? ' ' + MINUS + ' ' + -b : ' + ' + b;
  return ax + bb + ' = 0';
}

/**
 * ax + b = 0 的答案是 x = -b/a。三個錯誤選項是學生最常犯的錯：
 * 1. 移項忘了變號：x = b/a
 * 2. 分子分母顛倒：x = -a/b
 * 3. 顛倒又忘了變號：x = a/b
 */
export function linearItem(a: number, b: number): WordEntry {
  return {
    en: equation(a, b),
    zh: frac(-b, a),
    wrong: [frac(b, a), frac(-a, b), frac(a, b)],
  };
}

// ---------- 數學：因式分解後的一元二次方程式 (ax + b)(cx + d) = 0 ----------

/** 一個括號：ax + b（a 一定是正數，x 前面不會有負號） */
function factor(a: number, b: number): string {
  const ax = a === 1 ? 'x' : a + 'x';
  return '(' + ax + (b < 0 ? ' ' + MINUS + ' ' + -b : ' + ' + b) + ')';
}

function twoRoots(n1: number, d1: number, n2: number, d2: number): string {
  return 'x = ' + fracValue(n1, d1) + ' 或 ' + fracValue(n2, d2);
}

/**
 * (ax + b)(cx + d) = 0 的答案是 x = −b/a 或 x = −d/c。三個錯誤選項是常見的錯：
 * 1. 忘了變號：x = b/a 或 d/c
 * 2. 分子分母顛倒：x = −a/b 或 −c/d
 * 3. 忘了除以 x 的係數：x = −b 或 −d
 */
export function factorItem(a: number, b: number, c: number, d: number): WordEntry {
  return {
    en: factor(a, b) + factor(c, d) + ' = 0',
    zh: twoRoots(-b, a, -d, c),
    wrong: [twoRoots(b, a, d, c), twoRoots(-a, b, -c, d), twoRoots(-b, 1, -d, 1)],
  };
}

// 前 2 題是照片上的題目，其餘是同類題；x 的係數都是正數
const FACTOR_SETS: Array<[number, number, number, number]> = [
  [2, -5, 3, 2], [7, 2, 4, -7],
  [2, 3, 5, -4], [3, -4, 2, -7], [4, 3, 3, -5], [2, -7, 5, 3],
  [3, 5, 4, -1], [6, -5, 2, 3], [5, -3, 3, 4], [2, 9, 7, -3],
  [4, -5, 3, -2], [3, 7, 2, -9], [5, 6, 4, -3], [6, 1, 5, -2],
  [2, -3, 9, 4], [8, -3, 3, 5], [3, -8, 5, 7], [4, 9, 2, -5],
  [7, -3, 2, -1], [5, 2, 3, -1],
];

// ---------- 數學：找一半的平方（配方法） ----------
/**
 * 給一個數 n = p/q，答案是 (n/2)² = p²/(4q²)。錯誤選項是學生常犯的錯：
 * - 只取一半忘了平方：n/2
 * - 直接平方忘了取一半：n²
 * - 平方後只除以 2：n²/2
 * - 負數的平方算成負的：−(n/2)²
 * 負數題優先放「算成負的」這個錯誤。
 */
export function halfSquareItem(p: number, q = 1): WordEntry {
  const answer = fracValue(p * p, 4 * q * q);
  const cands =
    p < 0
      ? [fracValue(-p * p, 4 * q * q), fracValue(p, 2 * q), fracValue(p * p, 2 * q * q), fracValue(p * p, q * q)]
      : [fracValue(p, 2 * q), fracValue(p * p, q * q), fracValue(p * p, 2 * q * q), fracValue(-p * p, 4 * q * q)];
  const wrong: string[] = [];
  for (const c of cands) if (c !== answer && wrong.indexOf(c) < 0 && wrong.length < 3) wrong.push(c);
  return { en: fracValue(p, q) + ' 的一半的平方', zh: answer, wrong };
}

// 整數、負數、分數混著出
const HALF_SQUARE_NUMS: Array<[number, number]> = [
  [5, 1], [3, 1], [-3, 1], [2, 3], [7, 1], [-5, 1], [1, 2], [6, 1],
  [3, 4], [-7, 1], [9, 1], [-1, 3], [4, 5], [1, 1], [-6, 1], [5, 3],
  [11, 1], [-2, 5], [8, 1], [3, 2], [-9, 1], [-5, 4], [10, 1], [-6, 7],
];

// ---------- 數學：三角形三心 ----------
const CENTERS = ['外心', '內心', '重心', '垂心'];
const LINES = ['中垂線', '角平分線', '中線', '高'];

function choice(q: string, answer: string, all: string[]): WordEntry {
  return { en: q, zh: answer, wrong: all.filter((x) => x !== answer).slice(0, 3) };
}

// 三種三角形：銳角、鈍角（外心會跑到外面）、直角（外心在斜邊中點）
const TRI_ACUTE: TriangleFigure['tri'] = [150, 20, 40, 210, 270, 190];
const TRI_OBTUSE: TriangleFigure['tri'] = [110, 110, 20, 210, 300, 210];
const TRI_RIGHT: TriangleFigure['tri'] = [60, 30, 60, 210, 290, 210];

// 看圖題：題號打亂順序，不讓學生從題號猜答案
const FIGURES: Array<[TriangleFigure, string]> = [
  [{ tri: TRI_ACUTE, center: 'in', lines: [0, 1] }, '內心'],
  [{ tri: TRI_OBTUSE, center: 'circum', lines: [1, 2] }, '外心'],
  [{ tri: TRI_RIGHT, center: 'centroid', lines: [0, 2] }, '重心'],
  [{ tri: TRI_ACUTE, center: 'circum', lines: [0, 1] }, '外心'],
  [{ tri: TRI_OBTUSE, center: 'centroid', lines: [1, 2] }, '重心'],
  [{ tri: TRI_RIGHT, center: 'in', lines: [0, 1] }, '內心'],
  [{ tri: TRI_ACUTE, center: 'centroid', lines: [1, 2] }, '重心'],
  [{ tri: TRI_RIGHT, center: 'circum', lines: [0, 2] }, '外心'],
  [{ tri: TRI_OBTUSE, center: 'in', lines: [0, 1] }, '內心'],
];

const TRIANGLE_CENTER_WORDS: WordEntry[] = [
  // 線 → 心
  choice('三條中垂線的交點叫什麼？', '外心', CENTERS),
  choice('三條角平分線的交點叫什麼？', '內心', CENTERS),
  choice('三條中線的交點叫什麼？', '重心', CENTERS),
  // 心 → 線（反過來問）
  choice('外心是三角形三條什麼線的交點？', '中垂線', LINES),
  choice('內心是三角形三條什麼線的交點？', '角平分線', LINES),
  choice('重心是三角形三條什麼線的交點？', '中線', LINES),
  // 性質
  choice('到三角形三個頂點距離相等的點是？', '外心', CENTERS),
  choice('到三角形三邊距離相等的點是？', '內心', CENTERS),
  choice('外接圓（通過三個頂點的圓）的圓心是？', '外心', CENTERS),
  choice('內切圓（和三邊都相切的圓）的圓心是？', '內心', CENTERS),
  choice('用一根手指頂住三角形紙板剛好平衡，頂住的是？', '重心', CENTERS),
  { en: '重心把中線分成（頂點到重心）：（重心到中點）＝？', zh: '2 : 1', wrong: ['1 : 1', '1 : 2', '3 : 1'] },
  { en: '直角三角形的外心在哪裡？', zh: '斜邊中點', wrong: ['直角頂點', '三角形內部', '三角形外部'] },
  { en: '鈍角三角形的外心在哪裡？', zh: '三角形外部', wrong: ['三角形內部', '最長邊中點', '鈍角頂點'] },
  { en: '正三角形的外心、內心、重心？', zh: '是同一點', wrong: ['是三個不同的點', '只有兩個重合', '都在三角形外部'] },
].concat(
  FIGURES.map(function (item, i) {
    return {
      en: '看圖：兩條線交於 P，P 是哪一個心？（圖 ' + (i + 1) + '）',
      zh: item[1],
      wrong: ['外心', '內心', '重心'].filter((x) => x !== item[1]).concat('垂心'),
      fig: item[0],
    };
  }),
);

// 前 4 題是照片上的題目，其餘是同類題；|a| ≠ |b|，確保 4 個選項都不同
const LINEAR_PAIRS: Array<[number, number]> = [
  [2, -3], [-3, 7], [4, -5], [-9, -8],
  [3, -6], [5, 10], [-2, 8], [6, -4], [-4, -6], [7, -2],
  [-5, 3], [8, 6], [3, 5], [-7, -4], [9, -3], [2, 9],
  [-8, 2], [5, -7], [-3, -12], [6, 5], [4, -10], [-6, 9],
];

function list(
  id: string,
  name: string,
  grade: WordList['grade'],
  pairs: Array<[string, string]>,
): WordList {
  return {
    id,
    name,
    grade,
    unit: '示例詞表',
    builtin: true,
    createdAt: 0,
    updatedAt: 0,
    words: pairs.map(function (p) {
      return { en: p[0], zh: p[1] };
    }),
  };
}

export const SAMPLE_LISTS: WordList[] = [
  {
    id: 'builtin-math-linear',
    name: '一元一次方程式',
    grade: '國中',
    unit: '數學 · ax + b = 0',
    builtin: true,
    createdAt: 0,
    updatedAt: 0,
    words: LINEAR_PAIRS.map(function (p) {
      return linearItem(p[0], p[1]);
    }),
  },
  {
    id: 'builtin-math-factor',
    name: '因式分解解方程式',
    grade: '國中',
    unit: '數學 · 二次方程式',
    builtin: true,
    createdAt: 0,
    updatedAt: 0,
    words: FACTOR_SETS.map(function (q) {
      return factorItem(q[0], q[1], q[2], q[3]);
    }),
  },
  {
    id: 'builtin-math-triangle-centers',
    name: '三角形三心',
    grade: '國中',
    unit: '數學 · 外心內心重心',
    builtin: true,
    createdAt: 0,
    updatedAt: 0,
    words: TRIANGLE_CENTER_WORDS,
  },
  {
    id: 'builtin-math-half-square',
    name: '找一半的平方',
    grade: '國中',
    unit: '數學 · 配方法',
    builtin: true,
    createdAt: 0,
    updatedAt: 0,
    words: HALF_SQUARE_NUMS.map(function (n) {
      return halfSquareItem(n[0], n[1]);
    }),
  },
  list('builtin-animals', '動物', '國小', [
    ['cat', '貓'],
    ['dog', '狗'],
    ['bird', '鳥'],
    ['fish', '魚'],
    ['horse', '馬'],
    ['sheep', '羊'],
    ['cow', '牛'],
    ['pig', '豬'],
    ['duck', '鴨'],
    ['rabbit', '兔子'],
    ['monkey', '猴子'],
    ['tiger', '老虎'],
    ['lion', '獅子'],
    ['elephant', '大象'],
    ['bear', '熊'],
    ['snake', '蛇'],
  ]),
  list('builtin-colors-numbers', '顏色和數字', '國小', [
    ['red', '紅色'],
    ['blue', '藍色'],
    ['green', '綠色'],
    ['yellow', '黃色'],
    ['black', '黑色'],
    ['white', '白色'],
    ['orange', '橙色'],
    ['purple', '紫色'],
    ['pink', '粉色'],
    ['one', '一'],
    ['two', '二'],
    ['three', '三'],
    ['four', '四'],
    ['five', '五'],
    ['ten', '十'],
    ['hundred', '一百'],
  ]),
  list('builtin-food', '水果和食物', '國小', [
    ['apple', '蘋果'],
    ['banana', '香蕉'],
    ['grape', '葡萄'],
    ['watermelon', '西瓜'],
    ['pear', '梨'],
    ['peach', '桃子'],
    ['orange', '橙子'],
    ['rice', '米飯'],
    ['bread', '麵包'],
    ['milk', '牛奶'],
    ['egg', '雞蛋'],
    ['chicken', '雞肉'],
    ['noodle', '麵條'],
    ['cake', '蛋糕'],
    ['water', '水'],
    ['juice', '果汁'],
  ]),
  list('builtin-school', '學校和文具', '國小', [
    ['school', '學校'],
    ['teacher', '老師'],
    ['student', '學生'],
    ['classroom', '教室'],
    ['book', '書'],
    ['pencil', '鉛筆'],
    ['pen', '鋼筆'],
    ['eraser', '橡皮'],
    ['ruler', '尺子'],
    ['bag', '書包'],
    ['desk', '課桌'],
    ['chair', '椅子'],
    ['paper', '紙'],
    ['notebook', '筆記本'],
    ['dictionary', '詞典'],
    ['blackboard', '黑板'],
  ]),
  list('builtin-body-family', '身體和家人', '國小', [
    ['head', '頭'],
    ['eye', '眼睛'],
    ['ear', '耳朵'],
    ['nose', '鼻子'],
    ['mouth', '嘴'],
    ['hand', '手'],
    ['foot', '腳'],
    ['arm', '胳膊'],
    ['leg', '腿'],
    ['face', '臉'],
    ['father', '爸爸'],
    ['mother', '媽媽'],
    ['brother', '哥哥'],
    ['sister', '姐姐'],
    ['grandfather', '爺爺'],
    ['grandmother', '奶奶'],
  ]),
  list('builtin-adverbs', '頻率副詞和日常', '國中', [
    ['always', '總是'],
    ['usually', '通常'],
    ['often', '經常'],
    ['sometimes', '有時'],
    ['hardly ever', '幾乎從不'],
    ['never', '從不'],
    ['exercise', '鍛鍊'],
    ['homework', '家庭作業'],
    ['weekday', '工作日'],
    ['weekend', '週末'],
    ['every day', '每天'],
    ['after school', '放學後'],
    ['healthy', '健康的'],
    ['habit', '習慣'],
    ['once', '一次'],
    ['twice', '兩次'],
    ['busy', '忙碌的'],
    ['early', '早的'],
  ]),
  list('builtin-phrasal', '常用動詞短語', '國中', [
    ['look after', '照顧'],
    ['give up', '放棄'],
    ['take care of', '照料'],
    ['put on', '穿上'],
    ['take off', '脫下'],
    ['look for', '尋找'],
    ['turn on', '開啟'],
    ['turn off', '關掉'],
    ['get up', '起床'],
    ['go to bed', '上床睡覺'],
    ['wait for', '等待'],
    ['think about', '思考'],
    ['come from', '來自'],
    ['be good at', '擅長'],
    ['pay attention to', '注意'],
    ['grow up', '長大'],
  ]),
  list('builtin-adjectives', '常用形容詞', '國中', [
    ['happy', '開心的'],
    ['sad', '難過的'],
    ['tired', '疲倦的'],
    ['hungry', '飢餓的'],
    ['thirsty', '口渴的'],
    ['afraid', '害怕的'],
    ['interesting', '有趣的'],
    ['important', '重要的'],
    ['difficult', '困難的'],
    ['easy', '容易的'],
    ['beautiful', '美麗的'],
    ['famous', '著名的'],
    ['friendly', '友好的'],
    ['careful', '仔細的'],
    ['lucky', '幸運的'],
    ['serious', '認真的'],
  ]),
];
