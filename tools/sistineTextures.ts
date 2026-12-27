// /sistine のテクスチャを public/sistine/ に作る。
//
// 使い方:
//   1. src/games/sistine/credits.ts に挙げた画像を Wikimedia Commons から原寸で保存する（ファイル名は <key>.<拡張子>）
//   2. node --import tsx ./tools/sistineTextures.ts <画像のディレクトリ> [名前...]
//      名前を省くと全部作る。描き起こしの模様だけなら画像は要らない。
//
// ffmpeg（libwebp 入り）が必要。

import { mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  blur,
  clamp,
  fbm,
  hash,
  type Image,
  mix,
  mixRgb,
  mod,
  noise,
  paint,
  type Rgb,
  readImage,
  shade,
  smooth,
  writeImage
} from './sistineImage';

const OUTPUT = 'public/sistine';
const [source = '', ...names] = process.argv.slice(2);

const find = (key: string) => {
  const name = readdirSync(source).find((file) => file.replace(/\.[^.]+$/, '') === key);
  if (!name) throw new Error(`${key} の画像が ${source} にありません`);
  return join(source, name);
};

// ---------------- 実物の画像の整形

// 写真に焼き込まれた照明のむらを弱める。strength 1 で完全に平らになる。
const flatten = (image: Image, radius: number, strength: number, colorStrength: number) => {
  const { width, height, data } = image;
  const step = 8;
  const small: Image = { width: Math.ceil(width / step), height: Math.ceil(height / step), data: new Float32Array(0) };
  small.data = new Float32Array(small.width * small.height * 3);
  for (let y = 0; y < small.height; y++) {
    for (let x = 0; x < small.width; x++) {
      const from = (Math.min(height - 1, y * step) * width + Math.min(width - 1, x * step)) * 3;
      for (let c = 0; c < 3; c++) small.data[(y * small.width + x) * 3 + c] = data[from + c];
    }
  }
  const low = blur(small, Math.round(radius / step));
  const mean = [0, 0, 0];
  for (let i = 0; i < low.data.length; i++) mean[i % 3] += (low.data[i] * 3) / low.data.length;
  const meanLuma = (mean[0] + mean[1] + mean[2]) / 3;
  const gain = new Float32Array(low.data.length);
  for (let i = 0; i < gain.length; i += 3) {
    const luma = (low.data[i] + low.data[i + 1] + low.data[i + 2]) / 3;
    const k = (meanLuma / Math.max(0.02, luma)) ** strength;
    for (let c = 0; c < 3; c++) {
      const cast = mean[c] / meanLuma / (low.data[i + c] / Math.max(0.02, luma));
      gain[i + c] = clamp(k * cast ** colorStrength, 0.5, 2.2);
    }
  }
  for (let y = 0; y < height; y++) {
    const gy = Math.min(small.height - 1.001, y / step);
    const y0 = Math.floor(gy);
    for (let x = 0; x < width; x++) {
      const gx = Math.min(small.width - 1.001, x / step);
      const x0 = Math.floor(gx);
      for (let c = 0; c < 3; c++) {
        const at = (i: number, j: number) => gain[(j * small.width + i) * 3 + c];
        const top = mix(at(x0, y0), at(x0 + 1, y0), gx - x0);
        const bottom = mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), gx - x0);
        data[(y * width + x) * 3 + c] *= mix(top, bottom, gy - y0);
      }
    }
  }
  return image;
};

// 画像ごとに違う明るさと色味を、共通の平均に寄せる
const matchTone = (image: Image, target: Rgb, strength: number) => {
  const mean = [0, 0, 0];
  for (let i = 0; i < image.data.length; i++) mean[i % 3] += (image.data[i] * 3) / image.data.length;
  const gamma = mean.map((value, c) => mix(1, Math.log(target[c]) / Math.log(value), strength));
  for (let i = 0; i < image.data.length; i++) image.data[i] = clamp(image.data[i]) ** gamma[i % 3];
  return image;
};

// 印刷物から起こした画像は色が濃すぎるので、実写の堂内の色に合わせて彩度を下げる
const desaturate = (image: Image, keep: number) => {
  const { data } = image;
  for (let i = 0; i < data.length; i += 3) {
    const luma = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
    for (let c = 0; c < 3; c++) data[i + c] = luma + (data[i + c] - luma) * keep;
  }
  return image;
};

const FRESCO_TONE: Rgb = [0.53, 0.49, 0.44];

// large は、原寸が大きく、寄ったときに差が出る画像
type Fresco = { crop?: number[]; large?: boolean };
const FRESCOES: Record<string, Fresco> = {
  mosesEgypt: {},
  mosesTrials: { large: true },
  redSea: {},
  goldenCalf: {},
  korah: {},
  mosesDeath: {},
  baptism: {},
  temptations: { large: true },
  apostles: {},
  sermon: {},
  keys: { large: true },
  // 描かれた額縁を除き、場面だけを使う
  supper: { crop: [0.055, 0.135, 0.89, 0.82] },
  resurrection: {},
  mosesBody: {}
};

const fresco = (key: string) => () => {
  const { crop, large } = FRESCOES[key];
  const scale = large ? 1.5 : 1;
  const image = flatten(readImage(find(key), 2048 * scale, 1280 * scale, crop), 500 * scale, 0.35, 0.2);
  writeImage(join(OUTPUT, `${key}.webp`), desaturate(matchTone(image, FRESCO_TONE, 0.75), 0.86), 90);
};

