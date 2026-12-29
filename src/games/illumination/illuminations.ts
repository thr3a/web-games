import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block, eachCell } from './grid';
import {
  BARK,
  BLUE,
  GOLD,
  ICE,
  LEAF,
  LEAF_LIGHT,
  METAL,
  PALE_GOLD,
  PALE_PINK,
  PARTY,
  PINK,
  WARM,
  WOOD
} from './palette';
import { type Facing, PLAN } from './plan';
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

const gate = (world: World, x: number, z: number, half: number, text: string, facing: Facing) => {
  const base = groundAt(world, x, z);
  const top = 8.5;
  for (const side of [-1, 1]) {
    const pz = z + side * half;
    world.solid.add(x, base + top / 2, pz, 0.6, top, 0.6, METAL);
    block(world.grid, x - 0.5, pz - 0.5, x + 0.5, pz + 0.5);
    for (let y = 0.4; y < top; y += 0.3) bulb(world, x + facing[0] * 0.36, base + y, pz, 0.12, GOLD, 1.7, 0.03);
  }
  world.solid.add(x, base + top, z, 0.5, 1.5, half * 2 + 0.6, METAL);
  for (let dz = -half; dz <= half; dz += 0.3) {
    for (const dy of [-0.8, 0.8]) bulb(world, x + facing[0] * 0.3, base + top + dy, z + dz, 0.12, GOLD, 1.7, 0.02);
  }
  world.signs.add(
    { text, background: '#1a130a', color: '#ffd48a' },
    x + facing[0] * 0.27,
    base + top,
    z,
    9,
    1.2,
    facing
  );
};

const addAvenue = (world: World) => {
  const { avenue } = PLAN;
  for (const x of avenue.treeXs) {
    for (const row of avenue.rows) {
      for (const side of [-1, 1]) {
        wrappedTree(world, x, avenue.z + side * row, avenue.treeHeight, GOLD, PALE_GOLD, 0.2);
      }
    }
  }
  gate(world, avenue.gateX, avenue.z, 11.4, 'ともしび通り', [-1, 0]);
};

/** 川の両岸に並ぶ、光の桜 */
const addBlossoms = (world: World) => {
  for (const [x, z] of PLAN.blossoms) wrappedTree(world, x, z, 8.5, PINK, PALE_PINK, 0.1);
};

/** 青い電球のアーチをすき間なく並べたトンネル */
const addTunnel = (world: World) => {
  const { tunnel } = PLAN;
  const { random, solid, grid } = world;
  const { radius } = tunnel;
  const wall = 2.4;
  const place = (x: number, along: number, inset: number): [number, number] => {
    // 下は垂直の壁、上は半円
    const arc = Math.PI * radius;
    const base = groundAt(world, x, tunnel.z);
    if (along < wall) return [base + along, tunnel.z - radius + inset];
    if (along > wall + arc) return [base + wall * 2 + arc - along, tunnel.z + radius - inset];
    const angle = Math.PI - (along - wall) / radius;
    return [base + wall + Math.sin(angle) * (radius - inset), tunnel.z + Math.cos(angle) * (radius - inset)];
  };
  const total = wall * 2 + Math.PI * radius;

  for (let x = tunnel.x0; x <= tunnel.x1; x += 0.36) {
    for (let along = 0.2; along < total; along += 0.36) {
      if (random.chance(0.12)) continue;
      const [y, z] = place(x, along + random.range(-0.12, 0.12), 0);
      const icy = random.chance(0.16);
      bulb(world, x + random.range(-0.15, 0.15), y, z, 0.1, icy ? ICE : BLUE, icy ? 1.5 : 2, 0.022);
    }
  }
  for (let x = tunnel.x0; x <= tunnel.x1; x += 5) {
    for (let along = 0; along < total; along += 0.2) {
      const [y, z] = place(x, along, 0.12);
      bulb(world, x, y, z, 0.12, ICE, 1.7, 0.006);
    }
    const base = groundAt(world, x, tunnel.z);
    for (const side of [-1, 1]) {
      const z = tunnel.z + side * (radius + 0.12);
      solid.add(x, base + 0.7, z, 0.2, 1.4, 0.2, METAL);
      block(grid, x, z - 0.5, x + 1, z + 0.5);
    }
  }
};

