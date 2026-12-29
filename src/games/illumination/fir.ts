import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import type { Blink } from './bulbs';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { PARTY } from './palette';
import type { Random } from './random';
import { mix, TAU } from './shapes';
import { ACT, type Act } from './show';
import { bulb, groundAt, type World } from './world';

export type FirLook = {
  height: number;
  radius: number;
  /** 一番下の枝の高さ */
  bottom: number;
  /** 枝の段の間隔。下の段と、頂の段 */
  gaps: readonly [number, number];
  /** 裾を広げた大きな段の数 */
  layers: number;
  /** 葉の房の大きさ */
  spray: number;
  /** 房1つあたりの、小さな白熱色と大きな色付きの電球の数 */
  lamps: readonly [number, number];
  /** 電球の大きさ。白熱色と色付き */
  sizes: readonly [number, number];
  /** 木全体で周りを照らす強さ */
  power: number;
  /** 小さな電球の色 */
  warm?: Rgb;
  act?: Act;
};

const NEEDLE = rgb(0x1d5a38);
const NEEDLE_LIGHT = rgb(0x35794a);
const BARK = rgb(0x4b382b);
const BARK_FINISH: Finish = { pattern: PATTERN.bark, gloss: 0, metal: 0 };
const WARM_WHITE = rgb(0xffc98a);
const UP = new Vector3(0, 1, 0);

/** ツリーの瞬き。小さな電球の一部だけが、ゆっくり明滅する */
const twinkle = (random: Random): Blink | undefined =>
  random.chance(0.3) ? [random.range(0, TAU), TAU / random.range(2.5, 6), random.range(0.5, 0.85)] : undefined;

/** 葉の房。芯から左右へ、先の細い小枝を羽のように出す */
const addSpray = (world: World, random: Random, at: Vector3, heading: Vector3, size: number, inner: number) => {
  const side = new Vector3().crossVectors(heading, UP).normalize();
  const finish: Finish = { pattern: PATTERN.fir, gloss: inner, metal: 0 };
  const color = mix(NEEDLE, NEEDLE_LIGHT, random.next());
  const twig = (from: Vector3, direction: Vector3, length: number) => {
    const to = from.clone().addScaledVector(direction, length);
    // 小枝の先は、重みで少し下がる
    to.y -= length * 0.16;
    world.mesh.tube([from, to], [size * 0.15, size * 0.03], 3, color, finish);
  };
  twig(at, heading, size * 1.1);
  for (const t of [0.05, 0.4, 0.72]) {
    for (const turn of [-1, 1]) {
      const direction = heading
        .clone()
        .multiplyScalar(0.72)
        .addScaledVector(side, turn * random.range(0.6, 0.85));
      direction.y += random.range(-0.08, 0.16);
      twig(at.clone().addScaledVector(heading, size * t), direction.normalize(), size * (0.85 - t * 0.5));
    }
  }
};

/** 枝が段々に張り出した、本物のモミの木 */
export const addFir = (world: World, random: Random, x: number, z: number, look: FirLook) => {
  const { height, radius, bottom, gaps, spray, lamps, sizes, act } = look;
  const { mesh } = world;
  const base = groundAt(world, x, z);
  const crown = height - bottom;
  /** 高さの割合ごとの、枝先までの距離 */
  const reach = (t: number) => {
    // 何段かごとに裾を大きく張り出させ、段々の輪郭にする
    const skirt = (((1 - (1 - t) ** 1.25) * look.layers) % 1) * 0.26;
    return radius * (1 - t) ** 0.88 * (1.06 - skirt) + spray * 0.15;
  };

  mesh.tube(
    [new Vector3(x, base, z), new Vector3(x, base + height * 0.5, z), new Vector3(x, base + height, z)],
    [radius * 0.075, radius * 0.05, 0.03],
    14,
    BARK,
    BARK_FINISH
  );
  // 枝の奥は、暗い葉の芯で埋めて向こう側を透けさせない
  mesh.lathe(
    [x, base + bottom, z],
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return [i === 0 || i === 12 ? 0 : radius * (1 - t) ** 0.88 * 0.5, t * crown + (i === 0 ? 0.4 : 0)] as const;
    }),
    24,
    NEEDLE,
    { pattern: PATTERN.fir, gloss: 0.08, metal: 0 }
  );

  const spots: { at: Vector3; isBig: boolean }[] = [];
  let y = 0;
  for (let tier = 0; y < crown - spray * 0.3; tier++) {
    const t = y / crown;
    const long = reach(t);
    const count = Math.max(5, Math.round((TAU * long) / (spray * 1.15)));
    const lift = 0.06 + t * 0.75;
    for (let i = 0; i < count; i++) {
      const angle = ((i + (tier % 2) * 0.5) / count) * TAU + random.range(-0.5, 0.5) / count;
      // 長い枝と短い枝を混ぜ、輪郭をぎざぎざにする
      const length = long * random.range(0.86, 1.06);
      const out = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      // 高さもばらし、真横から見ても段のすき間がそろわないようにする
      const root = y + random.range(-0.55, 0.55) * gaps[0] * (1 - t * 0.5);
      /** 枝は中ほどまで垂れ、先でまた少し持ち上がる */
      const along = (s: number) =>
        new Vector3(x, base + bottom + root, z)
          .addScaledVector(out, length * s)
          .add(new Vector3(0, length * (lift * s - 0.3 * s + 0.14 * s * s), 0));
      const from = Math.min(0.55, 1 - (spray * 2.2) / length);
      const start = Math.max(0.1, from);
      mesh.tube([along(start * 0.8), along(0.96)], [radius * 0.012, radius * 0.004], 4, BARK, BARK_FINISH);
      const steps = Math.max(1, Math.round((length * (1 - start)) / (spray * 0.75)));
      for (let k = 0; k <= steps; k++) {
        const s = start + ((1 - start) * k) / steps - (spray * 0.5) / Math.max(length, spray);
        const at = along(Math.max(0.05, s));
        const heading = along(Math.min(1.1, s + 0.12))
          .sub(at)
          .normalize();
        const share = (k + 1) / (steps + 1);
        const size = spray * random.range(0.85, 1.15) * (1 - t * 0.25);
        addSpray(world, random, at, heading, size, 0.35 + 0.65 * share);
        const side = new Vector3().crossVectors(heading, UP).normalize();
        const place = (isBig: boolean) => {
          const spot = at
            .clone()
            .addScaledVector(heading, size * random.range(0.1, 1.15))
            .addScaledVector(side, size * random.range(-0.6, 0.6));
          spot.y += random.range(-0.3, 0.22) * size;
          spots.push({ at: spot, isBig });
        };
        for (let n = 0; n < lamps[0]; n++) place(false);
        for (let n = 0; n < lamps[1]; n++) place(true);
      }
    }
    y += (gaps[0] + (gaps[1] - gaps[0]) * t) * random.range(0.9, 1.1);
  }
  const power = look.power / spots.length;
  for (const { at, isBig } of spots) {
    const color: Rgb = isBig ? random.pick(PARTY) : (look.warm ?? WARM_WHITE);
    const size = sizes[isBig ? 1 : 0] * random.range(0.85, 1.15);
    const strength = isBig ? 2.1 : random.range(1.5, 2.6);
    bulb(world, at.x, at.y, at.z, size, color, strength, power, isBig ? undefined : twinkle(random), act);
  }
};

