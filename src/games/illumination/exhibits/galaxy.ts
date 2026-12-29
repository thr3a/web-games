import { Vector3 } from 'three';
import { type Rgb, rgb } from '../boxes';
import { block } from '../grid';
import { BLUE, GOLD, ICE, PALE_GOLD, PINK, SNOW, WARM } from '../palette';
import { floorBulb, mix, onSphere, TAU } from '../shapes';
import { bulb, type World, wash } from '../world';
import type { Exhibit } from './exhibit';

const VIOLET = rgb(0x8a4aff);
const NEBULA = rgb(0xff3c8c);
const CENTER = new Vector3(0, 35, -14);
const RADIUS = 44;
/** 渦の面が入口側から見えるよう、奥を持ち上げる角度 */
const TILT = 0.62;

const addSpiral = (world: World) => {
  const { random } = world;
  const place = (radius: number, angle: number, lift: number, size: number, color: Rgb, strength: number) => {
    const x = Math.cos(angle) * radius;
    const flat = Math.sin(angle) * radius;
    const y = CENTER.y - flat * Math.sin(TILT) + lift * Math.cos(TILT);
    const z = CENTER.z + flat * Math.cos(TILT) + lift * Math.sin(TILT);
    bulb(world, CENTER.x + x, y, z, size, color, strength, 0.003);
  };
  const thickness = () => (random.next() + random.next() + random.next() - 1.5) * 1.6;

  for (let i = 0; i < 46000; i++) {
    const t = random.next() ** 0.72;
    const radius = 5 + t * (RADIUS - 5);
    const isMain = i % 3 !== 0;
    const arm = Math.floor(random.next() * 2) + (isMain ? 0 : 0.5);
    // 腕の中心ほど粒が集まるように、ずれを偏らせる
    const drift = (random.next() + random.next() - 1) * (isMain ? 0.62 : 0.8);
    const angle = arm * Math.PI + Math.log(radius / 4) * 2.7 + drift;
    const isCore = Math.abs(drift) < 0.16;
    const cool = isCore ? mix(SNOW, ICE, t) : mix(ICE, random.chance(0.4) ? VIOLET : BLUE, t);
    const color = mix(PALE_GOLD, cool, Math.min(1, t * 2.6));
    place(radius, angle, thickness(), isCore ? 0.19 : 0.15, color, (isCore ? 1.7 : 1.05) * (1.1 - t * 0.35));
  }
  // 腕に沿って点々と生まれる、桃色の星雲
  for (let knot = 0; knot < 44; knot++) {
    const radius = random.range(11, RADIUS - 3);
    const angle = (knot % 2) * Math.PI + Math.log(radius / 4) * 2.7 + random.range(-0.13, 0.13);
    const size = random.range(0.7, 2);
    for (let i = 0; i < size * 90; i++) {
      const turn = random.range(0, TAU);
      const out = random.next() * size;
      const near = angle + (Math.cos(turn) * out) / radius;
      place(radius + Math.sin(turn) * out, near, thickness() * 0.6, 0.18, random.chance(0.3) ? PINK : NEBULA, 1.7);
    }
  }
  // 中心のふくらみ
  for (let i = 0; i < 11000; i++) {
    const radius = random.next() ** 1.7 * 9.5;
    const angle = random.range(0, TAU);
    const puff = Math.sqrt(Math.max(0, 1 - (radius / 9.5) ** 2)) * 4.2 * random.range(-1, 1);
    place(radius, angle, puff, 0.2, mix(WARM, GOLD, radius / 9.5), 1.9 - radius * 0.08);
  }
};

type Planet = { x: number; y: number; z: number; radius: number; colorAt: (ny: number, angle: number) => Rgb };

const PLANETS: readonly Planet[] = [
  {
    x: -21,
    y: 6.5,
    z: 22,
    radius: 3.6,
    colorAt: (ny) => (Math.sin(ny * 17) > 0.2 ? PALE_GOLD : rgb(0xff9a4c))
  },
  {
    x: 22,
    y: 5.4,
    z: 26,
    radius: 3,
    colorAt: (ny, angle) => {
      if (Math.abs(ny) > 0.82) return SNOW;
      return Math.sin(angle * 3 + ny * 4) + Math.sin(angle * 2 - ny * 7) > 0.6 ? rgb(0x38e070) : BLUE;
    }
  },
  { x: 33, y: 9, z: -2, radius: 4.4, colorAt: (ny, angle) => (Math.sin(ny * 9 + angle) > 0 ? VIOLET : NEBULA) },
  { x: -35, y: 7, z: -4, radius: 2.8, colorAt: (ny) => (Math.sin(ny * 11) > 0.4 ? rgb(0xff7050) : rgb(0xff2a20)) }
];

const addPlanet = (world: World, { x, y, z, radius, colorAt }: Planet, index: number) => {
  onSphere(Math.round(radius ** 2 * 190), (nx, ny, nz) => {
    const color = colorAt(ny, Math.atan2(nz, nx));
    bulb(world, x + nx * radius, y + ny * radius, z + nz * radius, 0.14, color, 1.5, 0.002);
  });
  world.glow.add(x, y, z, radius * 1.1, radius * 1.1, radius * 1.1, [0.015, 0.015, 0.04]);
  if (index === 0) {
    // 土星の輪
    for (let ring = 0; ring < 9; ring++) {
      if (ring === 5) continue;
      const out = radius * (1.4 + ring * 0.11);
      const count = Math.round((out * TAU) / 0.2);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU;
        const dx = Math.cos(angle) * out;
        bulb(world, x + dx, y + dx * 0.32, z + Math.sin(angle) * out, 0.13, ring > 5 ? WARM : GOLD, 1.4, 0.002);
      }
    }
  }
  world.solid.add(x, (y - radius) / 2, z, 0.3, y - radius, 0.3, rgb(0x3a3f4a));
  block(world.grid, x - 0.5, z - 0.5, x + 0.5, z + 0.5);
  wash(world, x, z, radius + 4, colorAt(0, 1), 0.14);
};

export const galaxy: Exhibit = {
  id: 'galaxy',
  name: '銀河の渦',
  summary: '直径88mの渦巻銀河が頭上に傾き、足元には惑星と星空が広がる',
  floor: 'tunnel',
  start: { x: 0, z: 58, yaw: -Math.PI / 2 },
  overview: { y: 26, distance: 80, eye: 8 },
  build: (world) => {
    const { random } = world;
    addSpiral(world);
    PLANETS.forEach((planet, index) => {
      addPlanet(world, planet, index);
    });
    for (let i = 0; i < 15000; i++) {
      const color = random.pick([SNOW, ICE, ICE, BLUE, VIOLET, PALE_GOLD]);
      const size = random.chance(0.06) ? 0.18 : 0.08;
      floorBulb(world, random.range(-78, 78), random.range(-78, 78), size, color, 1.4, 0.022);
    }
    // 惑星の軌道
    for (const out of [14, 26, 38, 50]) {
      const count = Math.round((out * TAU) / 0.45);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU;
        floorBulb(world, Math.cos(angle) * out, 8 + Math.sin(angle) * out * 0.8, 0.1, PALE_GOLD, 1.4, 0.02);
      }
    }
    wash(world, 0, -8, 34, VIOLET, 0.12);
  }
};