const ceiling = () => {
  const image = flatten(readImage(find('ceiling'), 3532, 8000), 700, 0.6, 0.45);
  // 写真は両端が暗く、紫にかぶっている。明るくした分だけ色が目立つので、端に近いほど彩度を下げて灰色へ戻す。
  const { width, height, data } = image;
  for (let y = 0; y < height; y++) {
    const end = Math.max(smooth(0.78, 0.96, y / height), smooth(0.1, 0, y / height) * 0.6);
    for (let x = 0; x < width; x++) {
      const k = (y * width + x) * 3;
      const luma = data[k] * 0.2126 + data[k + 1] * 0.7152 + data[k + 2] * 0.0722;
      const keep = 0.88 - end * 0.34;
      // 紫（緑の不足）を戻す
      data[k + 1] += (luma * 1.02 - data[k + 1]) * 0.3 * end;
      for (let c = 0; c < 3; c++) data[k + c] = luma + (data[k + c] - luma) * keep;
    }
  }
  writeImage(join(OUTPUT, 'ceiling.webp'), matchTone(image, [0.51, 0.47, 0.42], 0.6), 90);
};

// 写真に写り込んだ祭壇の燭台と十字架 [左, 上, 右, 下]。3D の祭壇と二重に見えるので消す。
const ALTAR_SHADOWS = [
  ...[1357, 1535, 1714, 2243, 2413, 2603].flatMap((x) => [
    [x - 26, 3980, x + 26, 4280],
    [x - 46, 4262, x + 46, 4395]
  ]),
  [1966, 3734, 2028, 3835],
  [1722, 3822, 2258, 3930],
  [1745, 3900, 2245, 3978],
  [1922, 3822, 2060, 4395]
];

// 十字架の裏で接している、丘・船・空（と水面）の境目
const judgmentRegion = (x: number, y: number) => {
  if (x > 2100) return y < 3920 + (x - 2105) * 0.42 ? 'boat' : 'sky';
  const ridge = [
    [1660, 3800],
    [1870, 3832],
    [2000, 3888],
    [2100, 3985]
  ];
  const next = Math.max(
    1,
    ridge.findIndex(([at]) => at >= x)
  );
  const [x0, y0] = ridge[next - 1];
  const [x1, y1] = ridge[next];
  return y > y0 + ((x - x0) / (x1 - x0)) * (y1 - y0) ? 'hill' : 'sky';
};

// 囲んだ範囲を、周りの色をなめらかにつないだ下地と、すぐ脇から写した筆の質感で埋める。
// region が違う場所の色は混ぜないので、輪郭が残る。
const eraseAreas = (image: Image, areas: number[][], detailShift: number, region: (x: number, y: number) => string) => {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  const left = Math.min(...areas.map((area) => area[0])) - 1;
  const right = Math.max(...areas.map((area) => area[2])) + 1;
  const top = Math.min(...areas.map((area) => area[1])) - 1;
  for (const [x0, y0, x1, y1] of areas) {
    for (let y = y0; y < Math.min(height, y1); y++) mask.fill(1, y * width + x0, y * width + x1);
  }
  const cells: number[] = [];
  for (let y = top; y < height; y++) {
    for (let x = left; x < right; x++) if (mask[y * width + x]) cells.push(y * width + x);
  }
  // 塗り直す画素ごとに、同じ領域にある隣の画素だけを調べておく
  const regions = cells.map((k) => region(k % width, Math.floor(k / width)));
  const labels = new Map(cells.map((k, i) => [k, regions[i]]));
  const neighbors = cells.map((k, i) =>
    [k - 1, k + 1, k - width, k + width].filter((n) => {
      if (n >= width * height) return false;
      return (labels.get(n) ?? region(n % width, Math.floor(n / width))) === regions[i];
    })
  );
  const order = cells.map((_, i) => i);
  const reversed = order.toReversed();
  for (const k of cells) for (let c = 0; c < 3; c++) data[k * 3 + c] = data[(k - 1) * 3 + c];
  for (let pass = 0; pass < 900; pass++) {
    for (const i of pass % 2 === 0 ? order : reversed) {
      const near = neighbors[i];
      if (near.length === 0) continue;
      const k = cells[i];
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (const n of near) sum += data[n * 3 + c];
        data[k * 3 + c] += (sum / near.length - data[k * 3 + c]) * 1.8;
      }
    }
  }
  const base = data.slice();
  const radius = 14;
  for (const k of cells) {
    let from = k - detailShift;
    while (mask[from]) from -= detailShift;
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += base[(from + i) * 3 + c];
      data[k * 3 + c] = clamp(base[k * 3 + c] + (base[from * 3 + c] - sum / (radius * 2 + 1)) * 0.55);
    }
  }
  return image;
};

const judgment = () => {
  const source = eraseAreas(readImage(find('judgment'), 3991, 4395), ALTAR_SHADOWS, 97, judgmentRegion);
  const image = flatten(source, 900, 0.3, 0.1);
  writeImage(join(OUTPUT, 'judgment.webp'), desaturate(matchTone(image, [0.4, 0.39, 0.41], 0.5), 0.86), 90);
};

// 窓の間の教皇像。使える画像が 5 体分しかないので、横に並べて繰り返し使う。
const POPES: [key: string, crop: number[]][] = [
  ['pope1', [0.02, 0.01, 0.96, 0.98]],
  ['pope3', [0.25, 0.1, 0.48, 0.74]],
  ['pope2', [0.02, 0.01, 0.96, 0.98]],
  ['pope4', [0.245, 0.14, 0.45, 0.65]],
  ['pope5', [0.28, 0.18, 0.44, 0.62]]
];

