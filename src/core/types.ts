// =====================================================================
// 單字擂台 · 公共型別契約（主控維護，其他人只讀，改動先報告主控）
// =====================================================================

export type PlayerId = 'p1' | 'p2';
export const PLAYERS: PlayerId[] = ['p1', 'p2'];
export const other = (p: PlayerId): PlayerId => (p === 'p1' ? 'p2' : 'p1');

/** 一個詞條。en 可以是片語（hardly ever），zh 可以帶分號（常常；時常）。 */
export interface WordEntry {
  en: string;
  zh: string;
  /** 數學題用：老師設計的 3 個錯誤選項。有這個欄位時，題目一律「看題目選答案」。 */
  wrong?: string[];
  /** 看圖題用：題目旁邊要畫的三角形圖形 */
  fig?: TriangleFigure;
}

/**
 * 三角形三心的看圖題圖形。
 * tri：三個頂點座標 [Ax, Ay, Bx, By, Cx, Cy]（y 向下）
 * center：要畫的心（circum 外心／in 內心／centroid 重心）
 * lines：畫哪兩條線。外心＝頂點 i 對邊的中垂線；內心＝頂點 i 的角平分線；重心＝頂點 i 的中線
 */
export interface TriangleFigure {
  tri: [number, number, number, number, number, number];
  center: 'circum' | 'in' | 'centroid';
  lines: [number, number];
}

/** 有自訂錯誤選項的詞表就是數學（題目）詞表。 */
export function isMathList(list: { words: WordEntry[] }): boolean {
  for (let i = 0; i < list.words.length; i++) {
    const w = list.words[i].wrong;
    if (w && w.length) return true;
  }
  return false;
}

export type Grade = '國小' | '國中' | '高中' | '其他';

export interface WordList {
  id: string; // 內建詞表以 builtin- 開頭
  name: string; // 例：「頻率副詞」
  grade: Grade;
  unit: string; // 例：「八上 Unit 2」，可為空串
  words: WordEntry[];
  builtin: boolean; // 內建詞表只讀，可「複製一份」再改
  createdAt: number;
  updatedAt: number;
}

/** en2zh：看英文選中文；zh2en：看中文選英文；mixed：每題隨機二選一 */
export type QuestionMode = 'en2zh' | 'zh2en' | 'mixed';

export interface BattleConfig {
  maxHp: number; // 預設 2000（短 1200 / 標準 2000 / 長 3000）；滿分選手標準局約 8～9 題打完
  timePerQuestion: number; // 秒，預設 10；0 = 不限時
  damageLadder: number[]; // 連對第 1 / 2 / 3+ 題的傷害，預設 [100, 150, 220]
  wrongHeal: number; // 答錯或超時：給對手回血，預設 100，不超過滿血
  superCharge: number; // 攢滿大招需要答對幾題，預設 3（答錯不清空充能）
  superDamage: number; // 大招傷害，預設 300，無視護盾
  shields: number; // 開局護盾數，預設 1：擋下一次會致死的普通攻擊，保留 1 HP
  feedbackMs: number; // 作答後到下一題的間隔，預設 650
  mode: QuestionMode;
  /** 每位玩家要答幾題，答完比剩餘血量；0 = 不限題數，打到一方倒下為止 */
  questionLimit: number;
  /** 數學題數模式：沒有大招（不充能） */
  noSuper?: boolean;
  /** 不限時的數學題數模式：血量扣光也不 K.O.，等雙方都答完再比答對題數 */
  scoreByCorrect?: boolean;
}

export const DEFAULT_CONFIG: BattleConfig = {
  maxHp: 2000,
  timePerQuestion: 10,
  damageLadder: [100, 150, 220],
  wrongHeal: 100,
  superCharge: 3,
  superDamage: 300,
  shields: 1,
  feedbackMs: 650,
  mode: 'en2zh',
  questionLimit: 0,
};

export interface Question {
  id: number; // 本局內自增
  mode: 'en2zh' | 'zh2en'; // 實際題型（mixed 時已經落定）
  prompt: string; // 題面（en2zh 時是英文）
  options: string[]; // 恰好 4 個，互不相同
  answerIndex: number; // 0..3
  word: WordEntry;
}

export type PlayerPhase = 'answering' | 'feedback' | 'done';

export interface PlayerState {
  id: PlayerId;
  hp: number;
  maxHp: number;
  combo: number; // 當前連對數，答錯/超時歸零
  maxCombo: number;
  charge: number; // 大招充能 0..superCharge
  superReady: boolean; // charge 已滿，等玩家點選釋放
  shields: number;
  correct: number;
  wrong: number; // 不含超時
  timeouts: number;
  damageDealt: number;
  phase: PlayerPhase;
  question: Question | null;
  questionStartedAt: number; // ms（呼叫方傳入的 now 時間軸）
  feedbackUntil: number; // ms
  missedWords: WordEntry[]; // 答錯或超時的詞，按 en 去重，保持首次出現順序
}

