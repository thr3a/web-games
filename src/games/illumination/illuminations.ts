import { Vector3 } from 'three';
import { addAvenue, isStation } from './avenue';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { addMarket } from './market';
import { BARK, LEAF, METAL, PALE_PINK, PARTY, PINK, WARM } from './palette';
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

/** 葉の落ちた木の枝に、電球を巻き付けた並木 */
export const wrappedTree = (
  world: World,
  x: number,
  z: number,
  height: number,
  main: Rgb,
  accent: Rgb,
  /** 電球の間隔 */
  gap: number
) => {
  const { random, solid, grid } = world;
  const base = groundAt(world, x, z);
  const cx = Math.floor(x) + 0.5;
  const cz = Math.floor(z) + 0.5;
  block(grid, cx - 0.5, cz - 0.5, cx + 0.5, cz + 0.5);
  solid.add(cx, base + 0.12, cz, 1.5, 0.24, 1.5, METAL);

  const fork = height * 0.32;
  solid.add(cx, base + fork / 2, cz, 0.42, fork, 0.42, BARK);
  const lamps: Vector3[] = [];
  for (let y = 0.5; y < fork; y += 0.11) {
    const angle = y * 9;
    lamps.push(new Vector3(cx + Math.cos(angle) * 0.29, base + y, cz + Math.sin(angle) * 0.29));
  }

  const branches = 11;
  for (let i = 0; i < branches; i++) {
    const angle = (i / branches) * Math.PI * 2 + random.range(-0.2, 0.2);
    const spread = height * random.range(0.2, 0.36);
    const top = height * random.range(0.76, 1);
    const start = new Vector3(cx, base + fork * random.range(0.85, 1), cz);
    const middle = new Vector3(
      cx + Math.cos(angle) * spread * 0.45,
      base + fork + (top - fork) * 0.5,
      cz + Math.sin(angle) * spread * 0.45
    );
    const end = new Vector3(cx + Math.cos(angle) * spread, base + top, cz + Math.sin(angle) * spread);
    const twigAngle = angle + random.range(-0.9, 0.9);
    const twig = middle
      .clone()
      .add(new Vector3(Math.cos(twigAngle) * spread * 0.6, (top - fork) * 0.32, Math.sin(twigAngle) * spread * 0.6));
    const lines: [Vector3, Vector3, number][] = [
      [start, middle, 0.18],
      [middle, end, 0.1],
      [middle, twig, 0.08]
    ];
    for (const [from, to, thickness] of lines) {
      solid.stick(from, to, thickness, BARK);
      const count = Math.round(from.distanceTo(to) / gap);
      for (let k = 1; k <= count; k++) {
        const jitter = () => random.range(-0.1, 0.1);
        lamps.push(
          from
            .clone()
            .lerp(to, k / count)
            .add(new Vector3(jitter(), jitter(), jitter()))
        );
      }
    }
  }
  for (const lamp of lamps) {
    bulb(world, lamp.x, lamp.y, lamp.z, 0.085, random.chance(0.25) ? accent : main, 1.7, 2.1 / lamps.length);
  }
};

/** 川の両岸に並ぶ、光の桜 */
const addBlossoms = (world: World) => {
  for (const [x, z] of PLAN.blossoms) wrappedTree(world, x, z, 8.5, PINK, PALE_PINK, 0.1);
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
  addBlossoms(world);
  addTunnel(world);
  addSquare(world);
  addLightBoxes(world);
  addSmallTrees(world);
  addGarlands(world);
  addMarket(world);
};
