import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import type { Blink } from './bulbs';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import type { Random } from './random';
import { GOLDEN_ANGLE, mix, TAU } from './shapes';
import { bulb, groundAt, type World } from './world';

type Limb = { points: Vector3[]; radii: number[] };

export type KeyakiLook = {
  height: number;
  main: Rgb;
  accent: Rgb;
  /** 枝先を伸ばしてよい z の範囲。建物の壁に刺さるのを防ぐ */
  minZ: number;
  maxZ: number;
  /** 枝の横への広がり。1 がケヤキの枝ぶり */
  spread?: number;
  /** 電球の間隔。大きいほどまばらに巻く */
  winding?: number;
  /** 幹と枝の太さの倍率 */
  girth?: number;
  /** 電球の大きさの倍率 */
  lamp?: number;
};

const BARK_TONE = rgb(0x6b5645);
const BARK_FINISH: Finish = { pattern: PATTERN.bark, gloss: 0, metal: 0 };
const GRANITE = rgb(0x8d8882);
const SOIL = rgb(0x2a221c);
const UP = new Vector3(0, 1, 0);

/** ゆっくり瞬く電球の割合 */
const BLINKING = 0.24;

/** 並木道の瞬き。大半は点いたままで、一部だけがばらばらに明滅する */
export const calmBlink = (random: Random): Blink | undefined =>
  random.chance(BLINKING) ? [random.range(0, TAU), TAU / random.range(3.5, 8), random.range(0.55, 0.9)] : undefined;

const growLimb = (random: Random, from: Vector3, heading: Vector3, length: number, thick: number, thin: number) => {
  const steps = Math.max(2, Math.round(length / 0.5));
  const direction = heading.clone().normalize();
  const points = [from.clone()];
  const radii = [thick];
  for (let i = 1; i <= steps; i++) {
    direction
      .add(new Vector3(random.range(-0.13, 0.13), random.range(-0.02, 0.12), random.range(-0.13, 0.13)))
      .normalize();
    points.push(points[i - 1].clone().addScaledVector(direction, length / steps));
    radii.push(thick + (thin - thick) * (i / steps));
  }
  return { points, radii };
};

/** ケヤキらしく、低い所で分かれた枝が、ほうきのように斜め上へ広がる */
const growLimbs = (random: Random) => {
  const limbs: Limb[] = [];
  const spread = (parent: Limb, depth: number) => {
    const last = parent.points.length - 1;
    const parentLength = parent.points[0].distanceTo(parent.points[last]);
    const children = depth === 3 ? 4 : random.int(2, 3);
    for (let i = 0; i < children; i++) {
      // 1本は必ず先端から伸ばし、残りは途中から出す
      const at = i === 0 ? last : Math.max(1, Math.round(last * random.range(0.45, 0.95)));
      const heading = parent.points[at]
        .clone()
        .sub(parent.points[at - 1])
        .normalize();
      const side = new Vector3().crossVectors(heading, UP).normalize();
      if (side.lengthSq() < 0.5) side.set(1, 0, 0);
      side.applyAxisAngle(heading, i * GOLDEN_ANGLE + random.range(-0.5, 0.5));
      heading.applyAxisAngle(side, i === 0 ? random.range(0.05, 0.25) : random.range(0.35, 0.7));
      heading.y = Math.max(heading.y, 0.12);
      const thick = parent.radii[at] * (i === 0 ? 0.92 : 0.66);
      const limb = growLimb(
        random,
        parent.points[at],
        heading,
        parentLength * random.range(0.58, 0.8),
        thick,
        thick * 0.5
      );
      limbs.push(limb);
      if (depth > 1) spread(limb, depth - 1);
    }
  };

  const trunk = growLimb(random, new Vector3(), new Vector3(0, 1, 0), random.range(2.3, 2.8), 0.23, 0.18);
  limbs.push(trunk);
  const fork = trunk.points[trunk.points.length - 1];
  const count = random.int(5, 6);
  const turn = random.range(0, TAU);
  for (let i = 0; i < count; i++) {
    const angle = turn + (i / count) * TAU + random.range(-0.25, 0.25);
    const lean = random.range(0.42, 0.72);
    const heading = new Vector3(Math.cos(angle) * lean, 1, Math.sin(angle) * lean);
    const start = fork.clone().add(new Vector3(0, random.range(-0.35, 0), 0));
    const limb = growLimb(random, start, heading, random.range(2.7, 3.5), 0.12, 0.06);
    limbs.push(limb);
    spread(limb, 3);
  }
  return limbs;
};

