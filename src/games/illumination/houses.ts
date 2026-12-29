import { type Rgb, rgb } from './boxes';
import { type Front, facesOf, type Lot, QUIET, type Run, type Style, splitFace, type Tools, toolsFor } from './facades';
import type { Kind } from './grid';
import { type Finish, PATTERN } from './meshes';
import { PALE_GOLD } from './palette';
import type { Random } from './random';
import { TAU } from './shapes';
import { ACT } from './show';
import { bulb, type World } from './world';

/** 街並みの種類。光の色に合わせて、場所ごとに変える */
type District = 'plaza' | 'river' | 'gallery' | 'cathedral' | 'wisteria' | 'garden' | 'snow' | 'plain';

const LIMESTONE: Finish = { pattern: PATTERN.stone, gloss: 0.12, metal: 0 };
const BRICK: Finish = { pattern: PATTERN.brick, gloss: 0, metal: 0 };
const SIDING: Finish = { pattern: PATTERN.siding, gloss: 0, metal: 0 };
const PLANK: Finish = { pattern: PATTERN.plank, gloss: 0, metal: 0 };
const TILE: Finish = { pattern: PATTERN.tile, gloss: 0.25, metal: 0 };
const PLASTER: Finish = { pattern: PATTERN.plain, gloss: 0, metal: 0 };
const PAINT: Finish = { pattern: PATTERN.plain, gloss: 0.3, metal: 0 };
const METAL: Finish = { pattern: PATTERN.brushed, gloss: 0.6, metal: 1 };

const IVORY = rgb(0xcfc4b0);
const CREAM = rgb(0xd8cdb8);
const BRASS = rgb(0xb98f4e);
const IRON = rgb(0x2a2c30);
const HEDGE = rgb(0x1d3327);
const TIMBER = rgb(0x3d2a1e);
const SNOW_CAP = rgb(0xc3cddd);
const RED = rgb(0x8e1f2a);

type Look = { bodies: readonly number[]; finish: Finish; roof: Rgb };

const LOOKS: Record<District, Look> = {
  plaza: { bodies: [0xb9ad98, 0xc2b6a4, 0xada08c], finish: LIMESTONE, roof: rgb(0x4a5a58) },
  river: { bodies: [0x7a3b2c, 0x8a4a35, 0x64342c, 0x76503c], finish: BRICK, roof: rgb(0x3c3f45) },
  gallery: { bodies: [0x9a5a40, 0xa89274, 0x6f4a3c, 0x8a7a66], finish: BRICK, roof: rgb(0x3c3f45) },
  cathedral: { bodies: [0xaea28e, 0xa3947c, 0xb5a893], finish: LIMESTONE, roof: rgb(0x50443c) },
  wisteria: { bodies: [0x8f887c, 0x9a9184], finish: PLASTER, roof: rgb(0x2d3036) },
  garden: { bodies: [0x8f8472, 0x9c927e, 0x857866], finish: LIMESTONE, roof: rgb(0x50443c) },
  snow: { bodies: [0x4a3022, 0x553a2a, 0x3f2a20], finish: SIDING, roof: SNOW_CAP },
  plain: { bodies: [0x6d6862, 0x77716a, 0x625f5e], finish: PLASTER, roof: rgb(0x4d4f55) }
};

const districtOf = (kind: Kind | null, x: number, z: number): District => {
  if (kind === 'plaza') return 'plaza';
  if (kind === 'garden') return 'garden';
  if (kind === 'snow') return 'snow';
  if (kind === 'court') return x < 0 ? 'cathedral' : 'wisteria';
  if (kind === 'street') return x < -110 ? 'gallery' : z < -50 ? 'river' : 'plaza';
  return 'plain';
};

