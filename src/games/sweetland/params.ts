// デバッグパラメーターの定義。長さは cm、時間は秒、角度は度。
// rebuild が true の値は、変えたら盤面を作り直さないと反映されない（形・個数など）。

type ParamDef = {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  folder: string;
  rebuild?: boolean;
};

const DEFS = {
  // 物理全体
  gravity: { value: 981, min: 200, max: 2000, step: 1, label: '重力 (cm/s²)', folder: '物理' },
  substeps: { value: 1, min: 1, max: 4, step: 1, label: '1フレームの分割数', folder: '物理' },
  solverIterations: { value: 4, min: 1, max: 12, step: 1, label: 'ソルバー反復回数', folder: '物理' },
  lengthUnit: {
    value: 1,
    min: 1,
    max: 100,
    step: 1,
    label: '長さの単位（大きいほど重い）',
    folder: '物理',
    rebuild: true
  },

  // 飴
  candyRadius: { value: 1.3, min: 0.8, max: 2.2, step: 0.05, label: '飴玉の半径', folder: '飴', rebuild: true },
  earLength: { value: 1.3, min: 0.4, max: 2.5, step: 0.05, label: '耳の長さ', folder: '飴', rebuild: true },
  earWidth: { value: 1.8, min: 0.6, max: 3, step: 0.05, label: '耳の幅', folder: '飴', rebuild: true },
  candyDensity: { value: 1.2, min: 0.2, max: 4, step: 0.05, label: '密度', folder: '飴', rebuild: true },
  candyFriction: { value: 0.45, min: 0, max: 1.5, step: 0.01, label: '摩擦', folder: '飴' },
  candyRestitution: { value: 0.1, min: 0, max: 0.9, step: 0.01, label: '反発', folder: '飴' },
  candyLinearDamping: { value: 0.1, min: 0, max: 3, step: 0.01, label: '移動の減衰', folder: '飴' },
  candyAngularDamping: { value: 0.8, min: 0, max: 5, step: 0.01, label: '回転の減衰', folder: '飴' },

  // 初期盤面
  poolCount: { value: 260, min: 0, max: 600, step: 1, label: 'プールの個数', folder: '初期盤面', rebuild: true },
  upperCount: { value: 20, min: 0, max: 60, step: 1, label: '上段の個数', folder: '初期盤面', rebuild: true },
  lowerCount: { value: 50, min: 0, max: 100, step: 1, label: '下段の個数', folder: '初期盤面', rebuild: true },
  poolClumps: { value: 4, min: 0, max: 12, step: 1, label: '溜まりの数', folder: '初期盤面', rebuild: true },
  clumpRatio: { value: 0.65, min: 0, max: 1, step: 0.01, label: '溜まりに入る割合', folder: '初期盤面', rebuild: true },
  clumpRadius: { value: 6, min: 2, max: 20, step: 0.5, label: '溜まりの広さ', folder: '初期盤面', rebuild: true },

  // 回転プール
  poolSpeed: { value: 14, min: -60, max: 60, step: 0.5, label: '回転速度 (度/秒)', folder: 'プール' },
  guideCount: { value: 2, min: 0, max: 2, step: 1, label: '寄せ板の枚数', folder: 'プール', rebuild: true },
  poolFriction: { value: 0.7, min: 0, max: 1.5, step: 0.01, label: '床の摩擦', folder: 'プール' },

  // 棚
  pusherPeriod: { value: 4, min: 1, max: 12, step: 0.1, label: '上段の往復周期 (秒)', folder: '棚' },
  pusherStroke: { value: 8, min: 0, max: 16, step: 0.5, label: '上段の振れ幅', folder: '棚' },
  shelfFriction: { value: 0.35, min: 0, max: 1.5, step: 0.01, label: '棚の摩擦', folder: '棚' },

  // 獲得口
  apronFriction: { value: 0.05, min: 0, max: 1, step: 0.01, label: '受け皿とふたの摩擦', folder: '獲得口' },
  openSec: { value: 60, min: 5, max: 300, step: 1, label: '開いている秒数', folder: '獲得口' },

  // ショベルの軌道
  armPivotRadius: {
    value: -38,
    min: -80,
    max: 18,
    step: 0.5,
    label: 'アーム軸の位置（柱中心から）',
    folder: 'ショベル'
  },
  armPivotHeight: { value: 29, min: 0, max: 80, step: 0.5, label: 'アーム軸の高さ', folder: 'ショベル' },
  armLength: { value: 75, min: 20, max: 120, step: 0.5, label: 'アームの長さ', folder: 'ショベル' },
  bodyLength: { value: 20, min: 10, max: 60, step: 0.5, label: 'スティックの長さ', folder: 'ショベル' },
  armAngleWait: { value: 30, min: 0, max: 80, step: 0.5, label: '待機時のアーム角', folder: 'ショベル' },
  armAngleLift: { value: 15, min: -10, max: 60, step: 0.5, label: '真上に上がった後のアーム角', folder: 'ショベル' },
  bottomHeight: { value: 0.8, min: -2, max: 15, step: 0.1, label: '降りる深さ（床からの高さ）', folder: 'ショベル' },
  yawWait: { value: 0, min: -30, max: 30, step: 0.5, label: '待機時の旋回角', folder: 'ショベル' },
  yawBottom: { value: 50, min: 0, max: 80, step: 0.5, label: 'プールでの旋回角', folder: 'ショベル' },
  dustpanYaw: { value: -90, min: -90, max: 90, step: 1, label: 'ちりとりの向き（棚に対して）', folder: 'ショベル' },
  descendSec: { value: 3, min: 0.2, max: 4, step: 0.05, label: '降りる秒数', folder: 'ショベル' },
  dwellSec: { value: 1.2, min: 0, max: 6, step: 0.05, label: 'プールで止まる秒数', folder: 'ショベル' },
  riseSec: { value: 2, min: 0.2, max: 4, step: 0.05, label: '上がる秒数', folder: 'ショベル' },
  returnSec: { value: 2, min: 0.2, max: 4, step: 0.05, label: '戻る秒数', folder: 'ショベル' },
  dropTilt: { value: 80, min: 20, max: 140, step: 1, label: '投下時の傾き (度)', folder: 'ショベル' },
  dropTiltSec: { value: 0.7, min: 0.1, max: 3, step: 0.05, label: '傾ける秒数', folder: 'ショベル' },
  autoDropSec: { value: 10, min: 1, max: 60, step: 0.5, label: '自動投下までの秒数', folder: 'ショベル' },
  dustpanWidth: { value: 14, min: 6, max: 24, step: 0.5, label: 'ちりとりの幅', folder: 'ショベル', rebuild: true },
  dustpanDepth: { value: 9, min: 4, max: 16, step: 0.5, label: 'ちりとりの奥行き', folder: 'ショベル', rebuild: true },
  backHeight: { value: 6, min: 0, max: 12, step: 0.5, label: '背板の高さ', folder: 'ショベル', rebuild: true },
  shovelFriction: { value: 0.5, min: 0, max: 1.5, step: 0.01, label: 'ショベルの摩擦', folder: 'ショベル' }
} satisfies Record<string, ParamDef>;

