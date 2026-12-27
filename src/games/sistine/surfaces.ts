// 材質と光の定義。描画とベイクで同じ値を使う。
import type { Vec3 } from './dims';

export type Surface = {
  // public/sistine/ にある画像。無ければ color だけで塗る。
  texture?: string;
  // 画像に掛ける色（linear）
  color?: Vec3;
  // UV に掛ける倍率（m 単位の UV を画像 1 枚分に直す）
  repeat?: [number, number];
  roughness: number;
  metalness?: number;
  // 映り込みの強さ
  reflection?: number;
};

const FRESCO: Omit<Surface, 'texture'> = { roughness: 0.78, reflection: 0.35 };

export const SURFACES: Record<string, Surface> = {
  ceiling: { texture: 'ceiling', ...FRESCO },
  judgment: { texture: 'judgment', ...FRESCO },
  mosesEgypt: { texture: 'mosesEgypt', ...FRESCO },
  mosesTrials: { texture: 'mosesTrials', ...FRESCO },
  redSea: { texture: 'redSea', ...FRESCO },
  goldenCalf: { texture: 'goldenCalf', ...FRESCO },
  korah: { texture: 'korah', ...FRESCO },
  mosesDeath: { texture: 'mosesDeath', ...FRESCO },
  baptism: { texture: 'baptism', ...FRESCO },
  temptations: { texture: 'temptations', ...FRESCO },
  apostles: { texture: 'apostles', ...FRESCO },
  sermon: { texture: 'sermon', ...FRESCO },
  keys: { texture: 'keys', ...FRESCO },
  supper: { texture: 'supper', ...FRESCO },
  resurrection: { texture: 'resurrection', ...FRESCO },
  mosesBody: { texture: 'mosesBody', ...FRESCO },
  popes: { texture: 'popes', ...FRESCO },
  drapeGold: { texture: 'drapeGold', roughness: 0.72, reflection: 0.5 },
  drapeSilver: { texture: 'drapeSilver', roughness: 0.72, reflection: 0.5 },
  grotesque: { texture: 'grotesque', roughness: 0.62, reflection: 0.6 },
  cornice: { texture: 'cornice', repeat: [1 / 2.4, 1], roughness: 0.6, reflection: 0.6 },
  corniceGold: { texture: 'corniceGold', repeat: [1 / 2.4, 1], roughness: 0.5, reflection: 0.8 },
  altarPanel: { texture: 'altarPanel', roughness: 0.6, reflection: 0.6 },
  plaster: { texture: 'plaster', repeat: [1 / 2.4, 1 / 2.4], roughness: 0.85, reflection: 0.3 },
  blind: { texture: 'plaster', color: [0.32, 0.31, 0.3], repeat: [1 / 2.4, 1 / 2.4], roughness: 0.85, reflection: 0.3 },
  stucco: { texture: 'stucco', roughness: 0.8, reflection: 0.3 },
  marble: { texture: 'marble', repeat: [1 / 3, 1 / 3], roughness: 0.34 },
  relief: { texture: 'relief', roughness: 0.4 },
  porphyry: { texture: 'porphyry', roughness: 0.22 },
  // 床の映り込みは reflection.ts で描くので、環境マップは使わない
  floor: { texture: 'floor', roughness: 0.3, reflection: 0 },
  wood: { texture: 'wood', roughness: 0.42 },
  door: { texture: 'door', roughness: 0.46 },
  gilt: { color: [0.83, 0.56, 0.24], roughness: 0.32, metalness: 0.85 },
  linen: { color: [0.8, 0.78, 0.73], roughness: 0.9, reflection: 0.4 },
  wax: { color: [0.82, 0.74, 0.56], roughness: 0.5 },
  glass: { texture: 'glass', repeat: [1 / 1.2, 1 / 1.2], roughness: 0.3 }
};

const normalize = ([x, y, z]: Vec3): Vec3 => {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
};

export const LIGHT = {
  // 太陽のある向き。南の窓から差し、床の北寄りに日だまりを作る。
  sunDirection: normalize([-1, 1.3, 0.36]),
  // 日なたの放射照度（光に垂直な面）と、窓ガラスの放射輝度
  sun: [17, 14.6, 11.2] satisfies Vec3,
  window: [6.4, 7.2, 8.2] satisfies Vec3
};
