// 應用外殼（主控維護）：1920×1080 固定舞台等比縮放、介面切換、全域性防誤觸。
import type { Settings } from './core/types';
import type { IAudio } from './audio/types';
import { loadSettings, saveSettings } from './core/storage';
import { createAudio } from './audio/audio';
import { onRemoteData, startCloudSync } from './core/cloud';
import { mountHome } from './ui/screens/home';
import { mountSetup } from './ui/screens/setup';
import { mountCharSelect } from './ui/screens/charselect';
import { mountLists } from './ui/screens/lists';
import { mountResult } from './ui/screens/result';
import { mountBattle } from './ui/battle/battle';

export type ScreenName = 'home' | 'setup' | 'charselect' | 'battle' | 'result' | 'lists';

export interface AppContext {
  /** 切換介面。params 的型別見各介面說明（battle: BattleParams，result: ResultParams，其餘無引數）。 */
  go(screen: ScreenName, params?: unknown): void;
  audio: IAudio;
  /** 當前設定（記憶體裡的一份，改完要呼叫 updateSettings 才會儲存）。 */
  readonly settings: Settings;
  updateSettings(patch: Partial<Settings>): void;
  toggleFullscreen(): void;
  isFullscreen(): boolean;
}

/** 介面掛載函式：把介面渲染進 root（root 已清空，尺寸 1920×1080），返回解除安裝函式（清定時器、解綁全域性事件）。 */
export type MountFn = (root: HTMLElement, ctx: AppContext, params: any) => (() => void) | void;

const SCREENS: Record<ScreenName, MountFn> = {
  home: mountHome,
  setup: mountSetup,
  charselect: mountCharSelect,
  lists: mountLists,
  result: mountResult,
  battle: mountBattle,
};

export const STAGE_W = 1920;
export const STAGE_H = 1080;

export function startApp(host: HTMLElement): AppContext {
  host.innerHTML = '';
  const viewport = document.createElement('div');
  viewport.id = 'viewport';
  const stage = document.createElement('div');
  stage.id = 'stage';
  viewport.appendChild(stage);
  host.appendChild(viewport);

  const fit = () => {
    const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  };
  window.addEventListener('resize', fit);
  fit();

  // 防誤觸：長按選單、雙指縮放、拖拽圖片、選中文字（輸入框除外）
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault() as any);
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener(
    'touchmove',
    (e) => {
      if ((e as TouchEvent).touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );

  let settings = loadSettings();
  const audio = createAudio();
  audio.setMuted(settings.muted);
  audio.setBgmEnabled(settings.bgm);
  // 第一次點選時解鎖音訊
  const unlock = () => audio.unlock();
  document.addEventListener('pointerdown', unlock, { capture: true });

  let unmount: (() => void) | void = undefined;
  let current: ScreenName = 'home';

  const ctx: AppContext = {
    go(screen, params) {
      try {
        if (unmount) unmount();
      } catch (err) {
        console.error('解除安裝介面出錯', err);
      }
      unmount = undefined;
      current = screen;
      stage.innerHTML = '';
      stage.className = `screen-${screen}`;
      const root = document.createElement('div');
      root.className = `screen screen-${screen}`;
      stage.appendChild(root);
      unmount = SCREENS[screen](root, ctx, params);
    },
    audio,
    get settings() {
      return settings;
    },
    updateSettings(patch) {
      settings = { ...settings, ...patch };
      saveSettings(settings);
      if (patch.muted !== undefined) audio.setMuted(settings.muted);
      if (patch.bgm !== undefined) audio.setBgmEnabled(settings.bgm);
    },
    toggleFullscreen() {
      const d = document as any;
      const el = document.documentElement as any;
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      } else {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) req.call(el);
      }
    },
    isFullscreen() {
      const d = document as any;
      return !!(d.fullscreenElement || d.webkitFullscreenElement);
    },
  };

  // 開發除錯：地址後面加 #battle / #setup / #lists / #result 直接進對應介面（不帶引數，介面自己用演示資料）
  const start = location.hash.slice(1).split('?')[0] as ScreenName;
  ctx.go(SCREENS[start] ? start : 'home');

  // 雲端詞表同步：別台裝置新增的詞表拉下來後，開局設定畫面要重畫才看得到
  startCloudSync();
  onRemoteData(() => {
    if (current === 'setup') ctx.go('setup');
  });
  return ctx;
}
