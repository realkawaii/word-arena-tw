// 音效介面契約（主控維護）。實現見 audio.ts，全部用 Web Audio 現場合成，不載入外部檔案。

export type SfxName =
  | 'tap' // 普通按鈕點選
  | 'select' // 作答點下去的瞬間
  | 'correct' // 答對提示音（清脆上揚）
  | 'wrong' // 答錯（低沉的嗡）
  | 'timeout' // 超時
  | 'hit1' // 普通一擊
  | 'hit2' // 二連（更重）
  | 'hit3' // 三連及以上（最重，帶爆裂）
  | 'heal' // 回血（閃亮的上行琶音）
  | 'guard' // 護盾擋下（金屬鐺）
  | 'chargeReady' // 大招充滿（蓄力嗡鳴 + 叮）
  | 'superStart' // 大招過場開始（呼嘯 + 低頻衝擊）
  | 'superHit' // 大招命中（巨大爆炸）
  | 'countdown' // 3、2、1 每一下
  | 'fight' // FIGHT! 開打
  | 'tick' // 最後 3 秒倒計時滴答
  | 'ko' // K.O.
  | 'victory'; // 結算頁勝利號角

export interface IAudio {
  /** 必須在一次使用者點選裡呼叫一次，解鎖瀏覽器音訊（自動播放限制）。可重複呼叫。 */
  unlock(): void;
  play(name: SfxName): void;
  /** 戰鬥背景音樂：程式生成的鼓點迴圈（約 150 BPM），可重複呼叫，不會疊兩份。 */
  startBgm(): void;
  stopBgm(): void;
  /** 靜音：同時影響音效和音樂。 */
  setMuted(muted: boolean): void;
  setBgmEnabled(enabled: boolean): void;
}