const popes = () => {
  const width = 512;
  const height = 1536;
  const sheet: Image = {
    width: width * POPES.length,
    height,
    data: new Float32Array(width * POPES.length * height * 3)
  };
  POPES.forEach(([key, crop], i) => {
    const cell = matchTone(readImage(find(key), width, height, crop), [0.45, 0.41, 0.36], 0.75);
    for (let y = 0; y < height; y++) {
      sheet.data.set(cell.data.subarray(y * width * 3, (y + 1) * width * 3), (y * sheet.width + i * width) * 3);
    }
  });
  writeImage(join(OUTPUT, 'popes.webp'), sheet, 90);
};

// ---------------- 描き起こしの模様

const GOLD: Rgb = [0.72, 0.53, 0.24];

const TRAVERTINE: Rgb = [0.78, 0.74, 0.66];
const PORPHYRY: Rgb = [0.4, 0.2, 0.18];
const SERPENTINE: Rgb = [0.23, 0.31, 0.25];
const GIALLO: Rgb = [0.7, 0.55, 0.32];
const SLATE: Rgb = [0.3, 0.29, 0.29];

// 白大理石の脈。x と y は m、period を渡すとその長さで継ぎ目なくつながる。
const marbleAt = (x: number, y: number, period: number, seed = 0): Rgb => {
  const scale = 2;
  const cells = period * scale;
  // 向きのそろった細い脈を、大小 2 段で重ねる
  const warp = fbm(x * scale, y * scale, 5, cells, seed) - 0.5;
  const vein = (frequency: number, offset: number) => {
    const phase = ((x + y) / period) * frequency + warp * 5 + offset;
    return Math.abs(mod(phase, 1) - 0.5) * 2;
  };
  const strength = smooth(0.35, 0.7, fbm(x * scale, y * scale, 3, cells, seed + 21));
  const cloud = fbm(x * scale, y * scale, 4, cells, seed + 3);
  const fine = fbm(x * scale * 16, y * scale * 16, 3, cells * 16, seed + 9);
  const base = mixRgb([0.82, 0.785, 0.72], [0.71, 0.675, 0.61], smooth(0.25, 0.75, cloud));
  const lines = (1 - smooth(0, 0.07, vein(4, 0))) * 0.34 * strength + (1 - smooth(0, 0.05, vein(11, 0.3))) * 0.14;
  return mixRgb(shade(base, 0.95 + fine * 0.1), [0.52, 0.49, 0.45], lines);
};

// 床: コズマーティ様式。奥行き 1 ベイ分を繰り返す。
const FLOOR = { width: 13.4, length: (20.45 * 2) / 6 };

type Tile = { color: Rgb; edge: number };

const triangleTiles = (x: number, y: number, size: number, palette: Rgb[], seed: number): Tile => {
  const h = size * 0.866;
  const row = Math.floor(y / h);
  const fy = y / h - row;
  const sx = x / size + (mod(row, 2) === 0 ? 0 : 0.5);
  const column = Math.floor(sx);
  const fx = sx - column;
  const up = fy < 1 - Math.abs(fx * 2 - 1);
  const cell = up ? column : column + (fx > 0.5 ? 1 : 0);
  const color = up ? palette[0] : palette[1 + Math.floor(hash(cell, row, seed) * (palette.length - 1))];
  const slope = Math.abs(1 - Math.abs(fx * 2 - 1) - fy) * h * 0.5;
  return {
    color: shade(color, 0.86 + hash(cell, row, seed + (up ? 1 : 2)) * 0.26),
    edge: Math.min(slope, fy * h, (1 - fy) * h)
  };
};

const squareTiles = (x: number, y: number, size: number, palette: Rgb[], seed: number): Tile => {
  const i = Math.floor(x / size);
  const j = Math.floor(y / size);
  const fx = x / size - i;
  const fy = y / size - j;
  // 正方形の中に、45 度回した小さな正方形を入れる
  const diamond = Math.abs(fx - 0.5) + Math.abs(fy - 0.5);
  const inner = diamond < 0.5;
  const color = inner ? palette[1 + Math.floor(hash(i, j, seed) * (palette.length - 1))] : palette[0];
  const border = Math.min(fx, 1 - fx, fy, 1 - fy) * size;
  return {
    color: shade(color, 0.86 + hash(i * 2 + (inner ? 1 : 0), j, seed + 4) * 0.26),
    edge: Math.min(border, Math.abs(diamond - 0.5) * size * 0.7)
  };
};

const checkerTiles = (x: number, y: number, size: number, palette: Rgb[], seed: number): Tile => {
  const u = (x + y) / size / Math.SQRT2;
  const v = (x - y) / size / Math.SQRT2;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const color = mod(i + j, 2) === 0 ? palette[0] : palette[1 + Math.floor(hash(i, j, seed) * (palette.length - 1))];
  return {
    color: shade(color, 0.86 + hash(i, j, seed + 7) * 0.26),
    edge: Math.min(u - i, 1 - u + i, v - j, 1 - v + j) * size
  };
};

const PATTERNS = [triangleTiles, squareTiles, checkerTiles];
const PALETTES: Rgb[][] = [
  [TRAVERTINE, PORPHYRY, SERPENTINE, PORPHYRY],
  [TRAVERTINE, SERPENTINE, GIALLO, SLATE],
  [TRAVERTINE, PORPHYRY, SLATE, GIALLO]
];

