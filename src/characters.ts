// 角色定義（主控維護）。全部是本專案原創角色，不得改成任何現有遊戲、動漫的角色。
// 立繪由 src/assets/chars/<id>-idle.svg（站姿）和 <id>-attack.svg（出招）提供。
import type { CharacterId } from './core/types';

import blazeIdle from './assets/chars/blaze-idle.svg';
import blazeAttack from './assets/chars/blaze-attack.svg';
import frostIdle from './assets/chars/frost-idle.svg';
import frostAttack from './assets/chars/frost-attack.svg';
import voltIdle from './assets/chars/volt-idle.svg';
import voltAttack from './assets/chars/volt-attack.svg';
import titanIdle from './assets/chars/titan-idle.svg';
import titanAttack from './assets/chars/titan-attack.svg';

export interface CharacterDef {
  id: CharacterId;
  nameZh: string; // 單字名，大字顯示
  nameEn: string;
  title: string; // 英文小字稱號
  color: string; // 主色（血條、面板描邊、特效）
  glow: string; // 發光色
  element: 'fire' | 'ice' | 'thunder' | 'steel'; // 普通攻擊特效的屬性
  superZh: string; // 大招中文名
  superEn: string; // 大招英文名
  superLine: string; // 過場副標題
  idle: string; // 站姿立繪 URL
  attack: string; // 出招立繪 URL
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  blaze: {
    id: 'blaze',
    nameZh: '焰',
    nameEn: 'BLAZE',
    title: 'FLAME KNUCKLE',
    color: '#ff5a36',
    glow: '#ffb03a',
    element: 'fire',
    superZh: '爆炎連拳',
    superEn: 'INFERNO RUSH',
    superLine: '拳出如火 · 一口氣打穿',
    idle: blazeIdle,
    attack: blazeAttack,
  },
  frost: {
    id: 'frost',
    nameZh: '霜',
    nameEn: 'FROST',
    title: 'GLACIER LANCER',
    color: '#2fc8ff',
    glow: '#b8f1ff',
    element: 'ice',
    superZh: '冰河千槍',
    superEn: 'GLACIER STORM',
    superLine: '千槍落雪 · 凍住全場',
    idle: frostIdle,
    attack: frostAttack,
  },
  volt: {
    id: 'volt',
    nameZh: '雷',
    nameEn: 'VOLT',
    title: 'THUNDER NINJA',
    color: '#ffd23f',
    glow: '#fff3a8',
    element: 'thunder',
    superZh: '萬雷天降',
    superEn: 'THUNDER FALL',
    superLine: '雷光一閃 · 快到看不見',
    idle: voltIdle,
    attack: voltAttack,
  },
  titan: {
    id: 'titan',
    nameZh: '鋼',
    nameEn: 'TITAN',
    title: 'IRON GUARDIAN',
    color: '#a78bff',
    glow: '#e2d8ff',
    element: 'steel',
    superZh: '鋼鐵重炮',
    superEn: 'TITAN CANNON',
    superLine: '全彈發射 · 一炮定勝負',
    idle: titanIdle,
    attack: titanAttack,
  },
};

export const CHARACTER_IDS: CharacterId[] = ['blaze', 'frost', 'volt', 'titan'];
