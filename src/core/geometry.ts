// 三角形三心的看圖題：依照教科書的畫法畫出兩條線和交點 P。
// - 中垂線：邊被分成兩段等長（刻痕），並在中點畫直角記號
// - 角平分線：角被分成兩個相等的角（弧線記號）
// - 中線：對邊被分成兩段等長（刻痕），線從頂點連到對邊中點
// 只畫記號、不寫線的名稱，讓學生自己從記號判斷是哪一個心。
import type { TriangleFigure } from './types';

type P = [number, number];

const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const len = (a: P): number => Math.sqrt(a[0] * a[0] + a[1] * a[1]);
const unit = (a: P): P => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const perp = (a: P): P => [-a[1], a[0]];
const f = (n: number): string => (Math.round(n * 10) / 10).toString();

export function vertices(fig: TriangleFigure): [P, P, P] {
  const t = fig.tri;
  return [
    [t[0], t[1]],
    [t[2], t[3]],
    [t[4], t[5]],
  ];
}

/** 頂點 i 的對邊兩端點 */
function opposite(v: [P, P, P], i: number): [P, P] {
  return [v[(i + 1) % 3], v[(i + 2) % 3]];
}

export function circumcenter(v: [P, P, P]): P {
  const [a, b, c] = v;
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const a2 = a[0] * a[0] + a[1] * a[1];
  const b2 = b[0] * b[0] + b[1] * b[1];
  const c2 = c[0] * c[0] + c[1] * c[1];
  return [
    (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d,
    (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d,
  ];
}

export function incenter(v: [P, P, P]): P {
  const [a, b, c] = v;
  const la = len(sub(b, c));
  const lb = len(sub(c, a));
  const lc = len(sub(a, b));
  const s = la + lb + lc;
  return [(la * a[0] + lb * b[0] + lc * c[0]) / s, (la * a[1] + lb * b[1] + lc * c[1]) / s];
}

export function centroid(v: [P, P, P]): P {
  return [(v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][1] + v[1][1] + v[2][1]) / 3];
}

export function centerOf(fig: TriangleFigure): P {
  const v = vertices(fig);
  return fig.center === 'circum' ? circumcenter(v) : fig.center === 'in' ? incenter(v) : centroid(v);
}

/** 在線段 p→q 的中間畫 k 條刻痕（表示等長） */
function ticks(p: P, q: P, k: number): string {
  const m = mid(p, q);
  const d = unit(sub(q, p));
  const n = perp(d);
  let s = '';
  for (let i = 0; i < k; i++) {
    const c = add(m, mul(d, (i - (k - 1) / 2) * 8));
    const a = add(c, mul(n, 9));
    const b = add(c, mul(n, -9));
    s += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" class="g-mark"/>`;
  }
  return s;
}

/** 在頂點 v 畫從方向 d1 到 d2 的小弧，k 條表示「同一組相等的角」 */
function arcs(v: P, d1: P, d2: P, k: number): string {
  const t1 = Math.atan2(d1[1], d1[0]);
  let delta = Math.atan2(d2[1], d2[0]) - t1;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta <= -Math.PI) delta += 2 * Math.PI;
  const sweep = delta > 0 ? 1 : 0;
  let s = '';
  for (let i = 0; i < k; i++) {
    const r = 26 + i * 8;
    const a = add(v, mul(d1, r));
    const b = add(v, mul(d2, r));
    s += `<path d="M${f(a[0])} ${f(a[1])} A${r} ${r} 0 0 ${sweep} ${f(b[0])} ${f(b[1])}" class="g-mark" fill="none"/>`;
  }
  return s;
}

/** 回傳整張圖的 SVG 字串（只含數字，安全可直接放進頁面） */
export function figureSvg(fig: TriangleFigure): string {
  const v = vertices(fig);
  const o = centerOf(fig);
  const pts: P[] = [v[0], v[1], v[2], o];
  let lines = '';
  let marks = '';

  for (let n = 0; n < 2; n++) {
    const i = fig.lines[n];
    const k = n + 1; // 第一條線用 1 個記號、第二條用 2 個，兩組才分得出來
    const [p, q] = opposite(v, i);
    if (fig.center === 'circum') {
      const m = mid(p, q);
      const toO = sub(o, m);
      const u = len(toO) > 2 ? unit(toO) : unit(perp(sub(q, p)));
      const s = add(m, mul(u, -34));
      const e = add(o, mul(u, 34));
      pts.push(s, e);
      lines += `<line x1="${f(s[0])}" y1="${f(s[1])}" x2="${f(e[0])}" y2="${f(e[1])}" class="g-line"/>`;
      marks += ticks(p, m, k) + ticks(m, q, k);
      const along = unit(sub(q, p));
      const c1 = add(m, mul(along, 12));
      const c2 = add(c1, mul(u, 12));
      const c3 = add(m, mul(u, 12));
      marks += `<path d="M${f(c1[0])} ${f(c1[1])} L${f(c2[0])} ${f(c2[1])} L${f(c3[0])} ${f(c3[1])}" class="g-mark" fill="none"/>`;
    } else if (fig.center === 'in') {
      const vp = v[i];
      const lp = len(sub(p, vp));
      const lq = len(sub(q, vp));
      const foot = add(p, mul(sub(q, p), lp / (lp + lq)));
      lines += `<line x1="${f(vp[0])}" y1="${f(vp[1])}" x2="${f(foot[0])}" y2="${f(foot[1])}" class="g-line"/>`;
      const dp = unit(sub(p, vp));
      const dq = unit(sub(q, vp));
      const db = unit(sub(foot, vp));
      marks += arcs(vp, dp, db, k) + arcs(vp, db, dq, k);
    } else {
      const vp = v[i];
      const m = mid(p, q);
      lines += `<line x1="${f(vp[0])}" y1="${f(vp[1])}" x2="${f(m[0])}" y2="${f(m[1])}" class="g-line"/>`;
      marks += ticks(p, m, k) + ticks(m, q, k);
    }
  }

  // 頂點名稱放在離重心遠一點的地方
  const g = centroid(v);
  let labels = '';
  const names = ['A', 'B', 'C'];
  for (let i = 0; i < 3; i++) {
    const out = add(v[i], mul(unit(sub(v[i], g)), 18));
    labels += `<text x="${f(out[0])}" y="${f(out[1] + 7)}" class="g-label">${names[i]}</text>`;
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p[0]);
    minY = Math.min(minY, p[1]);
    maxX = Math.max(maxX, p[0]);
    maxY = Math.max(maxY, p[1]);
  }
  const pad = 24;
  const vb = [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2].map(f).join(' ');
  const tri = v.map((p) => f(p[0]) + ',' + f(p[1])).join(' ');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">` +
    `<polygon points="${tri}" class="g-tri"/>` +
    lines +
    marks +
    labels +
    `<circle cx="${f(o[0])}" cy="${f(o[1])}" r="6" class="g-point"/>` +
    `<text x="${f(o[0] + 10)}" y="${f(o[1] - 10)}" class="g-plabel">P</text>` +
    `</svg>`
  );
}