// 幅 1.1m ほどの白大理石の板。脈は板ごとに向きが違う。
const slabAt = (x: number, z: number, along: 'x' | 'z', seed: number): Tile => {
  const count = along === 'z' ? 5 : 11;
  const length = along === 'z' ? FLOOR.length / count : FLOOR.width / count;
  const at = (along === 'z' ? z : x + FLOOR.width / 2) + hash(seed, 9) * length;
  const index = mod(Math.floor(at / length), count);
  const local = mod(at, length);
  const tilt = (hash(index, seed, 2) - 0.5) * 3;
  const warp = fbm(x * 3 + index * 7, z * 3 + seed * 3, 4);
  const vein = 1 - smooth(0, 0.5, Math.abs(mod((x + z * tilt) * 2.2 + warp * 3, 1) - 0.5) * 2);
  const white = mixRgb([0.84, 0.82, 0.77], [0.74, 0.74, 0.74], hash(index, seed, 3) * 0.75);
  return {
    color: mixRgb(shade(white, 0.95 + hash(index, seed) * 0.08), [0.56, 0.58, 0.62], vein * 0.34),
    edge: Math.min(local, length - local)
  };
};

// 同心円の飾り。rings は外側からの [幅, 種類]。
type Ring = [width: number, kind: 'slab' | 'mosaic' | 'dark'];
const rosette = (dx: number, dz: number, radius: number, rings: Ring[], disc: Rgb, seed: number): Tile | null => {
  const d = Math.hypot(dx, dz);
  if (d > radius) return null;
  const turn = Math.atan2(dz, dx) / (Math.PI * 2) + 0.5;
  let outer = radius;
  for (const [i, [width, kind]] of rings.entries()) {
    const inner = outer - width;
    if (d > inner) {
      const edge = Math.min(outer - d, d - inner);
      if (kind === 'slab') {
        const parts = Math.max(6, Math.round(outer * 9));
        const part = Math.floor(turn * parts);
        const cut = Math.min(mod(turn * parts, 1), 1 - mod(turn * parts, 1)) * ((outer * Math.PI * 2) / parts);
        const tone = mixRgb([0.84, 0.82, 0.77], [0.72, 0.72, 0.73], hash(part, seed + i) * 0.8);
        return { color: shade(tone, 0.93 + fbm(dx * 7, dz * 7, 3) * 0.12), edge: Math.min(edge, cut) };
      }
      const size = 0.062;
      const count = Math.round((((outer + inner) / 2) * Math.PI * 2) / size);
      const palette = kind === 'dark' ? [PORPHYRY, TRAVERTINE, SERPENTINE] : [TRAVERTINE, PORPHYRY, SERPENTINE, SLATE];
      const tile = triangleTiles(
        turn * count * size,
        d - inner,
        width / Math.max(1, Math.round(width / size)) / 0.866,
        palette,
        seed + i
      );
      return { color: tile.color, edge: Math.min(tile.edge, edge) };
    }
    outer = inner;
  }
  return { color: shade(disc, 0.82 + fbm(dx * 26, dz * 26, 3) * 0.4), edge: outer - d };
};

const BIG_RINGS: Ring[] = [
  [0.17, 'slab'],
  [0.15, 'dark'],
  [0.17, 'slab'],
  [0.24, 'mosaic'],
  [0.2, 'slab'],
  [0.17, 'mosaic'],
  [0.12, 'slab']
];
const SMALL_RINGS: Ring[] = [
  [0.13, 'slab'],
  [0.11, 'dark'],
  [0.12, 'slab'],
  [0.14, 'mosaic'],
  [0.09, 'slab']
];
const DISCS = [PORPHYRY, SERPENTINE, GIALLO, SLATE];

const floorTile = (x: number, z: number): Tile => {
  const L = FLOOR.length;
  const lane = Math.abs(x);
  const side = x < 0 ? 0 : 1;
  const pitch = L / 2;
  const index = mod(Math.floor(z / pitch), 2);
  const cz = mod(z, pitch) - pitch / 2;
  const mosaic = (from: number, to: number, size: number, pattern: number, palette: number, seed: number): Tile => {
    const tile = PATTERNS[pattern](lane - from, z, size, PALETTES[palette], seed);
    return { color: tile.color, edge: Math.min(tile.edge, lane - from, to - lane) };
  };
  // 中央の通路: 大きな同心円を並べる
  if (lane < 1.98) {
    const big = rosette(x, cz, 1.6, BIG_RINGS, DISCS[index], 31 + index);
    if (big) return big;
    if (lane > 1.8) return slabAt(x, z, 'z', 3 + side);
    return mosaic(0, 1.8, L / 96, 0, index, 5);
  }
  // 通路と脇を分ける、菱形の帯
  if (lane < 2.24) return mosaic(1.98, 2.24, L / 74, 2, 1, 7);
  if (lane < 2.5) return slabAt(x, z, 'z', 11 + side);
  if (lane < 5.55) {
    // 脇の区画: 同心円と長方形のモザイクを交互に置く
    const center = 4.02;
    const flip = mod(index + side, 2);
    if (flip === 0) {
      const round = rosette(
        lane - center,
        cz,
        1.26,
        [[0.16, 'slab'], [0.14, 'dark'], ...SMALL_RINGS],
        DISCS[(index * 2 + side) % 4],
        51 + side
      );
      if (round) return round;
    }
    const inX = Math.min(lane - 2.5, 5.55 - lane);
    const inZ = pitch / 2 - Math.abs(cz);
    if (inZ < 0.13) return slabAt(x, z, 'x', 17 + index);
    if (flip === 0) return mosaic(2.5, 5.55, L / 80, 1, 0, 61 + side);
    const inner = Math.min(inX, inZ - 0.13);
    if (inner < 0.2) return mosaic(2.5, 5.55, L / 88, 2, 2, 71 + side);
    if (inner < 0.42) return slabAt(x, z, inX < inZ - 0.13 ? 'z' : 'x', 23 + side + index * 2);
    return mosaic(2.92, 5.13, L / 60, 1, 1 + side, 81 + side);
  }
  return slabAt(x, z, 'z', 29 + side);
};

