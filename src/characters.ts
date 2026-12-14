// 角色定義（主控維護）。全部是本專案原創的屬性小怪獸，不得改成任何現有遊戲、動漫的角色。
// 立繪由 scripts/gen-creatures.mjs 產生：src/assets/chars/<id>-idle.svg（站姿）和 <id>-attack.svg（出招）。
import { CHARACTER_ID_LIST, type CharacterId } from './core/types';

import pupigIdle from './assets/chars/pupig-idle.svg';
import pupigAttack from './assets/chars/pupig-attack.svg';
import yuanzaiIdle from './assets/chars/yuanzai-idle.svg';
import yuanzaiAttack from './assets/chars/yuanzai-attack.svg';
import guabaoIdle from './assets/chars/guabao-idle.svg';
import guabaoAttack from './assets/chars/guabao-attack.svg';
import spottyIdle from './assets/chars/spotty-idle.svg';
import spottyAttack from './assets/chars/spotty-attack.svg';
import squeakyIdle from './assets/chars/squeaky-idle.svg';
import squeakyAttack from './assets/chars/squeaky-attack.svg';
import daiwofeiIdle from './assets/chars/daiwofei-idle.svg';
import daiwofeiAttack from './assets/chars/daiwofei-attack.svg';
import kuromameIdle from './assets/chars/kuromame-idle.svg';
import kuromameAttack from './assets/chars/kuromame-attack.svg';
import sethIdle from './assets/chars/seth-idle.svg';
import sethAttack from './assets/chars/seth-attack.svg';
import teacherqiuIdle from './assets/chars/teacherqiu-idle.svg';
import teacherqiuAttack from './assets/chars/teacherqiu-attack.svg';
import yaoyaoIdle from './assets/chars/yaoyao-idle.svg';
import yaoyaoAttack from './assets/chars/yaoyao-attack.svg';
import applebearIdle from './assets/chars/applebear-idle.svg';
import applebearAttack from './assets/chars/applebear-attack.svg';

export type Element = 'fire' | 'plunger' | 'bone' | 'sand' | 'chomp' | 'feather' | 'apple' | 'chalk' | 'water' | 'grass' | 'thunder' | 'ice' | 'steel' | 'wind' | 'ghost' | 'star' | 'cheese';