/** 八芒星の光条の向き。広場の東西と南北のどちらからも八芒星に見えるよう、2面を直角に組む */
const STAR_SPIKES: readonly { heading: Vector3; reach: number }[] = [
  ...[-1, 1].flatMap((side) => [
    { heading: new Vector3(0, side, 0), reach: 1 },
    { heading: new Vector3(side, 0, 0), reach: 1 },
    { heading: new Vector3(0, 0, side), reach: 1 }
  ]),
  // 斜めの光条は短くして、上下左右の長いとげを際立たせる
  ...[-1, 1].flatMap((side) =>
    [-1, 1].flatMap((rise) => [
      { heading: new Vector3(side, rise, 0).normalize(), reach: 0.66 },
      { heading: new Vector3(0, rise, side).normalize(), reach: 0.66 }
    ])
  )
];

/** 頂に載せる、鋭いとげが四方八方に突き出した光の八芒星 */
export const addStar = (world: World, x: number, y: number, z: number, radius: number, act: Act = ACT.none) => {
  const color = rgb(0xffcf7a);
  // 小さな星でもとげの先が丸くつぶれないよう、電球も小さくする
  const size = Math.min(0.085, radius * 0.05);
  const gap = size * 1.9;
  const spots: { at: Vector3; t: number }[] = [];
  for (const { heading, reach } of STAR_SPIKES) {
    const length = radius * reach;
    const side = new Vector3(heading.z, 0, -heading.x);
    if (side.lengthSq() === 0) side.set(1, 0, 0);
    side.normalize();
    const front = new Vector3().crossVectors(heading, side);
    const steps = Math.round(length / gap);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      // 根元から先へ、まっすぐ細くなる円錐の表面に電球を並べる
      const width = radius * 0.17 * reach * (1 - t);
      const count = Math.max(1, Math.round((TAU * width) / gap));
      for (let k = 0; k < count; k++) {
        const angle = ((k + (i % 2) * 0.5) / count) * TAU;
        const at = new Vector3(x, y, z)
          .addScaledVector(heading, length * t)
          .addScaledVector(side, Math.cos(angle) * width)
          .addScaledVector(front, Math.sin(angle) * width);
        spots.push({ at, t });
      }
    }
  }
  const power = (radius * 6.4) / spots.length;
  for (const { at, t } of spots) {
    bulb(world, at.x, at.y, at.z, size * (1 - t * 0.5), color, 1.5 + t * 1.3, power, undefined, act);
  }
  bulb(world, x, y, z, radius * 0.3, color, 1.6, 0, undefined, act);
};

/** 根元を囲む、低い石の花壇 */
export const addPlanter = (world: World, x: number, z: number, radius: number, height: number) => {
  const base = groundAt(world, x, z);
  const stone: Finish = { pattern: PATTERN.plain, gloss: 0.35, metal: 0 };
  world.mesh.lathe(
    [x, base, z],
    [
      [radius, 0],
      [radius, height * 0.85],
      [radius - 0.06, height],
      [radius - 0.5, height],
      [radius - 0.55, height * 0.7],
      [0, height * 0.75]
    ],
    Math.max(24, Math.round(radius * 6)),
    rgb(0x7d7872),
    stone
  );
  if (radius < 3) block(world.grid, x - radius * 0.7, z - radius * 0.7, x + radius * 0.7, z + radius * 0.7);
};
