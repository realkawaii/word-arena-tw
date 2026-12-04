// 產生 8 隻原創屬性小怪獸的立繪：src/assets/chars/<id>-idle.svg 與 <id>-attack.svg。
// 全部是本專案原創造型，不得改成任何現有遊戲、動漫的角色。
// 用法：node scripts/gen-creatures.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const OUT = '#0a0f28';
const SW = 6;

// ---------- 共用零件 ----------
function eyes(list, iris, mode, lid) {
  // list: [[x, y, r], ...]；mode: idle | attack；lid: 眼皮顏色（attack 時蓋住上半）
  return list.map(([x, y, r], i) => {
    const rx = r * 0.78;
    let s = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${r}" fill="#fff"/>`;
    s += `<ellipse cx="${x + r * 0.12}" cy="${y + r * 0.12}" rx="${rx * 0.72}" ry="${r * 0.78}" fill="${iris}" stroke="none"/>`;
    s += `<ellipse cx="${x + r * 0.16}" cy="${y + r * 0.2}" rx="${rx * 0.38}" ry="${r * 0.44}" fill="${OUT}" stroke="none"/>`;
    s += `<circle cx="${x - r * 0.18}" cy="${y - r * 0.3}" r="${r * 0.24}" fill="#fff" stroke="none"/>`;
    s += `<circle cx="${x + r * 0.34}" cy="${y + r * 0.42}" r="${r * 0.11}" fill="#fff" stroke="none"/>`;
    if (mode === 'attack') {
      // 斜眼皮：左眼往右下斜，右眼往左下斜，看起來很有鬥志
      const inner = i === 0 ? 1 : -1;
      const x0 = x - rx - 4, x1 = x + rx + 4;
      const yIn = y - r * 0.15, yOut = y - r * 0.75;
      const yl = inner === 1 ? yOut : yIn, yr = inner === 1 ? yIn : yOut;
      s += `<path d="M${x0} ${y - r - 8} L${x1} ${y - r - 8} L${x1} ${yr} L${x0} ${yl} Z" fill="${lid}" stroke="none"/>`;
      s += `<path d="M${x0} ${yl} L${x1} ${yr}" fill="none"/>`;
    }
    return s;
  }).join('\n');
}

function cheeks(list, color) {
  return list.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="10" fill="${color}" opacity="0.75" stroke="none"/>`).join('');
}

function mouth(x, y, mode, inner = '#c2304a') {
  if (mode === 'attack') {
    return `<path d="M${x - 20} ${y - 4} Q${x} ${y - 10} ${x + 20} ${y - 4} Q${x + 14} ${y + 26} ${x} ${y + 26} Q${x - 14} ${y + 26} ${x - 20} ${y - 4} Z" fill="${inner}" stroke-width="5"/>` +
      `<path d="M${x - 9} ${y + 18} Q${x} ${y + 12} ${x + 9} ${y + 18} Q${x} ${y + 24} ${x - 9} ${y + 18} Z" fill="#ff8aa0" stroke="none"/>`;
  }
  return `<path d="M${x - 16} ${y} Q${x - 8} ${y + 10} ${x} ${y} Q${x + 8} ${y + 10} ${x + 16} ${y}" fill="none" stroke-width="5"/>`;
}

// 幾個圓疊在一起、只畫外框：先用粗描邊畫一遍，再用無描邊的填色蓋上去
function blobUnion(circles, fill) {
  const outline = circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${OUT}" stroke="${OUT}" stroke-width="${SW * 2}"/>`).join('');
  const body = circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`).join('');
  return outline + body;
}

// ---------- 出招特效（畫在右側，角色面向右） ----------
const FX = {
  fire: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M398 400 C420 340 470 350 492 300 C486 350 500 372 488 410 C500 420 496 450 470 462 C440 476 404 452 398 400 Z" fill="#ff5a36"/>
<path d="M420 410 C432 376 460 380 470 350 C474 384 486 396 474 420 C470 440 446 448 432 440 C420 432 418 420 420 410 Z" fill="#ffb03a" stroke="none"/>
<path d="M438 420 C444 400 458 400 462 386 C466 404 470 414 462 426 C454 436 440 432 438 420 Z" fill="#fff3a8" stroke="none"/>
</g>`,
  ice: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round" fill="#9ce9ff">