export type BattleStatus = 'ready' | 'fighting' | 'paused' | 'ko';

export interface BattleState {
  status: BattleStatus;
  startedAt: number;
  endedAt: number | null;
  winner: PlayerId | null;
  players: Record<PlayerId, PlayerState>;
  config: BattleConfig;
}

/** 連擊檔位：1=第一下，2=二連，3=三連及以上 */
export type HitTier = 1 | 2 | 3;

/**
 * 引擎每次呼叫返回的事件序列，UI 按順序播放動畫/音效。
 * 典型順序：
 *  答對：correct → attack（→ guard）→ charge →（ko）
 *  答錯：wrong → heal（對手滿血時沒有 heal）
 *  超時：timeout → heal
 *  大招：super →（ko）
 *  下一題：question
 */
export type BattleEvent =
  | { type: 'start' }
  | { type: 'question'; player: PlayerId; question: Question }
  | { type: 'correct'; player: PlayerId; chosen: number; combo: number; tier: HitTier }
  | { type: 'wrong'; player: PlayerId; chosen: number; answerIndex: number }
  | { type: 'timeout'; player: PlayerId; answerIndex: number }
  | { type: 'attack'; from: PlayerId; to: PlayerId; damage: number; tier: HitTier; hpAfter: number }
  | { type: 'guard'; player: PlayerId; from: PlayerId; hpAfter: number; shieldsLeft: number }
  | { type: 'heal'; player: PlayerId; amount: number; hpAfter: number }
  | { type: 'charge'; player: PlayerId; charge: number; ready: boolean }
  | { type: 'super'; from: PlayerId; to: PlayerId; damage: number; hpAfter: number }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'ko'; winner: PlayerId; loser: PlayerId }
  /** 這位玩家已經答完規定題數，等對手 */
  | { type: 'finished'; player: PlayerId; answered: number }
  /** 雙方都答完規定題數：血多的贏；血一樣比答對題數；再一樣就平手（winner 為 null） */
  | { type: 'end'; winner: PlayerId | null };

export interface PlayerSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  answered: number; // correct + wrong + timeouts
  accuracy: number; // 0..1，answered 為 0 時為 0
  maxCombo: number;
  damageDealt: number;
  hpLeft: number;
  missedWords: WordEntry[];
}

export interface BattleSummary {
  winner: PlayerId | null;
  durationMs: number; // 不含暫停時長
  players: Record<PlayerId, PlayerSummary>;
}

export interface IBattleEngine {
  readonly state: BattleState;
  /** 開局：兩人各發一題。返回 [start, question(p1), question(p2)] */
  start(now: number): BattleEvent[];
  /** 玩家作答。不在 answering 階段、已暫停或已結束時返回 []。 */
  answer(player: PlayerId, optionIndex: number, now: number): BattleEvent[];
  /** 釋放大招。superReady 為 false、已暫停或已結束時返回 []。 */
  releaseSuper(player: PlayerId, now: number): BattleEvent[];
  /** 每幀呼叫：處理超時、feedback 結束後發下一題。 */
  update(now: number): BattleEvent[];
  /** 暫停/繼續：暫停期間計時凍結，繼續時把各計時點順延暫停時長。 */
  pause(now: number): BattleEvent[];
  resume(now: number): BattleEvent[];
  summary(): BattleSummary;
}

// ---------------------------------------------------------------------
// 介面之間傳的引數
// ---------------------------------------------------------------------

export const CHARACTER_ID_LIST = [
  'pupig',
  'yuanzai',
  'guabao',
  'kuromame',
  'seth',
  'teacherqiu',
  'yaoyao',
  'applebear',
  'spotty',
  'squeaky',
  'daiwofei',
  'torchbun',
  'bubblefin',
  'voltmoth',
  'frostmochi',
  'boltshell',
  'puffwing',
  'lanternwisp',
  'fantail',
  'angryqiu',
  'daji',
  'angryzou',
] as const;
export type CharacterId = (typeof CHARACTER_ID_LIST)[number];

export interface BattleParams {
  listId: string;
  listName: string;
  words: WordEntry[];
  config: BattleConfig;
  chars: Record<PlayerId, CharacterId>;
  names: Record<PlayerId, string>; // 玩家名字，空串時介面顯示「P1」「P2」
}

export interface ResultParams {
  battle: BattleParams;
  summary: BattleSummary;
}

export interface Settings {
  config: BattleConfig;
  lastListId: string | null;
  chars: Record<PlayerId, CharacterId>;
  names: Record<PlayerId, string>;
  muted: boolean;
  bgm: boolean; // 背景音樂開關
}
