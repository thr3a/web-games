// 引き寄せられる絵と、その画像の細かさ
import { FRESCO_WIDTH } from './dims';
import type { Uv } from './patches';

const CEILING_TEXTURE = { width: 3532, height: 8000 };

// 天井の場面だけを撮った高解像度の画像。x, y, width, height は ceiling.webp の中での位置（px）。
// scale は ceiling.webp に対する実質の細かさ。アダムは元画像に拡大処理の格子模様があるので、画素数より低く見積もる。
export type CloseUp = { file: string; x: number; y: number; width: number; height: number; scale: number };
export const CLOSE_UPS: CloseUp[] = [
  { file: 'ceilingAdam', x: 1266, y: 4254, width: 1035, height: 515, scale: 4 },
  { file: 'ceilingDeluge', x: 1108, y: 1627, width: 1317, height: 946, scale: 3.4 },
  { file: 'ceilingLibyan', x: 2124, y: 5928, width: 1001, height: 1209, scale: 2.9 },
  { file: 'ceilingDelphic', x: 2024, y: 640, width: 969, height: 1184, scale: 2.9 }
];

export type UvRect = [left: number, bottom: number, width: number, height: number];

export const closeUpUv = ({ x, y, width, height }: CloseUp): UvRect => [
  x / CEILING_TEXTURE.width,
  1 - (y + height) / CEILING_TEXTURE.height,
  width / CEILING_TEXTURE.width,
  height / CEILING_TEXTURE.height
];

const isInside = ([left, bottom, width, height]: UvRect, [u, v]: Uv) =>
  u > left && u < left + width && v > bottom && v < bottom + height;

// 壁画の元画像の幅（px）。画像ファイルより小さいものは引き伸ばされているので、こちらを拡大の限界に使う。
const FRESCO_PIXELS: Record<string, number> = {
  mosesEgypt: 2048,
  mosesTrials: 3060,
  redSea: 1245,
  goldenCalf: 1295,
  korah: 2048,
  mosesDeath: 2048,
  baptism: 2048,
  temptations: 2977,
  apostles: 1650,
  sermon: 1316,
  keys: 3072,
  supper: 1780,
  resurrection: 1214,
  mosesBody: 1213
};

export const isFresco = (material: string) => material in FRESCO_PIXELS;
export const isPainting = (material: string) =>
  isFresco(material) || material === 'ceiling' || material === 'judgment' || material === 'popes';

// 絵の実寸 1m あたりの画素数。y は絵のある高さ。
export const pixelsPerMeter = (material: string, uv: Uv, y: number) => {
  if (isFresco(material)) return FRESCO_PIXELS[material] / FRESCO_WIDTH;
  if (material === 'judgment') return 290;
  if (material === 'popes') return 330;
  // 天井は床から見上げた写真なので、高い所ほど粗い。ceiling.webp は元の写真を 2 倍に引き伸ばしてある。
  const photo = 1793 / Math.max(12, y - 1);
  const closeUp = CLOSE_UPS.find((item) => isInside(closeUpUv(item), uv));
  return photo * (closeUp ? closeUp.scale * 2 : 1.24);
};