/** 円すい状に積んだ、ブロック感のある大きなツリー */
const addPlaza = (world: World) => {
  const { plaza } = PLAN;
  const { random, solid, glow, grid } = world;
  const { x, z, treeHeight, treeRadius } = plaza;
  const base = groundAt(world, x, z);
  const foot = treeRadius + 1.6;
  eachCell(grid, x - foot, z - foot, x + foot, z + foot, (cell, cx, cz) => {
    if (Math.hypot(cx - x, cz - z) > foot) return;
    grid.blocked[cell] = 1;
    solid.add(cx, base + 0.45, cz, 1, 0.9, 1, rgb(0x6d6258));
  });
  solid.add(x, base + 2, z, 4, 4, 4, BARK);

  const bottom = 3;
  const layers = treeHeight - bottom;
  const inside = (dx: number, dz: number, r: number) => Math.hypot(dx, dz) <= r;
  const radiusOf = (layer: number) => {
    const taper = 1 - layer / layers;
    const skirt = 1 - ((layer % 6) / 6) * 0.26;
    return Math.max(0.5, treeRadius * taper * skirt + 0.3);
  };
  const lamps: { x: number; y: number; z: number; color: Rgb }[] = [];
  for (let layer = 0; layer < layers; layer++) {
    const r = radiusOf(layer);
    const y = base + bottom + layer + 0.5;
    const reach = Math.ceil(r);
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dz = -reach; dz <= reach; dz++) {
        if (!inside(dx, dz, r)) continue;
        const isEdge = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ].some(([ox, oz]) => !inside(dx + ox, dz + oz, r));
        const isLid = layer + 1 >= layers || !inside(dx, dz, radiusOf(layer + 1));
        if (!isEdge && !isLid) continue;
        solid.add(x + dx, y, z + dz, 1, 1, 1, random.chance(0.4) ? LEAF_LIGHT : LEAF);
        for (const [ox, oz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]) {
          if (inside(dx + ox, dz + oz, r)) continue;
          for (let i = 0; i < 5; i++) {
            const slide = random.range(-0.45, 0.45);
            lamps.push({
              x: x + dx + ox * 0.55 + oz * slide,
              y: y + random.range(-0.45, 0.45),
              z: z + dz + oz * 0.55 + ox * slide,
              color: random.pick(PARTY)
            });
          }
        }
      }
    }
  }
  for (const lamp of lamps) bulb(world, lamp.x, lamp.y, lamp.z, 0.2, lamp.color, 1.6, 60 / lamps.length);

  // 幹を巻くように上る金のリボン
  const turns = 7;
  const steps = 2400;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const r = (treeRadius + 0.9) * (1 - t) + 0.6;
    const angle = t * turns * Math.PI * 2;
    bulb(world, x + Math.cos(angle) * r, base + bottom + t * layers, z + Math.sin(angle) * r, 0.22, GOLD, 1.8, 0.004);
  }

  const top = base + treeHeight + 2.4;
  const star: Rgb = [2.2, 1.35, 0.35];
  glow.add(x, top, z, 1.6, 5.6, 1.6, star);
  glow.add(x, top, z, 5.6, 1.6, 1.6, star);
  glow.add(x, top, z, 1.6, 1.6, 5.6, star);

  // 足元のプレゼント箱
  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * Math.PI * 2;
    const size = random.range(0.9, 2);
    const gx = x + Math.cos(angle) * (treeRadius + 0.4);
    const gz = z + Math.sin(angle) * (treeRadius + 0.4);
    const color = random.pick(PARTY);
    solid.add(gx, base + 0.9 + size / 2, gz, size, size, size, color);
    solid.add(gx, base + 0.9 + size / 2, gz, size * 1.03, size * 1.03, size * 0.22, rgb(0xfff2d8));
  }

  plaza.poles.forEach(([px, pz], index) => {
    const poleBase = groundAt(world, px, pz);
    solid.add(px, poleBase + 2.6, pz, 0.22, 5.2, 0.22, METAL);
    block(grid, px - 0.4, pz - 0.4, px + 0.4, pz + 0.4);
    const direction = new Vector3(px - x, 0, pz - z).normalize();
    const height = base + treeHeight * 0.42;
    const from = new Vector3(x + direction.x * treeRadius * 0.6, height, z + direction.z * treeRadius * 0.6);
    const to = new Vector3(px, poleBase + 5.2, pz);
    string(world, from, to, 2.4, 0.5, (i) => PARTY[(i + index) % PARTY.length], 1.6);
  });
  wash(world, x, z, 42, WARM, 0.05);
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

const STALL_SIGNS = ['ホットワイン', '焼き栗', 'ココア', '焼き菓子'];

/** クリスマスマーケットの屋台 */
const addStalls = (world: World) => {
  PLAN.stalls.forEach(({ x, z, facing: [nx, nz] }, index) => {
    const base = groundAt(world, x, z);
    const { solid, glow } = world;
    const wide = 3.4;
    const deep = 2.2;
    const sx = nx === 0 ? wide : deep;
    const sz = nx === 0 ? deep : wide;
    block(world.grid, x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2);
    const put = (out: number, y: number, width: number, height: number, depth: number, color: Rgb, isGlow = false) => {
      const batch = isGlow ? glow : solid;
      batch.add(
        x + nx * out,
        base + y,
        z + nz * out,
        nx === 0 ? width : depth,
        height,
        nx === 0 ? depth : width,
        color
      );
    };
    put(0, 0.55, wide, 1.1, deep, WOOD);
    put(-0.8, 1.7, wide, 1.4, 0.4, WOOD);
    put(-0.55, 1.75, wide - 0.3, 1, 0.06, rgb(0xffc070, 1.1), true);
    for (let i = 0; i < 6; i++) {
      const offset = (i - 2.5) * (wide / 6 + 0.06);
      const along = nx === 0 ? [offset, 0] : [0, offset];
      const size = wide / 6 + 0.06;
      solid.add(
        x + along[0] + nx * 0.2,
        base + 2.75,
        z + along[1] + nz * 0.2,
        nx === 0 ? size : deep + 0.7,
        0.35,
        nx === 0 ? deep + 0.7 : size,
        rgb(i % 2 === 0 ? 0xb8262e : 0xf2ece0)
      );
      bulb(world, x + along[0] + nx * 1.55, base + 2.5, z + along[1] + nz * 1.55, 0.13, WARM, 2.4, 0.16);
    }
    const text = STALL_SIGNS[index % STALL_SIGNS.length];
    const look = { text, background: '#4a2413', color: '#ffe7bd' };
    world.signs.add(look, x + nx * 1.13, base + 0.6, z + nz * 1.13, 2.4, 0.6, [nx, nz]);
  });
};

export const addIlluminations = (world: World) => {
  wash(world, -134, 0, 20, WARM, 0.35);
  addAvenue(world);
  addBlossoms(world);
  addTunnel(world);
  addPlaza(world);
  addLightBoxes(world);
  addSmallTrees(world);
  addGarlands(world);
  addStalls(world);
};
