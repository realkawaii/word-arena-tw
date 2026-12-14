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
  feather: () => `
<g stroke="${OUT}" stroke-width="4" stroke-linejoin="round">
<path d="M410 330 C440 300 480 296 498 302 C484 324 450 346 410 330 Z" fill="#eef4ff"/>
<path d="M410 330 L470 312" fill="none" stroke="#9cc4ff" stroke-width="3"/>
<path d="M420 440 C450 410 482 410 496 416 C482 438 452 456 420 440 Z" fill="#eef4ff"/>
<path d="M420 440 L476 424" fill="none" stroke="#9cc4ff" stroke-width="3"/>
<path d="M452 380 l6 -14 l6 14 l14 6 l-14 6 l-6 14 l-6 -14 l-14 -6 z" fill="#fff3c0"/>
</g>`,
  bone: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round" transform="translate(-30 0) rotate(-20 450 380)">
<path d="M404 372 L496 372 C512 360 520 372 510 382 C520 392 512 404 496 392 L404 392 C388 404 380 392 390 382 C380 372 388 360 404 372 Z" fill="#fffaf0"/>
</g>
<path d="M420 440 L440 448 M430 470 L456 470" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`,
  sand: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linecap="round" fill="none">
<path d="M410 400 C410 360 470 350 484 384 C494 410 462 428 446 410 C434 396 450 380 462 390" stroke="#e8b860" stroke-width="12"/>
<path d="M410 400 C410 360 470 350 484 384 C494 410 462 428 446 410 C434 396 450 380 462 390" stroke-width="3"/>
</g>
<g fill="#ffe39a" stroke="${OUT}" stroke-width="3"><circle cx="420" cy="320" r="7"/><circle cx="490" cy="450" r="8"/><circle cx="440" cy="460" r="5"/><circle cx="476" cy="330" r="5"/></g>`,
  chomp: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round" transform="translate(-16 0)">
<path d="M410 330 L500 330 L500 350 L488 368 L476 350 L464 368 L452 350 L440 368 L428 350 L416 368 L410 350 Z" fill="#fff"/>
<path d="M410 440 L500 440 L500 420 L488 402 L476 420 L464 402 L452 420 L440 402 L428 420 L416 402 L410 420 Z" fill="#fff"/>
</g>`,
  plunger: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M420 300 L456 290 M424 270 L452 256" fill="none" stroke="#fff" stroke-width="6"/>
<circle cx="470" cy="430" r="10" fill="#e8f6ff"/><circle cx="444" cy="456" r="7" fill="#e8f6ff"/><circle cx="488" cy="470" r="6" fill="#e8f6ff"/>
</g>`,
  star: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M452 330 L466 366 L504 368 L474 392 L486 430 L452 408 L418 430 L430 392 L400 368 L438 366 Z" fill="#ffd23f"/>
<path d="M410 300 L416 314 L430 316 L420 326 L424 340 L410 332 L396 340 L400 326 L390 316 L404 314 Z" fill="#fff3a8"/>
<circle cx="470" cy="460" r="8" fill="#fff3a8"/>
</g>`,
  cheese: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
<path d="M404 400 L486 360 L492 430 L410 440 Z" fill="#ffd23f"/>
<path d="M404 400 L486 360 L470 352 L398 388 Z" fill="#ffe680"/>
<circle cx="440" cy="414" r="9" fill="#e8b42a" stroke="none"/><circle cx="470" cy="400" r="7" fill="#e8b42a" stroke="none"/>
</g>`,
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

