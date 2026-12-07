// 小工具（主控維護）：建立元素、繫結點選。介面程式碼統一用這裡的 h() 和 onTap()。

type Attrs = Record<string, any> | null | undefined;
type Child = Node | string | number | null | undefined | false | Child[];

/** h('div', { class: 'a b', style: { color: 'red' }, dataset: { id: '1' }, onClick: fn }, '文字', h('span')) */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k in el && typeof v !== 'string') (el as any)[k] = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(el, children);
  return el;
}

function append(el: Node, children: Child[]) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
}

/**
 * 觸屏友好的點選：pointerdown 立刻響應（大屏上 click 有延遲，兩人同時點也互不影響）。
 * 同一元素 250ms 內重複觸發會被忽略（防抖，避免一次點選觸發兩次）。
 * 返回解綁函式。
 */
export function onTap(el: HTMLElement, handler: (e: PointerEvent) => void): () => void {
  let last = 0;
  const fn = (e: PointerEvent) => {
    if (e.button !== undefined && e.button > 0) return;
    const t = performance.now();
    if (t - last < 250) return;
    last = t;
    handler(e);
  };
  el.addEventListener('pointerdown', fn);
  return () => el.removeEventListener('pointerdown', fn);
}

/** 生成一個短 id */
export function uid(prefix = ''): string {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/**
 * 把文字放進元素，其中「數字/數字」顯示成上下排的分數（分子在上、分母在下）。
 * 例：「x = −3/2」→ x = −（3 在上、2 在下）。其他文字照原樣顯示。
 */
export function setMathText(el: HTMLElement, text: string): void {
  while (el.firstChild) el.removeChild(el.firstChild);
  const re = /(\d+)\/(\d+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
    const frac = document.createElement('span');
    frac.className = 'frac';
    const num = document.createElement('span');
    num.className = 'frac-num';
    num.textContent = m[1];
    const den = document.createElement('span');
    den.className = 'frac-den';
    den.textContent = m[2];
    frac.appendChild(num);
    frac.appendChild(den);
    el.appendChild(frac);
    last = m.index + m[0].length;
  }
  if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
}
