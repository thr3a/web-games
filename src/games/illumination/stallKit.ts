import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { type Finish, PATTERN } from './meshes';
import type { Facing } from './plan';
import type { Random } from './random';
import { GOLDEN_ANGLE, mix, TAU } from './shapes';
import { ACT } from './show';
import { bulb, groundAt, type World } from './world';

export type StallSpot = { x: number; z: number; facing: Facing };

/** 屋台の寸法。間口・奥行き・台の上面・壁の上端 */
export const WIDE = 3.4;
export const DEEP = 2.2;
export const COUNTER = 1.07;
export const WALL = 2.4;

export const PLANK: Finish = { pattern: PATTERN.plank, gloss: 0, metal: 0 };
export const SIDING: Finish = { pattern: PATTERN.siding, gloss: 0, metal: 0 };
export const SHINGLE: Finish = { pattern: PATTERN.bark, gloss: 0.1, metal: 0 };
export const PLAIN: Finish = { pattern: PATTERN.plain, gloss: 0, metal: 0 };
export const GLAZED: Finish = { pattern: PATTERN.plain, gloss: 0.45, metal: 0 };
export const METAL: Finish = { pattern: PATTERN.brushed, gloss: 0.6, metal: 0.7 };
/** 内側から照らされて見える面 */
export const LIT: Finish = { pattern: PATTERN.lantern, gloss: 0, metal: 0 };
const LEAF: Finish = { pattern: PATTERN.fir, gloss: 0.7, metal: 0 };

export const WOOD = rgb(0x8a5f3c);
export const PALE_WOOD = rgb(0xb98a58);
export const DARK_WOOD = rgb(0x4a3121);
export const CREAM = rgb(0xf0e4cc);
export const RED = rgb(0xb3202a);
export const IRON = rgb(0x2b2c30);
export const COPPER = rgb(0xd07a45);
const NEEDLE = rgb(0x1f5e3a);
const NEEDLE_LIGHT = rgb(0x4a8f56);

/** 客から見た位置。u は中央から右、y は地面から上、out は正面の壁から手前への距離 */
export type Local = readonly [u: number, y: number, out: number];
type Profile = readonly (readonly [number, number])[];

/** 屋台1軒を、向きを気にせず組み立てるための道具 */
export type Kit = {
  world: World;
  random: Random;
  right: Vector3;
  front: Vector3;
  at: (u: number, y: number, out: number) => Vector3;
  slab: (at: Local, width: number, height: number, depth: number, color: Rgb, finish: Finish) => void;
  /** 2点を結ぶ角材。広い面を正面に向ける */
  beam: (from: Local, to: Local, width: number, depth: number, color: Rgb, finish: Finish) => void;
  lathe: (at: Local, profile: Profile, sides: number, color: Rgb, finish: Finish) => void;
  tube: (points: readonly Local[], radius: number, sides: number, color: Rgb, finish: Finish) => void;
  ball: (at: Local, radius: number, color: Rgb, finish: Finish, sides?: number) => void;
  /** 正面を向いた平らな形。outline は中央から見た輪郭で、客から見て反時計回り */
  plate: (at: Local, outline: Profile, color: Rgb, finish: Finish) => void;
  lamp: (at: Local, size: number, color: Rgb, strength: number, power: number) => void;
};

export const createKit = (world: World, random: Random, { x, z, facing }: StallSpot): Kit => {
  const base = groundAt(world, x, z);
  const front = new Vector3(facing[0], 0, facing[1]);
  const right = new Vector3(facing[1], 0, -facing[0]);
  const isAlongX = facing[0] === 0;
  const at: Kit['at'] = (u, y, out) =>
    new Vector3(x, base + y, z).addScaledVector(right, u).addScaledVector(front, DEEP / 2 + out);
  return {
    world,
    random,
    right,
    front,
    at,
    slab: (spot, width, height, depth, color, finish) => {
      const center = at(...spot);
      const [sx, sz] = isAlongX ? [width, depth] : [depth, width];
      world.mesh.box(center.x, center.y, center.z, sx, height, sz, color, finish);
    },
    beam: (from, to, width, depth, color, finish) =>
      world.mesh.beam(at(...from), at(...to), front, width, depth, color, finish),
    lathe: (spot, profile, sides, color, finish) => {
      const foot = at(...spot);
      world.mesh.lathe([foot.x, foot.y, foot.z], profile, sides, color, finish);
    },
    tube: (points, radius, sides, color, finish) =>
      world.mesh.tube(
        points.map((point) => at(...point)),
        points.map(() => radius),
        sides,
        color,
        finish
      ),
    ball: (spot, radius, color, finish, sides = 8) => {
      const center = at(...spot);
      world.mesh.ball([center.x, center.y, center.z], radius, sides, color, finish);
    },
    plate: ([u, y, out], outline, color, finish) => {
      const center = at(u, y, out);
      outline.forEach(([du, dy], index) => {
        const [nu, ny] = outline[(index + 1) % outline.length];
        const next = at(u + nu, y + ny, out);
        world.mesh.quad([center, at(u + du, y + dy, out), next, next], color, finish);
      });
    },
    lamp: (spot, size, color, strength, power) => {
      const { x: lx, y, z: lz } = at(...spot);
      bulb(world, lx, y, lz, size, color, strength, power, undefined, ACT.square);
    }
  };
};

/** 道筋に沿って小枝を束ねた、モミの葉飾り。along は 0〜1 の位置を返す */
export const addGarland = (
  { world, random, at }: Kit,
  along: (t: number) => Local,
  length: number,
  thickness: number
) => {
  const steps = Math.round(length / 0.05);
  const spots = Array.from({ length: steps + 1 }, (_, i) => at(...along(i / steps)));
  const color = mix(NEEDLE, NEEDLE_LIGHT, 0.2);
  world.mesh.tube(
    spots,
    spots.map(() => thickness * 0.4),
    5,
    color,
    LEAF
  );
  for (const [index, spot] of spots.entries()) {
    const ahead = spots[Math.min(steps, index + 1)]
      .clone()
      .sub(spots[Math.max(0, index - 1)])
      .normalize();
    for (let i = 0; i < 4; i++) {
      const tip = new Vector3(random.range(-1, 1), random.range(-1, 1), random.range(-1, 1))
        .normalize()
        .addScaledVector(ahead, 0.7)
        .normalize()
        .multiplyScalar(thickness * random.range(1, 1.5))
        .add(spot);
      world.mesh.tube([spot, tip], [0.014, 0.004], 3, mix(NEEDLE, NEEDLE_LIGHT, random.next()), LEAF);
    }
  }
};

/** 粒を山盛りにする */
export const addHeap = (kit: Kit, [u, y, out]: Local, radius: number, count: number, size: number, color: Rgb) => {
  for (let i = 0; i < count; i++) {
    const share = (i + 0.5) / count;
    const reach = radius * Math.sqrt(share);
    const angle = i * GOLDEN_ANGLE;
    const spot: Local = [
      u + Math.cos(angle) * reach,
      y + (1 - share) * radius * 0.45,
      out + Math.sin(angle) * reach
    ];
    kit.ball(spot, size * kit.random.range(0.85, 1.15), mix(color, DARK_WOOD, kit.random.range(0, 0.4)), GLAZED);
  }
};

/** 輪の形に並ぶ点。客から見て反時計回り */
export const ring = (radius: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * TAU;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
  });
