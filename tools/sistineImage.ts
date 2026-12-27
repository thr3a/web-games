// /sistine 用ツールの画像入出力（ffmpeg を使う）と、模様を描くための計算。
//
// node の型定義を入れていないので、型チェック対象の src の外に置いている。

import { spawnSync } from 'node:child_process';

export type Rgb = [number, number, number];
export type Image = { width: number; height: number; data: Float32Array };

const run = (args: string[], input?: Uint8Array) => {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], {
    input,
    maxBuffer: 2 ** 30
  });
  if (result.status !== 0) throw new Error(`ffmpeg: ${result.stderr.toString()}`);
  return result.stdout;
};

// 画像を読み込み、指定の大きさにそろえる。crop は元画像に対する割合 [左, 上, 幅, 高さ]。
export const readImage = (path: string, width: number, height: number, crop: number[] = [0, 0, 1, 1]): Image => {
  const [x, y, w, h] = crop;
  const filter = `crop=iw*${w}:ih*${h}:iw*${x}:ih*${y},scale=${width}:${height}:flags=lanczos+accurate_rnd`;
  const raw = run(['-i', path, '-vf', filter, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1']);
  return { width, height, data: Float32Array.from(raw, (value) => value / 255) };
};

export const writeImage = (path: string, image: Image, quality = 90) => {
  const raw = Uint8Array.from(image.data, (value) => Math.min(255, Math.max(0, Math.round(value * 255))));
  run(
    ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${image.width}x${image.height}`, '-i', 'pipe:0'].concat([
      '-c:v',
      'libwebp',
      '-quality',
      String(quality),
      '-compression_level',
      '4',
      path
    ]),
    raw
  );
};

// ---------------- 模様の計算

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
export const mod = (value: number, size: number) => ((value % size) + size) % size;
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const shade = (color: Rgb, k: number): Rgb => [color[0] * k, color[1] * k, color[2] * k];

export const hash = (x: number, y: number, seed = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// period を渡すと、その周期で継ぎ目なくつながる
export const noise = (x: number, y: number, period = 0, seed = 0) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const at = (i: number, j: number) => (period > 0 ? hash(mod(i, period), mod(j, period), seed) : hash(i, j, seed));
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  return mix(mix(at(ix, iy), at(ix + 1, iy), sx), mix(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
};

export const fbm = (x: number, y: number, octaves = 4, period = 0, seed = 0) => {
  let sum = 0;
  let weight = 0.5;
  let scale = 1;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * scale, y * scale, period * scale, seed + i * 17) * weight;
    total += weight;
    weight *= 0.5;
    scale *= 2;
  }
  return sum / total;
};

// 画素ごとの関数で描く。x と y は左下を原点とする 0〜1。samples は 1 辺あたりの標本数。
export const paint = (width: number, height: number, color: (x: number, y: number) => Rgb, samples = 2): Image => {
  const data = new Float32Array(width * height * 3);
  const scale = 1 / (samples * samples);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const k = (j * width + i) * 3;
      for (let b = 0; b < samples; b++) {
        for (let a = 0; a < samples; a++) {
          const c = color((i + (a + 0.5) / samples) / width, 1 - (j + (b + 0.5) / samples) / height);
          data[k] += c[0] * scale;
          data[k + 1] += c[1] * scale;
          data[k + 2] += c[2] * scale;
        }
      }
    }
  }
  return { width, height, data };
};

// 大きくぼかした画像。照明のむらを見積もるのに使う。
export const blur = (image: Image, radius: number): Image => {
  let source = image;
  for (let pass = 0; pass < 3; pass++) source = boxBlur(boxBlur(source, radius, true), radius, false);
  return source;
};

const boxBlur = ({ width, height, data }: Image, radius: number, horizontal: boolean): Image => {
  const result = new Float32Array(data.length);
  const length = horizontal ? width : height;
  const lines = horizontal ? height : width;
  const step = horizontal ? 3 : width * 3;
  const jump = horizontal ? width * 3 : 3;
  const size = radius * 2 + 1;
  for (let line = 0; line < lines; line++) {
    for (let c = 0; c < 3; c++) {
      const start = line * jump + c;
      const at = (i: number) => data[start + clamp(i, 0, length - 1) * step];
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        result[start + i * step] = sum / size;
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
  }
  return { width, height, data: result };
};