<path d="M402 400 L452 372 L496 392 L452 410 Z"/>
<path d="M410 350 L450 318 L490 322 L452 350 Z" fill="#d8f7ff"/>
<path d="M410 450 L452 440 L488 462 L446 470 Z" fill="#d8f7ff"/>
</g>`,
  thunder: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M430 300 L486 300 L458 360 L494 360 L420 470 L440 384 L406 384 Z" fill="#ffe14a"/>
<path d="M440 318 L470 318 L452 362 L470 362 L436 420 L446 374 L426 374 Z" fill="#fff8c4" stroke="none"/>
</g>`,
  steel: () => `
<g stroke="${OUT}" stroke-width="5">
<circle cx="452" cy="392" r="40" fill="none" stroke="#d2baff" stroke-width="12"/>
<circle cx="452" cy="392" r="40" fill="none"/>
<circle cx="452" cy="392" r="52" fill="none" stroke-width="3" stroke-dasharray="10 12"/>
<path d="M452 392 l8 -22 l-16 0 z" fill="#fff" stroke="none"/>
</g>`,
  water: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M396 420 C420 380 446 372 470 340 C496 370 500 420 470 450 C440 470 404 460 396 420 Z" fill="#3aa0ff"/>
<path d="M424 420 C440 400 456 392 468 372 C482 396 480 424 462 436 C446 444 428 438 424 420 Z" fill="#9fd8ff" stroke="none"/>
<circle cx="476" cy="310" r="14" fill="#bfe9ff"/>
<circle cx="440" cy="330" r="9" fill="#bfe9ff"/>
<circle cx="486" cy="470" r="10" fill="#bfe9ff"/>
</g>`,
  grass: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M404 380 C430 340 470 340 492 352 C468 384 436 396 404 380 Z" fill="#5fd068"/>
<path d="M410 430 C444 410 478 420 494 438 C462 458 430 456 410 430 Z" fill="#8fe36a"/>
<path d="M440 300 C456 290 478 296 488 308 C470 322 452 320 440 300 Z" fill="#8fe36a"/>
<path d="M412 380 C440 372 470 360 488 354 M416 430 C444 432 470 436 490 438" fill="none" stroke-width="3"/>
</g>`,
  wind: () => `
<g fill="none" stroke-linecap="round">
<path d="M400 360 C440 340 490 350 490 380 C490 404 456 404 456 386" stroke="${OUT}" stroke-width="14"/>
<path d="M400 360 C440 340 490 350 490 380 C490 404 456 404 456 386" stroke="#c9fff0" stroke-width="7"/>
<path d="M404 420 C444 410 496 420 488 448 C482 466 456 462 458 446" stroke="${OUT}" stroke-width="14"/>
<path d="M404 420 C444 410 496 420 488 448 C482 466 456 462 458 446" stroke="#7de3c3" stroke-width="7"/>
<path d="M420 310 L480 300" stroke="${OUT}" stroke-width="12"/>
<path d="M420 310 L480 300" stroke="#fff" stroke-width="5"/>
</g>`,
  ghost: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M404 400 C420 350 470 340 486 372 C500 400 480 440 448 438 C470 426 470 400 452 396 C436 392 426 412 436 430 C414 428 404 414 404 400 Z" fill="#b48cff"/>
<circle cx="474" cy="320" r="16" fill="#e9dcff"/>
<circle cx="480" cy="460" r="12" fill="#e9dcff"/>
<circle cx="474" cy="320" r="6" fill="#ffd77a" stroke="none"/>
</g>`,
};

// ---------- 八隻角色 ----------
const C = {};

// 1. 燭兔：耳朵尖端是火苗的圓滾滾兔子
C.torchbun = (m) => {
  const body = '#ff7a45', cream = '#ffe2b8';
  return `
