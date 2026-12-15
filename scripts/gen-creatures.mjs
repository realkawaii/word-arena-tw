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
  fist: () => {
    let lines = '';
    for (let k = 0; k < 10; k++) {
      const a = (-90 + k * 36) * Math.PI / 180;
      lines += `M${(454 + 40 * Math.cos(a)).toFixed(1)} ${(348 + 40 * Math.sin(a)).toFixed(1)} L${(454 + 58 * Math.cos(a)).toFixed(1)} ${(348 + 58 * Math.sin(a)).toFixed(1)} `;
    }
    return `<path d="${lines}" fill="none" stroke="#ffb02e" stroke-width="7" stroke-linecap="round"/>
<path d="M380 316 L404 318 M372 348 L398 348 M380 380 L404 376" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  },
  sparkle: () => {
    const st = (x, y, r, c) => `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="${c}" stroke="${OUT}" stroke-width="3"/>`;
    return st(452, 236, 22, '#fff6b0') + st(476, 300, 14, '#fff') + st(440, 352, 18, '#e6dcff') + st(470, 410, 10, '#fff6b0');
  },
  anger: () => `
<g stroke="${OUT}" stroke-linecap="round">
<path d="M420 300 L440 286 M432 340 L462 334 M424 384 L450 396" fill="none" stroke="#fff" stroke-width="7"/>
<g transform="translate(470 360) scale(1.1)"><circle r="26" fill="#fff" stroke-width="5"/>
<g fill="none" stroke="#e23b30" stroke-width="7"><path d="M-17 -5 Q-6 -6 -5 -17"/><path d="M5 -17 Q6 -6 17 -5"/><path d="M17 5 Q6 6 5 17"/><path d="M-5 17 Q-6 6 -17 5"/></g></g>
<path d="M448 430 L452 470 M454 486 L454 488" fill="none" stroke="#e23b30" stroke-width="10"/>
<path d="M476 430 L478 470 M480 486 L480 488" fill="none" stroke="#e23b30" stroke-width="10"/>
</g>`,
  chalk: () => `
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<g stroke="${OUT}" stroke-width="13"><path d="M420 330 L452 330 M436 314 L436 346"/><path d="M462 392 L486 416 M486 392 L462 416"/><path d="M408 452 L440 452 M408 466 L440 466"/></g>
<g stroke="#ffffff" stroke-width="6"><path d="M420 330 L452 330 M436 314 L436 346"/></g>
<g stroke="#ffe680" stroke-width="6"><path d="M462 392 L486 416 M486 392 L462 416"/></g>
<g stroke="#ff9ac0" stroke-width="6"><path d="M408 452 L440 452 M408 466 L440 466"/></g>
</g>`,
  apple: () => `
<g stroke="${OUT}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M394 342 L420 338 M390 372 L418 372 M396 402 L420 406" fill="none" stroke="#fff" stroke-width="6"/>
<path d="M462 340 C450 328 424 330 424 360 C424 392 446 410 462 404 C478 410 500 392 500 360 C500 330 474 328 462 340 Z" fill="#e8443a"/>
<path d="M462 340 L466 318" fill="none" stroke-width="6"/>
<path d="M466 326 C474 316 488 316 492 320 C486 330 476 334 466 330 Z" fill="#6cc04a" stroke-width="4"/>
<path d="M480 352 C486 358 488 366 486 374" fill="none" stroke="#fff" stroke-width="4"/>
</g>`,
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

// 2. 道俊尼：照使用者提供的壁畫做的黑柴犬，奶油色豆豆眉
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

// 4. 邱老師：照使用者提供的圖做的角色——亂亂的黑髮、圓眼鏡、笑到瞇眼、灰色 T 恤、藍短褲、抱著數學課本、舉著教鞭
C.teacherqiu = (m) => {
  const atk = m === 'attack';
  const skin = '#ffdcc0', hair = '#1e1c24', shirt = '#c9ccd6', shorts = '#3a5fa8', book = '#2f6fd0';
  // 頭髮：一圈尖尖的亂髮
  // 頭髮：蓬蓬的亂髮，用一圈圓弧小髮束組成
  const tufts = [];
  for (let k = 0; k <= 28; k++) {
    const ang = (166 + (208 * k) / 28) * Math.PI / 180;
    const r = k % 2 ? 110 : 128;
    tufts.push([244 + r * Math.cos(ang), 222 + r * Math.sin(ang)]);
  }
  let hairPath = 'M' + tufts[0][0].toFixed(1) + ' ' + tufts[0][1].toFixed(1);
  for (let k = 1; k < tufts.length; k++) {
    const [x0, y0] = tufts[k - 1];
    const [x1, y1] = tufts[k];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const dx = mx - 244, dy = my - 222, d = Math.hypot(dx, dy);
    hairPath += ` Q${(mx + (dx / d) * 3).toFixed(1)} ${(my + (dy / d) * 3).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  hairPath += ' L326 206 L304 190 L296 214 L280 190 L266 216 L252 190 L238 214 L226 188 L212 212 L200 192 C178 200 162 222 156 252 L134 240 Z';
  const pointer = atk
    ? `<path d="M372 312 L486 300" stroke="${OUT}" stroke-width="13"/><path d="M372 312 L486 300" stroke="#e8c890" stroke-width="6"/>
<path d="M480 286 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill="#fff3a8" stroke-width="3"/>`
    : `<path d="M378 300 L448 168" stroke="${OUT}" stroke-width="13"/><path d="M378 300 L448 168" stroke="#e8c890" stroke-width="6"/>`;
  return `
<!-- 腳：白襪＋白球鞋 -->
<rect x="196" y="500" width="30" height="40" fill="${skin}"/>
<rect x="262" y="500" width="30" height="40" fill="${skin}"/>
<rect x="194" y="528" width="34" height="22" fill="#fff"/>
<rect x="260" y="528" width="34" height="22" fill="#fff"/>
<path d="M176 572 C172 554 188 544 208 544 C226 544 236 552 236 566 L236 580 L180 580 Z" fill="#f4f4f8"/>
<path d="M254 566 C254 552 264 544 282 544 C302 544 318 554 314 572 L310 580 L254 580 Z" fill="#f4f4f8"/>
<path d="M178 574 L236 574 M254 574 L312 574" fill="none" stroke="#9aa0b4" stroke-width="5"/>
<path d="M200 552 L214 556 M276 556 L290 552" fill="none" stroke="#9aa0b4" stroke-width="3"/>
<!-- 藍短褲 -->
<path d="M180 430 L310 430 L318 508 L254 510 L246 470 L238 510 L172 508 Z" fill="${shorts}"/>
<!-- 灰色 T 恤 -->
<path d="M184 326 L300 326 C316 330 330 344 336 362 L310 376 L306 442 L178 442 L176 380 L150 370 C156 348 168 332 184 326 Z" fill="${shirt}"/>
<path d="M214 326 C222 340 262 340 270 326" fill="none" stroke="#a8acb8" stroke-width="5"/>
<!-- 舉起來拿教鞭的手 -->
${atk
    ? `<path d="M314 346 C334 338 352 326 368 316 L378 334 C362 346 344 358 322 368 Z" fill="${skin}"/>`
    : `<path d="M316 350 C334 336 352 318 366 300 L382 312 C368 332 350 352 328 370 Z" fill="${skin}"/>`}
<path d="M300 334 C316 334 330 344 336 362 L314 372 C310 356 304 346 296 340 Z" fill="${shirt}"/>
${pointer}
<circle cx="${atk ? 378 : 378}" cy="${atk ? 318 : 304}" r="16" fill="${skin}"/>
<!-- 抱在胸前的藍色數學課本 -->
<g transform="rotate(-14 200 420)">
<rect x="150" y="360" width="96" height="124" rx="6" fill="${book}"/>
<path d="M246 366 L254 370 L254 488 L246 484 Z" fill="#f4f0e4" stroke-width="4"/>
<rect x="170" y="392" width="56" height="40" rx="3" fill="#fff" stroke-width="3"/>
<path d="M178 426 L190 402 L202 426 Z" fill="#ffcf3a" stroke-width="3"/>
<circle cx="212" cy="414" r="10" fill="#8ec8ff" stroke-width="3"/>
</g>
<path d="M150 372 C132 392 134 430 160 446 C182 456 206 448 214 432 C200 438 178 430 170 414 C164 402 164 388 168 378 Z" fill="${skin}"/>
<path d="M188 430 C200 422 218 424 222 436 C224 448 210 454 196 450" fill="${skin}" stroke-width="5"/>
<!-- 耳朵 -->
<ellipse cx="146" cy="262" rx="18" ry="24" fill="${skin}"/>
<!-- 頭 -->
<path d="M150 216 C150 160 196 132 244 132 C296 132 340 164 340 220 C340 282 304 330 244 330 C184 330 150 286 150 216 Z" fill="${skin}"/>
<!-- 頭髮 -->
<path d="${hairPath}" fill="${hair}" stroke-width="5"/>
<path d="M196 130 L204 150 M246 116 L250 140 M290 124 L284 146" fill="none" stroke="#4a4858" stroke-width="4"/>
<!-- 笑到瞇起來的眼睛 -->
<path d="M${atk ? 184 : 186} ${atk ? 252 : 256} Q202 ${atk ? 236 : 240} 218 ${atk ? 252 : 256}" fill="none" stroke-width="6"/>
<path d="M${atk ? 268 : 270} ${atk ? 252 : 256} Q286 ${atk ? 236 : 240} 302 ${atk ? 252 : 256}" fill="none" stroke-width="6"/>
<path d="M180 222 L218 214 M270 214 L306 222" fill="none" stroke="${hair}" stroke-width="7"/>
${cheeks([[186, 282], [304, 282]], '#ff9a8a')}
<!-- 大笑的嘴 -->
<path d="M206 288 Q244 ${atk ? 346 : 338} 282 288 Q244 298 206 288 Z" fill="#c2304a" stroke-width="5"/>
<path d="M212 292 Q244 300 276 292 L272 302 Q244 308 216 302 Z" fill="#fff" stroke="none"/>
<path d="M226 ${atk ? 324 : 318} Q244 ${atk ? 312 : 308} 262 ${atk ? 324 : 318} Q244 ${atk ? 336 : 330} 226 ${atk ? 324 : 318} Z" fill="#ff8aa0" stroke="none"/>
<!-- 圓眼鏡 -->
<circle cx="202" cy="250" r="34" fill="#ffffff" fill-opacity="0.15" stroke-width="6"/>
<circle cx="286" cy="250" r="34" fill="#ffffff" fill-opacity="0.15" stroke-width="6"/>
<path d="M236 248 Q244 242 252 248" fill="none" stroke-width="5"/>
<path d="M168 246 L150 238" fill="none" stroke-width="5"/>
<path d="M190 232 L198 228" fill="none" stroke="#fff" stroke-width="4"/>
<path d="M274 232 L282 228" fill="none" stroke="#fff" stroke-width="4"/>`;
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

// 11. 帶我飛：照使用者提供的全身圖重繪的 Q 版角色——
//     珍珠金冠、彩繪鳥面具、長髮、藍金肩甲、白色翅膀、藍白層疊長袍、藍腰帶、紅飄帶、金錦囊、法器、符紙與羽毛
C.daiwofei = (m) => {
  const atk = m === 'attack';
  const blue = '#2f5fc8', gold = '#ffcf3a', goldD = '#d99a18', red = '#e23b30', hair = '#4a2c1e', skin = '#ffdcc0', white = '#f7f9ff';
  // 白色翅膀（s=1 右、-1 左）
  const wing = (s) => {
    const x = (v) => (250 + s * (v - 250)).toFixed(1);
    const lift = atk ? -24 : 0;
    let w = `<path d="M${x(300)} 330 C${x(370)} ${300 + lift} ${x(440)} ${292 + lift} ${x(462)} ${306 + lift} C${x(454)} ${338 + lift} ${x(446)} ${374 + lift} ${x(426)} ${420 + lift / 2} C${x(410)} 460 ${x(350)} 470 ${x(304)} 440 Z" fill="${white}"/>`;
    for (let i = 0; i < 4; i++) {
      const y = 318 + i * 34 + lift * (1 - i / 4);
      w += `<path d="M${x(316)} ${y + 50} C${x(380)} ${y + 28} ${x(430)} ${y + 8} ${x(452 - i * 12)} ${y}" fill="none" stroke="#a8c8f0" stroke-width="4"/>`;
    }
    return w;
  };
  // 黃色符紙
  const talisman = (cx, cy, rot, sc) => `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${sc})"><rect x="-14" y="-30" width="28" height="60" rx="2" fill="#ffe08a" stroke-width="3"/><path d="M-6 -20 L6 -20 M0 -24 L0 20 M-7 -6 C-2 0 2 0 7 -6 M-7 8 L7 8 M-5 16 L5 22" fill="none" stroke="${red}" stroke-width="3"/></g>`;
  const feather = (cx, cy, rot) => `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path d="M0 -20 C10 -10 10 10 0 20 C-10 10 -10 -10 0 -20 Z" fill="#fff" stroke-width="3"/><path d="M0 -18 L0 24" fill="none" stroke="#a8c8f0" stroke-width="2"/></g>`;
  // 法器：金色的令旗杖，前端有火焰
  const staff = `<g transform="${atk ? 'rotate(-48 372 456) ' : ''}translate(362 452) scale(0.82) translate(-362 -452)">
<path d="M362 450 L462 530" stroke="${OUT}" stroke-width="16"/><path d="M362 450 L462 530" stroke="#8a4a24" stroke-width="8"/>
<path d="M420 486 C430 470 452 470 458 486 C470 488 476 504 466 512 C470 526 456 536 444 528 C432 534 418 524 422 510 C410 502 414 488 420 486 Z" fill="${gold}"/>
<circle cx="440" cy="502" r="9" fill="#3a8ae8" stroke-width="3"/>
<path d="M432 520 L404 560 L418 562 L440 528 Z" fill="#ffe08a" stroke-width="3"/><path d="M414 548 L426 532" fill="none" stroke="${red}" stroke-width="3"/>
<path d="M462 530 L482 552" stroke-width="7"/>
<path d="M470 520 C484 496 478 476 470 462 C492 474 500 500 490 524 C500 520 504 512 504 504 C512 522 504 544 484 552 Z" fill="#ffb03a" stroke-width="4"/>
<path d="M478 528 C488 512 486 498 482 488 C494 500 496 516 488 530 Z" fill="#fff3a8" stroke="none"/>
</g>`;
  return `
<!-- 翅膀 -->
${wing(1)}${wing(-1)}
<!-- 背景的藍色靈火、符紙、羽毛 -->
<path d="M96 372 C66 350 64 310 92 292 C84 318 98 330 112 330 C102 312 112 290 134 284 C124 306 134 330 152 344 Z" fill="#bfe6ff" stroke="#7fb8e8" stroke-width="4" opacity="0.85"/>
${talisman(62, 330, -18, 0.9)}${talisman(440, 270, 14, 0.8)}${feather(54, 470, -30)}${feather(460, 400, 24)}
<!-- 長髮 -->
<path d="M180 250 C162 300 160 380 172 432 L212 424 L212 290 Z" fill="${hair}"/>
<path d="M320 250 C338 300 340 380 328 432 L288 424 L288 290 Z" fill="${hair}"/>
<path d="M178 300 C174 350 176 392 182 420 M322 300 C326 350 324 392 318 420" fill="none" stroke="#5fae4a" stroke-width="5"/>
<path d="M192 306 C190 354 192 394 196 420 M308 306 C310 354 308 394 304 420" fill="none" stroke="${red}" stroke-width="4"/>
<!-- 腳：白褲＋深棕金紋靴 -->
<path d="M214 520 L192 552 L222 560 L242 524 Z" fill="${white}"/>
<path d="M286 520 L304 552 L276 560 L258 524 Z" fill="${white}"/>
<path d="M186 548 L226 554 L224 582 C204 590 174 590 164 582 C162 572 176 566 186 566 Z" fill="#4a3424"/>
<path d="M276 554 L314 548 L314 566 C326 566 338 572 336 582 C326 590 296 590 276 582 Z" fill="#4a3424"/>
<path d="M188 560 L224 564 M278 564 L312 558" fill="none" stroke="${gold}" stroke-width="5"/>
<circle cx="204" cy="574" r="5" fill="${gold}" stroke="none"/><circle cx="296" cy="574" r="5" fill="${gold}" stroke="none"/>
<!-- 長袍下擺（藍白層疊、金邊） -->
<path d="M196 430 L304 430 L360 530 C320 546 290 540 270 530 L250 544 L230 530 C210 540 180 546 140 530 Z" fill="${white}"/>
<path d="M140 530 C180 546 210 540 230 530" fill="none" stroke="${gold}" stroke-width="5"/>
<path d="M270 530 C290 540 320 546 360 530" fill="none" stroke="${gold}" stroke-width="5"/>
<path d="M214 434 L286 434 L296 520 L250 538 L204 520 Z" fill="${blue}"/>
<path d="M204 520 L250 538 L296 520" fill="none" stroke="${gold}" stroke-width="6"/>
<path d="M232 470 C240 486 260 486 268 470 M236 496 C244 506 256 506 264 496" fill="none" stroke="${gold}" stroke-width="4"/>
<path d="M242 434 L258 434 L258 524 L242 524 Z" fill="${red}" stroke-width="4"/>
<path d="M170 470 C176 490 182 506 188 518 M330 470 C324 490 318 506 312 518" fill="none" stroke="#7fa8e0" stroke-width="4"/>
<!-- 上身 -->
<path d="M200 326 L300 326 L306 436 L194 436 Z" fill="${white}"/>
<path d="M216 326 L250 380 L284 326" fill="#6aa8e8" stroke-width="5"/>
<path d="M224 326 L250 368 L276 326" fill="none" stroke="${gold}" stroke-width="5"/>
<path d="M236 356 L264 356 L262 420 L238 420 Z" fill="${gold}" stroke-width="4"/>
<path d="M240 370 L260 370 M240 386 L260 386 M240 402 L260 402" fill="none" stroke="${goldD}" stroke-width="3"/>
<!-- 紅色飄帶 -->
<path d="M282 330 C296 380 300 430 318 500 L304 504 C288 440 280 390 270 336 Z" fill="${red}" stroke-width="4"/>
<path d="M214 336 C204 386 190 440 162 492 L150 484 C176 436 190 386 202 334 Z" fill="${red}" stroke-width="4"/>
<!-- 藍色腰帶與蝴蝶結 -->
<path d="M192 426 L308 426 L310 446 L190 446 Z" fill="${blue}"/>
<path d="M226 436 C206 420 196 432 204 446 C212 456 226 446 226 436 Z" fill="${blue}" stroke-width="4"/>
<path d="M226 436 L214 476 L226 472 L232 442 Z" fill="${blue}" stroke-width="4"/>
<circle cx="250" cy="448" r="16" fill="${gold}" stroke-width="4"/><circle cx="250" cy="448" r="6" fill="#3ab05a" stroke="none"/>
<!-- 念珠 -->
${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${196 + i * 9}" cy="${458 + i * 3}" r="5" fill="#8a4a24" stroke-width="2"/>`).join('')}
<!-- 金色錦囊 -->
<path d="M324 450 C306 470 310 506 336 510 C362 510 366 470 344 450 Z" fill="${gold}"/>
<path d="M326 450 L342 450 L338 440 L330 440 Z" fill="${red}" stroke-width="3"/>
<path d="M330 472 L340 472 M335 466 L335 494 M328 484 L342 484" fill="none" stroke="${red}" stroke-width="3"/>
<!-- 右手（拿法器） -->
<path d="M300 336 C326 360 344 396 356 436 L336 446 C326 410 310 382 290 360 Z" fill="${blue}"/>
<path d="M332 430 L356 424 L360 440 L336 446 Z" fill="${gold}" stroke-width="3"/>
${staff}
<circle cx="362" cy="452" r="15" fill="${skin}"/>
<!-- 左手（張開手掌往前伸） -->
<path d="M200 336 C176 344 152 352 132 360 L138 382 C160 376 184 370 206 364 Z" fill="${blue}"/>
<path d="M134 352 L148 352 L150 386 L136 388 Z" fill="${gold}" stroke-width="3"/>
<path d="M132 360 C118 354 106 350 96 352 L84 340 L86 352 L74 348 L80 360 L70 362 L82 372 C92 382 112 386 134 384 Z" fill="${skin}"/>
<path d="M60 340 C74 344 84 352 88 362" fill="none" stroke="#ffe39a" stroke-width="4"/>
<!-- 大肩甲（藍金、珍珠） -->
<path d="M206 330 L116 300 L128 360 L210 360 Z" fill="${blue}"/>
<path d="M200 316 L136 300 L140 330 L204 342 Z" fill="${gold}" stroke-width="4"/>
<path d="M294 330 L384 300 L372 360 L290 360 Z" fill="${blue}"/>
<path d="M300 316 L364 300 L360 330 L296 342 Z" fill="${gold}" stroke-width="4"/>
${[136, 154, 172, 190, 310, 328, 346, 364].map((x) => `<circle cx="${x}" cy="${x < 250 ? 352 - (x - 136) * 0.0 : 352}" r="4.5" fill="#fff" stroke-width="2"/>`).join('')}
<path d="M128 360 L124 384 M372 360 L376 384" fill="none" stroke="${red}" stroke-width="6"/>
<circle cx="124" cy="388" r="6" fill="#3ab05a" stroke-width="3"/><circle cx="376" cy="388" r="6" fill="#3ab05a" stroke-width="3"/>
<!-- 頭冠兩側的藍金翼形飾片＋綠羽 -->
<path d="M178 200 C150 170 136 120 140 70 C160 100 176 140 194 180 Z" fill="${blue}"/>
<path d="M172 178 C156 150 148 120 150 96 C162 120 172 148 184 172 Z" fill="${gold}" stroke="none"/>
<path d="M322 200 C350 170 364 120 360 70 C340 100 324 140 306 180 Z" fill="${blue}"/>
<path d="M328 178 C344 150 352 120 350 96 C338 120 328 148 316 172 Z" fill="${gold}" stroke="none"/>
<path d="M186 250 C150 244 128 224 120 196 C150 202 176 222 192 240 Z" fill="#4f9e3c"/>
<path d="M184 238 C160 232 146 220 140 206" fill="none" stroke="#8fd06a" stroke-width="3"/>
<path d="M314 250 C350 244 372 224 380 196 C350 202 324 222 308 240 Z" fill="#4f9e3c"/>
<path d="M316 238 C340 232 354 220 360 206" fill="none" stroke="#8fd06a" stroke-width="3"/>
<!-- 彩繪鳥面具 -->
<path d="M184 212 L316 212 C324 260 318 296 296 318 C284 330 268 338 250 342 C232 338 216 330 204 318 C182 296 176 260 184 212 Z" fill="#fff"/>
<path d="M250 216 C240 230 238 246 250 260 C262 246 260 230 250 216 Z" fill="#3ab05a" stroke="none"/>
<circle cx="250" cy="244" r="5" fill="#fff" stroke="none"/>
<path d="M250 260 L250 278" fill="none" stroke="#3ab05a" stroke-width="4"/>
<g fill="none" stroke="${red}" stroke-width="3">
<path d="M232 218 C226 230 214 236 200 236 M268 218 C274 230 286 236 300 236"/>
<path d="M226 222 C218 232 206 240 192 242 M274 222 C282 232 294 240 308 242"/>
<path d="M226 300 C222 316 230 328 242 336 M274 300 C278 316 270 328 258 336"/>
</g>
<g fill="none" stroke="#3a8ae8" stroke-width="4">
<path d="M200 300 C188 296 188 282 200 280 C208 280 210 290 202 292"/>
<path d="M300 300 C312 296 312 282 300 280 C292 280 290 290 298 292"/>
<path d="M196 312 C206 318 214 318 220 312 M304 312 C294 318 286 318 280 312"/>
</g>
<!-- 濃眉 -->
<path d="M190 ${atk ? 238 : 244} C206 ${atk ? 236 : 236} 224 ${atk ? 244 : 240} 238 ${atk ? 256 : 252}" fill="none" stroke="${hair}" stroke-width="12"/>
<path d="M310 ${atk ? 238 : 244} C294 ${atk ? 236 : 236} 276 ${atk ? 244 : 240} 262 ${atk ? 256 : 252}" fill="none" stroke="${hair}" stroke-width="12"/>
<!-- 大眼睛 -->
<ellipse cx="216" cy="272" rx="21" ry="${atk ? 15 : 19}" fill="#fff" stroke-width="5"/>
<ellipse cx="284" cy="272" rx="21" ry="${atk ? 15 : 19}" fill="#fff" stroke-width="5"/>
<circle cx="${atk ? 220 : 218}" cy="273" r="${atk ? 12 : 14}" fill="#7a4a24" stroke="none"/>
<circle cx="${atk ? 288 : 286}" cy="273" r="${atk ? 12 : 14}" fill="#7a4a24" stroke="none"/>
<circle cx="${atk ? 220 : 218}" cy="274" r="7" fill="${OUT}" stroke="none"/>
<circle cx="${atk ? 288 : 286}" cy="274" r="7" fill="${OUT}" stroke="none"/>
<circle cx="${atk ? 215 : 213}" cy="267" r="4.5" fill="#fff" stroke="none"/>
<circle cx="${atk ? 283 : 281}" cy="267" r="4.5" fill="#fff" stroke="none"/>
<!-- 黑黃鳥嘴 -->
<path d="M236 294 L264 294 C262 310 256 324 250 330 C244 324 238 310 236 294 Z" fill="${OUT}" stroke-width="3"/>
<path d="M250 294 L264 294 C262 310 256 324 250 330 Z" fill="${gold}" stroke="none"/>
<!-- 珍珠金冠 -->
<path d="M172 222 C168 150 200 82 250 70 C300 82 332 150 328 222 Z" fill="${gold}"/>
<path d="M190 140 C210 120 230 112 250 110 C270 112 290 120 310 140" fill="none" stroke="${goldD}" stroke-width="5"/>
<path d="M182 176 C200 168 220 164 236 164 M318 176 C300 168 280 164 264 164" fill="none" stroke="${goldD}" stroke-width="4"/>
${[180, 196, 212, 228, 244, 260, 276, 292, 308, 320].map((x, i) => `<circle cx="${x}" cy="${i === 0 || i === 9 ? 206 : 212}" r="8" fill="#fff" stroke-width="3"/>`).join('')}
${[196, 216, 236, 264, 284, 304].map((x) => `<circle cx="${x}" cy="194" r="6.5" fill="#fff" stroke-width="2.5"/>`).join('')}
<circle cx="250" cy="146" r="28" fill="#fff" stroke="${OUT}" stroke-width="5"/>
<circle cx="250" cy="146" r="28" fill="none" stroke="${gold}" stroke-width="4"/>
<text x="250" y="160" text-anchor="middle" font-size="38" font-weight="900" fill="#1e2a5a" stroke="none" font-family="'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif">請</text>
<circle cx="204" cy="164" r="8" fill="${red}" stroke-width="3"/><circle cx="296" cy="164" r="8" fill="${red}" stroke-width="3"/>
<circle cx="214" cy="120" r="7" fill="#5fd0c8" stroke-width="3"/><circle cx="286" cy="120" r="7" fill="#5fd0c8" stroke-width="3"/>
<path d="M250 70 L238 88 L250 98 L262 88 Z" fill="#5fd0e8" stroke-width="3"/>
<!-- 紅花與紅絨球 -->
<path d="M186 118 C176 98 196 84 208 96 C222 86 236 104 222 114 C228 130 206 138 198 126 C184 132 174 122 186 118 Z" fill="${red}"/>
<path d="M314 118 C324 98 304 84 292 96 C278 86 264 104 278 114 C272 130 294 138 302 126 C316 132 326 122 314 118 Z" fill="${red}"/>
<circle cx="250" cy="44" r="24" fill="${red}"/>
<path d="M234 36 L240 42 M246 28 L250 36 M260 30 L258 40 M266 44 L258 46" fill="none" stroke="#ff8a7a" stroke-width="3"/>`;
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

// 8. 蘋果熊：照使用者提供的手繪作品做的角色——戴著紅蘋果頭套、瞇瞇眼、粉紅臉頰的小熊
C.applebear = (m) => {
  const atk = m === 'attack';
  const fur = '#d9a443', furD = '#b8862e', red = '#e8443a', T = 10; // T：手繪風的粗外框
  return `
<g stroke-width="${T}" transform="translate(0 52)">
<!-- 小尾巴（跟身體分開，像原圖一樣翹在旁邊） -->
<path d="M352 420 C372 408 390 416 388 436 C386 458 372 474 358 470 C346 466 340 440 352 420 Z" fill="${fur}" stroke="none"/>
<!-- 蘋果頭套 -->
<path d="M250 156 C214 122 110 118 104 246 C100 336 170 384 250 372 C330 384 400 336 396 246 C390 118 286 122 250 156 Z" fill="${red}"/>
<path d="M334 168 C352 178 364 196 368 218" fill="none" stroke="${OUT}" stroke-width="9"/>
<circle cx="372" cy="244" r="5" fill="${OUT}" stroke="none"/>
<path d="M150 200 C140 230 140 270 152 300" fill="none" stroke="#c22e26" stroke-width="10" opacity="0.6"/>
<!-- 蒂頭和葉子 -->
<path d="M240 82 L262 82 L258 150 L246 150 Z" fill="#9a5a3a"/>
<path d="M232 150 L270 150" fill="none" stroke-width="8"/>
<path d="M262 108 C276 92 300 92 306 98 C298 116 280 122 262 116 Z" fill="#6cc04a" stroke-width="6"/>
<!-- 身體 -->
<path d="M182 330 L318 330 L322 474 C322 486 314 492 304 492 L282 492 L278 472 L222 472 L218 492 L196 492 C186 492 178 486 178 474 Z" fill="${fur}"/>
<path d="M196 384 L304 384 M194 424 L306 424 M196 456 L304 456" fill="none" stroke="${furD}" stroke-width="5" opacity="0.5"/>
<!-- 耳朵 -->
<circle cx="182" cy="232" r="32" fill="${fur}"/>
<circle cx="318" cy="232" r="32" fill="${fur}"/>
<circle cx="184" cy="234" r="14" fill="${furD}" stroke="none" opacity="0.6"/>
<circle cx="316" cy="234" r="14" fill="${furD}" stroke="none" opacity="0.6"/>
<!-- 頭 -->
<path d="M178 236 C200 224 300 224 322 236 C344 250 348 300 334 334 C320 352 180 352 166 334 C152 300 156 250 178 236 Z" fill="${fur}"/>
<!-- 瞇瞇眼、小鼻子、粉紅臉頰 -->
<path d="M206 ${atk ? 272 : 280} L238 ${atk ? 282 : 280}" fill="none" stroke-width="9"/>
<path d="M294 ${atk ? 272 : 280} L262 ${atk ? 282 : 280}" fill="none" stroke-width="9"/>
<ellipse cx="251" cy="300" rx="7" ry="5" fill="${OUT}" stroke="none"/>
<ellipse cx="200" cy="314" rx="17" ry="11" fill="#ff8fa0" stroke="none" opacity="0.85"/>
<ellipse cx="302" cy="314" rx="17" ry="11" fill="#ff8fa0" stroke="none" opacity="0.85"/>
${atk ? `<path d="M238 318 Q251 334 264 318 Z" fill="#c2304a" stroke-width="4"/>` : ''}
<!-- 手：舉在胸前 -->
<path d="M196 344 C176 344 170 368 184 380 C194 388 212 384 218 372" fill="${fur}"/>
${atk
    ? `<path d="M300 344 C326 336 354 330 376 330 C392 332 392 356 376 360 C354 362 330 368 308 372" fill="${fur}"/>`
    : `<path d="M304 344 C324 344 330 368 316 380 C306 388 288 384 282 372" fill="${fur}"/>`}
</g>`;
};

// ---------- 加回來的角色（之前被替換掉的原創角色） ----------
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

// 11. 金尾：大眼睛、彩色大尾巴的金魚
C.fantail = (m) => {
  const body = '#ff8a4a', fin1 = '#b48cff', fin2 = '#ff9ac8';
  return `
<path d="M150 410 C90 330 40 340 46 400 C30 420 40 470 90 470 C70 500 90 540 140 520 C150 490 160 450 170 430 Z" fill="${fin1}"/>
<path d="M150 420 C110 380 80 384 76 410 C70 430 90 450 120 450 C110 474 124 494 150 486 Z" fill="${fin2}" stroke="none"/>
<path d="M240 300 C230 260 260 230 300 240 C290 270 290 290 300 310 Z" fill="${fin1}"/>
<path d="M250 520 C240 560 270 580 300 560 C290 540 290 528 296 516 Z" fill="${fin2}"/>
<ellipse cx="270" cy="420" rx="130" ry="112" fill="${body}"/>
<path d="M200 330 C240 360 250 420 230 500 M260 316 C300 350 310 430 290 520" fill="none" stroke="#ffb27a" stroke-width="10" opacity="0.9"/>
<path d="M300 320 C320 340 340 340 360 330 M310 360 C330 376 352 376 370 366" fill="none" stroke="#ffd0a8" stroke-width="6"/>
${eyes([[290, 396, 32], [366, 400, 30]], '#3a2a6a', m, body)}
${cheeks([[262, 446], [386, 446]], '#ff5a7a')}
${m === 'attack'
    ? `<ellipse cx="350" cy="462" rx="16" ry="18" fill="#c2304a" stroke-width="5"/>`
    : `<ellipse cx="350" cy="458" rx="10" ry="8" fill="#c2304a" stroke-width="4"/><circle cx="410" cy="330" r="14" fill="#bfe9ff"/><circle cx="436" cy="292" r="9" fill="#bfe9ff"/>`}
${m === 'attack'
    ? `<path d="M380 470 C410 470 430 452 432 432 C410 436 394 448 384 458 Z" fill="${fin1}"/>`
    : `<path d="M310 500 C330 540 360 540 370 520 C350 510 336 500 324 486 Z" fill="${fin1}"/>`}`;
};

// 20. 憤怒的邱老師：照使用者提供的圖做的角色——頭上冒青筋（紅色怒氣符號）、皺眉斜眼、張嘴大罵、一手叉腰、一手指向前方
C.angryqiu = (m) => {
  const atk = m === 'attack';
  const skin = '#ffdcc0', hair = '#1e1c24', shirt = '#c9ccd6', shorts = '#3a5fa8';
  // 頭髮：跟邱老師一樣的蓬蓬亂髮
  const tufts = [];
  for (let k = 0; k <= 28; k++) {
    const ang = (166 + (208 * k) / 28) * Math.PI / 180;
    const r = k % 2 ? 110 : 128;
    tufts.push([244 + r * Math.cos(ang), 222 + r * Math.sin(ang)]);
  }
  let hairPath = 'M' + tufts[0][0].toFixed(1) + ' ' + tufts[0][1].toFixed(1);
  for (let k = 1; k < tufts.length; k++) {
    const [x0, y0] = tufts[k - 1];
    const [x1, y1] = tufts[k];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const dx = mx - 244, dy = my - 222, d = Math.hypot(dx, dy);
    hairPath += ` Q${(mx + (dx / d) * 3).toFixed(1)} ${(my + (dy / d) * 3).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  hairPath += ' L326 206 L304 190 L296 214 L280 190 L266 216 L252 190 L238 214 L226 188 L212 212 L200 192 C178 200 162 222 156 252 L134 240 Z';
  // 紅色怒氣符號（四段彎彎的括號）
  const anger = (cx, cy, sc) => `<g transform="translate(${cx} ${cy}) scale(${sc})">
<circle r="30" fill="#fff" stroke-width="5"/>
<g fill="none" stroke="#e23b30" stroke-width="8" stroke-linecap="round">
<path d="M-20 -6 Q-7 -7 -6 -20"/><path d="M6 -20 Q7 -7 20 -6"/><path d="M20 6 Q7 7 6 20"/><path d="M-6 20 Q-7 7 -20 6"/>
</g></g>`;
  const reach = atk ? 30 : 0; // 出招時手指往前伸更遠
  return `
<!-- 張開站穩的腳：白襪＋白球鞋 -->
<path d="M200 496 L230 496 L214 540 L184 536 Z" fill="${skin}"/>
<path d="M262 496 L292 496 L310 536 L280 540 Z" fill="${skin}"/>
<path d="M184 528 L216 532 L210 552 L178 548 Z" fill="#fff"/>
<path d="M280 532 L312 528 L318 548 L286 552 Z" fill="#fff"/>
<path d="M150 576 C146 558 162 546 182 546 C202 546 214 554 214 568 L214 582 L154 582 Z" fill="#f4f4f8"/>
<path d="M280 568 C280 554 292 546 312 546 C332 546 348 558 344 576 L340 582 L280 582 Z" fill="#f4f4f8"/>
<path d="M152 576 L214 576 M280 576 L342 576" fill="none" stroke="#9aa0b4" stroke-width="5"/>
<!-- 藍短褲 -->
<path d="M180 430 L310 430 L322 506 L256 508 L246 468 L236 508 L168 506 Z" fill="${shorts}"/>
<!-- 叉腰的手（左） -->
<path d="M180 340 C156 356 132 380 128 404 C126 424 150 442 176 444 L180 424 C164 420 152 412 154 402 C158 386 172 372 186 364 Z" fill="${skin}"/>
<ellipse cx="182" cy="436" rx="16" ry="14" fill="${skin}"/>
<!-- 灰色 T 恤 -->
<path d="M184 326 L300 326 C316 330 330 344 336 362 L310 376 L306 442 L178 442 L176 380 L150 370 C156 348 168 332 184 326 Z" fill="${shirt}"/>
<path d="M214 326 C222 340 262 340 270 326" fill="none" stroke="#a8acb8" stroke-width="5"/>
<path d="M156 350 C150 358 148 366 150 372 L176 380 L180 350 Z" fill="${shirt}"/>
<!-- 往前指的手（右） -->
<path d="M306 344 C330 340 352 336 ${372 + reach} 334 L${374 + reach} 360 C352 364 330 370 312 376 Z" fill="${skin}"/>
<path d="M300 334 C318 334 332 344 336 360 L314 372 C310 356 304 346 296 340 Z" fill="${shirt}"/>
<path d="M${366 + reach} 326 C${378 + reach} 318 ${396 + reach} 320 ${402 + reach} 330 L${446 + reach} 330 C${458 + reach} 330 ${458 + reach} 346 ${446 + reach} 346 L${404 + reach} 348 C${406 + reach} 360 ${398 + reach} 372 ${384 + reach} 374 C${370 + reach} 376 ${360 + reach} 364 ${360 + reach} 350 Z" fill="${skin}"/>
<path d="M${382 + reach} 350 C${388 + reach} 354 ${394 + reach} 356 ${400 + reach} 356 M${380 + reach} 362 C${386 + reach} 366 ${392 + reach} 366 ${398 + reach} 364" fill="none" stroke-width="4"/>
<!-- 耳朵 -->
<ellipse cx="146" cy="262" rx="18" ry="24" fill="${skin}"/>
<!-- 頭 -->
<path d="M150 216 C150 160 196 132 244 132 C296 132 340 164 340 220 C340 282 304 330 244 330 C184 330 150 286 150 216 Z" fill="${skin}"/>
<!-- 頭髮 -->
<path d="${hairPath}" fill="${hair}" stroke-width="5"/>
<path d="M246 116 L250 140 M290 124 L284 146" fill="none" stroke="#4a4858" stroke-width="4"/>
${anger(atk ? 172 : 178, atk ? 140 : 146, atk ? 1.15 : 1)}
<!-- 生氣的濃眉（往中間壓）＋眉間皺紋 -->
<path d="M174 ${atk ? 218 : 222} L228 ${atk ? 246 : 242}" fill="none" stroke="${hair}" stroke-width="11"/>
<path d="M314 ${atk ? 218 : 222} L260 ${atk ? 246 : 242}" fill="none" stroke="${hair}" stroke-width="11"/>
<path d="M238 236 L242 250 M250 236 L248 250" fill="none" stroke="#c98a6a" stroke-width="3"/>
<!-- 斜眼瞪人：眼皮壓低、眼珠看向前方 -->
<path d="M182 252 L222 260 C220 272 208 276 196 274 C186 272 180 262 182 252 Z" fill="#fff" stroke-width="4"/>
<path d="M306 252 L266 260 C268 272 280 276 292 274 C302 272 308 262 306 252 Z" fill="#fff" stroke-width="4"/>
<circle cx="212" cy="265" r="8" fill="${OUT}" stroke="none"/>
<circle cx="296" cy="265" r="8" fill="${OUT}" stroke="none"/>
<circle cx="214" cy="262" r="2.5" fill="#fff" stroke="none"/>
<circle cx="298" cy="262" r="2.5" fill="#fff" stroke="none"/>
<!-- 張大嘴罵人 -->
<path d="M214 ${atk ? 290 : 294} C226 282 262 282 274 ${atk ? 290 : 294} C278 ${atk ? 318 : 310} 262 ${atk ? 332 : 324} 244 ${atk ? 332 : 324} C226 ${atk ? 332 : 324} 210 ${atk ? 318 : 310} 214 ${atk ? 290 : 294} Z" fill="#c2304a" stroke-width="5"/>
<path d="M220 ${atk ? 292 : 296} C232 288 256 288 268 ${atk ? 292 : 296} L264 ${atk ? 300 : 302} C250 298 238 298 224 ${atk ? 300 : 302} Z" fill="#fff" stroke="none"/>
<path d="M228 ${atk ? 320 : 314} Q244 ${atk ? 308 : 304} 260 ${atk ? 320 : 314} Q244 ${atk ? 328 : 320} 228 ${atk ? 320 : 314} Z" fill="#ff8aa0" stroke="none"/>
<!-- 圓眼鏡 -->
<circle cx="202" cy="258" r="34" fill="#ffffff" fill-opacity="0.12" stroke-width="6"/>
<circle cx="286" cy="258" r="34" fill="#ffffff" fill-opacity="0.12" stroke-width="6"/>
<path d="M236 256 Q244 250 252 256" fill="none" stroke-width="5"/>
<path d="M168 254 L150 246" fill="none" stroke-width="5"/>
<path d="M190 240 L198 236 M274 240 L282 236" fill="none" stroke="#fff" stroke-width="4"/>`;
};

// 21. 大吉男學生：照使用者提供的插畫做的角色——短刺刺黑髮、棕色大眼、開口大笑、紫白拼色運動服（胸前「大吉」）
C.daji = (m) => {
  const atk = m === 'attack';
  const skin = '#ffd9b8', hair = '#16151c', purple = '#6b54c4', shorts = '#3b2f7a';
  const shirt = 'M190 338 L310 338 C330 344 346 360 352 380 L322 398 L318 452 L182 452 L178 398 L148 380 C154 360 170 344 190 338 Z';
  const spark = (x, y, r, c) => `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="${c}" stroke-width="3"/>`;
  const leftArm = `<path d="M158 376 C146 400 140 430 142 452 L164 454 C164 432 170 408 180 392 Z" fill="${skin}"/><circle cx="153" cy="462" r="15" fill="${skin}"/>`;
  const rightArm = atk
    ? `<path d="M330 376 C356 360 376 334 386 306 L406 314 C396 346 372 378 344 398 Z" fill="${skin}"/>
<path d="M392 290 L382 254 M404 288 L412 252" fill="none" stroke="${OUT}" stroke-width="17" stroke-linecap="round"/>
<path d="M392 290 L382 254 M404 288 L412 252" fill="none" stroke="${skin}" stroke-width="9" stroke-linecap="round"/>
<circle cx="398" cy="298" r="17" fill="${skin}"/>
<path d="M388 302 Q398 308 408 300" fill="none" stroke-width="3"/>`
    : `<path d="M342 376 C354 400 360 430 358 452 L336 454 C336 432 330 408 320 392 Z" fill="${skin}"/><circle cx="347" cy="462" r="15" fill="${skin}"/>`;
  return `
<!-- 腳：白襪＋白底紫線球鞋 -->
<rect x="198" y="506" width="30" height="38" fill="${skin}"/>
<rect x="272" y="506" width="30" height="38" fill="${skin}"/>
<rect x="198" y="530" width="30" height="16" fill="#fff"/>
<rect x="272" y="530" width="30" height="16" fill="#fff"/>
<path d="M166 580 C162 560 180 548 200 548 C220 548 232 556 232 570 L232 582 L170 582 Z" fill="#f4f4f8"/>
<path d="M268 570 C268 556 280 548 300 548 C320 548 338 560 334 580 L330 582 L268 582 Z" fill="#f4f4f8"/>
<path d="M186 562 L214 560 M286 560 L314 562" fill="none" stroke="${purple}" stroke-width="5"/>
<path d="M168 576 L232 576 M268 576 L332 576" fill="none" stroke="#9aa0b4" stroke-width="5"/>
<!-- 深紫運動短褲 -->
<path d="M184 446 L316 446 L324 512 L258 514 L250 478 L242 514 L176 512 Z" fill="${shorts}"/>
<path d="M190 506 L238 508 M262 508 L318 506" fill="none" stroke="#fff" stroke-width="4"/>
<!-- 手臂 -->
${leftArm}
${atk ? '' : rightArm}
<!-- 脖子 -->
<rect x="234" y="316" width="32" height="26" fill="${skin}"/>
<!-- 紫白拼色運動服 -->
<path d="${shirt}" fill="#f7f7fb"/>
<path d="M190 338 L310 338 C330 344 346 360 352 380 L322 398 L321 394 L179 394 L178 398 L148 380 C154 360 170 344 190 338 Z" fill="${purple}" stroke="none"/>
<path d="M180 394 L320 394" fill="none" stroke="#9cc8f0" stroke-width="5"/>
<path d="${shirt}" fill="none"/>
<path d="M222 338 C230 360 270 360 278 338" fill="none" stroke="#f4f4f8" stroke-width="10"/>
<path d="M217 338 C226 366 274 366 283 338" fill="none" stroke-width="3"/>
<path d="M162 372 L176 380 M338 372 L324 380" fill="none" stroke="#8a78dc" stroke-width="4"/>
<text x="300" y="420" font-size="19" font-weight="900" fill="#4a5bb0" stroke="none" font-family="sans-serif">大</text>
<text x="300" y="442" font-size="19" font-weight="900" fill="#4a5bb0" stroke="none" font-family="sans-serif">吉</text>
${atk ? rightArm : ''}
<!-- 耳朵 -->
<ellipse cx="154" cy="252" rx="17" ry="24" fill="${skin}"/>
<ellipse cx="346" cy="252" rx="17" ry="24" fill="${skin}"/>
<!-- 頭 -->
<path d="M156 222 C156 160 200 134 250 134 C302 134 344 164 344 222 C344 284 308 330 250 330 C192 330 156 288 156 222 Z" fill="${skin}"/>
<!-- 短刺刺黑髮 -->
<path d="M150 236 C140 190 150 150 180 128 L176 110 L200 120 L204 98 L226 112 L240 90 L256 108 L276 92 L284 112 L306 102 L306 124 L328 120 L322 140 C346 160 354 200 348 236 L338 236 C334 212 328 196 318 186 L306 200 L296 180 L282 198 L270 178 L256 196 L244 178 L230 198 L218 180 L206 200 L194 184 C178 200 170 218 166 238 Z" fill="${hair}"/>
<path d="M214 130 L222 150 M262 120 L266 142 M296 132 L292 152" fill="none" stroke="#4a4858" stroke-width="4"/>
<!-- 濃眉 -->
<path d="M192 214 Q210 204 228 212 M272 212 Q290 204 308 214" fill="none" stroke="${hair}" stroke-width="8"/>
<!-- 棕色大眼（笑的時候瞇一點） -->
<ellipse cx="212" cy="242" rx="16" ry="${atk ? 15 : 18}" fill="#fff" stroke-width="4"/>
<ellipse cx="288" cy="242" rx="16" ry="${atk ? 15 : 18}" fill="#fff" stroke-width="4"/>
<circle cx="213" cy="244" r="12" fill="#7a4520" stroke="none"/>
<circle cx="287" cy="244" r="12" fill="#7a4520" stroke="none"/>
<circle cx="213" cy="245" r="6" fill="#2a160a" stroke="none"/>
<circle cx="287" cy="245" r="6" fill="#2a160a" stroke="none"/>
<circle cx="217" cy="239" r="4" fill="#fff" stroke="none"/>
<circle cx="291" cy="239" r="4" fill="#fff" stroke="none"/>
<!-- 臉紅 -->
<ellipse cx="188" cy="272" rx="14" ry="8" fill="#ff9a9a" fill-opacity="0.55" stroke="none"/>
<ellipse cx="312" cy="272" rx="14" ry="8" fill="#ff9a9a" fill-opacity="0.55" stroke="none"/>
<path d="M251 256 Q246 268 253 270" fill="none" stroke="#c98a6a" stroke-width="3"/>
<!-- 開口大笑 -->
<path d="M214 282 Q250 288 286 282 C284 314 268 326 250 326 C232 326 216 314 214 282 Z" fill="#b5434f" stroke-width="5"/>
<path d="M219 285 Q250 291 281 285 C280 293 220 293 219 285 Z" fill="#fff" stroke="none"/>
<path d="M232 318 Q250 304 268 318 Q250 328 232 318 Z" fill="#ff8a9a" stroke="none"/>
${atk ? spark(150, 170, 16, '#fff6b0') + spark(356, 180, 12, '#fff') : spark(360, 176, 10, '#fff6b0')}`;
};

// 22. 憤怒的鄒老師：照使用者提供的圖做的角色——深棕色鮑伯頭、細框圓眼鏡、皺眉咬牙、冒冷汗、淺藍外套配黑上衣、舉起拳頭
C.angryzou = (m) => {
  const atk = m === 'attack';
  const skin = '#ffe0c8', hair = '#4a3426', hairHi = '#7a5a44', jacket = '#a8cbe6', tee = '#1d1d24', pants = '#2c3550';
  const arm = (d, w) => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="${jacket}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fist = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
<path d="M-22 -18 C-22 -30 -8 -32 0 -28 C10 -34 24 -30 24 -16 L24 14 C24 26 12 30 0 30 C-14 30 -24 24 -24 12 Z" fill="${skin}" stroke-width="5"/>
<path d="M-10 -26 L-10 -6 M4 -28 L4 -6 M-22 -4 C-10 2 8 2 24 -4 M-16 8 C-6 12 4 12 12 8" fill="none" stroke-width="3.5"/>
</g>`;
  const punch = atk;
  return `
<!-- 深藍長褲＋黑鞋 -->
<path d="M172 568 C170 552 186 546 210 546 C232 546 244 552 244 566 L244 580 L176 580 Z" fill="#2a2a30"/>
<path d="M256 566 C256 552 268 546 290 546 C314 546 330 552 328 568 L324 580 L256 580 Z" fill="#2a2a30"/>
<path d="M180 456 L320 456 L326 550 L262 552 L252 492 L246 552 L174 550 Z" fill="${pants}"/>
<!-- 後面的頭髮 -->
<path d="M146 232 C138 150 190 114 250 114 C312 114 362 150 354 232 L358 318 C342 328 320 328 306 318 L300 262 L200 262 L194 318 C180 328 158 328 142 318 Z" fill="${hair}"/>
<!-- 脖子 -->
<rect x="236" y="312" width="28" height="30" fill="${skin}"/>
<!-- 淺藍外套＋黑上衣 -->
<path d="M184 336 L316 336 C336 342 350 360 354 384 L330 398 L326 462 L174 462 L170 398 L146 384 C150 360 164 342 184 336 Z" fill="${jacket}"/>
<path d="M216 338 L284 338 L280 462 L220 462 Z" fill="${tee}" stroke="none"/>
<path d="M226 338 C236 352 264 352 274 338" fill="none" stroke="#3a3a46" stroke-width="3"/>
<path d="M218 336 L204 334 L198 362 L212 380 L224 344 Z" fill="${jacket}"/>
<path d="M282 336 L296 334 L302 362 L288 380 L276 344 Z" fill="${jacket}"/>
<path d="M220 384 L220 460 M280 384 L280 460" fill="none" stroke="#e4ecf4" stroke-width="3"/>
<path d="M174 462 L326 462" fill="none"/>
<!-- 右手（畫面右邊）：平常垂下，出招時往前出拳 -->
${punch ? arm('M338 382 L392 364 L428 352', 32) + fist(452, 348, 1.25) : arm('M340 382 L352 446', 30) + `<circle cx="354" cy="462" r="15" fill="${skin}"/>`}
<!-- 左手（畫面左邊）：舉起拳頭 -->
${arm('M160 380 L128 432 L122 372', 32)}
<path d="M106 366 L138 362" fill="none" stroke="#86aed0" stroke-width="5"/>
${fist(122, 334, atk ? 1.1 : 1)}
<!-- 頭 -->
<path d="M162 222 C162 166 202 140 250 140 C300 140 338 166 338 222 C338 282 302 324 250 324 C198 324 162 282 162 222 Z" fill="${skin}"/>
<!-- 瀏海和兩側頭髮 -->
<path d="M156 234 C150 170 190 126 252 124 C316 126 354 172 346 240 L334 240 C332 222 326 206 316 194 L306 214 C294 200 286 186 282 170 C272 190 256 204 236 214 L228 200 C210 210 192 216 172 220 L166 242 Z" fill="${hair}"/>
<path d="M158 230 C154 270 160 300 174 324 L188 318 C178 296 174 262 176 232 Z" fill="${hair}"/>
<path d="M342 230 C346 270 340 300 326 324 L312 318 C322 296 326 262 324 232 Z" fill="${hair}"/>
<path d="M214 146 C236 136 262 136 286 144 M196 172 C210 160 224 154 240 150 M300 180 C306 190 310 200 312 210" fill="none" stroke="${hairHi}" stroke-width="4"/>
<!-- 皺眉 -->
<path d="M190 222 L232 236 M310 222 L268 236" fill="none" stroke="${hair}" stroke-width="7"/>
<path d="M244 230 L246 244 M256 230 L254 244" fill="none" stroke="#c99a80" stroke-width="3"/>
<!-- 瞪人的眼睛 -->
<path d="M190 246 L230 252 C228 264 218 270 208 270 C198 270 190 260 190 246 Z" fill="#fff" stroke-width="3.5"/>
<path d="M310 246 L270 252 C272 264 282 270 292 270 C302 270 310 260 310 246 Z" fill="#fff" stroke-width="3.5"/>
<circle cx="214" cy="259" r="8.5" fill="#5a3a24" stroke="none"/>
<circle cx="286" cy="259" r="8.5" fill="#5a3a24" stroke="none"/>
<circle cx="214" cy="260" r="4" fill="#1e120a" stroke="none"/>
<circle cx="286" cy="260" r="4" fill="#1e120a" stroke="none"/>
<circle cx="217" cy="256" r="2.5" fill="#fff" stroke="none"/>
<circle cx="289" cy="256" r="2.5" fill="#fff" stroke="none"/>
<!-- 細框圓眼鏡 -->
<circle cx="210" cy="256" r="30" fill="#ffffff" fill-opacity="0.1" stroke="#7d7d86" stroke-width="3.5"/>
<circle cx="290" cy="256" r="30" fill="#ffffff" fill-opacity="0.1" stroke="#7d7d86" stroke-width="3.5"/>
<path d="M240 252 Q250 246 260 252 M180 250 L164 244 M320 250 L336 244" fill="none" stroke="#7d7d86" stroke-width="3.5"/>
<!-- 臉紅斜線＋冷汗 -->
<path d="M190 282 L196 274 M198 284 L204 276 M206 286 L212 278 M288 286 L294 278 M296 284 L302 276 M304 282 L310 274" fill="none" stroke="#f07a7a" stroke-width="2.5"/>
<path d="M236 284 C230 294 230 300 236 302 C242 300 242 294 236 284 Z" fill="#cfe8ff" stroke-width="2.5"/>
<path d="M249 268 Q246 278 252 280" fill="none" stroke="#c99a80" stroke-width="3"/>
<!-- 咬牙切齒 -->
<path d="M220 ${atk ? 296 : 300} C232 290 268 290 280 ${atk ? 296 : 300} C280 ${atk ? 316 : 312} 220 ${atk ? 316 : 312} 220 ${atk ? 296 : 300} Z" fill="#fff" stroke-width="4"/>
<path d="M222 ${atk ? 305 : 305} L278 ${atk ? 305 : 305} M236 296 L236 312 M250 294 L250 313 M264 296 L264 312" fill="none" stroke-width="2.5"/>
${atk ? '' : `<path d="M360 210 C370 200 384 204 386 214 C396 212 402 224 394 230 C390 240 374 240 370 232 C360 234 352 222 360 210 Z" fill="#fff" stroke-width="3"/><path d="M346 236 L360 228 M350 246 L364 238" fill="none" stroke-width="3"/>`}`;
};

const ELEMENT = {
  angryzou: 'fist',
  daji: 'sparkle',
  angryqiu: 'anger',
  torchbun: 'fire', bubblefin: 'water', voltmoth: 'thunder', frostmochi: 'ice',
  boltshell: 'steel', puffwing: 'wind', lanternwisp: 'ghost', fantail: 'water',
  pupig: 'plunger', seth: 'sand', kuromame: 'bone', teacherqiu: 'chalk',
  yuanzai: 'star', guabao: 'grass', yaoyao: 'chomp', applebear: 'apple',
  spotty: 'star', squeaky: 'cheese', daiwofei: 'feather',
};
const FLOAT = { voltmoth: true, lanternwisp: true, fantail: true, daiwofei: true };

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
