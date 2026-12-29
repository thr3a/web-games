import { CatmullRomCurve3, Vector3 } from 'three';
import { type Rgb, rgb } from '../boxes';
import { GOLD, PALE_GOLD, SNOW, WARM } from '../palette';
import { curve, mix, onSphere, TAU } from '../shapes';
import { bulb, type World, wash } from '../world';
import type { Exhibit } from './exhibit';

const JADE: Rgb = [0.03, 0.95, 0.5];
const DEEP: Rgb = [0.005, 0.1, 0.3];
const FLAME = rgb(0xff4a1c);
const UP = new Vector3(0, 1, 0);

/** 頭から尾まで。開始地点の人に顔を向け、背後へとぐろを巻きながら昇る */
const SPINE = new CatmullRomCurve3(
  [
    [0, 13, 24],
    [-3, 16, 14],
    [-14, 15, 6],
    [-27, 11, -6],
    [-25, 13, -26],
    [-6, 19, -36],
    [17, 22, -32],
    [28, 22, -12],
    [20, 25, 8],
    [0, 30, 10],
    [-19, 34, -4],
    [-17, 38, -24],
    [3, 42, -30],
    [17, 46, -16],
    [10, 51, -2]
  ].map(([x, y, z]) => new Vector3(x, y, z))
);
const LENGTH = SPINE.getLength();
/** 胴の太さ */
const BODY = [
  [0, 1.9],
  [0.04, 2.1],
  [0.2, 2.9],
  [0.55, 2.5],
  [0.85, 1.2],
  [1, 0.15]
] as const;

const frameAt = (t: number) => {
  const center = SPINE.getPointAt(Math.min(1, Math.max(0, t)));
  const back = SPINE.getTangentAt(Math.min(1, Math.max(0, t)));
  const side = new Vector3().crossVectors(back, UP).normalize();
  const up = new Vector3().crossVectors(side, back).normalize();
  return { center, back, side, up };
};

const addBody = (world: World) => {
  const { random, glow } = world;
  for (let along = 0; along < LENGTH - 1; along += 1.2) {
    const t = along / LENGTH;
    // 裏側の電球が透けないよう、暗い芯を通す
    glow.stick(
      SPINE.getPointAt(t),
      SPINE.getPointAt(Math.min(1, t + 1.6 / LENGTH)),
      curve(BODY, t) * 1.28,
      [0.004, 0.035, 0.035]
    );
  }
  const rings = Math.round(LENGTH / 0.42);
  for (let ring = 0; ring < rings; ring++) {
    const t = ring / rings;
    const radius = curve(BODY, t);
    const { center, back, side, up } = frameAt(t);
    const count = Math.max(6, Math.round((radius * TAU) / 0.3));
    for (let i = 0; i < count; i++) {
      // 1段ごとに半分ずらして、うろこの重なりに見せる
      const angle = ((i + (ring % 2) / 2) / count) * TAU;
      const isBelly = Math.sin(angle) < -0.62;
      const scale = 0.5 + 0.5 * Math.cos(ring * 0.9 + Math.cos(angle * 6) * 1.6);
      const color = isBelly ? GOLD : mix(DEEP, random.chance(0.12) ? SNOW : JADE, scale ** 2);
      const point = center
        .clone()
        .addScaledVector(side, Math.cos(angle) * radius)
        .addScaledVector(up, Math.sin(angle) * radius);
      bulb(world, point.x, point.y, point.z, 0.15, color, isBelly ? 0.7 : 1.05, 0.009);
    }
    // 背びれは炎のように後ろへ流す
    const flare = radius * (0.55 + 0.45 * Math.abs(Math.sin(ring * 0.55)));
    for (let k = 0; k < 7; k++) {
      const out = k / 6;
      const point = center
        .clone()
        .addScaledVector(up, radius + out * flare)
        .addScaledVector(back, out * 1.4);
      bulb(world, point.x, point.y, point.z, 0.16, mix(FLAME, GOLD, out), 1.4, 0.004);
    }
  }
};