// 1. 噗噗豬：照使用者提供的手繪作品做的角色——坐在馬桶上、拿著馬桶吸把的豬
//    橘色大頭、粉紅耳朵、一眼瞇著一眼瞪大、粉紅睡衣
C.pupig = (m) => {
  const head = '#f28a26', snout = '#e0701a', pj = '#de4f8e', pjDark = '#b8336e', ear = '#f07ab0', earIn = '#ffc0dc';
  const plunger = m === 'attack'
    ? `<g transform="rotate(-38 372 430)"><rect x="372" y="424" width="96" height="12" rx="5" fill="#c98a4a"/>
<path d="M466 404 C500 404 512 418 512 430 C512 442 500 456 466 456 Z" fill="#d9364a"/><path d="M466 404 L466 456" stroke-width="7"/></g>`
    : `<rect x="356" y="456" width="88" height="12" rx="5" fill="#c98a4a"/>
<path d="M440 432 C474 432 486 448 486 462 C486 476 474 492 440 492 Z" fill="#d9364a"/><path d="M440 432 L440 492" stroke-width="7"/>`;
  return `
<!-- 馬桶 -->
<path d="M116 468 C118 520 160 548 196 552 L182 584 L318 584 L304 552 C340 548 382 520 384 468 Z" fill="#f4f6ff"/>
<path d="M150 500 C176 528 324 528 350 500" fill="none" stroke="#c9d0ea" stroke-width="5"/>
<ellipse cx="250" cy="468" rx="140" ry="26" fill="#ffffff"/>
<!-- 身體（粉紅睡衣） -->
<path d="M250 300 C336 300 362 372 358 418 C354 458 318 478 250 478 C182 478 146 458 142 418 C138 372 164 300 250 300 Z" fill="${pj}"/>
<path d="M190 330 C182 370 184 420 198 452 M300 324 C312 360 314 404 306 440" fill="none" stroke="#f487b6" stroke-width="7" opacity="0.7"/>
<circle cx="258" cy="372" r="7" fill="${pjDark}" stroke-width="4"/>
<circle cx="262" cy="420" r="7" fill="${pjDark}" stroke-width="4"/>
<!-- 腳：豬蹄 -->
<path d="M196 460 L232 460 L234 538 L194 538 Z" fill="${pj}"/>
<path d="M194 538 L234 538 L230 560 L216 548 L212 562 L196 560 Z" fill="#ffe0ec"/>
<path d="M266 460 L304 460 L306 538 L266 538 Z" fill="${pj}"/>
<path d="M266 538 L306 538 L302 560 L288 548 L284 562 L268 560 Z" fill="#ffe0ec"/>
<!-- 左手 -->
<path d="M156 360 C126 392 122 432 146 450 C160 460 176 452 178 438 C164 424 168 398 182 378 Z" fill="${pj}"/>
<path d="M146 450 L136 466 L152 460 L158 470 L168 452 Z" fill="#ffe0ec"/>
<!-- 右手 + 馬桶吸把 -->
${plunger}
${m === 'attack'
    ? `<path d="M332 352 C362 360 380 388 382 420 L360 432 C350 408 334 392 318 384 Z" fill="${pj}"/><ellipse cx="374" cy="428" rx="18" ry="16" fill="#ffe0ec"/>`
    : `<path d="M330 362 C356 392 362 430 360 456 L340 466 C334 440 326 412 312 392 Z" fill="${pj}"/><ellipse cx="354" cy="462" rx="18" ry="16" fill="#ffe0ec"/>`}
<!-- 耳朵 -->
<path d="M150 186 C128 150 118 112 122 86 C156 94 196 118 214 148 Z" fill="${ear}"/>
<path d="M156 168 C144 146 138 124 140 108 C160 116 182 132 194 150 Z" fill="${earIn}" stroke="none"/>
<path d="M350 186 C372 150 382 112 378 86 C344 94 304 118 286 148 Z" fill="${ear}"/>
<path d="M344 168 C356 146 362 124 360 108 C340 116 318 132 306 150 Z" fill="${earIn}" stroke="none"/>
<!-- 頭 -->
<path d="M250 112 C344 112 372 176 368 236 C364 300 318 336 250 336 C182 336 136 300 132 236 C128 176 156 112 250 112 Z" fill="${head}"/>
<path d="M166 160 C176 140 196 128 214 124" fill="none" stroke="#ffb46a" stroke-width="8" opacity="0.8"/>
<!-- 瞇瞇眼（左） -->
<path d="M172 ${m === 'attack' ? 172 : 180} L230 ${m === 'attack' ? 196 : 194}" fill="none" stroke-width="7"/>
<path d="M176 214 C190 200 220 200 234 212 C220 224 190 226 176 214 Z" fill="#fff" stroke-width="5"/>
<circle cx="212" cy="213" r="6" fill="${OUT}" stroke="none"/>
<!-- 瞪大的眼（右） -->
<path d="M248 176 L256 196 M262 172 L266 192" fill="none" stroke-width="4"/>
<circle cx="306" cy="208" r="${m === 'attack' ? 34 : 32}" fill="#fff" stroke-width="5"/>
<circle cx="${m === 'attack' ? 302 : 300}" cy="210" r="${m === 'attack' ? 5 : 6}" fill="${OUT}" stroke="none"/>
<!-- 鼻子 -->
<ellipse cx="256" cy="262" rx="42" ry="27" fill="${snout}"/>
<ellipse cx="240" cy="262" rx="8" ry="11" fill="${OUT}" stroke="none"/>
<ellipse cx="272" cy="262" rx="8" ry="11" fill="${OUT}" stroke="none"/>
${m === 'attack' ? mouth(256, 304, m) : `<path d="M236 306 C248 316 266 314 280 300" fill="none" stroke-width="5"/>`}
<path d="M168 300 C180 316 196 322 210 324 M332 300 C320 316 306 322 292 324" fill="none" stroke="#c96a1a" stroke-width="4" opacity="0.6"/>`;
};

