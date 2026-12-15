// 選角色畫面：設定好詞表、題數等之後才進來。左半邊是 P1，右半邊是 P2，各自選角色、填名字。
import type { MountFn } from '../../app';
import { CHARACTERS, CHARACTER_IDS } from '../../characters';
import type { BattleParams, CharacterId, PlayerId } from '../../core/types';
import { h, onTap } from '../common/dom';

/** 從設定畫面帶過來的對戰參數（角色和名字在這裡選） */
export type CharSelectParams = Omit<BattleParams, 'chars' | 'names'>;

export const mountCharSelect: MountFn = (root, ctx, params: CharSelectParams) => {
  root.classList.add('bg-stripes', 'cs-screen');
  if (!params || !params.words) {
    ctx.go('setup');
    return;
  }
  const chars: Record<PlayerId, CharacterId> = { p1: ctx.settings.chars.p1, p2: ctx.settings.chars.p2 };
  const names: Record<PlayerId, string> = { p1: ctx.settings.names.p1 || '', p2: ctx.settings.names.p2 || '' };
  const tap = () => ctx.audio.play('tap');
  const persist = () => ctx.updateSettings({ chars: { p1: chars.p1, p2: chars.p2 }, names: { p1: names.p1, p2: names.p2 } });

  function side(player: PlayerId): HTMLElement {
    const label = player === 'p1' ? 'P1' : 'P2';
    const bigImg = h('img', { class: 'cs-big-img', alt: '', draggable: 'false' }) as HTMLImageElement;
    const zh = h('div', { class: 'cs-name-zh cn-strong' });
    const en = h('div', { class: 'cs-name-en display' });
    const sup = h('div', { class: 'cs-super cn-strong' });
    const supLine = h('div', { class: 'cs-super-line' });
    const preview = h('div', { class: 'cs-preview' },
      h('div', { class: 'cs-big' }, bigImg),
      h('div', { class: 'cs-info' }, zh, en, h('div', { class: 'cs-super-box' }, h('span', { class: 'cs-super-tag' }, '大招'), sup), supLine),
    );
    const grid = h('div', { class: 'cs-grid' });
    const cards: HTMLElement[] = [];
    const paint = () => {
      const ch = CHARACTERS[chars[player]];
      bigImg.src = ch.idle;
      bigImg.alt = ch.nameZh;
      zh.textContent = ch.nameZh;
      en.textContent = ch.nameEn + ' · ' + ch.title;
      sup.textContent = ch.superZh;
      supLine.textContent = ch.superLine;
      preview.style.setProperty('--cs-color', ch.color);
      for (let i = 0; i < CHARACTER_IDS.length; i++) {
        cards[i].classList.toggle('on', CHARACTER_IDS[i] === chars[player]);
      }
    };
    for (let i = 0; i < CHARACTER_IDS.length; i++) {
      const id = CHARACTER_IDS[i];
      const ch = CHARACTERS[id];
      const card = h('div', { class: 'cs-card' },
        h('div', { class: 'cs-card-img' }, h('img', { src: ch.idle, alt: ch.nameZh, draggable: 'false' })),
        h('div', { class: 'cs-card-name cn-strong' + (ch.nameZh.length >= 5 ? ' cs-card-name-long' : '') }, ch.nameZh),
      );
      card.style.setProperty('--cs-color', ch.color);
      onTap(card, () => {
        tap();
        chars[player] = id;
        persist();
        paint();
      });
      cards.push(card);
      grid.appendChild(card);
    }
    const input = h('input', {
      class: 'cs-name-input',
      maxlength: 8,
      placeholder: label + ' 名字（可不填）',
      value: names[player],
      onInput: (e: Event) => {
        const el = e.target as HTMLInputElement;
        if (el.value.length > 8) el.value = el.value.slice(0, 8);
        names[player] = el.value;
        persist();
      },
    });
    paint();
    return h('div', { class: `panel cs-side cs-${player}` },
      h('div', { class: 'cs-head' }, h('div', { class: 'cs-player display' }, label), h('div', { class: 'cs-title cn-strong' }, '選角色'), input),
      preview,
      grid,
    );
  }

  const backBtn = h('button', { class: 'btn btn-ghost', type: 'button' }, '返回設定');
  const fightBtn = h('button', { class: 'btn btn-primary sc-fight-btn', type: 'button' }, '開戰！');
  onTap(backBtn, () => {
    tap();
    ctx.go('setup');
  });
  onTap(fightBtn, () => {
    tap();
    persist();
    const battle: BattleParams = {
      ...params,
      chars: { p1: chars.p1, p2: chars.p2 },
      names: { p1: names.p1, p2: names.p2 },
    };
    ctx.go('battle', battle);
  });

  root.appendChild(side('p1'));
  root.appendChild(side('p2'));
  root.appendChild(h('div', { class: 'cs-vs display' }, 'VS'));
  root.appendChild(
    h('div', { class: 'sc-setup-foot' }, backBtn, h('div', { class: 'cs-list-name' }, params.listName), fightBtn),
  );
};