const floorAt = (x: number, z: number): Rgb => {
  const tile = floorTile(x, z);
  const L = FLOOR.length;
  const cells = 8;
  const wear = fbm((z / L) * cells, (x / L) * cells + 40, 4, cells);
  const grain = fbm(x * 45, z * 45, 2);
  const color = mixRgb(shade(tile.color, 0.9 + wear * 0.16 + (grain - 0.5) * 0.1), [0.6, 0.57, 0.52], 0.1);
  return mixRgb(shade(color, 0.5), color, smooth(0.0004, 0.0035, tile.edge));
};

const floor = () =>
  writeImage(
    join(OUTPUT, 'floor.webp'),
    paint(6144, 3072, (x, y) => floorAt((x - 0.5) * FLOOR.width, y * FLOOR.length)),
    88
  );

// 幕: 壁に描かれた垂れ幕。吊った所から縦に落ちるひだと、その間に深くたわむひだ。
const drape = (name: string, light: Rgb, dark: Rgb) => () => {
  const width = 5.72;
  const height = 3.7;
  const gores = 7;
  // 吊り点の間のひだ。local は -1〜1、down は上端からの長さ（m）。
  const cloth = (px: number, down: number) => {
    // 吊り点の間隔も少しずつ変える
    const gore = (px / width) * gores + 0.13 * Math.sin((px / width) * Math.PI * 6);
    const index = Math.floor(gore);
    const local = (gore - index) * 2 - 1;
    const wobble = noise(px * 1.6, down * 1.1, 0, index) - 0.5 + (noise(px * 4, down * 2.4, 0, index + 9) - 0.5) * 0.4;
    const sag = 1 - Math.abs(local) ** 1.7;
    const rate = 1.9 + hash(index, 1) * 1.1;
    // たわみの線を等間隔に並べ、下へ行くほど緩くする
    const phase = (down - sag * (0.42 + 0.1 * hash(index, 2))) * rate + wobble * 1.9 + hash(index, 3);
    const fold = mod(phase, 1);
    const swag = fold < 0.7 ? smooth(0, 0.7, fold) : 1 - smooth(0.7, 1, fold);
    const pleat = 0.5 + 0.5 * Math.sin(local * 15 + wobble * 5 + down * 0.4);
    const near = smooth(0.55, 0.95, Math.abs(local));
    const valley = smooth(1, 0.86, Math.abs(local));
    // 大きなひだの上に、浅い小じわを重ねる
    const crease = 0.5 + 0.5 * Math.sin((phase * 2.7 + wobble * 2) * Math.PI * 2);
    return mix(swag * 0.84 + crease * 0.16, pleat * 0.8, near * 0.85) * (0.62 + 0.38 * valley);
  };
  writeImage(
    join(OUTPUT, `${name}.webp`),
    paint(2048, 1328, (x, y) => {
      const px = x * width;
      const down = (1 - y) * height;
      const local = mod(x * gores + 0.13 * Math.sin(x * Math.PI * 6), 1) * 2 - 1;
      // 上端は吊り点の間がたわみ、奥の暗い壁がのぞく
      const top = 0.1 + 0.14 * (1 - Math.abs(local) ** 2);
      if (down < top) return shade([0.36, 0.37, 0.28], 0.8 + fbm(px * 3, down * 6) * 0.35);
      const lit = cloth(px, down);
      const slope = cloth(px, down + 0.012) - cloth(px, down - 0.012);
      const weave = 0.96 + 0.08 * hash(Math.floor(px * 300), Math.floor(down * 300));
      const age = fbm(px * 1.4, down * 1.4, 5, 0, 5);
      const tone = clamp(0.1 + lit * 0.85 + slope * 0.9 + (age - 0.5) * 0.35);
      let color = shade(mixRgb(dark, light, tone), weave);
      color = shade(color, mix(0.6, 1, smooth(top, top + 0.16, down)));
      return shade(color, mix(1, 0.78, smooth(2.6, 3.7, down)));
    }),
    90
  );
};

// 付け柱の燭台文様。左右対称に、軸と渦巻きの葉を描く。
type Point = [number, number];
const spiral = (cx: number, cy: number, radius: number, turns: number, from: number, sign: number): Point[] =>
  Array.from({ length: 26 }, (_, i) => {
    const t = i / 25;
    const angle = from + sign * t * turns * Math.PI * 2;
    const r = radius * (1 - t * 0.86);
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  });

const segmentDistance = (px: number, py: number, a: Point, b: Point) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
};