export interface CharacterDef {
  id: CharacterId;
  nameZh: string; // 中文名，大字顯示
  nameEn: string;
  title: string; // 英文小字稱號
  color: string; // 主色（血條、面板描邊、特效）
  glow: string; // 發光色
  element: Element; // 普通攻擊特效的屬性
  superZh: string; // 大招中文名
  superEn: string; // 大招英文名
  superLine: string; // 過場副標題
  idle: string; // 站姿立繪 URL
  attack: string; // 出招立繪 URL
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  pupig: {
    id: 'pupig',
    nameZh: '噗噗豬',
    nameEn: 'PUPU PIG',
    title: 'PLUNGER BOSS',
    color: '#f28a26',
    glow: '#ffc27a',
    element: 'plunger',
    superZh: '馬桶大吸力',
    superEn: 'MEGA PLUNGE',
    superLine: '吸把一揮 · 通通吸過來',
    idle: pupigIdle,
    attack: pupigAttack,
  },
  yuanzai: {
    id: 'yuanzai',
    nameZh: '圓仔',
    nameEn: 'YUANZAI',
    title: 'STAR BUMPER',
    color: '#3b82f6',
    glow: '#ffe39a',
    element: 'star',
    superZh: '星之頭槌',
    superEn: 'STAR HEADBUTT',
    superLine: '頭一低 · 帶著星星衝過去',
    idle: yuanzaiIdle,
    attack: yuanzaiAttack,
  },
  guabao: {
    id: 'guabao',
    nameZh: '呱寶',
    nameEn: 'GUABAO',
    title: 'LILY HOPPER',
    color: '#5cb82e',
    glow: '#c4f08a',
    element: 'grass',
    superZh: '荷葉彈跳',
    superEn: 'LILY BOUNCE',
    superLine: '肚子一鼓 · 呱一聲彈飛',
    idle: guabaoIdle,
    attack: guabaoAttack,
  },
  kuromame: {
    id: 'kuromame',
    nameZh: '道俊尼',
    nameEn: 'DAOJUNNI',
    title: 'SHIBA BUDDY',
    color: '#e8a04a',
    glow: '#ffe0a8',
    element: 'bone',
    superZh: '俊尼衝擊',
    superEn: 'JUNNI IMPACT',
    superLine: '豆豆眉一挑 · 骨頭滿天飛',
    idle: kuromameIdle,
    attack: kuromameAttack,
  },
  seth: {
    id: 'seth',
    nameZh: '賽特',
    nameEn: 'SETH',
    title: 'DESERT LORD',
    color: '#e8b030',
    glow: '#7fd0ff',
    element: 'sand',
    superZh: '沙暴權杖',
    superEn: 'SANDSTORM STAFF',
    superLine: '權杖一舉 · 沙漠風暴來了',
    idle: sethIdle,
    attack: sethAttack,
  },
  teacherqiu: {
    id: 'teacherqiu',
    nameZh: '邱老師',
    nameEn: 'TEACHER QIU',
    title: 'MATH MASTER',
    color: '#3a5fa8',
    glow: '#fff3a8',
    element: 'chalk',
    superZh: '帥氣的教學',
    superEn: 'COOL LESSON',
    superLine: '教鞭一指 · 全班都聽懂了',
    idle: teacherqiuIdle,
    attack: teacherqiuAttack,
  },
  yaoyao: {
    id: 'yaoyao',
    nameZh: '咬咬',
    nameEn: 'YAOYAO',
    title: 'ANGRY CHOMPER',
    color: '#b8b8e0',
    glow: '#ffffff',
    element: 'chomp',
    superZh: '大嘴咬咬',
    superEn: 'MEGA CHOMP',
    superLine: '牙齒一咬 · 氣到冒煙',
    idle: yaoyaoIdle,
    attack: yaoyaoAttack,
  },
  applebear: {
    id: 'applebear',
    nameZh: '蘋果熊',
    nameEn: 'APPLE BEAR',
    title: 'FRUIT HUGGER',
    color: '#e8443a',
    glow: '#ffd27a',
    element: 'apple',
    superZh: '蘋果爆擊',
    superEn: 'APPLE BURST',
    superLine: '蘋果一抱 · 碰！爆開來',
    idle: applebearIdle,
    attack: applebearAttack,
  },
  spotty: {
    id: 'spotty',
    nameZh: '斑斑',
    nameEn: 'SPOTTY',
    title: 'SKY NECK',
    color: '#ffb020',
    glow: '#ffe39a',
    element: 'star',
    superZh: '星光甩脖',
    superEn: 'STAR SWING',
    superLine: '脖子一甩 · 星星滿天飛',
    idle: spottyIdle,
    attack: spottyAttack,
  },
  squeaky: {
    id: 'squeaky',
    nameZh: '吱吱',
    nameEn: 'SQUEAKY',
    title: 'CHEESE DASH',
    color: '#9c95c9',
    glow: '#e6e2ff',
    element: 'cheese',
    superZh: '起司旋風',
    superEn: 'CHEESE STORM',
    superLine: '吱吱亂竄 · 起司砸過來',
    idle: squeakyIdle,
    attack: squeakyAttack,
  },
  daiwofei: {
    id: 'daiwofei',
    nameZh: '帶我飛',
    nameEn: 'FLY WITH ME',
    title: 'DREAM GUARDIAN',
    color: '#3a6fd8',
    glow: '#fff3c0',
    element: 'feather',
    superZh: '夢的翅膀',
    superEn: 'WINGS OF DREAMS',
    superLine: '翅膀一展 · 帶你飛上天',
    idle: daiwofeiIdle,
    attack: daiwofeiAttack,
  },
};

export const CHARACTER_IDS: CharacterId[] = CHARACTER_ID_LIST.slice();
