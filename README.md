# 單字擂台 WORD ARENA（繁體中文版）

> 本專案改編自 [Finderchangchang/word-arena](https://github.com/Finderchangchang/word-arena)（MIT 授權），介面與文件全部改為繁體中文。

教室觸控大屏上的雙人單字對戰遊戲。兩個學生站在螢幕前各答各的題，看英文選中文（四選一）。答對一題，自己的角色就出一招打對方，先把對方血條打空的人贏。

![對戰畫面](docs/img/battle.jpg)

- **線上試玩**：https://realkawaii.github.io/word-arena-tw/
- **下載單檔案**：下載本倉庫的 [`docs/index.html`](docs/index.html)，拷到一體機上雙擊就能玩。不用聯網，也不用安裝。

## 能幹什麼

- 兩人可以同時點，互不影響（多點觸控）。左邊是 P1，右邊是 P2。
- 連續答對傷害越打越高，答對 3 題攢滿大招，每人還有一次護盾。一局一兩分鐘。
- 內建 8 份詞表，覆蓋國小到國中。老師也可以錄自己的詞表：從 Excel 或 Word 整列複製貼上就行。詞表能匯出、匯入，方便老師之間互相傳。
- 整個遊戲就是一個約 300 KB 的 HTML 檔案，斷網也能用。構建降到 ES2017，照顧一體機上常見的老核心（Chrome 61～90）。
- 詞表雲端同步：存在本 repo 的 `data/wordlists.json`，任何裝置打開都會自動下載；設定 GitHub 金鑰的裝置可以上傳。設定方式見 [使用說明.md](使用說明.md)。
- 22 隻角色可選：噗噗豬（馬桶吸把，依手繪作品設計）、圓仔（星星，平頭圓滾滾男孩）、呱寶青蛙（草）、道俊尼柴犬（骨頭）、賽特埃及神（沙暴）、邱老師（粉筆，舉著教鞭的數學老師）、咬咬白色生氣怪（大牙）、蘋果熊（蘋果，依手繪作品設計）、斑斑長頸鹿（星）、吱吱老鼠（起司）、帶我飛（羽毛，彩繪面具加白色大翅膀）、燭兔（火）、泡鰭（水）、電蛾（雷）、霜糰（冰）、螺甲（鋼）、雲雀（風）、燈魂（幽）、金尾金魚（水）、憤怒的邱老師（怒氣，叉腰指人大罵的邱老師）、大吉男學生（閃亮，穿紫白運動服笑很開的男生）、憤怒的鄒老師（鐵拳，戴圓眼鏡咬牙舉拳的老師），每隻都有自己的攻擊特效和大招。設定好詞表和規則後，會進入獨立的選角色畫面：左半邊 P1、右半邊 P2。立繪由 `scripts/gen-creatures.mjs` 產生。
- 美術、角色、文案全部原創。音效和背景音樂是用 Web Audio 即時合成的，沒有音訊檔案。

| 主頁 | 開局設定 | 大招 |
|---|---|---|
| ![主頁](docs/img/home.jpg) | ![開局設定](docs/img/setup.jpg) | ![大招](docs/img/super.jpg) |

| K.O. | 結算 |
|---|---|
| ![K.O.](docs/img/ko.jpg) | ![結算](docs/img/result.jpg) |

老師怎麼用、規則細節、詞表格式，見 [使用說明.md](使用說明.md)。

## 開發

需要 Node 18 以上。

```
npm install
npm run dev     # 開發伺服器 http://localhost:5188
npm test        # 引擎單元測試（Vitest）
npm run build   # 產物 dist/index.html（單檔案），同時複製出 dist/單字擂台.html 和 docs/index.html
```

技術棧：Vite 5 + TypeScript，沒用前端框架，直接寫原生 DOM。`vite-plugin-singlefile` 把指令碼、樣式、圖片全部打進一個 HTML。

`docs/index.html` 就是 GitHub Pages 上的線上試玩版，每次 `npm run build` 都會自動更新它。

## 怎麼做出來的

這個專案是用 AI 多 agent 協作寫出來的：一個主控負責拆活、定公共型別、做驗收，其他 agent 按檔案分工，分別做引擎、音效、戰鬥介面、選單、詞表管理和美術。分工規則寫在 [AGENTS.md](AGENTS.md) 裡。

`scripts/record-promo.mjs` 是錄宣傳影片用的指令碼：它用無頭 Edge 跑一局演示對戰，直接從遊戲的 Web Audio 輸出裡錄聲音。

## 許可

[MIT](LICENSE)。學校、老師隨便用，隨便改。