/** 窓の上のアーチ。四角いガラスの角を、段々に石で隠して丸く見せる */
const addArchHead = ({ put, bar }: Tools, u: number, y: number, half: number, wall: Rgb, trim: Rgb) => {
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const out = ((i + 0.5) / steps) * half;
    const height = half - Math.sqrt(half * half - out * out);
    if (height < 0.02) continue;
    for (const side of [-1, 1]) {
      put(u + side * out, y + half - height / 2, 0.06, half / steps + 0.01, height, 0.1, wall, PLASTER);
    }
  }
  const joints = 8;
  for (let i = 0; i < joints; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / joints) * Math.PI);
    bar(
      u + Math.cos(a) * half,
      y + Math.sin(a) * half,
      u + Math.cos(b) * half,
      y + Math.sin(b) * half,
      0.14,
      0.13,
      0.16,
      trim
    );
  }
};

/** 桟で仕切った窓。周りに額縁と窓台を付ける */
const addSash = (tools: Tools, u: number, y: number, w: number, h: number, glow: number, frame: Rgb, trim: Rgb) => {
  const { put, glass } = tools;
  glass(u - w / 2, u + w / 2, y, y + h, { width: w, height: h, depth: 3, glow });
  put(u, y + h / 2, 0.06, 0.05, h, 0.06, frame, PAINT);
  put(u, y + h * 0.55, 0.06, w, 0.05, 0.06, frame, PAINT);
  for (const side of [-1, 1]) put(u + side * (w / 2 + 0.05), y + h / 2, 0.07, 0.1, h, 0.12, trim, PLASTER);
  put(u, y + h + 0.1, 0.09, w + 0.34, 0.2, 0.18, trim, PLASTER);
  put(u, y - 0.07, 0.12, w + 0.34, 0.12, 0.24, trim, PLASTER);
};

/** 緑の葉を束ねた輪に、赤いリボンと小さな明かりを付けたリース */
const addWreath = ({ face, put, world, random }: Tools, u: number, y: number, radius: number) => {
  const [nx, nz] = face.facing;
  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * TAU;
    const out = radius + random.range(-0.07, 0.07);
    const [x, z] = face.at(u + Math.cos(angle) * out, 0.36);
    const spot = y + Math.sin(angle) * out;
    put(u + Math.cos(angle) * out, spot, 0.27, 0.17, 0.17, 0.14, random.chance(0.5) ? HEDGE : rgb(0x28492f), PLASTER);
    if (i % 2 === 0)
      bulb(world, x + nx * 0.02, spot, z + nz * 0.02, 0.045, PALE_GOLD, 1.7, 0.006, undefined, ACT.square);
  }
  put(u, y - radius, 0.36, 0.42, 0.18, 0.1, RED, PLASTER);
  for (const side of [-0.1, 0.1]) put(u + side, y - radius - 0.24, 0.34, 0.12, 0.4, 0.05, RED, PLASTER);
};

/** 軒先に沿わせた、細かな電球の列 */
const addEaveLights = ({ face, world }: Tools, u0: number, u1: number, y: number, out: number, gap: number) => {
  for (let u = u0 + gap / 2; u < u1; u += gap) {
    const [x, z] = face.at(u, out);
    bulb(world, x, y, z, 0.05, PALE_GOLD, 1.8, 0.012, undefined, ACT.square);
  }
};

