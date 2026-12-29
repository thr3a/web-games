import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block, cellAt } from './grid';
import { addKeyaki, calmBlink } from './keyaki';
import { type Finish, PATTERN } from './meshes';
import { GOLD, PALE_GOLD } from './palette';
import { type Facing, PLAN } from './plan';
import { createRandom, type Random } from './random';
import { GOLDEN_ANGLE, TAU } from './shapes';
import { bulb, groundAt, type World } from './world';

const FRAME = rgb(0x5b5048);
const FRAME_FINISH: Finish = { pattern: PATTERN.brushed, gloss: 0.5, metal: 0.9 };
/** 白熱灯に近い、淡い金色 */
const CREAM = rgb(0xffcf8c);
/** 並木の主役になる、深い金色 */
const DEEP_GOLD = rgb(0xffa637);
/** 枝を伸ばしてよい、通りの中心から建物側への距離 */
const REACH = 11.5;

/** 通りをまたぐ光のアーチ。二重の弧の間を、輪の模様でつなぐ */
const addArch = (world: World, random: Random, x: number, z: number, half: number, text: string, facing: Facing) => {
  const base = groundAt(world, x, z);
  const foot = 5.2;
  const inner = { half: half - 1.1, rise: 3.1 };
  const outer = { half, rise: 4.8 };
  /** t は左の柱元 -1 から右の柱元 1 まで。柱の上に、だ円の弧を載せる */
  const at = ({ half: wide, rise }: typeof inner, t: number, out = 0) => {
    const angle = ((t + 1) / 2) * Math.PI;
    return new Vector3(x + facing[0] * out, base + foot + Math.sin(angle) * rise, z - Math.cos(angle) * wide);
  };
  const lamp = (point: Vector3, size: number, color: Rgb, strength = 2.4) =>
    bulb(world, point.x, point.y, point.z, size, color, strength, 0.012, calmBlink(random));

  for (const curve of [inner, outer]) {
    const arc = Array.from({ length: 41 }, (_, i) => at(curve, i / 20 - 1));
    world.mesh.tube(
      arc,
      arc.map(() => 0.05),
      6,
      FRAME,
      FRAME_FINISH
    );
    for (let i = 0; i <= 230; i++) lamp(at(curve, i / 115 - 1, 0.08), 0.06, GOLD);
    for (const side of [-1, 1]) {
      const pz = z + side * curve.half;
      const post = [new Vector3(x, base, pz), new Vector3(x, base + foot, pz)];
      world.mesh.tube(post, [0.07, 0.07], 8, FRAME, FRAME_FINISH);
      for (let y = 0.3; y < foot; y += 0.1) lamp(new Vector3(x + facing[0] * 0.1, base + y, pz), 0.06, GOLD);
      block(world.grid, x - 0.5, pz - 0.5, x + 0.5, pz + 0.5);
    }
  }

  const ring = (center: Vector3, radius: number) => {
    const count = Math.round(radius * 62);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU;
      const offset = new Vector3(facing[0] * 0.08, Math.sin(angle) * radius, Math.cos(angle) * radius);
      lamp(center.clone().add(offset), 0.05, PALE_GOLD);
    }
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * TAU + Math.PI / 2;
      for (let r = 0; r < radius * 0.72; r += 0.085) {
        const offset = new Vector3(facing[0] * 0.08, Math.sin(angle) * r, Math.cos(angle) * r);
        lamp(center.clone().add(offset), 0.05, CREAM, 2.8);
      }
    }
  };
  const rings = 15;
  for (let i = 0; i < rings; i++) {
    const t = ((i + 0.5) / rings) * 2 - 1;
    const low = at(inner, t);
    const high = at(outer, t);
    ring(low.clone().lerp(high, 0.5), low.distanceTo(high) * 0.4);
  }
  for (const side of [-1, 1]) {
    for (let y = 0.75; y < foot; y += 1.05) ring(new Vector3(x, base + y, z + side * (half - 0.55)), 0.46);
  }

  // 弧の中央から吊るした、通りの名前
  const board = base + foot + 1.75;
  for (const side of [-1, 1]) {
    const hook = [new Vector3(x, board, z + side * 3.1), new Vector3(x, base + foot + 3, z + side * 3.1)];
    world.mesh.tube(hook, [0.02, 0.02], 4, FRAME, FRAME_FINISH);
  }
  world.mesh.box(x, board, z, 0.12, 1.15, 7, rgb(0x2a231d), FRAME_FINISH);
  const look = { text, background: 'transparent', color: '#ffdfa6' };
  world.signs.add(look, x + facing[0] * 0.075, board, z, 5.6, 0.95, facing);
};

/** 円すい形に組んだ針金へ、電球をらせんに巻いた置き型の木 */
const addConeTree = (world: World, random: Random, x: number, z: number) => {
  const base = groundAt(world, x, z);
  const height = 5.2;
  const radius = 1.15;
  block(world.grid, x - 1, z - 1, x + 1, z + 1);
  const stand: Finish = { pattern: PATTERN.plain, gloss: 0.35, metal: 0 };
  world.mesh.lathe(
    [x, base, z],
    [
      [1.05, 0],
      [1.05, 0.3],
      [0, 0.34]
    ],
    24,
    rgb(0x8d8882),
    stand
  );
  world.mesh.lathe(
    [x, base + 0.3, z],
    [
      [radius * 0.86, 0],
      [0, height * 0.97]
    ],
    20,
    rgb(0x20352a),
    { pattern: PATTERN.bark, gloss: 0, metal: 0 }
  );
  const count = 900;
  for (let i = 0; i < count; i++) {
    // 上ほど細いので、面積に合わせて下に多く置く
    const t = 1 - Math.sqrt(1 - (i + 0.5) / count);
    const angle = i * GOLDEN_ANGLE;
    const r = radius * (1 - t) + 0.03;
    const color = random.chance(0.3) ? CREAM : GOLD;
    const y = base + 0.35 + t * height;
    bulb(world, x + Math.cos(angle) * r, y, z + Math.sin(angle) * r, 0.055, color, 2.2, 0.0014, calmBlink(random));
  }
  bulb(world, x, base + height + 0.5, z, 0.3, CREAM, 2.6, 0.05);
};

/** 駅前から広場の手前まで続く、金の並木道 */
export const addAvenue = (world: World) => {
  const { avenue, smallTrees } = PLAN;
  const random = createRandom(PLAN.seed + 40);
  for (const x of avenue.treeXs) {
    for (const row of avenue.rows) {
      for (const side of [-1, 1]) {
        addKeyaki(world, random, x, avenue.z + side * row, {
          height: avenue.treeHeight * random.range(0.93, 1.05),
          main: DEEP_GOLD,
          accent: GOLD,
          minZ: avenue.z - REACH,
          maxZ: avenue.z + REACH
        });
      }
    }
  }
  addArch(world, random, avenue.gateX, avenue.z, 11.4, 'ともしび通り', [-1, 0]);
  for (const [x, z] of smallTrees) if (isStation(world, x, z)) addConeTree(world, random, x, z);
};

/** 駅前の広場の中か */
export const isStation = ({ grid }: World, x: number, z: number) => {
  const cell = cellAt(grid, x, z);
  return cell >= 0 && grid.kind[cell] === 'station';
};