/** 電飾の線を巻き付けたときの、電球の位置。太い枝ほど何周も巻く */
const wrap = (random: Random, { points, radii }: Limb, winding: number, place: (at: Vector3) => void) => {
  const spot = new Vector3();
  const along = new Vector3();
  const side = new Vector3();
  let angle = random.range(0, TAU);
  let rest = 0;
  for (let i = 1; i < points.length; i++) {
    const length = points[i].distanceTo(points[i - 1]);
    along.subVectors(points[i], points[i - 1]).normalize();
    side.crossVectors(along, Math.abs(along.x) > 0.9 ? UP : new Vector3(1, 0, 0)).normalize();
    while (rest < length) {
      const t = rest / length;
      const radius = radii[i - 1] + (radii[i] - radii[i - 1]) * t;
      const pitch = radius > 0.05 ? 0.15 : 0.4;
      const round = TAU * (radius + 0.02);
      const step = (0.115 * winding * pitch) / Math.hypot(pitch, round);
      spot.lerpVectors(points[i - 1], points[i], t);
      spot.addScaledVector(side.clone().applyAxisAngle(along, angle), radius + 0.025);
      place(spot);
      angle += (TAU * step) / pitch;
      rest += step * random.range(0.8, 1.2);
    }
    rest -= length;
  }
};

/** 電球を巻いた、葉の落ちたケヤキ */
export const addKeyaki = (world: World, random: Random, x: number, z: number, look: KeyakiLook) => {
  const { mesh, grid } = world;
  const { spread = 1, winding = 1, girth = 1, lamp: lampSize = 1 } = look;
  const base = groundAt(world, x, z);
  const cx = Math.floor(x) + 0.5;
  const cz = Math.floor(z) + 0.5;
  block(grid, cx - 0.5, cz - 0.5, cx + 0.5, cz + 0.5);

  const limbs = growLimbs(random);
  const top = Math.max(...limbs.flatMap(({ points }) => points.map((point) => point.y)));
  const scale = look.height / top;
  /** 範囲の端に近づくほど、枝を縮めて収める */
  const settle = (value: number, limit: number) => {
    const over = value - (limit - 1.2);
    return over <= 0 ? value : limit - 1.2 / (1 + over / 1.2);
  };
  for (const { points, radii } of limbs) {
    radii.forEach((radius, i) => {
      radii[i] = radius * girth;
    });
    for (const point of points) {
      point.set(cx + point.x * scale * spread, base + point.y * scale, cz + point.z * scale * spread);
      point.z = -settle(-settle(point.z, look.maxZ), -look.minZ);
    }
  }

  const lamps: Vector3[] = [];
  for (const limb of limbs) {
    const thick = limb.radii[0];
    mesh.tube(limb.points, limb.radii, thick > 0.15 ? 10 : thick > 0.05 ? 6 : 3, BARK_TONE, BARK_FINISH);
    wrap(random, limb, winding, (at) => lamps.push(at.clone()));
  }
  for (const lamp of lamps) {
    if (lamp.y < base + 0.35) continue;
    const color = mix(look.main, look.accent, random.next() ** 1.6);
    bulb(
      world,
      lamp.x,
      lamp.y,
      lamp.z,
      random.range(0.042, 0.058) * lampSize,
      color,
      random.range(1.5, 2.6),
      2.6 / lamps.length,
      calmBlink(random)
    );
  }

  // 根元を囲む、御影石の縁
  const stone: Finish = { pattern: PATTERN.plain, gloss: 0.35, metal: 0 };
  mesh.lathe(
    [cx, base, cz],
    [
      [0.78, 0],
      [0.78, 0.2],
      [0.75, 0.23],
      [0.62, 0.23],
      [0.6, 0.12]
    ],
    28,
    GRANITE,
    stone
  );
  mesh.lathe(
    [cx, base, cz],
    [
      [0.62, 0.12],
      [0, 0.16]
    ],
    20,
    SOIL,
    { pattern: PATTERN.plain, gloss: 0, metal: 0 }
  );
};