const grotesque = () => {
  const width = 1.1;
  const period = 1.85;
  const vines = [
    spiral(0.25, 0.42, 0.15, 1.5, Math.PI, -1),
    spiral(0.23, 0.86, 0.13, 1.4, Math.PI, 1),
    spiral(0.25, 1.38, 0.16, 1.5, Math.PI, -1)
  ];
  const leaves: [number, number, number, number][] = [
    [0.13, 0.62, 0.1, 0.6],
    [0.13, 1.12, 0.11, -0.5],
    [0.12, 0.2, 0.1, 0.5],
    [0.36, 0.62, 0.06, 1.2],
    [0.36, 1.1, 0.07, -1.1],
    [0.12, 1.66, 0.09, 0.7]
  ];
  writeImage(
    join(OUTPUT, 'grotesque.webp'),
    paint(640, 2152, (x, y) => {
      const px = Math.abs(x - 0.5) * width;
      const py = mod(y * 3.7, period);
      let line = 1;
      for (const vine of vines) {
        for (let i = 1; i < vine.length; i++) {
          line = Math.min(line, segmentDistance(px, py, vine[i - 1], vine[i]) - 0.016 * (1.15 - i / vine.length));
        }
      }
      for (const [cx, cy, size, tilt] of leaves) {
        const rx = (px - cx) * Math.cos(tilt) + (py - cy) * Math.sin(tilt);
        const ry = (py - cy) * Math.cos(tilt) - (px - cx) * Math.sin(tilt);
        const serrate = 1 + 0.07 * Math.sin(rx * 110);
        line = Math.min(line, (Math.hypot(rx / size, (ry / size) * 2.6 * serrate) - 1) * size * 0.4);
      }
      // 中央の軸: 壺と受け皿を積む
      const beat = mod(py, period / 3) / (period / 3);
      const urn =
        0.018 + 0.05 * Math.exp(-(((beat - 0.35) / 0.12) ** 2)) + 0.075 * Math.exp(-(((beat - 0.72) / 0.05) ** 2));
      line = Math.min(line, px - urn);
      const border = width / 2 - px;
      const ground = mixRgb([0.66, 0.55, 0.38], [0.58, 0.54, 0.47], fbm(x * 3, y * 9, 3));
      const relief = smooth(0.01, -0.01, line);
      const light = 0.86 + 0.26 * smooth(-0.004, -0.03, line);
      const shadow = 1 - 0.38 * smooth(0.045, 0.002, Math.max(0, line));
      let color = mixRgb(shade(ground, shadow), shade([0.84, 0.79, 0.68], light), relief);
      if (border < 0.12) color = shade([0.8, 0.76, 0.67], 0.78 + 0.22 * smooth(0, 0.025, Math.abs(border - 0.06)));
      if (border < 0.128 && border > 0.112) color = shade(GOLD, 0.95);
      const age = fbm(px * 5 + 3, y * 18, 4, 0, 8);
      return shade(color, 0.84 + age * 0.28);
    }),
    88
  );
};

// 繰形: v は断面の下から上。段の区切りは chapel.ts の断面の長さに合わせている。
type Band = [from: number, to: number, kind: 'stone' | 'egg' | 'dentil' | 'gold' | 'bead' | 'palmette' | 'coffer'];

const corniceTexture = (name: string, bands: Band[]) => () =>
  writeImage(
    join(OUTPUT, `${name}.webp`),
    paint(2560, 640, (x, y) => {
      const [from, to, kind] = bands.find(([low, high]) => y >= low && y < high) ?? bands[0];
      const v = (y - from) / (to - from);
      const edge = Math.min(v, 1 - v) * (to - from);
      const age = fbm(x * 24, y * 5, 5, 24, 2);
      const stone = mixRgb([0.82, 0.79, 0.71], [0.64, 0.62, 0.56], age);
      const wave = (count: number) => mod(x * count, 1) - 0.5;
      let color = shade(stone, 0.92 + age * 0.12);
      if (kind === 'gold') color = shade(GOLD, 0.72 + age * 0.5);
      if (kind === 'egg') {
        const u = wave(40);
        const egg = Math.hypot(u / 0.34, (v - 0.55) / 0.44);
        color =
          egg < 1
            ? shade([0.84, 0.72, 0.46], 1.05 - egg * 0.4)
            : shade(GOLD, 0.5 + 0.2 * smooth(0.1, 0, Math.abs(Math.abs(u) - 0.47)));
      }
      if (kind === 'bead') {
        const bead = Math.hypot(wave(20) / 0.2, (v - 0.5) / 0.42);
        color = bead < 1 ? shade(GOLD, 1.25 - bead * 0.5) : shade(stone, 0.95);
      }
      if (kind === 'dentil') color = wave(48) < 0.12 ? shade(stone, 1) : shade(stone, 0.42);
      if (kind === 'coffer') {
        const u = Math.abs(wave(14));
        const inside = Math.max(u / 0.36, Math.abs(v - 0.5) / 0.34);
        color = inside < 1 ? shade([0.4, 0.33, 0.24], 0.7 + inside * 0.4) : shade(stone, 0.95);
        if (Math.hypot(u / 0.13, (v - 0.5) / 0.16) < 1) color = shade(GOLD, 1.05);
      }
      if (kind === 'palmette') {
        // 青灰色の地に、扇形の葉と蕾を交互に並べる
        const cell = Math.floor(x * 20);
        const u = wave(20);
        const py = v - 0.12;
        const angle = Math.atan2(u * 1.15, py);
        const reach = Math.hypot(u * 1.15, py);
        const fan = mod(cell, 2) === 0;
        const leaf = fan
          ? 0.72 * Math.cos(angle * 0.75) * (0.8 + 0.2 * Math.cos(angle * 9))
          : 0.6 * Math.max(0, Math.cos(angle * 2.4));
        const filled = smooth(0.03, -0.03, reach - leaf);
        const vein = fan ? 0.8 + 0.2 * smooth(-0.6, 0.4, Math.cos(angle * 9)) : 0.95;
        const base = v < 0.1 || v > 0.93 ? 1 : 0;
        const ground = mixRgb([0.3, 0.37, 0.42], [0.4, 0.45, 0.46], age);
        color = mixRgb(ground, shade([0.82, 0.8, 0.73], vein), Math.max(filled, base) * 0.94);
      }
      return shade(color, 0.66 + 0.34 * smooth(0, 0.011, edge));
    }),
    90
  );

