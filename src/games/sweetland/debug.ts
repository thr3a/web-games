import { PARAM_KEYS, type ParamKey, type Params, paramDef } from './params';

type DebugHandlers = {
  // 即時反映できる値が変わった
  onLiveChange: () => void;
  // 盤面を作り直さないと反映されない値が変わった
  onRebuildChange: () => void;
  onReset: () => void;
  onDefaults: () => void;
};

// ?debug のときだけ lil-gui を読み込む。戻り値は破棄用の関数。
export const createDebugGui = async (params: Params, handlers: DebugHandlers) => {
  const { default: GUI } = await import('lil-gui');
  const gui = new GUI({ title: 'スウィートランド デバッグ' });
  gui.domElement.style.zIndex = '20';
  // 上の HUD と重ならないように下げる
  gui.domElement.style.top = '160px';
  gui.close();

  const actions = {
    reset: handlers.onReset,
    defaults: handlers.onDefaults
  };
  gui.add(actions, 'reset').name('盤面リセット');
  gui.add(actions, 'defaults').name('パラメーターを初期値に戻す');

  const folders = new Map<string, ReturnType<typeof gui.addFolder>>();
  const folderOf = (name: string) => {
    const existing = folders.get(name);
    if (existing) return existing;
    const folder = gui.addFolder(name);
    folder.close();
    folders.set(name, folder);
    return folder;
  };

  const controllers = PARAM_KEYS.map((key: ParamKey) => {
    const def = paramDef(key);
    const label = def.rebuild ? `${def.label} ※リセット` : def.label;
    const controller = folderOf(def.folder).add(params, key, def.min, def.max, def.step).name(label);
    if (def.rebuild) controller.onFinishChange(handlers.onRebuildChange);
    else controller.onChange(handlers.onLiveChange);
    return controller;
  });

  return {
    refresh: () => {
      for (const controller of controllers) controller.updateDisplay();
    },
    destroy: () => gui.destroy()
  };
};
