// 不用金鑰的雲端同步：Google 試算表 Apps Script 網頁應用程式的網址（https://script.google.com/macros/s/.../exec）。
// 有填的話，所有裝置都直接透過這個網址下載、上傳詞表，不必輸入 GitHub 金鑰。
// 試算表那邊要貼的程式在 apps-script/Code.gs，設定步驟見 使用說明.md。
export const SHEET_SYNC_URL: string = (import.meta.env.VITE_SHEET_URL as string | undefined) || '';
