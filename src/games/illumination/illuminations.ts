import { Vector3 } from 'three';
import { addAvenue, isStation } from './avenue';
import type { Rgb } from './boxes';
import { addFir, addPlanter, addStar } from './fir';
import { block } from './grid';
import { WARM } from './palette';
import { PLAN } from './plan';
import { createRandom } from './random';
import { addSquare } from './square';
import { addStalls } from './stall';
import { addTunnel } from './tunnel';
import { bulb, groundAt, type World, wash } from './world';

/** 2点の間にたるませた電球の列 */
const string = (
  world: World,
  from: Vector3,
  to: Vector3,
  sag: number,
  gap: number,
  colorAt: (index: number) => Rgb,
  power: number
) => {
  const count = Math.max(2, Math.round(from.distanceTo(to) / gap));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const point = from.clone().lerp(to, t);
    bulb(world, point.x, point.y - sag * 4 * t * (1 - t), point.z, 0.068, colorAt(i), 2.2, power / count);
  }
};

/** 通りに置いた、鉢植えの小さなモミの木 */
const addSmallTrees = (world: World) => {
  const random = createRandom(PLAN.seed + 210);
  for (const [x, z] of PLAN.smallTrees) {
    if (isStation(world, x, z)) continue;
    const height = random.range(5, 6.2);
    block(world.grid, x - 1, z - 1, x + 1, z + 1);
    addPlanter(world, x, z, 1.5, 0.5);
    addFir(world, random, x, z, {
      height,
      radius: height * 0.31,
      bottom: 0.9,
      gaps: [0.44, 0.3],
      layers: 5,
      spray: 0.56,
      lamps: [3, 1],
      sizes: [0.042, 0.075],
      power: 3
    });
    addStar(world, x, height + 0.35, z, 0.5);
  }
};

const addGarlands = (world: World) => {
  for (const { from, to } of PLAN.garlands) {
    const start = new Vector3(from[0], groundAt(world, from[0] + 0.5, from[1]) + 5.4, from[1]);
    const end = new Vector3(to[0], groundAt(world, to[0] - 0.5, to[1]) + 5.4, to[1]);
    string(world, start, end, 0.9, 0.24, () => WARM, 1.6);
  }
};

export const addIlluminations = (world: World) => {
  wash(world, -134, 0, 20, WARM, 0.35);
  addAvenue(world);
  addTunnel(world);
  addSquare(world);
  addSmallTrees(world);
  addGarlands(world);
  addStalls(world, PLAN.stalls, PLAN.seed + 140);
};
