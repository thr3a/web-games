import { CatmullRomCurve3, Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { wrappedTree } from './illuminations';
import { PALE_GOLD, SNOW, WARM } from './palette';
import { PLAN } from './plan';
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

/** 虹色の花畑が波打ち、頂に白く光る大樹が立つ丘 */
export const addFlowerHill = (world: World) => {
  const { x0, z0, x1, z1, summit, trails } = PLAN.garden;
  const { random } = world;
  const trail = trails.flatMap(traceTrail);
  const isOnTrail = (x: number, z: number, margin: number) =>
    trail.some(({ at }) => Math.hypot(at.x - x, at.z - z) < margin);

  for (let z = z0 + 0.6; z < z1 - 0.4; z += 0.5) {
    for (let x = x0 + 0.6; x < x1 - 0.4; x += 0.4) {
      const px = x + random.range(-0.14, 0.14);
      const pz = z + random.range(-0.1, 0.1);
      const y = groundAt(world, px, pz);
      // 丘の起伏に沿って、色の帯を波打たせる
      const band = (pz + Math.sin(px * 0.09) * 6 + px * 0.12 - y * 0.9 + 200) / 4.4;
      // 帯の境目は、葉の暗がりとして空けておく
      if (band % 1 < 0.16) continue;
      if (Math.hypot(px - summit.x, pz - summit.z) < CLEARING || isOnTrail(px, pz, TRAIL + 0.2)) continue;
      const color = RAINBOW[Math.floor(band) % RAINBOW.length];
      const up = random.range(0.12, 0.3);
      bulb(world, px, y + up, pz, 0.12, random.chance(0.03) ? WARM : color, random.range(0.4, 0.85), 0.03);
    }
  }
  // 小道の縁。別の小道と交わる所は開けておく
  for (const { at, along } of trail) {
    for (const side of [-1, 1]) {
      const x = at.x - along.z * TRAIL * side;
      const z = at.z + along.x * TRAIL * side;
      if (isOnTrail(x, z, TRAIL - 0.15) || Math.hypot(x - summit.x, z - summit.z) < CLEARING - 0.4) continue;
      bulb(world, x, groundAt(world, x, z) + 0.08, z, 0.1, PALE_GOLD, 1.5, 0.04);
    }
  }
  for (const [dx, dz, height] of [
    [0, 0, 19],
    [1, 1, 16],
    [-1, 1, 14]
  ]) {
    wrappedTree(world, summit.x + dx, summit.z + dz, height, SNOW, WARM, 0.07);
  }
  wash(world, summit.x, summit.z, 12, SNOW, 0.3);
};
