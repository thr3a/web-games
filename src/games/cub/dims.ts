// 単位はメートル。+X が前、+Y が上、+Z が車体の右側。
export const WHEEL_RADIUS = 0.28;
export const REAR_AXLE = { x: -0.605, y: WHEEL_RADIUS };
export const FRONT_AXLE = { x: 0.605, y: WHEEL_RADIUS };

// サイドカバーの輪郭（真横から見た x, y）。角を丸めた豆形にする。
export const COVER_OUTLINE: [number, number][] = [
  [-0.388, 0.468],
  [-0.35, 0.516],
  [-0.245, 0.503],
  [-0.152, 0.45],
  [-0.132, 0.4],
  [-0.168, 0.345],
  [-0.25, 0.331],
  [-0.325, 0.345],
  [-0.367, 0.405]
];
export const COVER_Z = 0.121;
export const RABBIT_CENTER = { x: -0.252, y: 0.42 };
// うさぎの設計単位 1 を何メートルにするか
export const RABBIT_SCALE = 0.081;

// ハンドルまわり
export const NACELLE = { x: 0.285, y: 0.955 };
export const HEADLIGHT = { x: 0.368, y: 0.952, radius: 0.076 };
