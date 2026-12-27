// 引き寄せられる絵と、その画像の細かさ
import { FRESCO_WIDTH } from './dims';
import type { Uv } from './patches';

const CEILING_TEXTURE = { width: 3532, height: 8000 };

// 天井の場面だけを撮った高解像度の画像。x, y, width, height は ceiling.webp の中での位置（px）。
// scale は ceiling.webp に対する実質の細かさ。アダムは元画像に拡大処理の格子模様があるので、画素数より低く見積もる。
// 圧縮やぼけのある画像も、同じように低くしてある。
export type CloseUp = { file: string; x: number; y: number; width: number; height: number; scale: number };
export const CLOSE_UPS: CloseUp[] = [
  // 中央の場面（入口側から順）
  { file: 'ceilingNoah', x: 1462, y: 1302, width: 518, height: 351, scale: 1.6 },
  { file: 'ceilingDeluge', x: 1106, y: 1690, width: 1316, height: 790, scale: 3.4 },
  { file: 'ceilingSacrifice', x: 1455, y: 2482, width: 605, height: 403, scale: 1.07 },
  { file: 'ceilingFall', x: 1205, y: 2985, width: 1110, height: 580, scale: 3 },
  { file: 'ceilingEve', x: 1498, y: 3712, width: 562, height: 383, scale: 1.18 },
  { file: 'ceilingAdam', x: 1254, y: 4262, width: 1043, height: 499, scale: 4 },
  { file: 'ceilingWaters', x: 1555, y: 4940, width: 458, height: 265, scale: 1.8 },
  { file: 'ceilingSun', x: 1215, y: 5438, width: 1175, height: 582, scale: 3 },
  { file: 'ceilingLight', x: 1528, y: 6093, width: 594, height: 404, scale: 2.2 },
  // 巫女と預言者（南側、北側、両端の順）
  { file: 'ceilingJeremiah', x: 420, y: 5995, width: 869, height: 1047, scale: 1.6 },
  { file: 'ceilingPersian', x: 420, y: 4780, width: 888, height: 896, scale: 2.2 },
  { file: 'ceilingEzekiel', x: 420, y: 3511, width: 833, height: 839, scale: 2.4 },
  { file: 'ceilingErythraean', x: 420, y: 2255, width: 872, height: 753, scale: 2.2 },
  { file: 'ceilingJoel', x: 488, y: 1007, width: 734, height: 690, scale: 2.2 },
  { file: 'ceilingLibyan', x: 2230, y: 5930, width: 895, height: 1197, scale: 2.9 },
  { file: 'ceilingDaniel', x: 2292, y: 4809, width: 833, height: 861, scale: 2.2 },
  { file: 'ceilingCumaean', x: 2344, y: 3538, width: 781, height: 725, scale: 1.2 },
  { file: 'ceilingIsaiah', x: 2217, y: 2138, width: 908, height: 858, scale: 2.2 },
  { file: 'ceilingDelphic', x: 2180, y: 677, width: 813, height: 1153, scale: 2.9 },
  { file: 'ceilingJonah', x: 1393, y: 6754, width: 831, height: 1225, scale: 2.2 },
  { file: 'ceilingZechariah', x: 1471, y: 123, width: 463, height: 818, scale: 2.2 }
];

export type UvRect = [left: number, bottom: number, width: number, height: number];

export const closeUpUv = ({ x, y, width, height }: CloseUp): UvRect => [
  x / CEILING_TEXTURE.width,
  1 - (y + height) / CEILING_TEXTURE.height,
  width / CEILING_TEXTURE.width,
  height / CEILING_TEXTURE.height
];

// 切り出した絵の UV（u, v の順に並べたもの）に重なる場面を、重なりの大きい順に返す
export const overlappingCloseUps = (uv: number[]) => {
  const us = uv.filter((_, i) => i % 2 === 0);
  const vs = uv.filter((_, i) => i % 2 === 1);
  const [minU, maxU, minV, maxV] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  return CLOSE_UPS.map((item) => {
    const [left, bottom, width, height] = closeUpUv(item);
    const across = Math.min(maxU, left + width) - Math.max(minU, left);
    const along = Math.min(maxV, bottom + height) - Math.max(minV, bottom);
    return { item, area: Math.max(0, across) * Math.max(0, along) };
  })
    .filter(({ area }) => area > 0)
    .sort((a, b) => b.area - a.area)
    .map(({ item }) => item);
};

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
