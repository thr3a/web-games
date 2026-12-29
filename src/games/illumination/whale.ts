import { Vector3 } from 'three';
import type { Rgb } from './boxes';
import { type Finish, PATTERN } from './meshes';
import { BLUE, ICE, PALE_GOLD, SNOW } from './palette';
import { PLAN } from './plan';
import { createRandom } from './random';
import { curve, mix, TAU } from './shapes';
import { ACT } from './show';
import { bulb, type World } from './world';

const LENGTH = 46;
/** 頭から尾までの胴の太さ */
const BODY = [
  [0, 0.2],
  [0.05, 2.9],
  [0.14, 4.4],
  [0.3, 5.4],
  [0.45, 5],
  [0.65, 3.2],
  [0.85, 1.3],
  [1, 0.7]
] as const;
/** 自分でほのかに光る、胴の地肌 */
const SKIN: Finish = { pattern: PATTERN.lantern, gloss: 0, metal: 0 };
const DEEP: Rgb = [0.006, 0.02, 0.1];
/** 光が頭から尾へ流れていく速さ（ラジアン毎秒） */
const FLOW = 1.1;

/** 大きなツリーの周りを泳ぐ、光のクジラ */
export const addWhale = (world: World) => {
  const { plaza, whale } = PLAN;
  const random = createRandom(PLAN.seed + 130);
  const sweep = LENGTH / whale.radius;
  const headAngle = -Math.PI / 2 - sweep * 0.55;

  /** 頭を0、尾を1とした胴の中心と、その場所での向き */
  const frame = (t: number) => {
    const angle = headAngle + t * sweep;
    return {
      center: new Vector3(
        plaza.x + Math.cos(angle) * whale.radius,
        whale.y + Math.sin(t * Math.PI * 1.5) * 1.8 + t * t * 3,
        plaza.z + Math.sin(angle) * whale.radius
      ),
      /** 頭の方向 */
      forward: new Vector3(Math.sin(angle), 0, -Math.cos(angle)),
      side: new Vector3(Math.cos(angle), 0, Math.sin(angle))
    };
  };
  const place = (t: number, side: number, up: number, forward = 0) => {
    const at = frame(t);
    return at.center
      .addScaledVector(at.side, side)
      .addScaledVector(at.forward, forward)
      .add(new Vector3(0, up, 0));
  };
  const lamp = (at: Vector3, t: number, size: number, color: Rgb, strength: number, depth = 0.45) =>
    bulb(world, at.x, at.y, at.z, size, color, strength, 0.0025, [-t * TAU * 1.6, FLOW, depth], ACT.whale);

  const rings = 40;
  const spine = Array.from({ length: rings + 1 }, (_, i) => place(i / rings, 0, 0));
  world.mesh.tube(
    spine,
    spine.map((_, i) => Math.max(0.02, curve(BODY, i / rings) - 0.12)),
    28,
    DEEP,
    SKIN
  );

  // 背から脇にかけて、星くずのように青を敷き詰める
  for (let i = 0; i < 21000; i++) {
    // 鼻先は胴が急に太くなるので、すき間が出ないよう多めに置く
    const t = random.next() * (i % 9 === 0 ? 0.07 : 1);
    const radius = curve(BODY, t);
    if (random.next() * 5.4 > radius) continue;
    const angle = random.range(-0.1, 1.1) * Math.PI;
    const ridge = Math.sin(angle) ** 6;
    const back = random.chance(0.1 + ridge * 0.3) ? SNOW : random.chance(0.5) ? ICE : BLUE;
    const point = place(t, Math.cos(angle) * radius, Math.sin(angle) * radius);
    lamp(point, t, random.range(0.075, 0.115), back, 1.9);
  }
  for (let i = 0; i < 420; i++) {
    const t = random.next() * 0.03;
    const angle = random.range(0, TAU);
    const radius = curve(BODY, t);
    lamp(place(t, Math.cos(angle) * radius, Math.sin(angle) * radius), t, 0.085, random.chance(0.4) ? SNOW : ICE, 1.6);
  }
  // 腹は、のどから続く縦じまに沿って並べる
  const grooves = 17;
  for (let groove = 0; groove < grooves; groove++) {
    const angle = Math.PI * (1.1 + (groove / (grooves - 1)) * 0.8);
    for (let along = 0.4; along < LENGTH; along += 0.13) {
      const t = along / LENGTH;
      const radius = curve(BODY, t);
      // 尾へ細くなるほど、しまを間引いて粒の間隔をそろえる
      if (radius < 2.6 && groove % 2 === 1) continue;
      if (radius < 1.3 && groove % 4 !== 0) continue;
      const point = place(t, Math.cos(angle) * radius, Math.sin(angle) * radius);
      lamp(point, t, 0.085, mix(SNOW, ICE, t * 0.7), 1.35, 0.3);
    }
  }

  /** ひれ。root から外へ、先細りの板状に電球を敷く */
  const fin = (t: number, side: number, length: number, chord: number, droop: number, back: number, count: number) => {
    const root = curve(BODY, t) * 0.8;
    const at = (out: number, across: number) =>
      place(t, side * (root + out * length), -out * length * droop, across - out ** 1.4 * back);
    const width = (out: number) => chord * (1 - out ** 2) ** 0.5;
    for (let i = 0; i < count; i++) {
      const out = random.next();
      lamp(at(out, random.range(-0.5, 0.5) * width(out)), t, 0.095, random.chance(0.3) ? BLUE : ICE, 1.6);
    }
    // 縁は白くなぞり、形をはっきりさせる
    for (let out = 0; out <= 1; out += 0.012) {
      for (const edge of [-0.5, 0.5]) lamp(at(out, edge * width(out)), t, 0.09, SNOW, 1.8, 0.2);
    }
  };
  for (const side of [-1, 1]) {
    fin(0.27, side, 10, 3.4, 0.45, 6, 1700);
    fin(0.985, side, 7.5, 4, -0.12, 3.4, 1500);
    // 目は、暗い瞳のまわりを暖かい光で縁取る
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * TAU;
      const eye = place(
        0.115,
        side * (3.95 - Math.sin(angle) * 0.08),
        -0.7 + Math.sin(angle) * 0.34,
        Math.cos(angle) * 0.4
      );
      lamp(eye, 0.12, 0.09, PALE_GOLD, 2.2, 0);
    }
  }

  // 潮吹き。上へ吹き出しては消える動きを付ける
  for (let i = 0; i < 1100; i++) {
    const t = random.next();
    const angle = random.range(0, TAU);
    const spread = t * random.range(0.3, 2.6);
    const point = place(0.16, Math.cos(angle) * spread, 4.8 + 7 * (t - t * t * 0.55), Math.sin(angle) * spread);
    const color = random.chance(0.5) ? SNOW : ICE;
    bulb(world, point.x, point.y, point.z, 0.08, color, 1.9, 0, [-t * 9, 3, 0.75], ACT.whale);
  }

  // 尾の後ろに、ツリーを巻くように残る光の航跡
  for (let i = 0; i < 9000; i++) {
    const t = random.next() ** 1.3;
    const angle = headAngle + sweep * 1.06 + t * (TAU - sweep * 1.5);
    const spread = 0.6 + t * 3;
    const radius = whale.radius - t * 6 + random.range(-spread, spread);
    const y = whale.y + 3 + Math.sin(t * 9) * 2.2 - t * 5 + random.range(-spread, spread) * 0.5;
    const color = random.chance(0.2) ? PALE_GOLD : random.chance(0.4) ? SNOW : ICE;
    const x = plaza.x + Math.cos(angle) * radius;
    const z = plaza.z + Math.sin(angle) * radius;
    const size = random.range(0.06, 0.11);
    bulb(world, x, y, z, size, color, 1.9 * (1 - t * 0.6), 0, [-t * TAU * 6, FLOW, 0.6], ACT.whale);
  }
};
