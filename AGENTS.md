# 單詞擂台（WORD ARENA）· 專案規則

給學校老師在教室觸控大屏上用的雙人單詞對戰遊戲：兩個學生站在螢幕前，各答各的題（看英文選中文，4 選 1），答對了自己的角色出招打對方，一方血條打空就算輸。玩法拆解和規劃見 `拆解與規劃.md`。

## 技術棧
- Vite 5 + TypeScript（strict），**不用任何前端框架**，原生 DOM。
- 構建產物是**一個自包含的 HTML**（`vite-plugin-singlefile`）：`dist/index.html`，另複製一份 `dist/單詞擂台.html`。雙擊本地檔案就能離線執行。
- 測試：Vitest（只測 `src/core` 純邏輯）。

## 命令
```
npm run typecheck   # tsc --noEmit，必須 0 error
npm test            # vitest run
npx vite build      # 構建單檔案
npm run dev         # 開發伺服器 http://localhost:5188
```

## 目錄與歸屬（檔案鎖：只改自己名下的檔案）
| 路徑 | 歸屬 | 說明 |
|---|---|---|
| `src/core/types.ts` | 主控 | **公共型別契約，只讀**。要改先在報告裡提，主控決定 |
| `src/app.ts`、`src/main.ts`、`src/ui/common/dom.ts`、`src/styles/base.css`、`src/characters.ts`、`src/audio/types.ts`、`index.html`、`vite.config.ts`、`package.json` | 主控 | 只讀 |
| `src/core/*`（除 types.ts）、`src/data/*`、`tests/*` | A 引擎 | 戰鬥規則、出題、詞表解析、本地儲存、內建詞表 |
| `src/audio/audio.ts`、`audio-test.html` | B 音效 | Web Audio 合成音效和背景音樂 |
| `src/ui/battle/*`、`src/styles/battle.css` | C 戰鬥介面 | 對戰介面、動畫、特效 |
| `src/ui/screens/home.ts`、`setup.ts`、`result.ts`、`src/styles/screens.css` | D1 選單介面 | 主頁、開局設定、結算 |
| `src/ui/screens/lists.ts`、`src/styles/lists.css` | D2 詞表介面 | 詞表管理和編輯 |
| `src/assets/*` | E 美術 | 角色立繪 SVG、場景背景 SVG |
| `_reports/` | 各自 | 每個任務的報告 |

## 鐵律
1. **只改自己名下的檔案**。發現別人的檔案有問題，寫進報告，不要動。
2. **不加 npm 依賴**，不聯網下載任何東西。
3. **相容舊瀏覽器**：一體機上常見 Chrome 61～90 核心。JS 由構建降到 ES2017；執行時 API 只用老瀏覽器有的（不用 `structuredClone`、`Array.prototype.at`、`replaceAll`、`Object.hasOwn`、`?.` 和 `??` 可以寫，構建會降級）。CSS 不用巢狀、`:has()`、容器查詢、`@layer`、`inset` 簡寫之外的新屬性要謹慎（`gap` 用在 flex 上 Chrome 84+ 才支援，**flex 佈局用 margin 代替 gap，grid 的 gap 可以用**）。
4. **舞台是固定 1920×1080 畫素**，介面一律按這個尺寸寫絕對畫素，外殼會等比縮放。學生站在 1～3 米外看：正文不小於 28px，按鈕文字不小於 36px，可點區域不小於 90×90。
5. **觸屏優先**：點選統一用 `src/ui/common/dom.ts` 的 `onTap()`（pointerdown 立即響應、兩人同時點互不影響）。不依賴 hover，不用雙擊、長按、拖拽。
6. **原創**：美術、角色、文案都是本專案原創。不得模仿任何現有遊戲、動漫的角色和介面（尤其是 Roland 影片裡那款遊戲的「璃 ASTRA / 嵐 GALE / WORD CLASH / TEMPEST DRAW」）。
7. 檔案一律 UTF-8。介面文案用簡體中文，口吻簡短、像遊戲，不寫說明書腔。
8. 不碰 git，不刪別人的檔案。

## 報告格式（寫到 `_reports/<任務名>.md`）
做了什麼（按檔案）→ 自己跑過的驗收命令和輸出 → 沒做完 / 沒驗到的（老實寫）→ 需要主控決定或別人配合的事。