// 上段の壁: 石積みに見せた漆喰。2.4m で繰り返す。
const plaster = () =>
  writeImage(
    join(OUTPUT, 'plaster.webp'),
    paint(1536, 1536, (x, y) => {
      const size = 2.4;
      const px = x * size;
      const py = y * size;
      const course = 0.4;
      const row = Math.floor(py / course);
      const block = 0.8;
      const bx = mod(px + (mod(row, 2) * block) / 2, block);
      const by = mod(py, course);
      const joint = Math.min(bx, block - bx, by, course - by);
      const tone = hash(mod(Math.floor((px + (mod(row, 2) * block) / 2) / block), 3), row, 4);
      const age = fbm(x * 6, y * 6, 5, 6, 1);
      const grain = fbm(x * 180, y * 180, 2, 180, 6);
      const base = mixRgb([0.69, 0.68, 0.64], [0.56, 0.56, 0.53], age);
      return shade(base, (0.93 + tone * 0.08 + (grain - 0.5) * 0.1) * mix(0.86, 1, smooth(0.002, 0.012, joint)));
    }),
    86
  );

// 窓の抱き: 浅い格間に花飾りを入れた灰色の漆喰。u は 1m、v は奥行きいっぱい。
const stucco = () => {
  const height = (x: number, y: number) => {
    const rim = Math.min(y, 1 - y);
    if (rim < 0.09) return 0.55 + 0.35 * Math.sin(rim * 105);
    const px = mod(x * 3, 1) - 0.5;
    const py = mod(((y - 0.09) / 0.82) * 3, 1) - 0.5;
    const radius = Math.hypot(px, py);
    const petal = 0.27 + 0.05 * Math.cos(Math.atan2(py, px) * 8);
    const flower = smooth(petal, petal - 0.1, radius) * (0.55 + 0.45 * smooth(0.02, 0.16, radius));
    const edge = 0.5 - Math.max(Math.abs(px), Math.abs(py));
    return Math.max(flower * 0.8, smooth(0.1, 0.05, edge));
  };
  writeImage(
    join(OUTPUT, 'stucco.webp'),
    paint(768, 768, (x, y) => {
      const lit = height(x, y - 0.006) - height(x, y + 0.006);
      const age = fbm(x * 6, y * 6, 4, 6);
      return shade([0.7, 0.67, 0.61], (0.84 + height(x, y) * 0.14 - lit * 0.16) * (0.9 + age * 0.18));
    }),
    86
  );
};

// 祭壇の後ろの壁: 暗い色石をはめたように描いた羽目板
const altarPanel = () =>
  writeImage(
    join(OUTPUT, 'altarPanel.webp'),
    paint(1024, 768, (x, y) => {
      const px = (x - 0.5) * 4.4;
      const py = (y - 0.5) * 3.2;
      const rim = Math.min(2.2 - Math.abs(px), 1.6 - Math.abs(py));
      const ring = Math.abs(Math.hypot(px, py) - 0.95);
      const vein = fbm(px * 5, py * 5, 5);
      let color = mixRgb([0.2, 0.17, 0.13], [0.33, 0.28, 0.2], vein);
      if (Math.hypot(px, py) < 0.95) color = mixRgb([0.27, 0.15, 0.12], [0.38, 0.24, 0.17], vein);
      if (ring < 0.09) color = shade([0.52, 0.43, 0.28], 0.8 + 0.25 * Math.sin(Math.atan2(py, px) * 40));
      if (rim < 0.24) color = shade([0.45, 0.37, 0.25], 0.8 + 0.2 * Math.sin((Math.abs(px) + Math.abs(py)) * 34));
      if (rim < 0.03 || Math.abs(rim - 0.24) < 0.02) color = shade(GOLD, 0.7);
      return shade(color, 0.85 + vein * 0.25);
    }),
    86
  );

const marble = () =>
  writeImage(
    join(OUTPUT, 'marble.webp'),
    paint(1536, 1536, (x, y) => marbleAt(x * 3, y * 3, 3)),
    88
  );

const wood = () =>
  writeImage(
    join(OUTPUT, 'wood.webp'),
    paint(1024, 1024, (x, y) => {
      // 木目は u 方向に走る
      const warp = fbm(x * 3, y * 8, 3, 0, 4);
      const ring = Math.sin((y * 26 + warp * 5) * Math.PI);
      const pore = noise(x * 24, y * 420);
      const edge = Math.min(x, 1 - x);
      const seamless = smooth(0, 0.03, edge);
      return shade(mixRgb([0.27, 0.165, 0.095], [0.4, 0.26, 0.155], 0.5 + ring * 0.3 * seamless), 0.84 + pore * 0.24);
    }),
    86
  );

const door = () =>
  writeImage(
    join(OUTPUT, 'door.webp'),
    paint(768, 2048, (x, y) => {
      const rows = 4;
      const panel = mod(y * rows, 1);
      const px = Math.min(x, 1 - x) * 1.35;
      const py = (Math.min(panel, 1 - panel) * 3.9) / rows;
      const d = Math.min(px, py) - 0.13;
      const bevel = smooth(0, 0.018, d) - smooth(0.03, 0.05, d);
      const upper = panel > 0.5 ? -1 : 1;
      const grain = noise(x * 90, y * 7) * 0.5 + noise(x * 380, y * 14) * 0.5;
      const color = shade([0.3, 0.185, 0.1], 0.78 + grain * 0.4 + bevel * 0.35 * upper);
      const boss = Math.hypot(px - 0.065, mod(y * 3.9, 0.325) - 0.1625);
      const stud = boss < 0.022 ? shade(GOLD, 1.1 - boss * 26) : color;
      return x < 0.006 || x > 0.994 ? shade(color, 0.3) : stud;
    }),
    86
  );

