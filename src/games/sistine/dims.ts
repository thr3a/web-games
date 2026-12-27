// システィーナ礼拝堂の寸法（1 単位 = 1m）。
// 祭壇は -z 側（実物の西）、入口は +z 側。祭壇に向かって左の -x が南、右の +x が北。

export type Vec3 = [number, number, number];

// 室内の半幅・半長と、天井の頂点の高さ
export const HALF_WIDTH = 6.7;
export const HALF_LENGTH = 20.45;
export const CROWN_Y = 20.7;

// 天井の曲面が壁から立ち上がる高さと、窓上の半円壁（ルネット）の頂点
export const SPRING_Y = 15.7;
export const LUNETTE_TOP_Y = 19.1;

export const BAY_COUNT = 6;
export const BAY = (HALF_LENGTH * 2) / BAY_COUNT;

// 隣り合うルネットの間に残る、柱の付け根の半幅
export const TOE_HALF = 0.21;
// 三角形のスパンドレルが天井の中央へ向けて食い込む位置
export const SPANDREL_TIP_X = 3.62;
// 両端の壁の手前で、天井が下り始めてから壁に着くまでの長さ
export const END_CURVE = 4.3;

// 側壁の段の高さ
export const LEVELS = {
  benchTop: 0.46,
  dadoTop: 1.05,
  drapeTop: 4.75,
  lowerCorniceTop: 5.3,
  frescoBottom: 5.42,
  frescoTop: 9.0,
  mainCorniceBottom: 9.12,
  mainCorniceTop: 9.75
} as const;

export const FRESCO_WIDTH = 5.72;

export const WINDOW = {
  halfWidth: 1.12,
  sillY: 10.55,
  archY: 14.72,
  // 壁の内面からガラスまでの奥行きと、奥でのすぼまり
  depth: 1.15,
  taper: 0.8
} as const;

// 「最後の審判」を描く範囲の下端
export const JUDGMENT_BOTTOM_Y = 4.55;

export const EYE_HEIGHT = 1.65;

export const bayCenter = (index: number) => -HALF_LENGTH + BAY * (index + 0.5);