/** 石の柱型と、弓なりの窓が並ぶ、老舗の百貨店 */
const addDepartment: Style = (tools, front) => {
  const { put, awning, glass, shopfront, random } = tools;
  const { u0, u1, ground, roof } = front;
  const middle = (u0 + u1) / 2;
  const width = u1 - u0;
  shopfront(front, BRASS, '#2a1d10');
  const shop = ground + 4.1;
  const top = roof - 0.75;
  const bays = Math.max(1, Math.round(width / 3.4));
  const bay = width / bays;
  const upper = Math.max(1, Math.round((top - shop) / 3));
  const story = (top - shop) / upper;
  const tint = random.pick([RED, rgb(0x1f3a2e), rgb(0x24304a)]);
  for (let i = 0; i < bays; i++) {
    const u = u0 + bay * (i + 0.5);
    awning(u - bay / 2 + 0.3, u + bay / 2 - 0.3, shop - 0.75, 1.05, tint);
    for (let floor = 0; floor < upper; floor++) {
      const y = shop + story * floor + 0.6;
      const half = bay * 0.28;
      const isTop = floor === upper - 1;
      const high = story - 1 - (isTop ? half * 0.3 : 0);
      const glow = random.chance(0.55) ? 0.3 : 0.08;
      glass(u - half, u + half, y, y + high, { width: half * 2, height: high, depth: 4, glow });
      put(u, y + high / 2, 0.06, 0.06, high, 0.07, BRASS, METAL);
      put(u, y + high * 0.45, 0.06, half * 2, 0.06, 0.07, BRASS, METAL);
      put(u, y - 0.1, 0.14, half * 2 + 0.4, 0.2, 0.28, IVORY, PLASTER);
      if (isTop && high > half * 1.6) addArchHead(tools, u, y + high - half, half, IVORY, CREAM);
      else put(u, y + high + 0.1, 0.1, half * 2 + 0.3, 0.2, 0.2, IVORY, PLASTER);
      for (const side of [-1, 1]) put(u + side * half, y + high / 2, 0.08, 0.1, high, 0.14, IVORY, PLASTER);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(u1 - 0.24, Math.max(u0 + 0.24, u0 + bay * i));
    put(u, (shop + top) / 2, 0.16, 0.44, top - shop, 0.32, IVORY, LIMESTONE);
    put(u, ground + 1.9, 0.18, 0.5, 3.8, 0.36, IVORY, LIMESTONE);
    put(u, top - 0.18, 0.21, 0.62, 0.3, 0.42, CREAM, PLASTER);
    if (i > 0 && i < bays && i % 2 === 1) addWreath(tools, u, shop + 1.5, 0.52);
  }
  // 軒の蛇腹を、上ほど張り出させる
  put(middle, shop + 0.12, 0.22, width, 0.24, 0.44, CREAM, PLASTER);
  put(middle, top + 0.1, 0.24, width, 0.2, 0.48, CREAM, PLASTER);
  put(middle, top + 0.32, 0.34, width, 0.24, 0.68, IVORY, PLASTER);
  put(middle, top + 0.6, 0.3, width, 0.32, 0.6, CREAM, PLASTER);
  addEaveLights(tools, u0, u1, top - 0.03, 0.5, 0.22);
};

/** 木枠の低い店先と、白い額縁の窓を持つ、レンガのカフェ */
const addCafe: Style = (tools, front) => {
  const { put, glass, awning, sign, random } = tools;
  const { u0, u1, ground, roof, name } = front;
  const middle = (u0 + u1) / 2;
  const width = u1 - u0;
  const shop = ground + 3.2;
  const paint = random.pick([rgb(0x1f3b33), rgb(0x23314a), rgb(0x4a1f22), rgb(0x2b2622)]);
  put(middle, ground + 0.35, 0.09, width - 0.3, 0.7, 0.18, paint, PAINT);
  glass(u0 + 0.3, u1 - 0.3, ground + 0.7, shop - 0.5, {
    width: 3.6,
    height: 2.7,
    depth: 5,
    glow: 0.38,
    isShop: true
  });
  put(middle, shop - 0.25, 0.12, width - 0.2, 0.5, 0.24, paint, PAINT);
  put(middle, shop + 0.04, 0.18, width - 0.1, 0.1, 0.36, paint, PAINT);
  const bays = Math.max(1, Math.round(width / 1.7));
  for (let i = 0; i <= bays; i++) {
    const u = u0 + 0.22 + ((width - 0.44) * i) / bays;
    put(u, ground + 1.5, 0.1, 0.12, 3, 0.2, paint, PAINT);
  }
  put(middle, shop - 1.1, 0.09, width - 0.4, 0.06, 0.12, paint, PAINT);
  sign(middle, shop - 0.25, 0.25, 0.2, name, '#ecd9b0');
  if (random.chance(0.6)) {
    awning(u0 + 0.4, u1 - 0.4, shop - 0.55, 1.2, random.pick([RED, rgb(0x2a4a3a), rgb(0x8a7a5c)]));
  }
  const floors = Math.max(1, Math.round((roof - shop - 0.8) / 2.9));
  const story = (roof - 0.7 - shop) / floors;
  const columns = Math.max(1, Math.round(width / 2.3));
  for (let floor = 0; floor < floors; floor++) {
    for (let i = 0; i < columns; i++) {
      const u = u0 + (width * (i + 0.5)) / columns;
      const h = Math.min(1.75, story - 0.9);
      addSash(tools, u, shop + story * floor + 0.6, 0.95, h, random.chance(0.35) ? 0.3 : 0.06, CREAM, CREAM);
    }
  }
  for (const [y, out] of [
    [roof - 0.5, 0.1],
    [roof - 0.3, 0.18],
    [roof - 0.1, 0.26]
  ]) {
    put(middle, y, out / 2, width, 0.2, out, rgb(0x5a3a2e), BRICK);
  }
  // 店先の壁の、真鍮の灯り
  for (const u of [u0 + 0.22, u1 - 0.22]) {
    put(u, shop - 0.75, 0.3, 0.16, 0.26, 0.16, BRASS, METAL);
    const [x, z] = tools.face.at(u, 0.42);
    bulb(tools.world, x, shop - 0.78, z, 0.07, PALE_GOLD, 1.7, 0.12);
  }
};

/** よろい戸と鉄のバルコニーを持つ、静かな石造りの家 */
const addTownhouse: Style = (tools, front) => {
  const { put, random } = tools;
  const { u0, u1, ground, roof } = front;
  const middle = (u0 + u1) / 2;
  const width = u1 - u0;
  const floors = Math.max(2, Math.round((roof - ground - 0.7) / 3.1));
  const story = (roof - ground - 0.7) / floors;
  const columns = Math.max(1, Math.round(width / 2.5));
  const shutter = random.pick([rgb(0x3b4a48), rgb(0x4a3a30), rgb(0x46505a)]);
  put(middle, ground + 0.4, 0.07, width, 0.8, 0.14, rgb(0x857a6a), LIMESTONE);
  for (let floor = 0; floor < floors; floor++) {
    const base = ground + story * floor;
    if (floor > 0) put(middle, base, 0.08, width, 0.18, 0.16, IVORY, PLASTER);
    for (let i = 0; i < columns; i++) {
      const u = u0 + (width * (i + 0.5)) / columns;
      const h = Math.min(1.9, story - 1);
      addSash(tools, u, base + 0.75, 0.95, h, random.chance(0.16) ? 0.2 : 0.03, CREAM, IVORY);
      for (const side of [-1, 1]) put(u + side * 0.83, base + 0.75 + h / 2, 0.07, 0.42, h, 0.06, shutter, SIDING);
      if (floor !== 1) continue;
      put(u, base + 0.55, 0.32, 1.7, 0.08, 0.6, IVORY, PLASTER);
      put(u, base + 1.35, 0.6, 1.7, 0.04, 0.04, IRON, METAL);
      for (let k = 0; k <= 10; k++) put(u - 0.85 + k * 0.17, base + 0.95, 0.6, 0.025, 0.8, 0.025, IRON, METAL);
    }
  }
  for (const u of [u0 + 0.2, u1 - 0.2]) {
    for (let y = ground + 0.9; y < roof - 1; y += 0.9) put(u, y, 0.06, 0.4, 0.42, 0.12, IVORY, PLASTER);
  }
  put(middle, roof - 0.45, 0.18, width, 0.2, 0.36, IVORY, PLASTER);
  put(middle, roof - 0.2, 0.28, width, 0.3, 0.56, CREAM, PLASTER);
  put(middle, ground + 0.3, 0.42, width - 0.4, 0.6, 0.5, HEDGE, PLASTER);
};

/** 格子戸と瓦のひさしを持つ、黒い木組みの町家 */
const addMachiya: Style = (tools, front) => {
  const { put, glass, awning, random } = tools;
  const { u0, u1, ground, roof } = front;
  const middle = (u0 + u1) / 2;
  const width = u1 - u0;
  const eave = ground + 3;
  glass(u0 + 0.2, u1 - 0.2, ground + 0.5, eave - 0.4, { width: 3, height: 2.6, depth: 3, glow: 0.12 });
  put(middle, ground + 0.25, 0.1, width, 0.5, 0.2, TIMBER, PLANK);
  put(middle, eave - 0.2, 0.1, width, 0.4, 0.2, TIMBER, SIDING);
  const slats = Math.round(width / 0.17);
  for (let i = 0; i <= slats; i++) {
    put(u0 + (width * i) / slats, ground + 1.55, 0.1, 0.055, 2.2, 0.07, TIMBER, PLASTER);
  }
  put(middle, ground + 1.4, 0.13, width, 0.07, 0.06, TIMBER, PLASTER);
  const posts = Math.max(1, Math.round(width / 3));
  for (let i = 0; i <= posts; i++) {
    const u = Math.min(u1 - 0.1, Math.max(u0 + 0.1, u0 + (width * i) / posts));
    put(u, (ground + roof) / 2, 0.09, 0.2, roof - ground, 0.18, TIMBER, PLANK);
  }
  awning(u0, u1, eave + 0.55, 1.15, rgb(0x33363c), TILE);
  // 二階の、横長で低い虫籠窓
  for (let y = eave + 1.3; y < roof - 1.6; y += 2.9) {
    for (let i = 0; i < posts; i++) {
      const u = u0 + (width * (i + 0.5)) / posts;
      const wide = Math.min(1.7, width / posts - 0.7);
      if (wide < 0.5) continue;
      glass(u - wide / 2, u + wide / 2, y, y + 0.95, {
        width: wide,
        height: 0.95,
        depth: 3,
        glow: random.chance(0.4) ? 0.16 : 0.03
      });
      for (let k = 0; k <= wide / 0.15; k++)
        put(u - wide / 2 + k * 0.15, y + 0.47, 0.07, 0.06, 1, 0.1, TIMBER, PLASTER);
    }
  }
  awning(u0, u1, roof + 0.25, 1, rgb(0x33363c), TILE);
};

/** 雪をかぶった、丸太色の板張りの山小屋 */
const addLodge: Style = (tools, front) => {
  const { put, random } = tools;
  const { u0, u1, ground, roof } = front;
  const middle = (u0 + u1) / 2;
  const width = u1 - u0;
  put(middle, ground + 0.45, 0.1, width, 0.9, 0.2, rgb(0x6f6a66), LIMESTONE);
  const columns = Math.max(1, Math.round(width / 2.7));
  for (let base = ground + 1.3; base < roof - 2; base += 3) {
    for (let i = 0; i < columns; i++) {
      const u = u0 + (width * (i + 0.5)) / columns;
      addSash(tools, u, base, 1.05, 1.25, random.chance(0.3) ? 0.26 : 0.04, CREAM, rgb(0x8a7a68));
      put(u, base - 0.02, 0.2, 1.4, 0.1, 0.32, SNOW_CAP, PLASTER);
    }
  }
  for (const u of [u0 + 0.13, u1 - 0.13]) {
    put(u, (ground + roof) / 2, 0.1, 0.26, roof - ground, 0.2, rgb(0x2e1f17), PLANK);
  }
  // 軒の板と、その上に厚く積もった雪
  put(middle, roof - 0.1, 0.4, width, 0.2, 0.8, rgb(0x2e1f17), SIDING);
  put(middle, roof + 0.14, 0.36, width, 0.3, 0.84, SNOW_CAP, PLASTER);
  for (let u = u0 + 0.5; u < u1 - 0.3; u += random.range(0.5, 1.1)) {
    put(u, roof - 0.02, 0.76, random.range(0.3, 0.6), random.range(0.08, 0.24), 0.08, SNOW_CAP, PLASTER);
  }
  put(middle, ground + 0.16, 0.5, width, 0.32, 0.8, SNOW_CAP, PLASTER);
};

/** 光の後ろに隠れる、窓の少ない壁 */
const addPlainWall: Style = ({ put, glass }, { u0, u1, ground, roof }) => {
  put((u0 + u1) / 2, ground + 0.5, 0.2, u1 - u0, 1, 0.4, HEDGE, PLASTER);
  for (let u = u0 + 1.4; u < u1 - 0.8; u += 2.6) {
    glass(u - 0.5, u + 0.5, ground + 2.2, roof - 0.9, { width: 1, height: 2.6, glow: 0.05 });
  }
};

const STYLES: Record<District, Style> = {
  plaza: addDepartment,
  river: addCafe,
  gallery: addCafe,
  cathedral: addTownhouse,
  wisteria: addMachiya,
  garden: addTownhouse,
  snow: addLodge,
  plain: addPlainWall
};

const NAMES: readonly string[] = [
  'KAWABE COFFEE',
  'YUKIDOKE',
  'MATSUBA',
  'AKARI-YA',
  'KOMOREBI',
  'NAGOMI',
  'HOTARU',
  'TSUMUGI',
  'KANADE'
];

/** 面する場所に合わせて、壁を1面ずつ仕立てた建物 */
export const addHouse = (world: World, random: Random, lot: Lot, index: number) => {
  const { mesh, grid, light } = world;
  const width = lot.x1 - lot.x0;
  const depth = lot.z1 - lot.z0;
  const x = (lot.x0 + lot.x1) / 2;
  const z = (lot.z0 + lot.z1) / 2;
  const faces = facesOf(lot).map((face) => ({ face, runs: splitFace(grid, face) }));
  const placeOf = ({ kind, u0, u1 }: Run, at: (u: number, out: number) => [number, number]) =>
    districtOf(kind, ...at((u0 + u1) / 2, 0.5));

  const places = faces.flatMap(({ face, runs }) => runs.map((run) => placeOf(run, face.at)));
  const look = LOOKS[places.find((place) => place !== 'plain') ?? 'plain'];
  const body = rgb(random.pick(look.bodies));
  mesh.box(x, (lot.roof - 1) / 2, z, width, lot.roof + 1, depth, body, look.finish);
  mesh.box(x, lot.roof + 0.04, z, width - 0.3, 0.1, depth - 0.3, look.roof, PLASTER);
  // 回廊から見下ろしたときに見える、屋上の縁と塔屋
  for (const side of [-1, 1]) {
    mesh.box(x, lot.roof + 0.22, z + side * (depth / 2 - 0.12), width, 0.44, 0.24, body, look.finish);
    mesh.box(x + side * (width / 2 - 0.12), lot.roof + 0.22, z, 0.24, 0.44, depth, body, look.finish);
  }
  if (Math.min(width, depth) > 4) {
    const px = x + random.range(-0.2, 0.2) * width;
    const pz = z + random.range(-0.2, 0.2) * depth;
    mesh.box(px, lot.roof + 0.7, pz, 1.1, 1.4, 0.8, body, look.finish);
    mesh.box(px, lot.roof + 1.45, pz, 1.3, 0.14, 1, look.roof, PLASTER);
  }

  const name = NAMES[index % NAMES.length];
  for (const { face, runs } of faces) {
    const tools = toolsFor(world, random, face);
    for (const run of runs) {
      const { u0, u1, kind, ground, neighbor } = run;
      const front: Front = { u0, u1, ground, roof: lot.roof, name };
      const isOpen = kind !== null && kind !== 'stairs' && kind !== 'river' && u1 - u0 >= 2;
      if (isOpen) {
        STYLES[placeOf(run, face.at)](tools, front);
        if (QUIET.has(kind)) continue;
        for (let u = u0 + 1.5; u < u1; u += 3) {
          const [lx, lz] = face.at(u, 0.6);
          light.add(lx, ground + 1.6, lz, rgb(0xffd2a0), 0.2);
        }
        continue;
      }
      // 路地や階段の側は、暗い窓だけにする
      const sill = Math.max(ground + 2, neighbor + 0.6);
      if (lot.roof - sill < 1.8 || (kind === null && neighbor === 0)) continue;
      for (let u = u0 + 1.4; u < u1 - 0.8; u += 2.6) {
        tools.glass(u - 0.45, u + 0.45, sill, Math.min(sill + 1.5, lot.roof - 0.5), { width: 0.9, glow: 0.05 });
      }
    }
  }
};
