import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { PALE_PINK, SNOW } from './palette';
import { PLAN } from './plan';
import { pathTo, pathToFloor } from './pulse';
import { createRandom, type Random } from './random';
import { floorBulb, mix, TAU } from './shapes';
import { ACT } from './show';
import { bulb, type World } from './world';

export const VIOLET: Rgb = [0.3, 0.04, 1];
export const LILAC: Rgb = [0.62, 0.3, 1];
export const ORCHID = rgb(0xff62d8);
export const TRUNK = rgb(0x6a5546);
export const BAMBOO = rgb(0x6b5a3c);
const BARK_FINISH: Finish = { pattern: PATTERN.bark, gloss: 0, metal: 0 };
const { x: CX, z: CZ, rx: RX, rz: RZ, openings } = PLAN.wisteria;

/** 中央が高く、縁へ向かって垂れる棚の高さ。dx・dz は幹からの距離 */
export const canopy = (dx: number, dz: number) => 11 - Math.min(1, Math.hypot(dx / RX, dz / RZ)) ** 2 * 4.6;

/** 棚の上の点。t は幹から縁までの割合 */
const overhead = (angle: number, t: number, lift: number) => {
  const dx = Math.cos(angle) * RX * t;
  const dz = Math.sin(angle) * RZ * t;
  return new Vector3(CX + dx, canopy(dx, dz) + lift, CZ + dz);
};

/** 波が届くまでの道のりだけを渡す。明るさの変わり方は波の側で決める */
const pulse = (path: number) => [path, 0, 0] as const;

const addTrunk = (world: World, random: Random) => {
  const { mesh } = world;
  block(world.grid, CX - 1.6, CZ - 1.6, CX + 1.6, CZ + 1.6);
  // 何本もの幹がねじれ合う古木
  for (let strand = 0; strand < 9; strand++) {
    const phase = (strand / 9) * TAU + random.range(-0.15, 0.15);
    const twist = random.range(0.26, 0.38);
    const at = (y: number) => {
      const out = 0.62 + Math.max(0, y - 4) ** 1.5 * 0.15 + Math.max(0, 1.5 - y) ** 1.4 * 0.75;
      const angle = phase + y * twist;
      return new Vector3(CX + Math.cos(angle) * out, y, CZ + Math.sin(angle) * out);
    };
    const points = Array.from({ length: 21 }, (_, i) => at((i / 20) * 10));
    const thick = random.range(0.34, 0.5);
    mesh.tube(
      points,
      points.map((_, i) => thick * (1.15 - (i / 20) * 0.55)),
      10,
      TRUNK,
      BARK_FINISH
    );
    // 幹に巻いた電球
    for (let y = 0.3; y < 9.6; y += 0.05) {
      const point = at(y);
      const angle = y * 7 + phase;
      const r = thick * (1.15 - y * 0.055) + 0.03;
      const color = random.chance(0.3) ? SNOW : LILAC;
      const x = point.x + Math.cos(angle) * r;
      const z = point.z + Math.sin(angle) * r;
      bulb(world, x, y, z, 0.05, color, 1.7, 0.006, pulse(pathTo(x - CX, y, z - CZ)), ACT.pulse);
    }
  }
  // 棚の上に広がる枝
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * TAU + random.range(-0.08, 0.08);
    const points = Array.from({ length: 10 }, (_, k) => {
      const t = 0.05 + (k / 9) * 0.93;
      return overhead(angle + Math.sin(t * 5 + i) * 0.13, t, 0.3 + Math.sin(t * 9 + i * 2) * 0.12);
    });
    mesh.tube(
      points,
      points.map((_, k) => 0.24 * (1.1 - k / 9) + 0.03),
      7,
      TRUNK,
      BARK_FINISH
    );
    // 幹から花房へ光が渡る道筋が見えるよう、枝の下側に電球を沿わせる
    for (let k = 0; k < points.length - 1; k++) {
      const steps = Math.ceil(points[k].distanceTo(points[k + 1]) / 0.12);
      for (let step = 0; step < steps; step++) {
        const along = step / steps;
        const { x, y, z } = points[k].clone().lerp(points[k + 1], along);
        const under = y - 0.24 * (1.1 - (k + along) / 9) - 0.06;
        bulb(world, x, under, z, 0.05, LILAC, 1.7, 0.004, pulse(pathTo(x - CX, y, z - CZ)), ACT.pulse);
      }
    }
  }
};

