import { Vector3 } from 'three';
import { addAvenue, isStation } from './avenue';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { addMarket } from './market';
import { BARK, LEAF, PARTY, WARM } from './palette';
import { type Facing, PLAN } from './plan';
import { addSquare } from './square';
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
    bulb(world, point.x, point.y - sag * 4 * t * (1 - t), point.z, 0.13, colorAt(i), 1.7, power / count);
  }
};

/** 針金の箱に電球を付けた、光るギフトボックス */
const addLightBoxes = (world: World) => {
  PLAN.lightBoxes.forEach(({ x, z, size }, index) => {
    const base = groundAt(world, x, z);
    const color = PARTY[index % PARTY.length];
    const half = size / 2;
    block(world.grid, x - half, z - half, x + half, z + half);
    const dot = (dx: number, dy: number, dz: number, tint: Rgb) =>
      bulb(world, x + dx, base + 0.1 + half + dy, z + dz, 0.12, tint, 1.2, 0.011);
    for (let t = -half; t <= half + 0.01; t += 0.2) {
      for (const a of [-half, half]) {
        for (const b of [-half, half]) {
          dot(t, a, b, color);
          dot(a, t, b, color);
          dot(a, b, t, color);
        }
        dot(a, t, 0, WARM);
        dot(0, t, a, WARM);
      }
      dot(t, half, 0, WARM);
      dot(0, half, t, WARM);
    }
  });
};

const addSmallTrees = (world: World) => {
  for (const [x, z] of PLAN.smallTrees) {
    if (isStation(world, x, z)) continue;
    const base = groundAt(world, x, z);
    block(world.grid, x - 1, z - 1, x + 1, z + 1);
    world.solid.add(x, base + 0.3, z, 2, 0.6, 2, rgb(0x6d6258));
    world.solid.add(x, base + 1.3, z, 0.4, 1.6, 0.4, BARK);
    const tiers = [2.4, 1.8, 1.2, 0.6];
    tiers.forEach((width, tier) => {
      const y = base + 2.3 + tier * 0.8;
      world.solid.add(x, y, z, width, 0.8, width, LEAF);
      for (let i = 0; i < 26 - tier * 5; i++) {
        const [nx, nz] = world.random.pick<Facing>([
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]);
        const slide = world.random.range(-width / 2, width / 2);
        bulb(
          world,
          x + (nx * width) / 2 + nz * slide,
          y + world.random.range(-0.35, 0.35),
          z + (nz * width) / 2 + nx * slide,
          0.1,
          WARM,
          2.2,
          0.018
        );
      }
    });
  }
};

const addGarlands = (world: World) => {
  for (const { from, to } of PLAN.garlands) {
    const start = new Vector3(from[0], groundAt(world, from[0] + 0.5, from[1]) + 5.4, from[1]);
    const end = new Vector3(to[0], groundAt(world, to[0] - 0.5, to[1]) + 5.4, to[1]);
    string(world, start, end, 0.9, 0.35, () => WARM, 1.1);
  }
};

export const addIlluminations = (world: World) => {
  wash(world, -134, 0, 20, WARM, 0.35);
  addAvenue(world);
  addTunnel(world);
  addSquare(world);
  addLightBoxes(world);
  addSmallTrees(world);
  addGarlands(world);
  addMarket(world);
};
