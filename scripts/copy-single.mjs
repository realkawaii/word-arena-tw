// 構建後把 dist/index.html 複製兩份：
// - dist/單詞擂台.html：方便老師 U 盤拷走雙擊開啟
// - docs/index.html：GitHub Pages 的線上試玩版
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const src = join('dist', 'index.html');
if (!existsSync(src)) {
  console.error('dist/index.html 不存在，構建失敗？');
  process.exit(1);
}
mkdirSync('docs', { recursive: true });
for (const dst of [join('dist', '單詞擂台.html'), join('docs', 'index.html')]) {
  copyFileSync(src, dst);
  console.log(`已生成 ${dst}（${(statSync(dst).size / 1024).toFixed(0)} KB）`);
}
