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
import torchbunIdle from './assets/chars/torchbun-idle.svg';
import torchbunAttack from './assets/chars/torchbun-attack.svg';
import bubblefinIdle from './assets/chars/bubblefin-idle.svg';
import bubblefinAttack from './assets/chars/bubblefin-attack.svg';
import voltmothIdle from './assets/chars/voltmoth-idle.svg';
import voltmothAttack from './assets/chars/voltmoth-attack.svg';
import frostmochiIdle from './assets/chars/frostmochi-idle.svg';
import frostmochiAttack from './assets/chars/frostmochi-attack.svg';
import boltshellIdle from './assets/chars/boltshell-idle.svg';
import boltshellAttack from './assets/chars/boltshell-attack.svg';
import puffwingIdle from './assets/chars/puffwing-idle.svg';
import puffwingAttack from './assets/chars/puffwing-attack.svg';
import lanternwispIdle from './assets/chars/lanternwisp-idle.svg';
import lanternwispAttack from './assets/chars/lanternwisp-attack.svg';
import fantailIdle from './assets/chars/fantail-idle.svg';
import fantailAttack from './assets/chars/fantail-attack.svg';
import angryqiuIdle from './assets/chars/angryqiu-idle.svg';
import angryqiuAttack from './assets/chars/angryqiu-attack.svg';
import dajiIdle from './assets/chars/daji-idle.svg';
import dajiAttack from './assets/chars/daji-attack.svg';
import angryzouIdle from './assets/chars/angryzou-idle.svg';
import angryzouAttack from './assets/chars/angryzou-attack.svg';

export type Element = 'fire' | 'plunger' | 'bone' | 'sand' | 'chomp' | 'feather' | 'apple' | 'chalk' | 'anger' | 'sparkle' | 'fist' | 'water' | 'grass' | 'thunder' | 'ice' | 'steel' | 'wind' | 'ghost' | 'star' | 'cheese';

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
  torchbun: {
    id: 'torchbun',
    nameZh: '燭兔',
    nameEn: 'TORCHBUN',
    title: 'EMBER HOPPER',
    color: '#ff5a36',
    glow: '#ffb03a',
    element: 'fire',
    superZh: '燭火飛撲',
    superEn: 'CANDLE POUNCE',
    superLine: '耳尖點火 · 一跳燒過去',
    idle: torchbunIdle,
    attack: torchbunAttack,
  },
  bubblefin: {
    id: 'bubblefin',
    nameZh: '泡鰭',
    nameEn: 'BUBBLEFIN',
    title: 'TIDE SPLASHER',
    color: '#2f8fff',
    glow: '#9fd8ff',
    element: 'water',
    superZh: '巨浪泡泡',
    superEn: 'TIDAL BUBBLE',
    superLine: '鼻尖一頂 · 大浪捲全場',
    idle: bubblefinIdle,
    attack: bubblefinAttack,
  },
  voltmoth: {
    id: 'voltmoth',
    nameZh: '電蛾',
    nameEn: 'VOLTMOTH',
    title: 'THUNDER WING',
    color: '#ffd23f',
    glow: '#fff3a8',
    element: 'thunder',
    superZh: '雷粉漫天',
    superEn: 'STATIC STORM',
    superLine: '翅膀一拍 · 滿場都是電',
    idle: voltmothIdle,
    attack: voltmothAttack,
  },
  frostmochi: {
    id: 'frostmochi',
    nameZh: '霜糰',
    nameEn: 'FROSTMOCHI',
    title: 'SNOW BLOB',
    color: '#2fc8ff',
    glow: '#b8f1ff',
    element: 'ice',
    superZh: '冰晶彈雨',
    superEn: 'CRYSTAL RAIN',
    superLine: '冰冠發光 · 冰晶落不停',
    idle: frostmochiIdle,
    attack: frostmochiAttack,
  },
  boltshell: {
    id: 'boltshell',
    nameZh: '螺甲',
    nameEn: 'BOLTSHELL',
    title: 'IRON ROLLER',
    color: '#a78bff',
    glow: '#e2d8ff',
    element: 'steel',
    superZh: '鋼甲滾擊',
    superEn: 'STEEL ROLLOUT',
    superLine: '縮成鋼球 · 直接撞過去',
    idle: boltshellIdle,
    attack: boltshellAttack,
  },
  puffwing: {
    id: 'puffwing',
    nameZh: '雲雀',
    nameEn: 'PUFFWING',
    title: 'CLOUD GLIDER',
    color: '#36d1a8',
    glow: '#c9fff0',
    element: 'wind',
    superZh: '旋風雲爆',
    superEn: 'CLOUD BURST',
    superLine: '翅膀一搧 · 颳起大旋風',
    idle: puffwingIdle,
    attack: puffwingAttack,
  },
  lanternwisp: {
    id: 'lanternwisp',
    nameZh: '燈魂',
    nameEn: 'LANTERNWISP',
    title: 'LANTERN SPOOK',
    color: '#b36bff',
    glow: '#ffd77a',
    element: 'ghost',
    superZh: '幽燈百鬼',
    superEn: 'LANTERN PARADE',
    superLine: '燈火一晃 · 嚇你一大跳',
    idle: lanternwispIdle,
    attack: lanternwispAttack,
  },
  fantail: {
    id: 'fantail',
    nameZh: '金尾',
    nameEn: 'FANTAIL',
    title: 'SILK SWIMMER',
    color: '#ff7a3a',
    glow: '#ffc8a0',
    element: 'water',
    superZh: '彩尾漩渦',
    superEn: 'RIBBON WHIRL',
    superLine: '大尾巴一甩 · 捲起彩色漩渦',
    idle: fantailIdle,
    attack: fantailAttack,
  },
  angryqiu: {
    id: 'angryqiu',
    nameZh: '憤怒的邱老師',
    nameEn: 'ANGRY QIU',
    title: 'CLASS COMMANDER',
    color: '#e23b30',
    glow: '#ffb0a0',
    element: 'anger',
    superZh: '給我好好上課呀',
    superEn: 'PAY ATTENTION!',
    superLine: '手指一指 · 全班立刻坐好',
    idle: angryqiuIdle,
    attack: angryqiuAttack,
  },
  daji: {
    id: 'daji',
    nameZh: '大吉男學生',
    nameEn: 'DAJI BOY',
    title: 'SCHOOL HEARTTHROB',
    color: '#6b54c4',
    glow: '#e6dcff',
    element: 'sparkle',
    superZh: '全校我最帥',
    superEn: 'HANDSOMEST IN SCHOOL',
    superLine: '笑容一閃 · 全校都尖叫',
    idle: dajiIdle,
    attack: dajiAttack,
  },
  angryzou: {
    id: 'angryzou',
    nameZh: '憤怒的鄒老師',
    nameEn: 'ANGRY ZOU',
    title: 'IRON FIST TEACHER',
    color: '#4f8fcf',
    glow: '#ffcf7a',
    element: 'fist',
    superZh: '無敵鐵拳',
    superEn: 'INVINCIBLE IRON FIST',
    superLine: '握緊拳頭 · 一拳讓你清醒',
    idle: angryzouIdle,
    attack: angryzouAttack,
  },
};

export const CHARACTER_IDS: CharacterId[] = CHARACTER_ID_LIST.slice();