/** 枝と花房を支える、竹の棚と木の支柱 */
const addTrellis = ({ mesh, grid }: World) => {
  const pole = (points: Vector3[], thick: number) =>
    mesh.tube(
      points,
      points.map(() => thick),
      6,
      BAMBOO,
      BARK_FINISH
    );
  const step = 2.9;
  for (let at = -RX + 1; at < RX; at += step) {
    const half = RZ * Math.sqrt(1 - (at / RX) ** 2);
    pole(
      Array.from({ length: 11 }, (_, i) => {
        const dz = -half + (half * 2 * i) / 10;
        return new Vector3(CX + at, canopy(at, dz) + 0.1, CZ + dz);
      }),
      0.045
    );
  }
  for (let at = -RZ + 1; at < RZ; at += step) {
    const half = RX * Math.sqrt(1 - (at / RZ) ** 2);
    pole(
      Array.from({ length: 11 }, (_, i) => {
        const dx = -half + (half * 2 * i) / 10;
        return new Vector3(CX + dx, canopy(dx, at) + 0.17, CZ + at);
      }),
      0.045
    );
  }
  const rim = Array.from({ length: 61 }, (_, i) => overhead((i / 60) * TAU, 0.98, 0.1));
  pole(rim, 0.09);
  for (let i = 0; i < 22; i++) {
    const angle = ((i + 0.5) / 22) * TAU;
    const x = CX + Math.cos(angle) * RX * 0.97;
    const z = CZ + Math.sin(angle) * RZ * 0.97;
    if (openings.some(([ox, oz]) => Math.hypot(x - ox, z - oz) < 4)) continue;
    pole([new Vector3(x, 0, z), new Vector3(x, 6.6, z)], 0.12);
    block(grid, x - 0.2, z - 0.2, x + 0.2, z + 0.2);
  }
};

/** 先細りに垂れる花房。付け根が濃く、先へ行くほど白い */
const addCluster = (world: World, random: Random, x: number, z: number, top: number, length: number, main: Rgb) => {
  const count = Math.round(length * 23);
  // 風に吹かれたように、房ごとに少しだけ傾ける
  const leanX = random.range(-0.1, 0.1);
  const leanZ = random.range(-0.1, 0.1);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const radius = 0.32 * (1 - t) ** 0.75 * Math.min(1, 0.4 + t * 5) + 0.025;
    const angle = i * 2.4;
    const color = mix(main, SNOW, t ** 2.5 * 0.5);
    const px = x + Math.cos(angle) * radius + leanX * t * length;
    const pz = z + Math.sin(angle) * radius + leanZ * t * length;
    const y = top - t * length + random.range(-0.04, 0.04);
    const path = pathTo(x - CX, top, z - CZ, t * length);
    bulb(world, px, y, pz, random.range(0.066, 0.088), color, 1.75 - t * 0.3, 0.0045, pulse(path), ACT.pulse);
  }
};

/** 一本の古木から、天井いっぱいに花房が垂れる大藤棚。光の波が根元から枝、花の先へと静かに渡る */
export const addWisteria = (world: World) => {
  const random = createRandom(PLAN.seed + 160);
  addTrunk(world, random);
  addTrellis(world);
  const gap = 1.4;
  for (let gx = -RX; gx <= RX; gx += gap) {
    for (let gz = -RZ; gz <= RZ; gz += gap) {
      const dx = gx + random.range(-0.5, 0.5);
      const dz = gz + random.range(-0.5, 0.5);
      const edge = Math.hypot(dx / RX, dz / RZ);
      if (edge > 1 || Math.hypot(dx, dz) < 2.6) continue;
      // 紫から桃色へ、棚の中を大きな帯で移り変わらせる
      const band = 0.5 + 0.5 * Math.sin(Math.atan2(dz, dx) * 2 + edge * 3.4);
      const main = mix(random.chance(0.25) ? LILAC : VIOLET, ORCHID, band ** 3 * 0.9);
      const top = canopy(dx, dz);
      const wave = 0.6 + 0.4 * Math.sin(dx * 0.35) * Math.cos(dz * 0.4);
      const length = Math.min(top - 2.7, random.range(1.6, 3.6) + wave * 2);
      addCluster(world, random, CX + dx, CZ + dz, top, length, main);
    }
  }
  // 散った花びら
  for (let i = 0; i < 6500; i++) {
    const out = Math.sqrt(random.next()) * 1.12;
    const angle = random.range(0, TAU);
    const color = random.chance(0.3) ? PALE_PINK : random.chance(0.5) ? LILAC : VIOLET;
    const dx = Math.cos(angle) * RX * out;
    const dz = Math.sin(angle) * RZ * out;
    floorBulb(world, CX + dx, CZ + dz, 0.042, color, 1.5, 0.005, ACT.pulse, pulse(pathToFloor(dx, dz)));
  }
};