export type ParamKey = keyof typeof DEFS;
export type Params = Record<ParamKey, number>;

// Object.keys は string[] を返すので、DEFS のキーだけを持つ配列として扱い直す
export const PARAM_KEYS = Object.keys(DEFS).filter((key): key is ParamKey => key in DEFS);

export const paramDef = (key: ParamKey): ParamDef => DEFS[key];

export const defaultParams = (): Params => {
  const entries = PARAM_KEYS.map((key) => [key, DEFS[key].value] as const);
  return Object.fromEntries(entries) as Params; // fromEntries の戻り値は Record<string, number> になるため、キーを絞った型に戻す
};

const STORAGE_KEY = 'sweetland-params';
const TOTAL_KEY = 'sweetland-total';

const clampToDef = (key: ParamKey, value: number) => {
  const def = DEFS[key];
  return Math.min(def.max, Math.max(def.min, value));
};

// 保存値が無い・壊れている・localStorage が使えない場合は初期値を返す
export const loadParams = (): Params => {
  const params = defaultParams();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return params;
  }
  if (!raw) return params;
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return params;
  }
  if (typeof saved !== 'object' || saved === null) return params;
  for (const key of PARAM_KEYS) {
    const value: unknown = Reflect.get(saved, key);
    if (typeof value === 'number' && Number.isFinite(value)) params[key] = clampToDef(key, value);
  }
  return params;
};

export const saveParams = (params: Params) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
  } catch {
    // 保存できなくても遊べるので無視する
  }
};

export const clearSavedParams = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 消せなくても初期値は反映されるので無視する
  }
};

export const loadTotal = (): number => {
  try {
    const value = Number(localStorage.getItem(TOTAL_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
};

export const saveTotal = (total: number) => {
  try {
    localStorage.setItem(TOTAL_KEY, String(total));
  } catch {
    // 保存できなくても遊べるので無視する
  }
};