// 腰壁の浮き彫り: 花輪とリボン
const relief = () => {
  const height = (x: number, y: number) => {
    const px = (x - 0.5) * 1.6;
    const py = y - 0.5;
    const radius = Math.hypot(px, py);
    const angle = Math.atan2(py, px);
    const wreath = smooth(0.075, 0.03, Math.abs(radius - 0.27)) * (0.7 + 0.3 * Math.sin(angle * 26 + radius * 60));
    const boss = smooth(0.13, 0.05, radius);
    const ribbon = smooth(
      0.026,
      0.012,
      Math.abs(py - 0.1 * Math.sin(Math.abs(px) * 9)) + (Math.abs(px) < 0.34 ? 1 : 0)
    );
    const rim = Math.min((0.5 - Math.abs(x - 0.5)) * 1.6, 0.5 - Math.abs(y - 0.5));
    const frame = smooth(0.012, 0.03, rim) - smooth(0.045, 0.07, rim);
    return Math.max(wreath, boss, ribbon * 0.8, frame);
  };
  writeImage(
    join(OUTPUT, 'relief.webp'),
    paint(768, 480, (x, y) => {
      const lit = height(x, y - 0.012) - height(x, y + 0.012);
      const occlusion = 0.82 + height(x, y) * 0.18;
      return shade(marbleAt(x * 1.2, y * 0.75, 6, 3), clamp(occlusion - lit * 0.28, 0.35, 1.2));
    }),
    90
  );
};

const porphyry = () =>
  writeImage(
    join(OUTPUT, 'porphyry.webp'),
    paint(512, 512, (x, y) => {
      const speck = noise(x * 150, y * 150) * 0.6 + noise(x * 330, y * 330, 0, 3) * 0.4;
      return mixRgb(shade(PORPHYRY, 0.8 + fbm(x * 8, y * 8) * 0.4), [0.62, 0.5, 0.46], smooth(0.72, 0.84, speck) * 0.7);
    }),
    88
  );

// 窓ガラス: 鉛の桟で継いだ小さな板ガラス
const glass = () =>
  writeImage(
    join(OUTPUT, 'glass.webp'),
    paint(1024, 1024, (x, y) => {
      const size = 1.2;
      const px = x * size;
      const py = y * size;
      const cell = 0.15;
      const i = Math.floor(px / cell);
      const j = Math.floor(py / cell);
      const fx = mod(px, cell);
      const fy = mod(py, cell);
      const lead = Math.min(fx, cell - fx, fy, cell - fy);
      const bar = Math.min(mod(px, 0.6), 0.6 - mod(px, 0.6), mod(py, 0.6), 0.6 - mod(py, 0.6));
      const tint = hash(mod(i, 8), mod(j, 8), 3);
      const wave = noise(px * 26, py * 26, 0, 2) * 0.12;
      const color: Rgb = mixRgb([0.93, 0.96, 0.95], tint < 0.5 ? [0.86, 0.93, 0.93] : [0.95, 0.92, 0.82], tint);
      const open = Math.min(smooth(0.003, 0.0065, lead), smooth(0.009, 0.014, bar));
      return shade(color, open * (0.86 + tint * 0.12 + wave) + 0.015);
    }),
    88
  );

const JOBS: Record<string, () => void> = {
  ceiling,
  judgment,
  ...Object.fromEntries(Object.keys(FRESCOES).map((key) => [key, fresco(key)])),
  floor,
  drapeGold: drape('drapeGold', [0.66, 0.49, 0.29], [0.31, 0.2, 0.11]),
  drapeSilver: drape('drapeSilver', [0.67, 0.61, 0.51], [0.35, 0.31, 0.25]),
  grotesque,
  cornice: corniceTexture('cornice', [
    [0, 0.06, 'stone'],
    [0.06, 0.116, 'gold'],
    [0.116, 0.141, 'stone'],
    [0.141, 0.387, 'palmette'],
    [0.387, 0.477, 'gold'],
    [0.477, 0.544, 'bead'],
    [0.544, 0.675, 'dentil'],
    [0.675, 0.776, 'stone'],
    [0.776, 1.01, 'stone']
  ]),
  corniceGold: corniceTexture('corniceGold', [
    [0, 0.048, 'stone'],
    [0.048, 0.169, 'palmette'],
    [0.169, 0.224, 'gold'],
    [0.224, 0.274, 'bead'],
    [0.274, 0.456, 'coffer'],
    [0.456, 0.5, 'gold'],
    [0.5, 0.565, 'egg'],
    [0.565, 0.63, 'gold'],
    [0.63, 1.01, 'stone']
  ]),
  popes,
  plaster,
  stucco,
  altarPanel,
  marble,
  wood,
  door,
  relief,
  porphyry,
  glass
};

mkdirSync(OUTPUT, { recursive: true });
for (const name of names.length > 0 ? names : Object.keys(JOBS)) {
  const job = JOBS[name];
  if (!job) throw new Error(`不明な名前: ${name}`);
  const start = Date.now();
  job();
  console.log(`${name}.webp ${((Date.now() - start) / 1000).toFixed(1)} 秒`);
}