<g id="ears">
<path d="M200 330 C170 260 168 190 196 160 C222 176 236 250 236 320 Z" fill="${body}"/>
<path d="M206 300 C192 250 192 208 204 186 C218 210 222 260 222 300 Z" fill="#ffc2a6" stroke="none"/>
<path d="M280 318 C286 250 306 180 342 164 C358 200 336 270 312 330 Z" fill="${body}"/>
<path d="M292 300 C300 250 314 210 332 192 C338 222 322 268 306 304 Z" fill="#ffc2a6" stroke="none"/>
<path d="M196 160 C184 136 194 112 186 92 C208 104 222 124 214 150 C226 140 226 128 224 120 C238 140 230 164 212 172 Z" fill="#ffb03a"/>
<path d="M342 164 C346 138 364 122 362 100 C380 118 388 140 374 162 C388 156 390 146 392 138 C402 160 386 180 360 182 Z" fill="#ffb03a"/>
<path d="M202 160 C198 144 204 132 202 120 C214 132 216 146 208 160 Z" fill="#fff3a8" stroke="none"/>
<path d="M352 166 C356 150 366 140 366 128 C376 142 376 156 362 168 Z" fill="#fff3a8" stroke="none"/>
</g>
<path d="M120 500 C88 486 82 450 100 428 C104 450 116 456 124 452 C116 430 128 410 146 402 C142 428 156 444 168 452 Z" fill="#ffb03a"/>
<ellipse cx="200" cy="562" rx="44" ry="20" fill="${cream}"/>
<ellipse cx="310" cy="562" rx="44" ry="20" fill="${cream}"/>
<path d="M250 300 C350 300 392 380 388 450 C384 520 330 560 250 560 C170 560 116 520 112 450 C108 380 150 300 250 300 Z" fill="${body}"/>
<ellipse cx="262" cy="478" rx="78" ry="66" fill="${cream}" stroke="none"/>
<path d="M240 304 C246 322 262 322 268 304" fill="#ffb03a" stroke-width="4"/>
${m === 'attack'
    ? `<ellipse cx="372" cy="452" rx="30" ry="24" fill="${body}"/><ellipse cx="128" cy="462" rx="22" ry="30" fill="${body}"/>`
    : `<ellipse cx="350" cy="478" rx="20" ry="28" fill="${body}"/><ellipse cx="152" cy="478" rx="20" ry="28" fill="${body}"/>`}
${eyes([[226, 400, 28], [306, 400, 28]], '#ff8a1c', m, body)}
${cheeks([[196, 440], [340, 440]], '#ff3d5a')}
<path d="M262 424 L272 424 L267 431 Z" fill="${OUT}" stroke-width="3"/>
${mouth(267, 440, m)}`;
};

// 2. 霜糰：頭頂長冰晶的麻糬
C.frostmochi = (m) => {
  const body = '#e6f6ff';
  return `
<g fill="#9ce9ff">
<path d="M196 360 L178 288 L218 340 Z"/>
<path d="M232 340 L250 248 L270 340 Z" fill="#d8f7ff"/>
<path d="M282 340 L326 280 L306 360 Z"/>
</g>
<ellipse cx="190" cy="566" rx="36" ry="14" fill="#bfe3f7"/>
<ellipse cx="310" cy="566" rx="36" ry="14" fill="#bfe3f7"/>
<path d="M104 556 C84 470 140 336 250 336 C360 336 416 470 396 556 C392 570 108 570 104 556 Z" fill="${body}"/>
<path d="M140 520 C150 540 350 540 360 520" fill="none" stroke="#bfe3f7" stroke-width="8"/>
<g stroke="#7fd3ff" stroke-width="4" fill="none" stroke-linecap="round">
<path d="M250 372 L250 404 M236 380 L264 396 M264 380 L236 396"/>
</g>
${m === 'attack'
    ? `<ellipse cx="398" cy="448" rx="28" ry="20" fill="${body}"/><ellipse cx="112" cy="470" rx="20" ry="26" fill="${body}"/>`
    : `<ellipse cx="384" cy="478" rx="20" ry="26" fill="${body}"/><ellipse cx="116" cy="478" rx="20" ry="26" fill="${body}"/>`}
${eyes([[212, 448, 26], [296, 448, 26]], '#2fa8ff', m, body)}
${cheeks([[178, 486], [330, 486]], '#7fc8ff')}
${mouth(256, 486, m)}`;
};

// 3. 電蛾：翅膀有閃電花紋的毛茸茸飛蛾
C.voltmoth = (m) => {
  const fur = '#fff1a8', wing = '#6b4cff';
  const flap = m === 'attack' ? 'rotate(-10 250 380)' : '';
  return `