// 3. 賽特：Q 版的古埃及神賽特（依手繪作品）：長嘴黑頭、方頂耳朵、條紋領圈、黃色短裙、拿權杖
C.seth = (m) => {
  const skin = '#9a6438', head = '#1e1f2e', wig = '#22306a', atk = m === 'attack';
  const staff = atk
    ? `<g transform="rotate(28 392 400)">`
    : `<g>`;
  return `
<!-- 權杖（握在前手） -->
${staff}
<path d="M392 132 L392 572" stroke="${OUT}" stroke-width="16"/>
<path d="M392 132 L392 572" stroke="#2a3a7a" stroke-width="8"/>
<path d="M392 140 L374 122 L382 112" fill="none" stroke="${OUT}" stroke-width="14"/>
<path d="M392 140 L374 122 L382 112" fill="none" stroke="#2a3a7a" stroke-width="6"/>
<path d="M392 568 L380 586 M392 568 L404 586" fill="none" stroke-width="8"/>
</g>
<!-- 腳 -->
<rect x="206" y="486" width="34" height="74" rx="10" fill="${skin}"/>
<rect x="264" y="486" width="34" height="74" rx="10" fill="${skin}"/>
<rect x="206" y="530" width="34" height="12" fill="#4aa8e8" stroke-width="4"/>
<rect x="264" y="530" width="34" height="12" fill="#4aa8e8" stroke-width="4"/>
<ellipse cx="226" cy="564" rx="30" ry="14" fill="${skin}"/>
<ellipse cx="286" cy="564" rx="30" ry="14" fill="${skin}"/>
<!-- 後手 -->
<path d="M196 330 C176 360 170 400 176 436 L198 436 C198 404 204 372 214 348 Z" fill="${skin}"/>
<rect x="176" y="380" width="26" height="12" fill="#4aa8e8" stroke-width="4" transform="rotate(4 189 386)"/>
<circle cx="186" cy="444" r="16" fill="${skin}"/>
<!-- 身體 -->
<path d="M200 318 L304 318 L296 426 L208 426 Z" fill="${skin}"/>
<path d="M206 420 L298 420 L300 432 L204 432 Z" fill="#3a2a1a" stroke-width="4"/>
<!-- 短裙 -->
<path d="M200 430 L304 430 L322 500 L184 500 Z" fill="#ffffff"/>
<path d="M244 430 L304 430 L322 500 C290 506 266 494 256 470 Z" fill="#ffd23f"/>
<!-- 假髮（垂在後面） -->
<path d="M180 196 C168 240 168 290 186 318 L230 318 L230 220 Z" fill="${wig}"/>
<!-- 領圈 -->
<path d="M184 314 Q252 362 320 314 L312 300 Q252 340 192 300 Z" fill="#ffd23f"/>
<path d="M192 300 Q252 340 312 300 L304 288 Q252 322 200 288 Z" fill="#4aa8e8"/>
<path d="M200 288 Q252 322 304 288 L296 278 Q252 306 208 278 Z" fill="#ffffff"/>
<!-- 前手（握權杖） -->
${atk
    ? `<path d="M298 330 C330 330 360 340 380 356 L370 376 C348 364 322 358 296 358 Z" fill="${skin}"/><circle cx="384" cy="366" r="18" fill="${skin}"/>`
    : `<path d="M300 330 C328 350 352 372 372 392 L358 408 C338 390 314 372 292 356 Z" fill="${skin}"/><rect x="318" y="352" width="26" height="12" fill="#4aa8e8" stroke-width="4" transform="rotate(40 331 358)"/><circle cx="380" cy="400" r="18" fill="${skin}"/>`}
<!-- 耳朵：方頂直立 -->
<path d="M212 150 L204 56 L232 52 L238 146 Z" fill="${head}"/>
<path d="M256 140 L268 48 L296 54 L282 146 Z" fill="${head}"/>
<!-- 頭與彎彎的長嘴 -->
<path d="M180 214 C176 158 214 132 256 136 C290 140 304 160 312 176 C348 184 392 196 420 222 C426 230 420 238 410 236 C380 230 340 226 312 234 C300 262 268 280 236 280 C200 280 182 252 180 214 Z" fill="${head}"/>
${atk ? `<path d="M318 234 C350 240 384 246 404 252 C380 262 340 260 316 250 Z" fill="#c2304a"/>` : ''}
<!-- 眼睛（埃及眼線） -->
<path d="M240 196 C254 182 280 182 294 196 C280 208 254 208 240 196 Z" fill="#fff" stroke="#fff" stroke-width="2"/>
<circle cx="${atk ? 272 : 268}" cy="196" r="${atk ? 6 : 8}" fill="${OUT}" stroke="none"/>
<path d="M232 196 L298 192" fill="none" stroke="#ffd23f" stroke-width="3"/>
${atk ? `<path d="M236 176 L296 184" fill="none" stroke="#ffd23f" stroke-width="5"/>` : ''}
<!-- 額頭的條紋頭巾 -->
<path d="M196 168 C220 150 260 146 292 158" fill="none" stroke="#4aa8e8" stroke-width="7"/>`;
};

