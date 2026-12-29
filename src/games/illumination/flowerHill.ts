import { CatmullRomCurve3, Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { addKeyaki } from './keyaki';
import { PATTERN } from './meshes';
import { PALE_GOLD, SNOW, WARM } from './palette';
import { hill, PLAN } from './plan';
import { createRandom, type Random } from './random';
import { mix } from './shapes';
import { bulb, groundAt, type World, wash } from './world';

const RAINBOW: readonly Rgb[] = [
  rgb(0xff2a3c),
  rgb(0xff7a1c),
  rgb(0xffc52e),
  rgb(0x3ee05a),
  rgb(0x22c8f0),
  rgb(0x2f5cff),
  rgb(0xa040ff),
  rgb(0xff58c4)
];
/** 小道の中心から、花が始まるまでの幅 */
const TRAIL = 1.7;
/** 頂の大樹の足元に空ける、花のない広さ */
const CLEARING = 5;

/** 小道を、向きの分かる細かい点の列にする */
const traceTrail = (stops: readonly (readonly number[])[]) => {
  const path = new CatmullRomCurve3(stops.map(([x, z]) => new Vector3(x, 0, z)));
  const steps = Math.round(path.getLength() / 0.4);
  return Array.from({ length: steps + 1 }, (_, i) => ({
    at: path.getPointAt(i / steps),
    along: path.getTangentAt(i / steps)
  }));
};

const GRASS = rgb(0x1f3a1c);
/** 地面を区切って敷くときの一辺 */
const TILE = 8;

/** 草の葉を1枚ずつ立てる。近くで見る小道の脇だけに植える */
const plantBlades = (world: World, random: Random, x: number, z: number) => {
  const y = groundAt(world, x, z);
  const height = random.range(0.1, 0.24);
  const from = new Vector3(x, y - 0.03, z);
  const to = new Vector3(x + random.range(-0.09, 0.09), y + height, z + random.range(-0.09, 0.09));
  const tone = mix(GRASS, rgb(0x5a5a30), random.next() * 0.7);
  world.mesh.tube([from, to], [0.014, 0.002], 3, tone, { pattern: PATTERN.plain, gloss: 0, metal: 0 });
};

/** 虹色の花畑が波打ち、頂に白く光る大樹が立つ丘 */
export const addFlowerHill = (world: World) => {
  const { x0, z0, x1, z1, summit, trails } = PLAN.garden;
  const random = createRandom(PLAN.seed + 190);
  const trail = trails.flatMap(traceTrail);
  /** 小道の中心線からの距離 */
  const awayFromTrail = (x: number, z: number) => Math.min(...trail.map(({ at }) => Math.hypot(at.x - x, at.z - z)));
  const isOnTrail = (x: number, z: number, margin: number) => awayFromTrail(x, z) < margin;
  const pathAt = (x: number, z: number) => {
    const inClearing = CLEARING - Math.hypot(x - summit.x, z - summit.z);
    return Math.min(1, Math.max(0, (TRAIL - awayFromTrail(x, z)) * 1.4 + 0.5, inClearing * 1.4));
  };

  for (const area of PLAN.areas) {
    if (area.kind !== 'garden') continue;
    for (let x = area.x0; x < area.x1; x += TILE) {
      for (let z = area.z0; z < area.z1; z += TILE) {
        const [endX, endZ] = [Math.min(area.x1, x + TILE), Math.min(area.z1, z + TILE)];
        world.mesh.terrain(x, z, endX, endZ, 0.5, hill, pathAt, GRASS);
      }
    }
  }

  for (let z = z0 + 0.6; z < z1 - 0.4; z += 0.25) {
    for (let x = x0 + 0.6; x < x1 - 0.4; x += 0.24) {
      const px = x + random.range(-0.11, 0.11);
      const pz = z + random.range(-0.11, 0.11);
      const y = hill(px, pz);
      // 丘の起伏に沿って、色の帯を波打たせる
      const band = (pz + Math.sin(px * 0.09) * 6 + px * 0.12 - y * 0.9 + 200) / 4.4;
      // 帯の境目は、葉の暗がりとして空けておく
      if (band % 1 < 0.13) continue;
      if (Math.hypot(px - summit.x, pz - summit.z) < CLEARING || isOnTrail(px, pz, TRAIL + 0.2)) continue;
      const color = RAINBOW[Math.floor(band) % RAINBOW.length];
      const up = random.range(0.1, 0.32);
      // 風が渡るように、光の波が丘の裾から頂へ上っていく
      const blink = [Math.hypot(px - summit.x, pz - summit.z) * 0.24 + random.range(0, 0.9), 0.95, 0.5] as const;
      const lamp = random.chance(0.035) ? WARM : color;
      bulb(world, px, y + up, pz, random.range(0.055, 0.08), lamp, random.range(1.3, 2.2), 0.009, blink);
    }
  }
  // 小道の縁。別の小道と交わる所は開けておく
  for (const { at, along } of trail) {
    for (const side of [-1, 1]) {
      const x = at.x - along.z * TRAIL * side;
      const z = at.z + along.x * TRAIL * side;
      if (isOnTrail(x, z, TRAIL - 0.15) || Math.hypot(x - summit.x, z - summit.z) < CLEARING - 0.4) continue;
      for (let i = 0; i < 26; i++) {
        const out = random.range(0.05, 1.1);
        const slide = random.range(-0.2, 0.2);
        plantBlades(
          world,
          random,
          x - along.z * side * out + along.x * slide,
          z + along.x * side * out + along.z * slide
        );
      }
      bulb(world, x, hill(x, z) + 0.07, z, 0.055, PALE_GOLD, 1.9, 0.04);
    }
  }
  addKeyaki(world, random, summit.x, summit.z, {
    height: 19,
    main: SNOW,
    accent: WARM,
    minZ: summit.z - 14,
    maxZ: summit.z + 14,
    spread: 1.1,
    winding: 1.35,
    girth: 2.1,
    lamp: 1.45
  });
  block(world.grid, summit.x - 1.5, summit.z - 1.5, summit.x + 1.5, summit.z + 1.5);
  wash(world, summit.x, summit.z, 12, SNOW, 0.3);
};