<g transform="${flap}">
<path d="M200 370 C120 260 40 250 40 330 C40 400 110 440 196 420 Z" fill="${wing}"/>
<path d="M300 370 C380 260 460 250 460 330 C460 400 390 440 304 420 Z" fill="${wing}"/>
<path d="M200 430 C130 440 90 500 130 530 C160 550 200 500 214 460 Z" fill="#8f73ff"/>
<path d="M300 430 C370 440 410 500 370 530 C340 550 300 500 286 460 Z" fill="#8f73ff"/>
<path d="M80 300 L120 330 L100 340 L150 380" fill="none" stroke="#ffe14a" stroke-width="8"/>
<path d="M420 300 L380 330 L400 340 L350 380" fill="none" stroke="#ffe14a" stroke-width="8"/>
</g>
<path d="M226 300 C214 250 190 220 160 214" fill="none"/>
<path d="M274 300 C286 250 310 220 340 214" fill="none"/>
<path d="M160 214 C170 230 184 236 196 236 M176 240 C186 250 196 252 206 252 M340 214 C330 230 316 236 304 236 M324 240 C314 250 304 252 294 252" fill="none" stroke-width="4"/>
<path d="M222 520 L214 560 M278 520 L286 560" fill="none" stroke-width="7"/>
${blobUnion([[250, 410, 100], [180, 380, 32], [320, 380, 32], [210, 320, 34], [290, 320, 34], [250, 310, 36], [200, 480, 34], [300, 480, 34]], fur)}
<path d="M168 450 C200 476 300 476 332 450" fill="none" stroke="#f2d264" stroke-width="7"/>
${eyes([[214, 392, 30], [292, 392, 30]], '#7a5cff', m, fur)}
${cheeks([[184, 432], [324, 432]], '#ff9a6a')}
${mouth(254, 432, m)}`;
};

// 4. 螺甲：背著鋼板殼的犰狳
C.boltshell = (m) => {
  const shell = '#9aa3c7', face = '#e4dbff';
  const head = m === 'attack' ? 'translate(18 -6)' : '';
  return `<g transform="translate(-36 0)">
<path d="M96 500 C70 500 56 480 58 458 L84 470 L80 446 L104 462 Z" fill="${shell}"/>
<rect x="132" y="520" width="44" height="50" rx="16" fill="#7c84a8"/>
<rect x="196" y="526" width="44" height="46" rx="16" fill="#7c84a8"/>
<rect x="300" y="526" width="44" height="46" rx="16" fill="#7c84a8"/>
<path d="M96 530 C96 380 170 270 270 270 C360 270 404 360 404 470 L404 530 Z" fill="${shell}"/>
<path d="M150 530 C150 400 200 300 270 284 M210 530 C214 420 250 320 300 290 M270 530 C280 430 310 350 352 312" fill="none" stroke-width="5"/>
<path d="M120 440 C180 420 300 420 400 440" fill="none" stroke="#c9cfeb" stroke-width="10"/>
<g fill="#d2baff" stroke-width="4">
<circle cx="170" cy="380" r="9"/><circle cx="232" cy="340" r="9"/><circle cx="300" cy="320" r="9"/><circle cx="196" cy="470" r="9"/><circle cx="262" cy="460" r="9"/>
</g>
<g transform="${head}">
<path d="M330 380 C310 350 316 320 336 316 C350 330 354 352 352 372 Z" fill="${face}"/>
<path d="M392 372 C400 340 420 326 436 332 C438 352 424 372 404 386 Z" fill="${face}"/>
<ellipse cx="372" cy="452" rx="84" ry="74" fill="${face}"/>
<path d="M300 400 C330 380 410 380 440 400 L430 410 C400 396 340 396 310 410 Z" fill="#a78bff"/>
${eyes([[346, 446, 22], [410, 446, 22]], '#8a5cff', m, face)}
${cheeks([[324, 482], [438, 482]], '#ff8ab0')}
${mouth(384, 486, m)}
</g></g>`;
};

// 5. 泡鰭：鼻尖頂著泡泡的海豹小怪
C.bubblefin = (m) => {
  const body = '#3aa0ff', belly = '#bfe9ff';
  return `
<path d="M150 540 C110 560 80 540 70 510 C100 520 120 510 130 490 Z" fill="${body}"/>
<path d="M250 250 C210 270 214 300 230 304 C236 286 250 276 268 280 C262 264 258 256 250 250 Z" fill="#7fc8ff"/>
<path d="M250 290 C352 290 396 380 392 460 C388 530 340 566 250 566 C164 566 112 530 108 460 C104 380 150 290 250 290 Z" fill="${body}"/>
<ellipse cx="262" cy="476" rx="84" ry="76" fill="${belly}" stroke="none"/>
<path d="M200 520 C220 530 300 530 320 520 M210 490 C240 498 290 498 316 490" fill="none" stroke="#8fd0f7" stroke-width="5"/>
${m === 'attack'
    ? `<path d="M360 440 C400 420 440 430 446 450 C420 462 390 466 366 466 Z" fill="${body}"/>`
    : `<path d="M370 460 C400 480 410 510 396 520 C376 512 362 494 356 474 Z" fill="${body}"/>`}