// 2. 黑豆：照使用者提供的壁畫做的黑柴犬，奶油色豆豆眉
C.kuromame = (m) => {
  const fur = '#3a3f46', cream = '#f6e3b8', atk = m === 'attack';
  return `
<!-- 尾巴 -->
<path d="M150 470 C96 470 84 410 118 390 C150 372 178 398 166 424 C156 444 132 436 138 420" fill="none" stroke="${OUT}" stroke-width="30"/>
<path d="M150 470 C96 470 84 410 118 390 C150 372 178 398 166 424 C156 444 132 436 138 420" fill="none" stroke="${cream}" stroke-width="18"/>
<!-- 身體 -->
<ellipse cx="250" cy="472" rx="112" ry="96" fill="${fur}"/>
<ellipse cx="256" cy="492" rx="66" ry="70" fill="${cream}" stroke="none"/>
<ellipse cx="204" cy="560" rx="36" ry="20" fill="${cream}"/>
<ellipse cx="300" cy="560" rx="36" ry="20" fill="${cream}"/>
${atk ? `<ellipse cx="372" cy="450" rx="30" ry="22" fill="${cream}"/>` : ''}
<!-- 頭 -->
<path d="M118 300 C108 226 118 156 146 84 L216 146 C238 140 262 140 286 146 L338 76 C372 148 388 226 380 300 C372 370 314 404 250 404 C184 404 126 370 118 300 Z" fill="${fur}"/>
<path d="M150 112 L196 152 L156 176 Z" fill="${cream}" stroke="none"/>
<path d="M334 104 L306 152 L346 172 Z" fill="${cream}" stroke="none"/>
<path d="M122 304 C150 292 190 300 216 322 C236 304 266 304 286 322 C312 300 352 292 378 304 C370 370 312 402 250 402 C186 402 130 370 122 304 Z" fill="${cream}"/>
<!-- 豆豆眉 -->
<ellipse cx="196" cy="${atk ? 232 : 228}" rx="14" ry="9" fill="${cream}" stroke="none" transform="rotate(${atk ? 20 : 0} 196 230)"/>
<ellipse cx="302" cy="${atk ? 232 : 228}" rx="14" ry="9" fill="${cream}" stroke="none" transform="rotate(${atk ? -20 : 0} 302 230)"/>
<!-- 眼睛 -->
<ellipse cx="198" cy="272" rx="24" ry="${atk ? 16 : 22}" fill="#0a0f28" stroke="#5a6068" stroke-width="3"/>
<ellipse cx="302" cy="272" rx="24" ry="${atk ? 16 : 22}" fill="#0a0f28" stroke="#5a6068" stroke-width="3"/>
<circle cx="206" cy="264" r="6" fill="#fff" stroke="none"/>
<circle cx="310" cy="264" r="6" fill="#fff" stroke="none"/>
<!-- 鼻子嘴巴 -->
<path d="M232 322 C232 310 268 310 268 322 C268 336 256 344 250 344 C244 344 232 336 232 322 Z" fill="${OUT}"/>
<circle cx="244" cy="318" r="4" fill="#fff" stroke="none"/>
${atk
    ? `<path d="M222 356 Q250 400 278 356 Q250 368 222 356 Z" fill="#c2304a" stroke-width="5"/><path d="M238 372 Q250 392 262 372 Z" fill="#ff8aa0" stroke="none"/>`
    : `<path d="M222 352 Q236 368 250 352 Q264 368 278 352" fill="none" stroke="#8a5a2a" stroke-width="6"/>`}
${cheeks([[160, 336], [340, 336]], '#ff9a8a')}`;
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

// 5. 圓仔：圓滾滾的平頭男孩，穿藍色星星 T 恤、橘色球鞋（原創造型）
C.yuanzai = (m) => {
  const skin = '#f7c6a0', skinDark = '#e8a47c', hair = '#2b1d18', shirt = '#3b82f6';
  const cx = 250, cy = 345, R = 168;
  // 刺刺的平頭：上緣沿著圓弧做鋸齒，瀏海也是一排小尖角
  const top = [];
  for (let i = 0; i <= 64; i++) {
    const a = (198 + (144 * i) / 64) * Math.PI / 180;
    const r = i % 2 ? 180 : 172;
    top.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const [rx, ry] = top[top.length - 1];
  const [lx, ly] = top[0];
  const fringe = [];
  for (let i = 1; i < 44; i++) {
    const t = i / 44;
    const x = (1 - t) * (1 - t) * rx + 2 * t * (1 - t) * cx + t * t * lx;
    const y = (1 - t) * (1 - t) * ry + 2 * t * (1 - t) * 196 + t * t * ly;
    fringe.push([x, y + (i % 2 ? 6 : 0)]);
  }
  const hairPath = 'M' + top.concat(fringe).map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' Z';
  const atk = m === 'attack';
  const clip = 'yz-clip-' + m;
  return `
<defs><clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
<!-- 球鞋 -->
<ellipse cx="176" cy="548" rx="66" ry="30" fill="#ff8a3a"/>
<ellipse cx="324" cy="548" rx="66" ry="30" fill="#ff8a3a"/>
<path d="M118 556 C150 574 204 574 236 560 M266 560 C298 574 352 574 384 556" fill="none" stroke="#fff" stroke-width="7"/>
<!-- 手 -->
${atk
    ? `<ellipse cx="88" cy="430" rx="28" ry="24" fill="${skin}"/><ellipse cx="420" cy="372" rx="30" ry="26" fill="${skin}"/>`
    : `<ellipse cx="86" cy="420" rx="28" ry="24" fill="${skin}"/><ellipse cx="414" cy="420" rx="28" ry="24" fill="${skin}"/>`}
<!-- 圓圓的身體＝頭 -->
<circle cx="${cx}" cy="${cy}" r="${R}" fill="${skin}"/>
<g clip-path="url(#${clip})" stroke="none">
<ellipse cx="250" cy="300" rx="150" ry="150" fill="#ffd9bb" opacity="0.55"/>
<path d="M60 444 Q250 486 440 444 L440 540 L60 540 Z" fill="${shirt}"/>
<path d="M60 444 Q250 486 440 444" fill="none" stroke="#1e4fa8" stroke-width="8"/>
<path d="M250 466 L258 484 L278 486 L263 498 L268 518 L250 507 L232 518 L237 498 L222 486 L242 484 Z" fill="#ffd23f" stroke="${OUT}" stroke-width="3"/>
</g>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none"/>
<!-- 頭髮 -->
<path d="${hairPath}" fill="${hair}" stroke-width="5"/>
<path d="M190 214 L200 196 M240 206 L246 188 M292 210 L300 194" fill="none" stroke="#5a4038" stroke-width="4"/>
<!-- 眉毛 -->
${atk
    ? `<path d="M168 272 C190 270 214 278 230 290" fill="none" stroke="${hair}" stroke-width="11"/><path d="M332 272 C310 270 286 278 270 290" fill="none" stroke="${hair}" stroke-width="11"/>`
    : `<path d="M168 280 C186 268 212 268 230 276" fill="none" stroke="${hair}" stroke-width="10"/><path d="M332 280 C314 268 288 268 270 276" fill="none" stroke="${hair}" stroke-width="10"/>`}
<!-- 眼睛 -->
<path d="M176 ${atk ? 314 : 312} C188 ${atk ? 302 : 296} 214 ${atk ? 302 : 296} 228 ${atk ? 312 : 310} C214 ${atk ? 320 : 322} 188 ${atk ? 322 : 324} 176 ${atk ? 314 : 312} Z" fill="#fff" stroke-width="4"/>
<path d="M324 ${atk ? 314 : 312} C312 ${atk ? 302 : 296} 286 ${atk ? 302 : 296} 272 ${atk ? 312 : 310} C286 ${atk ? 320 : 322} 312 ${atk ? 322 : 324} 324 ${atk ? 314 : 312} Z" fill="#fff" stroke-width="4"/>
<circle cx="${atk ? 208 : 204}" cy="310" r="${atk ? 8 : 10}" fill="#3a2418" stroke="none"/>
<circle cx="${atk ? 300 : 296}" cy="310" r="${atk ? 8 : 10}" fill="#3a2418" stroke="none"/>
<circle cx="${atk ? 211 : 207}" cy="306" r="3" fill="#fff" stroke="none"/>
<circle cx="${atk ? 303 : 299}" cy="306" r="3" fill="#fff" stroke="none"/>
<!-- 鼻子 -->
<path d="M234 366 C226 356 236 342 250 342 C264 342 274 356 266 366 C260 372 240 372 234 366 Z" fill="${skinDark}" stroke-width="4"/>
<circle cx="245" cy="350" r="4" fill="#fff" opacity="0.8" stroke="none"/>
${cheeks([[164, 360], [336, 360]], '#ff9a8a')}
<!-- 嘴巴 -->
${atk
    ? `<path d="M192 394 Q250 452 308 394 Q250 410 192 394 Z" fill="#c2304a" stroke-width="5"/><path d="M204 400 Q250 412 296 400 L292 410 Q250 420 208 410 Z" fill="#fff" stroke="none"/>`
    : `<path d="M186 392 Q250 440 314 392" fill="none" stroke-width="6"/><path d="M180 384 Q186 392 190 400 M320 384 Q314 392 310 400" fill="none" stroke-width="4"/><path d="M224 418 Q250 426 276 418" fill="none" stroke="#d98a7a" stroke-width="4"/>`}`;
};

// 6. 呱寶：圓滾滾的青蛙，眼睛長在頭頂，深綠色粗框（手繪壁畫風）
C.guabao = (m) => {
  const G = '#2f6b2a', fill = '#8cc63f', light = '#b5dc5a';
  const eye = (x, y) => m === 'attack'
    ? `<ellipse cx="${x}" cy="${y}" rx="26" ry="22" fill="#f4f4ee"/>
<path d="M${x - 26} ${y - 2} C${x - 10} ${y - 12} ${x + 10} ${y - 12} ${x + 26} ${y - 2} L${x + 26} ${y - 24} L${x - 26} ${y - 24} Z" fill="${fill}" stroke="none"/>
<path d="M${x - 26} ${y - 2} C${x - 10} ${y - 12} ${x + 10} ${y - 12} ${x + 26} ${y - 2}" fill="none"/>
<ellipse cx="${x + 4}" cy="${y + 6}" rx="10" ry="7" fill="#151515" stroke="none"/>`
    : `<circle cx="${x}" cy="${y}" r="26" fill="#f4f4ee"/>
<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="#b9bdb4" stroke-width="4"/>
<circle cx="${x + 3}" cy="${y + 2}" r="12" fill="#151515" stroke="none"/>
<circle cx="${x - 2}" cy="${y - 4}" r="4" fill="#fff" stroke="none"/>`;
  return `<g stroke="${G}" stroke-width="9">
<path d="M104 560 C88 476 112 404 162 376 C150 342 172 300 212 300 C242 300 258 322 260 346 C272 344 284 344 296 346 C300 318 318 300 346 302 C384 304 400 344 384 376 C430 404 420 484 404 560 C300 576 200 576 104 560 Z" fill="${fill}"/>
<path d="M150 470 C160 520 340 524 360 470" fill="none" stroke="${light}" stroke-width="16" opacity="0.8"/>
<path d="M140 420 C136 452 140 500 150 530 M372 430 C378 470 372 506 362 534" fill="none" stroke="#6fae2e" stroke-width="10" opacity="0.7"/>
<ellipse cx="170" cy="562" rx="40" ry="16" fill="${fill}"/>
<ellipse cx="338" cy="562" rx="40" ry="16" fill="${fill}"/>
${m === 'attack' ? `<ellipse cx="404" cy="470" rx="30" ry="22" fill="${fill}"/>` : ''}
</g>
<g stroke="${G}" stroke-width="5">
${eye(212, 338)}
${eye(342, 340)}
</g>
<g stroke="none" fill="#f4a6b8">
<rect x="160" y="404" width="6" height="14" rx="3"/><rect x="171" y="404" width="6" height="14" rx="3"/>
<rect x="378" y="404" width="6" height="14" rx="3"/><rect x="389" y="404" width="6" height="14" rx="3"/>
</g>
${m === 'attack'
    ? `<path d="M168 400 C210 410 300 412 380 398" fill="none" stroke="#151515" stroke-width="6"/>
<path d="M240 404 C262 400 298 400 314 406 C306 440 286 460 276 460 C262 458 246 436 240 404 Z" fill="#a8233a" stroke="#151515" stroke-width="5"/>`
    : `<path d="M166 396 C214 416 304 420 384 394" fill="none" stroke="#151515" stroke-width="6"/>`}`;
};

// 9. 斑斑：脖子長長、頭上有兩根小角的長頸鹿
C.spotty = (m) => {
  const body = '#ffd45c', spot = '#e88a3a', hoof = '#7a4a2a';
  const head = m === 'attack' ? 'rotate(8 270 300)' : '';
  return `
<g fill="${hoof}">
<rect x="172" y="500" width="30" height="74" rx="12"/><rect x="214" y="508" width="30" height="66" rx="12"/>
<rect x="282" y="508" width="30" height="66" rx="12"/><rect x="324" y="500" width="30" height="74" rx="12"/>
</g>
<g fill="${body}">
<rect x="174" y="500" width="26" height="56" rx="10" stroke="none"/><rect x="216" y="508" width="26" height="48" rx="10" stroke="none"/>
<rect x="284" y="508" width="26" height="48" rx="10" stroke="none"/><rect x="326" y="500" width="26" height="56" rx="10" stroke="none"/>
</g>
<path d="M370 470 C396 470 404 448 400 432" fill="none" stroke-width="6"/>
<path d="M394 428 C404 420 412 430 404 440 Z" fill="${hoof}" stroke-width="4"/>
<ellipse cx="262" cy="480" rx="112" ry="58" fill="${body}"/>
<path d="M226 460 C220 400 222 360 236 330 L300 330 C306 370 304 420 300 460 Z" fill="${body}"/>
<g fill="${spot}" stroke="none">
<ellipse cx="206" cy="470" rx="18" ry="13"/><ellipse cx="258" cy="500" rx="16" ry="12"/><ellipse cx="320" cy="468" rx="18" ry="13"/>
<ellipse cx="250" cy="400" rx="12" ry="10"/><ellipse cx="280" cy="372" rx="10" ry="9"/><ellipse cx="282" cy="434" rx="11" ry="9"/>
</g>
<g transform="${head}">
<path d="M228 224 L220 176 M318 224 L326 176" fill="none" stroke-width="8"/>
<circle cx="219" cy="170" r="13" fill="${hoof}"/><circle cx="327" cy="170" r="13" fill="${hoof}"/>
<path d="M190 232 C160 222 146 236 150 250 C168 254 184 248 196 242 Z" fill="${body}"/>
<path d="M356 232 C386 222 400 236 396 250 C378 254 362 248 350 242 Z" fill="${body}"/>
<ellipse cx="272" cy="270" rx="96" ry="78" fill="${body}"/>
<ellipse cx="296" cy="318" rx="62" ry="38" fill="#ffe9a8"/>
<ellipse cx="282" cy="314" rx="5" ry="7" fill="${OUT}" stroke="none"/><ellipse cx="312" cy="314" rx="5" ry="7" fill="${OUT}" stroke="none"/>
${eyes([[232, 262, 26], [312, 258, 26]], '#7a4a2a', m, body)}
${cheeks([[206, 300], [356, 296]], '#ff8a8a')}
${mouth(298, 334, m)}
</g>`;
};

// 10. 吱吱：大耳朵、抱著起司的小老鼠
C.squeaky = (m) => {
  const fur = '#c9c6d6', pink = '#ffb3c6';
  return `
<path d="M150 540 C90 548 70 500 96 470 C110 456 128 466 120 480" fill="none" stroke="${OUT}" stroke-width="14"/>
<path d="M150 540 C90 548 70 500 96 470 C110 456 128 466 120 480" fill="none" stroke="${pink}" stroke-width="6"/>
<circle cx="166" cy="276" r="70" fill="${fur}"/><circle cx="166" cy="276" r="44" fill="${pink}" stroke="none"/>
<circle cx="352" cy="270" r="70" fill="${fur}"/><circle cx="352" cy="270" r="44" fill="${pink}" stroke="none"/>
<ellipse cx="200" cy="564" rx="40" ry="16" fill="${pink}"/>
<ellipse cx="316" cy="564" rx="40" ry="16" fill="${pink}"/>
<path d="M258 320 C360 320 392 400 386 466 C380 534 332 566 258 566 C184 566 136 534 130 466 C124 400 156 320 258 320 Z" fill="${fur}"/>
<ellipse cx="264" cy="486" rx="74" ry="62" fill="#efedf5" stroke="none"/>
${eyes([[220, 404, 30], [302, 402, 30]], '#5a4a8a', m, fur)}
${cheeks([[188, 446], [336, 444]], '#ff8ab0')}
<circle cx="264" cy="436" r="11" fill="#ff6f9a" stroke-width="4"/>
<path d="M226 440 L170 430 M226 450 L172 456 M302 440 L358 430 M302 450 L356 456" fill="none" stroke-width="3"/>
${mouth(264, 456, m)}
${m === 'attack'
    ? `<ellipse cx="380" cy="456" rx="24" ry="20" fill="${fur}"/>`
    : `<path d="M216 500 L310 476 L306 530 L220 536 Z" fill="#ffd23f"/><circle cx="246" cy="514" r="8" fill="#e8b42a" stroke="none"/><circle cx="284" cy="502" r="6" fill="#e8b42a" stroke="none"/>
<ellipse cx="206" cy="510" rx="20" ry="24" fill="${fur}"/><ellipse cx="318" cy="500" rx="20" ry="24" fill="${fur}"/>`}`;
};

// 11. 帶我飛：照使用者提供的圖做的 Q 版角色——彩繪面具、金色頭冠、長髮、藍色袍子、白色大翅膀
C.daiwofei = (m) => {
  const atk = m === 'attack';
  const robe = '#3a6fd8', gold = '#ffcf3a', hair = '#5a3424', skin = '#ffd9bb';
  // 一片翅膀：由幾根羽毛疊成，s = 1 往右、-1 往左
  const wing = (s) => {
    const x = (v) => 250 + s * (v - 250);
    const lift = atk ? -30 : 0;
    let w = `<path d="M${x(300)} 380 C${x(360)} ${330 + lift} ${x(430)} ${280 + lift} ${x(486)} ${262 + lift} C${x(480)} ${320 + lift} ${x(468)} ${400 + lift} ${x(430)} 470 C${x(400)} 520 ${x(340)} 520 ${x(300)} 470 Z" fill="#eef4ff"/>`;
    for (let i = 0; i < 4; i++) {
      const y = 300 + i * 46 + lift * (1 - i / 4);
      w += `<path d="M${x(320)} ${y + 70} C${x(380)} ${y + 40} ${x(430)} ${y + 10} ${x(470 - i * 14)} ${y}" fill="none" stroke="#9cc4ff" stroke-width="5"/>`;
    }
    return w;
  };
  return `
<!-- 翅膀 -->
${wing(1)}${wing(-1)}
<!-- 長髮（後面） -->
<path d="M168 240 C150 300 146 400 160 480 L214 470 L210 300 Z" fill="${hair}"/>
<path d="M332 240 C350 300 354 400 340 480 L286 470 L290 300 Z" fill="${hair}"/>
<path d="M170 330 C166 380 168 420 174 456 M330 330 C334 380 332 420 326 456" fill="none" stroke="#5fae4a" stroke-width="5"/>
<path d="M184 340 C182 390 184 430 188 462 M316 340 C318 390 316 430 312 462" fill="none" stroke="#e8483a" stroke-width="4"/>
<!-- 袍子 -->
<path d="M190 362 L310 362 L346 560 L154 560 Z" fill="${robe}"/>
<path d="M214 362 L250 430 L286 362" fill="#fff" stroke-width="5"/>
<path d="M206 362 L250 446 L294 362" fill="none" stroke="${gold}" stroke-width="8"/>
<path d="M290 366 L210 556" fill="none" stroke="#e8483a" stroke-width="16"/>
<path d="M166 500 L334 500" fill="none" stroke="${gold}" stroke-width="7"/>
<ellipse cx="214" cy="566" rx="30" ry="13" fill="#1e2a5a"/>
<ellipse cx="286" cy="566" rx="30" ry="13" fill="#1e2a5a"/>
<!-- 肩甲 -->
<path d="M196 360 L136 352 L150 404 L204 396 Z" fill="${robe}"/>
<path d="M146 366 L196 372" fill="none" stroke="${gold}" stroke-width="5"/>
<path d="M304 360 L364 352 L350 404 L296 396 Z" fill="${robe}"/>
<path d="M354 366 L304 372" fill="none" stroke="${gold}" stroke-width="5"/>
<!-- 手 -->
${atk
    ? `<path d="M318 392 C350 386 380 380 404 376 L408 398 C382 404 352 412 322 418 Z" fill="${robe}"/>
<path d="M404 372 C418 362 438 360 452 366 L466 354 L470 366 L480 360 L478 374 L486 376 L470 390 C456 398 428 400 410 398 Z" fill="${skin}"/>`
    : `<path d="M318 396 C330 430 334 456 330 476 L310 478 C310 456 304 432 296 410 Z" fill="${robe}"/><circle cx="320" cy="486" r="15" fill="${skin}"/>`}
<path d="M182 396 C170 430 166 456 170 476 L190 478 C190 456 196 432 204 410 Z" fill="${robe}"/><circle cx="180" cy="486" r="15" fill="${skin}"/>
<!-- 頭冠兩側的藍金飾片 -->
<path d="M176 236 C150 200 130 160 124 116 C150 140 176 176 196 216 Z" fill="${robe}"/>
<path d="M170 216 C154 190 142 164 138 140 C154 160 170 184 182 206 Z" fill="${gold}" stroke="none"/>
<path d="M324 236 C350 200 370 160 376 116 C350 140 324 176 304 216 Z" fill="${robe}"/>
<path d="M330 216 C346 190 358 164 362 140 C346 160 330 184 318 206 Z" fill="${gold}" stroke="none"/>
<!-- 綠色羽毛 -->
<path d="M170 250 C140 240 122 222 116 200 C140 206 164 222 178 240 Z" fill="#5fae4a"/>
<path d="M330 250 C360 240 378 222 384 200 C360 206 336 222 322 240 Z" fill="#5fae4a"/>
<!-- 臉（彩繪面具） -->
<path d="M176 244 L324 244 C330 300 316 346 290 366 C272 380 228 380 210 366 C184 346 170 300 176 244 Z" fill="#fff"/>
<path d="M250 256 C242 268 240 284 250 296 C260 284 258 268 250 256 Z" fill="#3ab05a" stroke="none"/>
<path d="M250 296 L250 316" fill="none" stroke="#3ab05a" stroke-width="4"/>
<g fill="none" stroke="#e8483a" stroke-width="3">
<path d="M228 256 C222 266 214 270 204 270 M272 256 C278 266 286 270 296 270"/>
<path d="M232 318 C226 336 228 350 240 362 M268 318 C274 336 272 350 260 362"/>
</g>
<g fill="none" stroke="#3a8ae8" stroke-width="4">
<path d="M196 334 C186 330 186 318 196 316 C204 316 206 326 198 328"/>
<path d="M304 334 C314 330 314 318 304 316 C296 316 294 326 302 328"/>
</g>
<!-- 濃眉 -->
<path d="M186 ${atk ? 266 : 270} C204 ${atk ? 268 : 266} 222 ${atk ? 276 : 270} 236 ${atk ? 286 : 280}" fill="none" stroke="${hair}" stroke-width="10"/>
<path d="M314 ${atk ? 266 : 270} C296 ${atk ? 268 : 266} 278 ${atk ? 276 : 270} 264 ${atk ? 286 : 280}" fill="none" stroke="${hair}" stroke-width="10"/>
<!-- 大眼睛 -->
<ellipse cx="214" cy="302" rx="20" ry="${atk ? 14 : 18}" fill="#fff" stroke-width="4"/>
<ellipse cx="286" cy="302" rx="20" ry="${atk ? 14 : 18}" fill="#fff" stroke-width="4"/>
<circle cx="${atk ? 218 : 216}" cy="303" r="${atk ? 11 : 13}" fill="#7a4a24" stroke="none"/>
<circle cx="${atk ? 290 : 288}" cy="303" r="${atk ? 11 : 13}" fill="#7a4a24" stroke="none"/>
<circle cx="${atk ? 218 : 216}" cy="304" r="6" fill="${OUT}" stroke="none"/>
<circle cx="${atk ? 290 : 288}" cy="304" r="6" fill="${OUT}" stroke="none"/>
<circle cx="${atk ? 214 : 212}" cy="298" r="4" fill="#fff" stroke="none"/>
<circle cx="${atk ? 286 : 284}" cy="298" r="4" fill="#fff" stroke="none"/>
<!-- 鳥嘴形的鼻子 -->
<path d="M240 326 L260 326 L250 350 Z" fill="${OUT}" stroke-width="3"/>
<path d="M250 326 L260 326 L250 350 Z" fill="${gold}" stroke="none"/>
${atk ? `<path d="M238 358 Q250 370 262 358 Z" fill="#c2304a" stroke-width="3"/>` : `<path d="M240 360 Q250 366 260 360" fill="none" stroke-width="4"/>`}
<!-- 金色頭冠 -->
<path d="M170 248 C170 190 200 140 250 132 C300 140 330 190 330 248 Z" fill="${gold}"/>
<path d="M180 224 C200 210 300 210 320 224" fill="none" stroke="#e0a020" stroke-width="5"/>
${[186, 206, 228, 250, 272, 294, 314].map((x) => `<circle cx="${x}" cy="${x === 250 ? 240 : 238}" r="9" fill="#fff" stroke-width="3"/>`).join('')}
<circle cx="250" cy="186" r="26" fill="#fff" stroke="${OUT}" stroke-width="5"/>
<circle cx="250" cy="186" r="26" fill="none" stroke="${gold}" stroke-width="4"/>
<path d="M234 192 C240 176 256 172 266 182 M238 198 C246 188 258 188 264 196" fill="none" stroke="#3a6fd8" stroke-width="5"/>
<circle cx="208" cy="204" r="7" fill="#e8483a" stroke-width="3"/>
<circle cx="292" cy="204" r="7" fill="#e8483a" stroke-width="3"/>
<path d="M250 132 L240 148 L250 156 L260 148 Z" fill="#5fd0e8" stroke-width="3"/>
<!-- 紅花和紅絨球 -->
<circle cx="186" cy="170" r="17" fill="#e8483a"/>
<circle cx="314" cy="170" r="17" fill="#e8483a"/>
<circle cx="250" cy="108" r="22" fill="#e8483a"/>
<circle cx="244" cy="102" r="6" fill="#ff8a7a" stroke="none"/>`;
};

// 7. 咬咬：照使用者提供的手繪作品做的白色生氣怪：大圓眼、咬緊的大牙、條紋肚子
C.yaoyao = (m) => {
  const body = '#f6f6fc', shade = '#dcdcf0', atk = m === 'attack';
  return `
<!-- 身體 -->
<path d="M250 318 C340 318 384 380 380 450 C376 530 320 576 250 576 C180 576 124 530 120 450 C116 380 160 318 250 318 Z" fill="${body}"/>
<path d="M196 470 C204 444 316 444 324 470 C330 500 322 540 310 566 C276 576 226 576 202 566 C190 540 188 500 196 470 Z" fill="${body}"/>
<g fill="none" stroke-width="3.5">
<path d="M200 478 C230 470 290 470 320 478"/><path d="M196 496 C230 488 290 488 324 496"/><path d="M196 514 C230 506 292 506 324 514"/>
<path d="M198 532 C232 524 290 524 322 532"/><path d="M202 550 C234 542 288 542 318 550"/>
</g>
<path d="M140 520 C150 540 160 556 176 566 M360 520 C350 540 340 556 324 566" fill="none" stroke-width="4"/>
<!-- 小手 -->
${atk
    ? `<path d="M332 394 C356 380 384 380 400 392 C390 410 362 416 336 414" fill="${body}"/>`
    : `<path d="M318 392 C312 412 314 428 322 438 C330 444 336 436 330 428 C326 418 328 404 334 396" fill="${body}" stroke-width="5"/>`}
<path d="M196 404 C186 420 190 436 202 440 C210 442 212 432 206 428 C200 422 202 412 206 408" fill="${body}" stroke-width="5"/>
<!-- 頭 -->
<path d="M156 186 C142 240 144 300 164 332 C210 352 300 352 344 330 C366 290 368 230 352 176 Z" fill="${body}"/>
<!-- 往前伸的鼻子 -->
<path d="M350 210 C380 204 404 200 420 200 C446 200 450 246 422 248 C404 250 380 254 354 260 Z" fill="${body}"/>
<!-- 嘴巴 -->
${atk
    ? `<path d="M172 236 Q262 222 352 234 C358 280 350 314 334 334 Q254 346 180 334 C166 304 164 268 172 236 Z" fill="#7a1a2a"/>
<path d="M172 236 Q262 222 352 234 L350 260 L330 248 L312 264 L292 248 L272 264 L252 248 L232 264 L212 248 L192 264 L172 250 Z" fill="#fff" stroke-width="4"/>
<path d="M182 334 L190 310 L208 326 L226 308 L246 326 L266 308 L286 326 L306 308 L324 326 L334 334 Q254 346 182 334 Z" fill="#fff" stroke-width="4"/>`
    : `<path d="M172 236 Q262 222 352 234 C358 280 350 314 334 334 Q254 346 180 334 C166 304 164 268 172 236 Z" fill="#fff"/>
<g fill="none" stroke-width="4"><path d="M206 232 L214 336"/><path d="M244 228 L262 340"/><path d="M286 228 L294 340"/><path d="M322 230 L320 336"/>
<path d="M174 284 Q260 292 350 280"/></g>`}
${atk ? `<path d="M124 236 L102 222 M120 262 L96 262 M124 288 L102 300" fill="none" stroke-width="6"/>` : ''}
<!-- 生氣的大眼睛 -->
<circle cx="196" cy="134" r="64" fill="${body}"/>
<circle cx="312" cy="124" r="60" fill="${body}"/>
<path d="M162 140 L238 ${atk ? 170 : 162} C238 192 214 204 196 200 C176 196 160 174 162 140 Z" fill="${OUT}" stroke="none"/>
<path d="M346 128 L272 ${atk ? 160 : 152} C272 182 294 194 314 190 C334 186 348 162 346 128 Z" fill="${OUT}" stroke="none"/>
<path d="M140 ${atk ? 92 : 100} L250 ${atk ? 150 : 140}" fill="none" stroke-width="5"/>
<path d="M370 ${atk ? 80 : 88} L262 ${atk ? 140 : 130}" fill="none" stroke-width="5"/>
<circle cx="210" cy="176" r="5" fill="#fff" stroke="none"/>
<circle cx="296" cy="166" r="5" fill="#fff" stroke="none"/>`;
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
  pupig: 'plunger', seth: 'sand', kuromame: 'bone', boltshell: 'steel',
  yuanzai: 'star', guabao: 'grass', yaoyao: 'chomp', lanternwisp: 'ghost',
  spotty: 'star', squeaky: 'cheese', daiwofei: 'feather',
};
const FLOAT = { lanternwisp: true, daiwofei: true };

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
