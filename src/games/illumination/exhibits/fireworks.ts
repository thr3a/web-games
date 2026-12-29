import { type Rgb, rgb } from '../boxes';
import { addFountain } from '../fountains';
import { GOLD, ICE, PALE_GOLD, PARTY, SNOW, WARM } from '../palette';
import { floorBulb, mix, onSphere, TAU } from '../shapes';
import { bulb, type World, wash } from '../world';
import type { Exhibit } from './exhibit';

const [RED, GREEN, AZURE, , ROSE, AQUA] = PARTY;
const VIOLET = rgb(0x9a48ff);

type Burst = {
  /** 菊は尾を引く花火、柳は枝垂れる金、環は土星のような輪を持つ */
  kind: 'kiku' | 'yanagi' | 'ring';
  x: number;
  y: number;
  z: number;
  radius: number;
  inner: Rgb;
  outer: Rgb;
};

const BURSTS: readonly Burst[] = [
  { kind: 'yanagi', x: 0, y: 44, z: -26, radius: 25, inner: WARM, outer: GOLD },
  { kind: 'kiku', x: -31, y: 33, z: -10, radius: 15, inner: PALE_GOLD, outer: RED },
  { kind: 'kiku', x: 31, y: 35, z: -8, radius: 16, inner: SNOW, outer: AZURE },
  { kind: 'ring', x: -15, y: 21, z: 14, radius: 8, inner: ROSE, outer: AQUA },
  { kind: 'ring', x: 16, y: 20, z: 17, radius: 7.5, inner: GREEN, outer: PALE_GOLD },
  { kind: 'kiku', x: -52, y: 47, z: -40, radius: 17, inner: ROSE, outer: VIOLET },
  { kind: 'kiku', x: 52, y: 50, z: -42, radius: 18, inner: PALE_GOLD, outer: GREEN },
  { kind: 'kiku', x: -46, y: 20, z: 22, radius: 9, inner: AQUA, outer: SNOW },
  { kind: 'kiku', x: 47, y: 19, z: 24, radius: 9, inner: SNOW, outer: ROSE }
];

const addBurst = (world: World, { kind, x, y, z, radius, inner, outer }: Burst) => {
  const { random } = world;
  const rays = kind === 'yanagi' ? 190 : Math.round(90 + radius * 8);
  const beads = Math.round(radius * (kind === 'yanagi' ? 3 : 2.6));
  onSphere(rays, (nx, ny, nz) => {
    const reach = radius * random.range(0.9, 1);
    for (let i = 3; i <= beads; i++) {
      const t = i / beads;
      // 柳は広がりきった後、重みで長く垂れる
      const out = kind === 'yanagi' ? reach * (1 - (1 - t) ** 2) * 0.8 : reach * t;
      const drop = kind === 'yanagi' ? t ** 2.6 * radius * 1.25 : t * t * radius * 0.1;
      const py = y + ny * out * (kind === 'yanagi' ? 0.7 : 1) - drop;
      if (py < 2.6) break;
      const isTip = i === beads && kind !== 'yanagi';
      const color = t < 0.4 ? inner : mix(inner, outer, Math.min(1, (t - 0.4) * 3));
      const strength = kind === 'yanagi' ? 1.6 - t * 0.7 : 0.7 + t * 1.1;
      bulb(world, x + nx * out, py, z + nz * out, isTip ? 0.42 : 0.17, color, isTip ? 2.1 : strength, 0.003);
    }
  });
  if (kind === 'ring') {
    for (let i = 0; i < 420; i++) {
      const angle = (i / 420) * TAU;
      const out = radius * (1.45 + (i % 3) * 0.07);
      const dx = Math.cos(angle) * out;
      const dz = Math.sin(angle) * out;
      bulb(world, x + dx, y + dx * 0.35 + dz * 0.25, z + dz, 0.2, outer, 1.9, 0.003);
    }
  }
  // 打ち上がった軌跡。根元まで歩いて行ける
  const bottom = kind === 'yanagi' ? 0.1 : 0.4;
  for (let py = bottom; py < y; py += 0.16) {
    const t = py / y;
    const wobble = Math.sin(py * 0.6) * 0.25;
    const fade = 0.35 + t * 1.2;
    bulb(world, x + wobble + random.range(-0.12, 0.12), py, z + random.range(-0.12, 0.12), 0.12, GOLD, fade, 0.02);
  }
  // 床に映る色
  for (let i = 0; i < radius * 75; i++) {
    const angle = random.range(0, TAU);
    const out = Math.sqrt(random.next()) * radius;
    const color = random.chance(0.5) ? outer : inner;
    floorBulb(world, x + Math.cos(angle) * out, z + Math.sin(angle) * out, 0.08, color, 1.1, 0.025);
  }
  wash(world, x, z, radius, outer, 0.16);
};

export const fireworks: Exhibit = {
  id: 'fireworks',
  name: '止まった花火',
  summary: '開いた瞬間のまま夜空に留まる大輪。枝垂れ柳の内側にも入れる',
  floor: 'street',
  start: { x: 0, z: 62, yaw: -Math.PI / 2 },
  overview: { y: 27, distance: 88, eye: 20 },
  build: (world) => {
    for (const burst of BURSTS) addBurst(world, burst);
    for (let i = 0; i < 6; i++) {
      for (const side of [-1, 1]) addFountain(world, side * 6.5, 46 - i * 9, 1, [GOLD, ICE, ROSE][i % 3]);
    }
  }
};