/** 頭の向きに合わせた座標で置く。forward は鼻先の方向 */
const addHead = (world: World) => {
  const { random, glow } = world;
  const { center } = frameAt(0);
  // 見上げる人と目が合うよう、少しうつむかせる
  const forward = new Vector3(0, -0.28, 1).normalize();
  const side = new Vector3(1, 0, 0);
  const up = new Vector3().crossVectors(forward, side).normalize();
  const at = (f: number, u: number, s: number) =>
    center.clone().addScaledVector(forward, f).addScaledVector(up, u).addScaledVector(side, s);
  const lump = (
    [f, u, s]: readonly [number, number, number],
    [rf, ru, rs]: readonly [number, number, number],
    colorAt: (ny: number) => Rgb
  ) => {
    const reach = Math.max(rf, ru, rs);
    onSphere(Math.round(reach * (ru + rs) * 62), (nx, ny, nz) => {
      const point = at(f + nx * rf, u + ny * ru, s + nz * rs);
      bulb(world, point.x, point.y, point.z, 0.11, colorAt(ny), 0.8, 0.002);
    });
    glow.stick(at(f - rf * 0.6, u, s), at(f + rf * 0.6, u, s), Math.min(ru, rs) * 1.25, [0.004, 0.04, 0.036]);
  };
  const scales = (ny: number) => (ny > 0.75 ? PALE_GOLD : JADE);
  lump([0.4, 0.3, 0], [2.4, 1.8, 2.1], scales);
  lump([3.2, 0.25, 0], [2.4, 0.95, 1.35], scales);
  lump([2.4, -1.75, 0], [2.3, 0.45, 1.1], () => GOLD);
  for (const s of [-1, 1]) {
    lump([5.1, 0.75, s * 0.7], [0.55, 0.5, 0.5], () => PALE_GOLD);
    lump([1.7, 1.55, s * 1.25], [0.75, 0.4, 0.5], () => GOLD);
    const eye = at(2.35, 1.15, s * 1.4);
    glow.add(eye.x, eye.y, eye.z, 0.62, 0.62, 0.62, [2.6, 1.5, 0.25]);
    // 牙
    for (const f of [4.6, 3.6, 2.7]) {
      for (let i = 0; i < 7; i++) {
        const point = at(f, -0.55 - i * 0.12, s * 1.05);
        bulb(world, point.x, point.y, point.z, 0.15 - i * 0.012, SNOW, 1.8, 0);
      }
    }
    // 枝分かれした角
    const horn = new CatmullRomCurve3([at(0.2, 1.8, s), at(-1.6, 3.6, s * 1.7), at(-4.4, 4.6, s * 2.1)]);
    const prong = new CatmullRomCurve3([at(-1.4, 3.5, s * 1.65), at(-1.5, 4.8, s * 2.2), at(-2.4, 5.9, s * 2.5)]);
    for (const [branch, count] of [
      [horn, 260],
      [prong, 130]
    ] as const) {
      for (let i = 0; i < count; i++) {
        const point = branch.getPoint(i / count);
        const spread = 0.24 * (1 - i / count);
        const angle = i * 2.4;
        bulb(
          world,
          point.x + Math.cos(angle) * spread,
          point.y + Math.sin(angle) * spread,
          point.z,
          0.14,
          WARM,
          1.8,
          0
        );
      }
    }
    // 長いひげ
    const whisker = new CatmullRomCurve3([
      at(4.9, 0.1, s * 1.1),
      at(5.6, 0.7, s * 3.4),
      at(3.4, -0.6, s * 5.6),
      at(1.4, 0.6, s * 8),
      at(-1.6, -0.6, s * 9.6)
    ]);
    for (let i = 0; i < 230; i++) {
      const point = whisker.getPoint(i / 230);
      bulb(world, point.x, point.y, point.z, 0.15 - i * 0.0003, GOLD, 1.9, 0.001);
    }
  }
  // たてがみ
  for (let i = 0; i < 190; i++) {
    const angle = random.range(-0.25, 1.25) * Math.PI;
    const long = random.range(2.2, 4.6);
    for (let k = 0; k < 15; k++) {
      const t = k / 14;
      const out = 1.8 + t * long * 0.42;
      const point = at(-0.6 - t * long, Math.sin(angle) * out + Math.sin(t * 4 + i) * 0.3, Math.cos(angle) * out);
      bulb(world, point.x, point.y, point.z, 0.13, mix(FLAME, GOLD, t), 1.15, 0.001);
    }
  }
  // 顔を隠さないよう、宝珠は斜め前に浮かべる
  return at(6, -2.4, 8.5);
};

/** 胴の周りに漂う、渦を巻いた瑞雲 */
const addCloud = (world: World, x: number, y: number, z: number, size: number) => {
  for (const [dx, dy, radius, turn] of [
    [0, 0, 1, 1],
    [1.5, -0.25, 0.75, -1],
    [-1.45, -0.3, 0.7, 1],
    [0.6, 0.75, 0.6, -1]
  ]) {
    const count = Math.round(170 * radius * Math.sqrt(size));
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const angle = t * TAU * 2.2 * turn;
      const out = radius * size * (1 - t * 0.9);
      const px = x + dx * size + Math.cos(angle) * out;
      bulb(world, px, y + dy * size + Math.sin(angle) * out * 0.75, z, 0.15, t < 0.45 ? WARM : GOLD, 0.8, 0.006);
    }
  }
};

export const dragon: Exhibit = {
  id: 'dragon',
  name: '天へ昇る龍',
  summary: `全長${Math.round(LENGTH)}mの翡翠色の龍が、宝珠を追ってとぐろを巻く`,
  floor: 'plaza',
  start: { x: 0, z: 58, yaw: -Math.PI / 2 },
  overview: { y: 25, distance: 72, eye: 22 },
  build: (world) => {
    const { random } = world;
    addBody(world);
    const pearl = addHead(world);
    world.glow.add(pearl.x, pearl.y, pearl.z, 1.3, 1.3, 1.3, [0.9, 0.7, 0.4]);
    onSphere(1500, (nx, ny, nz) => {
      bulb(world, pearl.x + nx * 1.3, pearl.y + ny * 1.3, pearl.z + nz * 1.3, 0.12, WARM, 0.8, 0.004);
    });
    for (let i = 0; i < 420; i++) {
      const angle = random.range(0, TAU);
      const out = 1.5 + random.next() ** 2 * 2.2;
      const y = pearl.y + Math.sin(angle) * out + out * 0.4;
      bulb(world, pearl.x + Math.cos(angle) * out, y, pearl.z + random.range(-0.6, 0.6), 0.1, GOLD, 1.5, 0);
    }
    for (let i = 0; i < 34; i++) {
      const angle = i * 2.4;
      const out = random.range(16, 44);
      addCloud(world, Math.cos(angle) * out, 5 + random.next() * 40, -8 + Math.sin(angle) * out, random.range(1.4, 3));
    }
    wash(world, 0, -8, 40, JADE, 0.12);
    wash(world, pearl.x, pearl.z, 12, GOLD, 0.3);
  }
};