<path d="M130 460 C100 480 90 510 104 520 C124 512 138 494 144 474 Z" fill="${body}"/>
${m === 'attack' ? '' : `<circle cx="330" cy="268" r="26" fill="${belly}" opacity="0.85"/><circle cx="322" cy="260" r="7" fill="#fff" stroke="none"/>`}
${eyes([[222, 398, 28], [304, 398, 28]], '#1b5fd6', m, body)}
${cheeks([[192, 438], [338, 438]], '#ff8ab0')}
<ellipse cx="266" cy="426" rx="10" ry="7" fill="${OUT}"/>
${mouth(266, 444, m)}`;
};

// 6. 芽鹿：鹿角長出葉子的小鹿
C.sproutfawn = (m) => {
  const body = '#c98a4e', cream = '#fde6c4', leaf = '#5fd068';
  return `
<path d="M214 306 C200 270 176 250 150 244 M192 268 C180 256 166 222 176 200 M286 306 C300 270 324 250 350 244 M308 268 C320 256 334 222 324 200" fill="none" stroke="#7b5232" stroke-width="10"/>
<path d="M214 306 C200 270 176 250 150 244 M192 268 C180 256 166 222 176 200 M286 306 C300 270 324 250 350 244 M308 268 C320 256 334 222 324 200" fill="none" stroke="#a9744a" stroke-width="4"/>
<g fill="${leaf}" stroke-width="5">
<path d="M150 244 C120 250 104 230 104 214 C126 210 146 222 150 244 Z"/>
<path d="M176 200 C160 178 168 156 182 148 C196 166 192 188 176 200 Z" fill="#8fe36a"/>
<path d="M350 244 C380 250 396 230 396 214 C374 210 354 222 350 244 Z"/>
<path d="M324 200 C340 178 332 156 318 148 C304 166 308 188 324 200 Z" fill="#8fe36a"/>
</g>
<g fill="#7b5232">
<rect x="176" y="500" width="30" height="70" rx="12"/><rect x="222" y="508" width="30" height="64" rx="12"/>
<rect x="264" y="508" width="30" height="64" rx="12"/><rect x="306" y="500" width="30" height="70" rx="12"/>
</g>
<g fill="#4a2f1e" stroke-width="4">
<rect x="176" y="554" width="30" height="16" rx="6"/><rect x="222" y="556" width="30" height="16" rx="6"/>
<rect x="264" y="556" width="30" height="16" rx="6"/><rect x="306" y="554" width="30" height="16" rx="6"/>
</g>
<ellipse cx="256" cy="490" rx="104" ry="56" fill="${body}"/>
<path d="M150 470 C130 450 136 430 152 428 C156 446 160 456 168 462 Z" fill="${cream}"/>
<ellipse cx="200" cy="476" rx="12" ry="8" fill="${cream}" stroke="none"/><ellipse cx="316" cy="470" rx="10" ry="7" fill="${cream}" stroke="none"/><ellipse cx="270" cy="508" rx="12" ry="8" fill="${cream}" stroke="none"/>
<path d="M156 340 C120 330 100 300 104 286 C130 286 156 306 168 326 Z" fill="${leaf}"/>
<path d="M344 340 C380 330 400 300 396 286 C370 286 344 306 332 326 Z" fill="${leaf}"/>
<ellipse cx="252" cy="368" rx="100" ry="86" fill="${body}"/>
<ellipse cx="270" cy="408" rx="54" ry="40" fill="${cream}" stroke="none"/>
${eyes([[214, 360, 27], [292, 360, 27]], '#3d9a3a', m, body)}
${cheeks([[184, 400], [324, 400]], '#ff8a8a')}
<ellipse cx="270" cy="394" rx="12" ry="8" fill="${OUT}"/>
${mouth(270, 414, m)}`;
};

// 7. 雲雀：一團雲朵做成的小鳥
C.puffwing = (m) => {
  const cloud = '#f4f7ff', mint = '#7de3c3';
  return `
<path d="M136 470 C90 470 70 440 74 416 C96 428 112 430 124 424 C104 410 100 390 108 376 C130 390 148 406 156 430 Z" fill="${mint}"/>
<path d="M226 300 C214 262 238 236 266 244 C252 250 248 262 254 272 C268 256 294 262 296 282 C282 278 272 284 270 298 Z" fill="${mint}"/>
<path d="M214 560 L206 578 M226 560 L226 578 M290 560 L290 578 M302 560 L310 578" fill="none" stroke="#ffaa3a" stroke-width="8"/>
${blobUnion([[250, 430, 112], [160, 440, 60], [340, 440, 60], [190, 360, 56], [310, 360, 56], [250, 330, 60], [196, 510, 50], [304, 510, 50]], cloud)}
${m === 'attack'
    ? `<path d="M330 450 C380 400 430 400 444 420 C420 440 386 460 346 470 Z" fill="${mint}"/>`
    : `<path d="M330 470 C370 470 396 450 400 430 C376 430 352 440 334 452 Z" fill="${mint}"/>`}
<path d="M170 470 C130 470 104 450 100 430 C124 430 148 440 166 452 Z" fill="${mint}"/>
${eyes([[218, 392, 26], [298, 392, 26]], '#1f9c86', m, cloud)}
${cheeks([[186, 432], [330, 432]], '#ffa3b8')}
<path d="M246 418 L282 426 L252 440 Z" fill="#ffaa3a" stroke-width="5" stroke-linejoin="round"/>
${m === 'attack' ? `<path d="M254 440 Q266 460 280 436" fill="#c2304a" stroke-width="4"/>` : ''}`;
};

// 8. 燈魂：頭戴小燈籠、會飄的幽靈
C.lanternwisp = (m) => {
  const body = '#b48cff';
  return `
<path d="M226 230 C226 206 274 206 274 230" fill="none" stroke-width="7"/>
<path d="M204 270 L222 230 L278 230 L296 270 Z" fill="#5a3a9a"/>
<path d="M250 280 C362 280 400 370 396 440 C394 480 392 510 380 520 C366 500 352 500 340 524 C326 500 306 500 292 528 C278 500 258 500 246 528 C232 500 212 500 198 524 C186 500 168 500 156 520 C142 510 104 480 104 440 C100 370 138 280 250 280 Z" fill="${body}"/>
<path d="M190 264 L310 264 L318 292 L182 292 Z" fill="#7a52c7"/>
<g transform="translate(0 44)"><path d="M232 460 C232 438 250 430 250 414 C262 430 272 440 268 462 C266 478 236 480 232 460 Z" fill="#ffd77a"/>
<path d="M244 462 C244 452 250 448 252 440 C258 450 260 456 258 464 C256 470 246 470 244 462 Z" fill="#fff6d0" stroke="none"/></g>
${m === 'attack'
    ? `<path d="M370 420 C400 400 430 400 440 414 C418 430 396 440 372 446 Z" fill="${body}"/>`
    : `<path d="M378 430 C404 440 414 460 404 470 C386 466 374 452 370 440 Z" fill="${body}"/>`}
<path d="M124 430 C98 440 88 460 98 470 C116 466 128 452 132 440 Z" fill="${body}"/>
${eyes([[212, 372, 28], [292, 372, 28]], '#ffb83a', m, body)}
${cheeks([[180, 410], [324, 410]], '#ff8ad0')}
${mouth(254, 408, m)}`;
};

const ELEMENT = {
  torchbun: 'fire', frostmochi: 'ice', voltmoth: 'thunder', boltshell: 'steel',
  bubblefin: 'water', sproutfawn: 'grass', puffwing: 'wind', lanternwisp: 'ghost',
};
const FLOAT = { voltmoth: true, lanternwisp: true };

function svg(id, mode) {
  const inner = C[id](mode);
  const pose = mode === 'attack' ? 'transform="translate(14 4) rotate(-6 250 570)"' : '';
  const shadowRx = FLOAT[id] ? 95 : 140;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 600" width="500" height="600">
<ellipse cx="250" cy="582" rx="${shadowRx}" ry="14" fill="${OUT}" opacity="0.28"/>
<g stroke="${OUT}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round">
<g ${pose}>${inner}</g>
${mode === 'attack' ? FX[ELEMENT[id]]() : ''}
</g>
</svg>
`;
}

const dir = join('src', 'assets', 'chars');
mkdirSync(dir, { recursive: true });
for (const id of Object.keys(C)) {
  for (const mode of ['idle', 'attack']) {
    writeFileSync(join(dir, `${id}-${mode}.svg`), svg(id, mode));
  }
}
console.log('已產生', Object.keys(C).length * 2, '張立繪');
